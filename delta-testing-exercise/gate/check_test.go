package gate

import (
	"slices"
	"testing"
)

// TestReconcile checks the comparison logic in Reconcile (check.go), and nothing else.
//
// Flow: every row in the table below is one scenario. For each row the test
//  1. calls Reconcile with the shared `expected` totals and the row's `actual` totals,
//  2. compares the returned failure messages with the row's `want`, in order, and
//  3. reports a failure only for the row that broke (t.Run names each row).
//
// What this test DOES check:
//   - which mismatches are reported: wrong amount, missing matter, unexpected matter
//   - the exact message text, including cents formatted as dollars (175001 -> 1750.01)
//   - that messages come back sorted by matter ID, so the result is stable
//   - that offsetting errors are still caught even when the grand total is unchanged
//
// What this test does NOT check:
//   - Databricks: no connection, no SQL. The data here is typed into the test, so
//     these tests pass whether or not your real tables are correct.
//   - the SQL queries or the duplicate and lost-invoice checks in cmd/gate/main.go
//   - the exit codes (0, 1, 2) or the expected totals hardcoded in main.go
//   - negative amounts (credit notes), zero totals, or very large amounts
//   - the pipeline itself: whether bronze, silver and gold are built correctly
func TestReconcile(t *testing.T) {
	// The totals the business rules say are right, in cents:
	// M1 is $1,750.00 and M2 is $1,500.00. Shared by every row below.
	expected := Totals{"M1": 175000, "M2": 150000}

	// One row per scenario: a name, what the pipeline "produced", and the failure
	// messages we expect back. A nil `want` means "no failures".
	tests := []struct {
		name   string
		actual Totals
		want   []string
	}{
		// Everything agrees. Guards against false alarms.
		{"match", Totals{"M1": 175000, "M2": 150000}, nil},

		// A one-cent difference must still be reported. Whole cents (int64) make
		// this exact; floating-point dollars could hide it.
		{"one cent off", Totals{"M1": 175001, "M2": 150000},
			[]string{"M1: expected 1750.00, got 1750.01"}},

		// An expected matter is absent from the actual totals (money dropped).
		{"missing matter", Totals{"M1": 175000},
			[]string{"M2: missing, expected 1500.00"}},

		// A matter nobody expected appears in the actual totals.
		{"extra matter", Totals{"M1": 175000, "M2": 150000, "M3": 75000},
			[]string{"M3: unexpected, billed 750.00"}},

		// The case this project exists for. M1 is $1,000 too high and M2 is $1,000
		// too low, so both sum to $3,250.00 and a grand-total check would pass.
		// Reconcile must report both matters, in matter ID order.
		{"offsetting errors", Totals{"M1": 185000, "M2": 140000},
			[]string{"M1: expected 1750.00, got 1850.00", "M2: expected 1500.00, got 1400.00"}},

		// No actual totals at all (a nil map), such as an empty gold table.
		// Every expected matter is reported as missing.
		{"empty table", nil,
			[]string{"M1: missing, expected 1750.00", "M2: missing, expected 1500.00"}},
	}

	for _, tc := range tests {
		// t.Run makes each row its own named subtest, so a failure reads
		// TestReconcile/one_cent_off instead of just TestReconcile.
		t.Run(tc.name, func(t *testing.T) {
			got := Reconcile(expected, tc.actual)

			// slices.Equal compares length and order. A nil `want` equals an empty
			// result, so both "no failures" and "empty list" pass the match row.
			// t.Errorf records the failure and lets the other rows keep running.
			if !slices.Equal(got, tc.want) {
				t.Errorf("Reconcile() = %q, want %q", got, tc.want)
			}
		})
	}
}
