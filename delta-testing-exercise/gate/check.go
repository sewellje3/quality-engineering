// Package gate decides whether the billing tables are fit to release.
package gate

import (
	"fmt"
	"sort"
)

// Totals maps a matter ID to its billed amount in cents.
type Totals map[string]int64

// Reconcile compares expected and actual totals matter by matter.
// It returns one message per mismatch, ordered by matter ID.
func Reconcile(expected, actual Totals) []string {
	ids := map[string]bool{}
	for id := range expected {
		ids[id] = true
	}
	for id := range actual {
		ids[id] = true
	}

	sorted := make([]string, 0, len(ids))
	for id := range ids {
		sorted = append(sorted, id)
	}
	sort.Strings(sorted)

	var failures []string
	for _, id := range sorted {
		want, expectedOK := expected[id]
		got, actualOK := actual[id]
		switch {
		case !actualOK:
			failures = append(failures, fmt.Sprintf("%s: missing, expected %s", id, dollars(want)))
		case !expectedOK:
			failures = append(failures, fmt.Sprintf("%s: unexpected, billed %s", id, dollars(got)))
		case want != got:
			failures = append(failures, fmt.Sprintf("%s: expected %s, got %s", id, dollars(want), dollars(got)))
		}
	}
	return failures
}

// dollars formats a non-negative number of cents.
func dollars(cents int64) string {
	return fmt.Sprintf("%d.%02d", cents/100, cents%100)
}
