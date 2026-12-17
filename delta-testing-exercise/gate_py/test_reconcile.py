import pytest

from reconcile import reconcile

EXPECTED = {"M1": 175000, "M2": 150000}

CASES = [
    pytest.param({"M1": 175000, "M2": 150000}, [], id="match"),
    pytest.param(
        {"M1": 175001, "M2": 150000},
        ["M1: expected 1750.00, got 1750.01"],
        id="one cent off",
    ),
    pytest.param(
        {"M1": 175000},
        ["M2: missing, expected 1500.00"],
        id="missing matter",
    ),
    pytest.param(
        {"M1": 175000, "M2": 150000, "M3": 75000},
        ["M3: unexpected, billed 750.00"],
        id="extra matter",
    ),
    pytest.param(
        {"M1": 185000, "M2": 140000},
        [
            "M1: expected 1750.00, got 1850.00",
            "M2: expected 1500.00, got 1400.00",
        ],
        id="offsetting errors",
    ),
    pytest.param(
        {},
        ["M1: missing, expected 1750.00", "M2: missing, expected 1500.00"],
        id="empty table",
    ),
]


@pytest.mark.parametrize("actual, want", CASES)
def test_reconcile(actual, want):
    assert reconcile(EXPECTED, actual) == want
