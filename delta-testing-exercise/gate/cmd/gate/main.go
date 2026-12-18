// Command gate runs the release checks against a Databricks SQL warehouse.
// Exit code 0 means pass, 1 means a check failed, 2 means the gate could not run.
//
// Flow: main calls run, which connects to Databricks, reads the gold totals and
// compares them with the hand-typed expected totals (check.go), then runs the
// row-level checks. main prints what run returns and chooses the exit code.
package main

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"time"

	// The alias dbsql avoids a clash with the standard database/sql package above.
	dbsql "github.com/databricks/databricks-sql-go"

	// The comparison logic in check.go. "gate" is this module's own name (go.mod).
	"gate"
)

// schema is the Databricks schema the exercise creates. Table names below are
// built from it so that it is only written once.
const schema = "delta_testing_practice"

// expected is typed by hand from the business rules, after the second delivery.
// Never generate it from the pipeline's own SQL.
//
// If it were computed by the pipeline's own logic, a bug in that logic would
// produce a matching wrong answer and the check would pass. The amounts are in
// cents: M1 is $1,750.00, M2 is $1,500.00 and UNMAPPED is $1,000.00.
// It matches the data after the second delivery only.
var expected = gate.Totals{"M1": 175000, "M2": 150000, "UNMAPPED": 100000}

// Each of these queries returns the offending invoice IDs, so no rows means pass.
//
// The type is a slice of anonymous structs, which is a quick way to pair a name
// with a query without declaring a separate type.
//   - duplicate invoice: an invoice ID that appears more than once in silver.
//   - invoice lost before silver: an ID in bronze (raw) that never reached silver.
//     EXCEPT returns the rows in the first query that are not in the second.
//
// The lost-invoice check compares IDs only, not amounts.
var rowChecks = []struct{ name, query string }{
	{"duplicate invoice", "SELECT invoice_id FROM " + schema + ".silver_invoices GROUP BY invoice_id HAVING COUNT(*) > 1"},
	{"invoice lost before silver", "SELECT invoice_id FROM " + schema + ".bronze_invoices EXCEPT SELECT invoice_id FROM " + schema + ".silver_invoices"},
}

// main only decides what to print and which exit code to return. The real work
// is in run, so that the failures it finds can be told apart from problems
// running at all.
func main() {
	failures, err := run()

	// err means the gate itself could not run (bad connection, bad credentials,
	// a missing table). That is exit 2, which is different from "the data is bad".
	// Errors go to stderr so they do not mix with the normal output.
	if err != nil {
		fmt.Fprintln(os.Stderr, "gate could not run:", err)
		os.Exit(2)
	}

	// The checks ran. Print one line per problem found.
	for _, f := range failures {
		fmt.Println("FAIL", f)
	}

	// Exit 1 tells CI or a script that a check failed. Exit 0 is the default if
	// main simply returns.
	if len(failures) > 0 {
		os.Exit(1)
	}
	fmt.Println("PASS")
}

// run connects to Databricks, performs every check and returns the list of
// failures. A non-nil error means a check could not be carried out, which is not
// the same as a check failing.
func run() ([]string, error) {
	// Connection settings come from environment variables, so the token never
	// appears in code. os.Getenv returns "" when a variable is unset, so a missing
	// value shows up later as an error from the driver (for example "missing
	// Hostname"), not here.
	connector, err := dbsql.NewConnector(
		dbsql.WithServerHostname(os.Getenv("DATABRICKS_HOST")),
		dbsql.WithHTTPPath(os.Getenv("DATABRICKS_HTTP_PATH")),
		dbsql.WithAccessToken(os.Getenv("DATABRICKS_TOKEN")),
		dbsql.WithPort(443),
	)
	if err != nil {
		// %w wraps the original error, adding context while keeping the cause.
		return nil, fmt.Errorf("configure connection: %w", err)
	}

	// OpenDB does not connect yet. The connection is made on the first query.
	// defer runs db.Close when run returns, however it returns.
	db := sql.OpenDB(connector)
	defer db.Close()

	// Give every query a shared 5-minute time limit so a stuck warehouse cannot
	// hang the gate forever. cancel releases the timer's resources when run ends.
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
	defer cancel()

	// Check 1: the gold totals per matter against the hand-typed expected totals.
	// gate.Reconcile (check.go) does the comparison and returns the messages.
	actual, err := goldTotals(ctx, db)
	if err != nil {
		return nil, fmt.Errorf("read gold: %w", err)
	}
	failures := gate.Reconcile(expected, actual)

	// Checks 2 and 3: each row-level query. Every ID returned is a problem.
	for _, check := range rowChecks {
		ids, err := queryIDs(ctx, db, check.query)
		if err != nil {
			return nil, fmt.Errorf("%s check: %w", check.name, err)
		}
		for _, id := range ids {
			failures = append(failures, check.name+": "+id)
		}
	}
	return failures, nil
}

// goldTotals reads the billed amount per matter from the gold table, in cents.
func goldTotals(ctx context.Context, db *sql.DB) (gate.Totals, error) {
	// The SQL multiplies by 100 and casts to a whole number, so the amounts arrive
	// as integer cents and match the units used in expected.
	rows, err := db.QueryContext(ctx,
		"SELECT matter_id, CAST(SUM(billed) * 100 AS BIGINT) FROM "+schema+".gold_matter_billing GROUP BY matter_id")
	if err != nil {
		return nil, err
	}
	// Always close rows to release the connection, even on an early return.
	defer rows.Close()

	totals := gate.Totals{}
	// rows.Next moves to the next result row and returns false when there are no
	// more, or when an error stops it.
	for rows.Next() {
		var id string
		var cents int64
		// Scan copies the columns into these variables. It takes pointers (&) so
		// that it can write into them.
		if err := rows.Scan(&id, &cents); err != nil {
			return nil, err
		}
		totals[id] = cents
	}
	// The loop can end because of an error part-way through. rows.Err reports
	// that, so a half-read table is never mistaken for a complete one.
	return totals, rows.Err()
}

// queryIDs runs a query that returns one text column and gives back its values.
// It is used for the row-level checks, where each returned ID is a problem.
// The query comes from our own constants above, never from user input.
func queryIDs(ctx context.Context, db *sql.DB, query string) ([]string, error) {
	rows, err := db.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	// A nil slice is returned when there are no rows, which means "no problems".
	var ids []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, rows.Err()
}
