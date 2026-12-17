// Command gate runs the release checks against a Databricks SQL warehouse.
// Exit code 0 means pass, 1 means a check failed, 2 means the gate could not run.
package main

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"time"

	dbsql "github.com/databricks/databricks-sql-go"

	"gate"
)

const schema = "delta_testing_practice"

// expected is typed by hand from the business rules, after the second delivery.
// Never generate it from the pipeline's own SQL.
var expected = gate.Totals{"M1": 175000, "M2": 150000, "UNMAPPED": 100000}

// Each of these queries returns the offending invoice IDs, so no rows means pass.
var rowChecks = []struct{ name, query string }{
	{"duplicate invoice", "SELECT invoice_id FROM " + schema + ".silver_invoices GROUP BY invoice_id HAVING COUNT(*) > 1"},
	{"invoice lost before silver", "SELECT invoice_id FROM " + schema + ".bronze_invoices EXCEPT SELECT invoice_id FROM " + schema + ".silver_invoices"},
}

func main() {
	failures, err := run()
	if err != nil {
		fmt.Fprintln(os.Stderr, "gate could not run:", err)
		os.Exit(2)
	}
	for _, f := range failures {
		fmt.Println("FAIL", f)
	}
	if len(failures) > 0 {
		os.Exit(1)
	}
	fmt.Println("PASS")
}

func run() ([]string, error) {
	connector, err := dbsql.NewConnector(
		dbsql.WithServerHostname(os.Getenv("DATABRICKS_HOST")),
		dbsql.WithHTTPPath(os.Getenv("DATABRICKS_HTTP_PATH")),
		dbsql.WithAccessToken(os.Getenv("DATABRICKS_TOKEN")),
		dbsql.WithPort(443),
	)
	if err != nil {
		return nil, fmt.Errorf("configure connection: %w", err)
	}
	db := sql.OpenDB(connector)
	defer db.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
	defer cancel()

	actual, err := goldTotals(ctx, db)
	if err != nil {
		return nil, fmt.Errorf("read gold: %w", err)
	}
	failures := gate.Reconcile(expected, actual)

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

func goldTotals(ctx context.Context, db *sql.DB) (gate.Totals, error) {
	rows, err := db.QueryContext(ctx,
		"SELECT matter_id, CAST(SUM(billed) * 100 AS BIGINT) FROM "+schema+".gold_matter_billing GROUP BY matter_id")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	totals := gate.Totals{}
	for rows.Next() {
		var id string
		var cents int64
		if err := rows.Scan(&id, &cents); err != nil {
			return nil, err
		}
		totals[id] = cents
	}
	return totals, rows.Err()
}

func queryIDs(ctx context.Context, db *sql.DB, query string) ([]string, error) {
	rows, err := db.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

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
