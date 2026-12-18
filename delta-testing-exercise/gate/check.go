// Package gate decides whether the billing tables are fit to release.
//
// It holds the comparison logic only. It knows nothing about Databricks, which is
// why it can be tested with made-up numbers (see check_test.go). The program that
// reads the real tables and calls this code is cmd/gate/main.go.
package gate

import (
	"fmt"
	"sort"
)

// Totals maps a matter ID to its billed amount in cents.
//
// Money is stored as whole cents in an int64, never as a float. Floats cannot
// represent amounts like 0.10 exactly, so two equal totals could compare as unequal.
// A named type also lets us write Totals instead of map[string]int64 everywhere.
type Totals map[string]int64

// Reconcile compares expected and actual totals matter by matter.
// It returns one message per mismatch, ordered by matter ID.
// An empty (nil) result means every matter agrees.
//
// Comparing per matter, not just the grand total, is the whole point: errors in
// different matters can cancel each other out and leave the grand total correct.
func Reconcile(expected, actual Totals) []string {
	// Step 1: collect every matter ID that appears on either side.
	// A map[string]bool is used as a set: only the keys matter, the value is ignored.
	// Looking at both sides is what lets us notice a matter that is missing from
	// "actual" and a matter that was never expected.
	ids := map[string]bool{}
	for id := range expected {
		ids[id] = true
	}
	for id := range actual {
		ids[id] = true
	}

	// Step 2: put the IDs in a slice and sort them.
	// Go deliberately randomises the order of map iteration, so without sorting the
	// messages could come out in a different order on each run, which would make
	// the output (and the tests) unstable.
	sorted := make([]string, 0, len(ids))
	for id := range ids {
		sorted = append(sorted, id)
	}
	sort.Strings(sorted)

	// Step 3: check each matter and record any problem.
	// A nil slice is a valid empty slice, so append works on it straight away.
	var failures []string
	for _, id := range sorted {
		// Reading a map with two result variables is the "comma ok" idiom. The
		// second value says whether the key was present. It is needed because a
		// missing key returns 0, which would look the same as a real total of 0.
		want, expectedOK := expected[id]
		got, actualOK := actual[id]

		// A switch with no expression runs the first case whose condition is true.
		// Cases do not fall through, and their order matters here: we ask whether
		// the matter is missing before comparing amounts that may not exist.
		switch {
		case !actualOK:
			// Expected, but absent from the real tables: money was dropped.
			failures = append(failures, fmt.Sprintf("%s: missing, expected %s", id, dollars(want)))
		case !expectedOK:
			// Present in the real tables, but nobody expected it.
			failures = append(failures, fmt.Sprintf("%s: unexpected, billed %s", id, dollars(got)))
		case want != got:
			// On both sides, but the amounts differ, even by a single cent.
			failures = append(failures, fmt.Sprintf("%s: expected %s, got %s", id, dollars(want), dollars(got)))
		}
	}
	return failures
}

// dollars formats a non-negative number of cents.
//
// 175001 becomes "1750.01". The / and % operators split the cents into whole
// dollars and the remainder, and %02d pads the remainder to two digits so that
// 5 cents prints as .05. It is only used to make messages readable.
// Limit: it assumes no negative amounts, so a credit note would format wrongly.
func dollars(cents int64) string {
	return fmt.Sprintf("%d.%02d", cents/100, cents%100)
}
