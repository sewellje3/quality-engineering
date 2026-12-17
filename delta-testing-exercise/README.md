# Billing release gate (Databricks + Go and Python)

A Go program that checks whether a law firm's billing tables in Databricks are safe to release. It sits on top of a Delta testing exercise: a bronze -> silver -> gold pipeline with four deliberate bugs. All data is made up.

A matching grand total is not a release test. After the first delivery, the buggy and correct totals are both 5,200, because three errors cancel each other out.

## How it works

| Planted bug | Effect | Gate check that catches it |
| --- | --- | --- |
| No de-duplication | A stale invoice copy is billed | Duplicates, totals |
| Voided invoices counted | A matter is over-billed | Totals |
| Inner join on matters | Unknown matters' money disappears | Totals |
| Load only inserts | Later corrections and voids are ignored | Totals |

The gate also fails if an invoice ID in bronze never reached silver. Exit code 0 means pass, 1 means a check failed, 2 means the gate could not run.

## Files

| File | Job |
| --- | --- |
| `01_exercise.sql` | Sets up the data and the buggy pipeline |
| `02_solutions.sql` | Fixes the pipeline |
| `gate/check.go` | Compares expected and actual totals, in cents |
| `gate/check_test.go` | Six table-driven test cases; no Databricks needed |
| `gate/cmd/gate/main.go` | Queries Databricks and sets the exit code |
| `gate_py/reconcile.py` | The same comparison in Python, in cents |
| `gate_py/test_reconcile.py` | The same six cases with `pytest.mark.parametrize` |
| `gate_py/run_gate.py` | The same Databricks checks and exit codes in Python |
| `TEST_FLOW.md` | How the test files flow, and what they do and do not check |

The Python gate is a line-for-line twin of the Go one. Go suits a standalone binary; Python can also run inside Databricks notebooks and jobs.

## Run it

Tests only, from `gate/`:

```powershell
go test -v .
```

Python tests, from `gate_py/`:

```powershell
pip install -r requirements.txt
pytest -v
```

Against Databricks (Go version):

1. Import both SQL files as notebooks. Run the setup, pipeline and second delivery cells in `01_exercise`. Setup drops and recreates the `delta_testing_practice` schema.
2. Set `DATABRICKS_HOST`, `DATABRICKS_HTTP_PATH` and `DATABRICKS_TOKEN` as environment variables.
3. From `gate/`, run `go build -o gate.exe ./cmd/gate`, then `.\gate.exe`. It should fail against the buggy tables.
4. Run the fix cells in `02_solutions` and run the gate again. It should print `PASS`.

## Limits

- Expected totals are written into `main.go` and match the state after the second delivery only.
- The gate does not test that rerunning a load changes nothing.
- The lost-invoice check compares invoice IDs, not their values.
- Money formatting assumes no negative amounts, so credit notes would need work.
- Nothing runs the gate in CI.
