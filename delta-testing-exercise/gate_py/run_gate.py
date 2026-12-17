"""Run the release checks against a Databricks SQL warehouse.

Exit code 0 means pass, 1 means a check failed, 2 means the gate could not run.
"""

import os
import sys

from databricks import sql

from reconcile import reconcile

SCHEMA = "delta_testing_practice"

# Typed by hand from the business rules, after the second delivery.
# Never generate it from the pipeline's own SQL.
EXPECTED = {"M1": 175000, "M2": 150000, "UNMAPPED": 100000}

# Each query returns the offending invoice IDs, so no rows means pass.
ROW_CHECKS = {
    "duplicate invoice": (
        f"SELECT invoice_id FROM {SCHEMA}.silver_invoices "
        "GROUP BY invoice_id HAVING COUNT(*) > 1"
    ),
    "invoice lost before silver": (
        f"SELECT invoice_id FROM {SCHEMA}.bronze_invoices "
        f"EXCEPT SELECT invoice_id FROM {SCHEMA}.silver_invoices"
    ),
}

GOLD_QUERY = (
    "SELECT matter_id, CAST(SUM(billed) * 100 AS BIGINT) "
    f"FROM {SCHEMA}.gold_matter_billing GROUP BY matter_id"
)


def run() -> list[str]:
    with sql.connect(
        server_hostname=os.environ["DATABRICKS_HOST"],
        http_path=os.environ["DATABRICKS_HTTP_PATH"],
        access_token=os.environ["DATABRICKS_TOKEN"],
    ) as connection:
        with connection.cursor() as cursor:
            cursor.execute(GOLD_QUERY)
            actual = {matter_id: int(cents) for matter_id, cents in cursor.fetchall()}
            failures = reconcile(EXPECTED, actual)

            for name, query in ROW_CHECKS.items():
                cursor.execute(query)
                failures += [f"{name}: {row[0]}" for row in cursor.fetchall()]
    return failures


def main() -> int:
    try:
        failures = run()
    except Exception as error:  # the gate could not run, which is not a failed check
        print(f"gate could not run: {error!r}", file=sys.stderr)
        return 2

    for failure in failures:
        print("FAIL", failure)
    if failures:
        return 1
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
