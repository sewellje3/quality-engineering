package gate

import (
	"slices"
	"testing"
)

func TestReconcile(t *testing.T) {
	expected := Totals{"M1": 175000, "M2": 150000}

	tests := []struct {
		name   string
		actual Totals
		want   []string
	}{
		{"match", Totals{"M1": 175000, "M2": 150000}, nil},
		{"one cent off", Totals{"M1": 175001, "M2": 150000},
			[]string{"M1: expected 1750.00, got 1750.01"}},
		{"missing matter", Totals{"M1": 175000},
			[]string{"M2: missing, expected 1500.00"}},
		{"extra matter", Totals{"M1": 175000, "M2": 150000, "M3": 75000},
			[]string{"M3: unexpected, billed 750.00"}},
		{"offsetting errors", Totals{"M1": 185000, "M2": 140000},
			[]string{"M1: expected 1750.00, got 1850.00", "M2: expected 1500.00, got 1400.00"}},
		{"empty table", nil,
			[]string{"M1: missing, expected 1750.00", "M2: missing, expected 1500.00"}},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got := Reconcile(expected, tc.actual)
			if !slices.Equal(got, tc.want) {
				t.Errorf("Reconcile() = %q, want %q", got, tc.want)
			}
		})
	}
}
