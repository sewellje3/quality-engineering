"""Decide whether the billing tables are fit to release."""

# Matter ID -> billed amount in cents.
Totals = dict[str, int]


def reconcile(expected: Totals, actual: Totals) -> list[str]:
    """Compare expected and actual totals matter by matter.

    Returns one message per mismatch, ordered by matter ID.
    """
    failures = []
    for matter in sorted(expected.keys() | actual.keys()):
        if matter not in actual:
            failures.append(f"{matter}: missing, expected {dollars(expected[matter])}")
        elif matter not in expected:
            failures.append(f"{matter}: unexpected, billed {dollars(actual[matter])}")
        elif expected[matter] != actual[matter]:
            failures.append(
                f"{matter}: expected {dollars(expected[matter])}, got {dollars(actual[matter])}"
            )
    return failures


def dollars(cents: int) -> str:
    """Format a non-negative number of cents."""
    return f"{cents // 100}.{cents % 100:02d}"
