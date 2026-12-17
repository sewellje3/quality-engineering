"""Tests for the comparison logic in reconcile.py, and nothing else.

Flow: each entry in CASES below is one scenario. For each one, pytest
  1. calls reconcile() with the shared EXPECTED totals and the case's `actual` totals,
  2. compares the returned failure messages with the case's `want`, in order, and
  3. reports a failure only for the case that broke (each case has an id).

What these tests DO check:
  - which mismatches are reported: wrong amount, missing matter, unexpected matter
  - the exact message text, including cents formatted as dollars (175001 -> 1750.01)
  - that messages come back sorted by matter ID, so the result is stable
  - that offsetting errors are still caught even when the grand total is unchanged

What these tests do NOT check:
  - Databricks: no connection, no SQL. The data here is typed into the test, so
    these tests pass whether or not your real tables are correct.
  - the SQL queries or the duplicate and lost-invoice checks in run_gate.py
  - the exit codes (0, 1, 2) or the expected totals hardcoded in run_gate.py
  - negative amounts (credit notes), zero totals, or very large amounts
  - the pipeline itself: whether bronze, silver and gold are built correctly
"""

import pytest

from reconcile import reconcile

# The totals the business rules say are right, in cents:
# M1 is $1,750.00 and M2 is $1,500.00. Shared by every case below.
EXPECTED = {"M1": 175000, "M2": 150000}

# One pytest.param per scenario: what the pipeline "produced", the failure
# messages we expect back (an empty list means "no failures"), and a readable id.
CASES = [
    # Everything agrees. Guards against false alarms.
    pytest.param({"M1": 175000, "M2": 150000}, [], id="match"),
    # A one-cent difference must still be reported. Whole cents (int) make this
    # exact; floating-point dollars could hide it.
    pytest.param(
        {"M1": 175001, "M2": 150000},
        ["M1: expected 1750.00, got 1750.01"],
        id="one cent off",
    ),
    # An expected matter is absent from the actual totals (money dropped).
    pytest.param(
        {"M1": 175000},
        ["M2: missing, expected 1500.00"],
        id="missing matter",
    ),
    # A matter nobody expected appears in the actual totals.
    pytest.param(
        {"M1": 175000, "M2": 150000, "M3": 75000},
        ["M3: unexpected, billed 750.00"],
        id="extra matter",
    ),
    # The case this project exists for. M1 is $1,000 too high and M2 is $1,000
    # too low, so both sum to $3,250.00 and a grand-total check would pass.
    # reconcile() must report both matters, in matter ID order.
    pytest.param(
        {"M1": 185000, "M2": 140000},
        [
            "M1: expected 1750.00, got 1850.00",
            "M2: expected 1500.00, got 1400.00",
        ],
        id="offsetting errors",
    ),
    # No actual totals at all, such as an empty gold table.
    # Every expected matter is reported as missing.
    pytest.param(
        {},
        ["M1: missing, expected 1750.00", "M2: missing, expected 1500.00"],
        id="empty table",
    ),
]


# parametrize runs the test function once per case, like Go's t.Run over a table.
# A failure is named after its id, e.g. test_reconcile[one cent off].
@pytest.mark.parametrize("actual, want", CASES)
def test_reconcile(actual, want):
    # `==` on two lists compares length and order, so the sorted-by-matter-ID
    # guarantee is tested too. An assert failure shows both lists side by side.
    assert reconcile(EXPECTED, actual) == want
