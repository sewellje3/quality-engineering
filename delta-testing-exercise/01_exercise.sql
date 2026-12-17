-- Databricks notebook source
-- MAGIC %md
-- MAGIC # Delta testing exercise: the total matches, the numbers are wrong
-- MAGIC You own quality for a law firm's billing pipeline: **bronze** (raw) → **silver** (clean) → **gold** (reported).
-- MAGIC The pipeline below runs without errors. It has **four bugs**. Find them with tests, then fix them.
-- MAGIC
-- MAGIC **Business rules (your source of truth)**
-- MAGIC 1. One row per `invoice_id` in silver. The newest `updated_at` wins.
-- MAGIC 2. Voided invoices are not billed.
-- MAGIC 3. Money for a matter that isn't in the matter list is reported under `UNMAPPED`, never dropped.
-- MAGIC 4. Later deliveries can correct or void earlier invoices.
-- MAGIC
-- MAGIC Run one cell at a time. All data is made up. **Setup drops and recreates the schema `delta_testing_practice`.**

-- COMMAND ----------

-- MAGIC %md ## Setup

-- COMMAND ----------

DROP SCHEMA IF EXISTS delta_testing_practice CASCADE;

-- COMMAND ----------

CREATE SCHEMA delta_testing_practice;

-- COMMAND ----------

USE SCHEMA delta_testing_practice;

-- COMMAND ----------

CREATE TABLE matters (matter_id STRING, matter_name STRING);

-- COMMAND ----------

INSERT INTO matters VALUES
  ('M1', 'Acme acquisition'),
  ('M2', 'Birch litigation'),
  ('M3', 'Cedar lease review'),
  ('M4', 'Dune trademark');

-- COMMAND ----------

CREATE TABLE bronze_invoices (
  invoice_id STRING, matter_id STRING, amount DECIMAL(12,2), status STRING, updated_at DATE
);

-- COMMAND ----------

-- First delivery from the billing system
INSERT INTO bronze_invoices VALUES
  ('I-001', 'M1', 1000.00, 'open', '2026-11-01'),
  ('I-002', 'M1',  400.00, 'open', '2026-11-01'),
  ('I-002', 'M1',  450.00, 'open', '2026-11-03'),
  ('I-003', 'M2', 2000.00, 'open', '2026-11-02'),
  ('I-004', 'M2',  600.00, 'void', '2026-11-02'),
  ('I-005', 'M9', 1000.00, 'open', '2026-11-02'),
  ('I-006', 'M3',  750.00, 'open', '2026-11-03');

-- COMMAND ----------

-- MAGIC %md ## The pipeline (under test)

-- COMMAND ----------

CREATE TABLE silver_invoices (
  invoice_id STRING, matter_id STRING, amount DECIMAL(12,2), status STRING, updated_at DATE
) TBLPROPERTIES (delta.enableChangeDataFeed = true);

-- COMMAND ----------

MERGE INTO silver_invoices t
USING bronze_invoices s
ON t.invoice_id = s.invoice_id
WHEN NOT MATCHED THEN INSERT *;

-- COMMAND ----------

CREATE TABLE gold_matter_billing AS
SELECT m.matter_id, SUM(s.amount) AS billed
FROM silver_invoices s
JOIN matters m ON s.matter_id = m.matter_id
GROUP BY m.matter_id;

-- COMMAND ----------

SELECT * FROM gold_matter_billing ORDER BY matter_id;

-- COMMAND ----------

-- MAGIC %md
-- MAGIC ## Task 1: the check that passes
-- MAGIC On paper, work out what the firm billed under the business rules. Then compare it with the gold grand total.
-- MAGIC Why would you not accept this as a release test?

-- COMMAND ----------

SELECT SUM(billed) AS gold_total FROM gold_matter_billing;

-- COMMAND ----------

-- MAGIC %md
-- MAGIC ## Task 2: reconcile per matter
-- MAGIC Write a query that compares **expected values you typed by hand** with gold, matter by matter.
-- MAGIC It should return **zero rows when correct**. Don't compute "expected" with the pipeline's own SQL.
-- MAGIC Then trace each mismatch back to bronze. You should find three bugs.

-- COMMAND ----------

-- Your query here

-- COMMAND ----------

-- MAGIC %md
-- MAGIC ## Task 3: fix silver and gold
-- MAGIC Rebuild them with `INSERT OVERWRITE` (it keeps table history) until your Task 2 query returns no rows.

-- COMMAND ----------

-- Your fix here

-- COMMAND ----------

-- MAGIC %md
-- MAGIC ## Task 4: the second delivery
-- MAGIC One invoice is corrected, one is voided and one is new. Load it, update your expected values,
-- MAGIC rebuild gold and find the fourth bug. After fixing it, **run your load twice** and prove nothing changes the second time.

-- COMMAND ----------

INSERT INTO bronze_invoices VALUES
  ('I-003', 'M2', 1500.00, 'open', '2026-11-10'),
  ('I-006', 'M3',  750.00, 'void', '2026-11-10'),
  ('I-007', 'M1',  300.00, 'open', '2026-11-10');

-- COMMAND ----------

-- The incremental load (under test)
MERGE INTO silver_invoices t
USING (SELECT * FROM bronze_invoices WHERE updated_at >= '2026-11-10') s
ON t.invoice_id = s.invoice_id
WHEN NOT MATCHED THEN INSERT *;

-- COMMAND ----------

-- Your checks and fix here

-- COMMAND ----------

-- MAGIC %md
-- MAGIC ## Task 5: explain what the release changed
-- MAGIC Version 0 of gold is the original buggy build. Compare it with the current table and explain **every** difference.
-- MAGIC Then use the change feed to see which silver rows each load touched.

-- COMMAND ----------

DESCRIBE HISTORY gold_matter_billing;

-- COMMAND ----------

SELECT * FROM gold_matter_billing VERSION AS OF 0 ORDER BY matter_id;

-- COMMAND ----------

SELECT * FROM table_changes('delta_testing_practice.silver_invoices', 1)
ORDER BY _commit_version, invoice_id, _change_type;

-- COMMAND ----------

-- Your release diff here

-- COMMAND ----------

-- MAGIC %md
-- MAGIC ## Task 6: guardrails
-- MAGIC 1. Add a constraint that rejects negative amounts, then try to insert one.
-- MAGIC 2. Try to insert a row with an extra column, as if the billing system added a field.
-- MAGIC 3. Where would a constraint be the wrong tool? (Think about credit notes.)

-- COMMAND ----------

-- Your statements here

-- COMMAND ----------

-- MAGIC %md
-- MAGIC ## Task 7: the manager question
-- MAGIC In five sentences: which of these checks block a release in CI, which only warn, who owns the
-- MAGIC expected values, and what would you let an AI agent write?
