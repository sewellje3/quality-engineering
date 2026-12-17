# Test flow: Go and Python

There are two kinds of check in this project. They answer different questions, and one passing says nothing about the other.

| | Unit tests | The gate |
| --- | --- | --- |
| Go | `gate/check_test.go` (`go test`) | `gate/cmd/gate/main.go` (`gate.exe`) |
| Python | `gate_py/test_reconcile.py` (`pytest`) | `gate_py/run_gate.py` |
| Question | Does the comparison logic work? | Are the real tables correct? |
| Data | Made-up totals typed into the test | Your Databricks tables |
| Needs Databricks | No | Yes |
| On the uncorrected tables | Pass | Fail with 5 issues, exit code 1 |

## How the pieces connect

```mermaid
flowchart TD
    subgraph unit["Unit tests: no Databricks"]
        T["check_test.go / test_reconcile.py<br/>fake totals typed into the test"] --> R["Reconcile / reconcile()<br/>compares expected and actual"]
        R --> A["Assert: returned messages equal the expected messages"]
    end
    subgraph gate["The gate: real Databricks tables"]
        G["main.go / run_gate.py"] --> Q["SQL: gold totals, duplicates, lost invoices"]
        Q --> R2["Reconcile / reconcile()<br/>the same function"]
        R2 --> X["Print FAIL lines, exit 0, 1 or 2"]
    end
    R -. "same code under test" .- R2
```

The comparison function is the only code both share. The unit tests prove it behaves correctly. The gate uses it on real data.

## Flow of a test file (identical in Go and Python)

1. Define the **expected** totals once, in cents: M1 175000 and M2 150000.
2. Define a table of scenarios. Each has a name, the **actual** totals, and the failure messages that should come back.
3. For each scenario, call the comparison function with the expected and actual totals.
4. Compare the returned messages with the wanted messages, in order.
5. Report a failure under that scenario's name, so one broken case does not hide the others.

| Go | Python |
| --- | --- |
| `Totals{...}` map of cents | `dict` of cents |
| table of structs | list of `pytest.param` |
| `for ... t.Run(name, ...)` | `@pytest.mark.parametrize` |
| `slices.Equal(got, want)` | `assert result == want` |
| `t.Errorf` records and continues | a failed `assert` fails that case only |

## The six scenarios

| Scenario | Actual totals | What it proves |
| --- | --- | --- |
| match | M1 1750.00, M2 1500.00 | No false alarm when everything agrees |
| one cent off | M1 1750.01 | A tiny difference is still caught |
| missing matter | M1 only | Dropped money is reported |
| extra matter | adds M3 750.00 | An unexpected matter is reported |
| offsetting errors | M1 1850.00, M2 1400.00 | Two errors that cancel in the grand total are both reported |
| empty table | nothing | Every expected matter is reported missing |

## What the unit tests do not cover

- **Databricks and SQL.** The gold, duplicate and lost-invoice queries are only exercised by running the gate.
- **Exit codes.** Nothing tests that bad data exits 1 and a broken connection exits 2.
- **The expected totals in the gate.** They are hardcoded for the state after the second delivery and are not checked by any unit test.
- **Negative amounts, zero totals, large amounts.** Credit notes would need new cases and a change to money formatting.
- **The pipeline.** Whether bronze, silver and gold are built correctly is judged only by the gate.

## Verified results

- Both unit test suites pass: six cases each.
- Both gates were run against the uncorrected Databricks tables and printed the same five lines, exit code 1:

```
FAIL M1: expected 1750.00, got 1850.00
FAIL M2: expected 1500.00, got 2600.00
FAIL M3: unexpected, billed 750.00
FAIL UNMAPPED: missing, expected 1000.00
FAIL duplicate invoice: I-002
```

After the fixes in `02_solutions.sql`, the gate should print `PASS` and exit 0. That has not been run yet.
