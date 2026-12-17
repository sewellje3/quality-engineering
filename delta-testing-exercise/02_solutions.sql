-- Databricks notebook source
-- MAGIC %md
-- MAGIC # Solutions
-- MAGIC Try the exercise first. These cells expect the exercise's setup, pipeline and second delivery to have run.
-- MAGIC
-- MAGIC ## Task 1
-- MAGIC Gold totals **5200**, and the correct total is also **5200**. The extra stale duplicate (400) and voided
-- MAGIC invoice (600) exactly cancel the dropped unmapped invoice (1000). Three errors, one green check.
-- MAGIC The data was built to do this, but offsetting errors are the reason to reconcile at the grain people act on.

-- COMMAND ----------

USE SCHEMA delta_testing_practice;

-- COMMAND ----------

-- MAGIC %md
-- MAGIC ## Task 2
-- MAGIC After the first delivery:
-- MAGIC
-- MAGIC | Matter | Expected | Buggy gold | Cause |
-- MAGIC |---|---|---|---|
-- MAGIC | M1 | 1450 | 1850 | Bug 1: no de-duplication (`MERGE` into an empty table inserts both I-002 rows) |
-- MAGIC | M2 | 2000 | 2600 | Bug 2: voided invoice counted |
-- MAGIC | M3 | 750 | 750 | correct |
-- MAGIC | UNMAPPED | 1000 | missing | Bug 3: inner join drops unknown matters |
-- MAGIC
-- MAGIC Bug 4 appears with the second delivery: the incremental `MERGE` only inserts, so corrections and voids
-- MAGIC are ignored. After it, expected values are **M1 1750, M2 1500, UNMAPPED 1000**, with no M3 row. Total 4250.

-- COMMAND ----------

-- MAGIC %md ## Tasks 3 and 4: fix silver

-- COMMAND ----------

-- Repair the table once: it already holds duplicates and stale rows
INSERT OVERWRITE silver_invoices
SELECT invoice_id, matter_id, amount, status, updated_at
FROM bronze_invoices
QUALIFY ROW_NUMBER() OVER (PARTITION BY invoice_id ORDER BY updated_at DESC) = 1;

-- COMMAND ----------

-- The corrected incremental load: de-duplicate the source, update only when newer
MERGE INTO silver_invoices t
USING (
  SELECT * FROM bronze_invoices
  WHERE updated_at >= '2026-11-10'
  QUALIFY ROW_NUMBER() OVER (PARTITION BY invoice_id ORDER BY updated_at DESC) = 1
) s
ON t.invoice_id = s.invoice_id
WHEN MATCHED AND s.updated_at > t.updated_at THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;

-- COMMAND ----------

-- MAGIC %md The repair above already applied everything, so `num_affected_rows` should be 0 here and on every rerun. That is your idempotency test.

-- COMMAND ----------

-- MAGIC %md ## Fix gold

-- COMMAND ----------

INSERT OVERWRITE gold_matter_billing
SELECT COALESCE(m.matter_id, 'UNMAPPED') AS matter_id, SUM(s.amount) AS billed
FROM silver_invoices s
LEFT JOIN matters m ON s.matter_id = m.matter_id
WHERE s.status <> 'void'
GROUP BY COALESCE(m.matter_id, 'UNMAPPED');

-- COMMAND ----------

-- MAGIC %md ## The tests (all should return zero rows)

-- COMMAND ----------

-- Per-matter reconciliation against hand-typed expected values
WITH expected(matter_id, billed) AS (
  VALUES ('M1', 1750.00), ('M2', 1500.00), ('UNMAPPED', 1000.00)
)
SELECT matter_id, e.billed AS expected, g.billed AS actual
FROM expected e
FULL OUTER JOIN gold_matter_billing g USING (matter_id)
WHERE NOT (e.billed <=> g.billed);

-- COMMAND ----------

-- One row per invoice
SELECT invoice_id, COUNT(*) AS copies FROM silver_invoices GROUP BY invoice_id HAVING COUNT(*) > 1;

-- COMMAND ----------

-- Every bronze invoice reached silver
SELECT invoice_id FROM bronze_invoices
EXCEPT
SELECT invoice_id FROM silver_invoices;

-- COMMAND ----------

-- MAGIC %md ## Task 5: release diff

-- COMMAND ----------

SELECT matter_id, prev.billed AS before, cur.billed AS after
FROM (SELECT * FROM gold_matter_billing VERSION AS OF 0) AS prev
FULL OUTER JOIN gold_matter_billing AS cur USING (matter_id)
WHERE NOT (prev.billed <=> cur.billed);

-- COMMAND ----------

-- MAGIC %md
-- MAGIC M1 1850 → 1750 (stale duplicate removed, new invoice added). M2 2600 → 1500 (void removed, correction applied).
-- MAGIC M3 750 → none (voided). UNMAPPED none → 1000 (no longer dropped).
-- MAGIC
-- MAGIC ## Task 6: guardrails

-- COMMAND ----------

ALTER TABLE silver_invoices ADD CONSTRAINT amount_not_negative CHECK (amount >= 0);

-- COMMAND ----------

-- Expected to FAIL (constraint violation)
INSERT INTO silver_invoices VALUES ('I-999', 'M1', -5.00, 'open', '2026-11-11');

-- COMMAND ----------

-- Expected to FAIL (schema mismatch)
INSERT INTO silver_invoices VALUES ('I-998', 'M1', 5.00, 'open', '2026-11-11', 'USD');

-- COMMAND ----------

-- MAGIC %md
-- MAGIC A constraint stops the whole write. That suits "must never happen" rules. If credit notes are legitimately
-- MAGIC negative, the rule is wrong; and if one bad row shouldn't block a firm's nightly load, quarantine or warn instead.
-- MAGIC
-- MAGIC ## Task 7: one reasonable answer
-- MAGIC Block on per-matter reconciliation, uniqueness, completeness and idempotency. Warn on unmapped money, with a
-- MAGIC threshold and a named owner. Business or finance owners approve expected values. Agents draft test data,
-- MAGIC queries and failure triage. A person reviews them, and an agent never updates an expected value to make a test pass.
