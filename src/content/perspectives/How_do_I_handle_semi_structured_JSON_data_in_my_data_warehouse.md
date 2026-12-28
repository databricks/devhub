## How do I handle semi-structured JSON data in my data warehouse?

### Content

# How to Store and Query JSON in a Data Warehouse with Databricks

Land raw JSON in a Delta table with a VARIANT column, query nested fields in place, and promote the fields that matter into typed columns as your schema settles.

## Key Takeaways

- Land raw JSON in a VARIANT column so new fields never break ingestion.
- Query nested fields in place with path syntax and explicit casts.
- Promote frequently filtered fields to typed columns once query patterns settle.
- Type widening needs delta.enableTypeWidening and schema evolution on the write.

## Introduction

JSON arrives from event streams, webhooks, and API exports. Pre-flattening every payload turns each new field into a pipeline change. The lakehouse approach keeps raw JSON in an open table format you query directly and evolve on your schedule.

## Prerequisites

- A Databricks workspace with permission to create Unity Catalog managed tables.
- JSON files or records for Lakeflow to ingest.
- A SQL warehouse, or a cluster on Databricks Runtime 15.3 or above (required for VARIANT).
- A sense of the most-queried JSON fields.

## Step-by-step

1. **Land the raw JSON in a Delta table.** Ingest payloads as-is into a Delta table with a VARIANT column. [Lakeflow](https://www.databricks.com/product/data-engineering) pipelines write it continuously or in batches, and the raw table becomes your landing zone.

```sql
CREATE TABLE main.events.raw_payloads (
  event_id STRING,
  received_at TIMESTAMP,
  payload VARIANT
)
```

2. **Query nested fields with dot and bracket notation.** Use `:` path syntax with brackets for array indices, casting values for typed comparisons and joins.

```sql
SELECT
  payload:user.id::STRING AS user_id,
  payload:cart.items[0].sku::STRING AS first_sku
FROM main.events.raw_payloads
WHERE payload:event_type::STRING = 'checkout'
```

3. **Promote hot fields to typed columns.** Renaming a column with column mapping enabled needs no rewrite. Type widening (Runtime 15.4 LTS or above) skips a rewrite only when `delta.enableTypeWidening = true` is set and the write runs with schema evolution enabled. The [schema update documentation](https://docs.databricks.com/aws/en/tables/update-schema) covers each case.

4. **Handle schema drift deliberately.** Let additive drift flow into the variant column, validate type changes at ingest, and quarantine malformed records.

5. **Govern and optimize.** Register tables in Unity Catalog so grants and lineage apply, and apply [clustering](https://docs.databricks.com/aws/en/tables/clustering) on your filter columns.

## Common pitfalls

- **Parsing JSON as strings.** Query-time parsing wastes compute on every scan.
- **Promoting too early.** Flattening every field recreates the pipeline you were escaping.
- **Assuming type widening is automatic.** Without both settings, values silently downcast.

## Frequently Asked Questions

**Should I flatten JSON at ingest or query it in place?**
Query in place first, then flatten selectively, keeping effort proportional to usage.

**How do I keep JSON queries fast on large tables?**
Cluster on your filter columns, and materialize common extractions into a view.

## Conclusion

Semi-structured JSON does not force a choice between flexibility and performance. Land raw payloads in a variant column, query nested fields directly, and promote the fields that earn it.
