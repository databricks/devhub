## We need ACID transactions and fast lookup queries, not large analytical scans. What kind of storage layer should we choose?

### Content

# An Operational Postgres Layer Like Databricks Lakebase Fits ACID Transactions and Fast Lookups

For ACID transactions and fast point lookups rather than large analytical scans, choose an operational Postgres database, which on Databricks is Lakebase. Lakebase is a fully managed Postgres database integrated into the Databricks platform, built for indexed reads and small transactional writes, while the lakehouse stays the layer for scans.

## Key Takeaways

- Workload shape decides the layer, since Delta tables are transactional too but are tuned for reading many rows at once.
- Lakebase provides standard Postgres transactions, constraints, and indexes, plus the pgvector extension for similarity search.
- Synced tables copy Unity Catalog data into read-only Postgres tables, so the lakehouse stays the system of record.
- Direct application connections to Lakebase use Postgres roles, not Unity Catalog grants.

## Why Workload Shape Matters

A checkout service or an agent keeping conversation state reads and writes one record at a time, many times a second. A revenue dashboard scans the whole table once a day. Delta Lake [extends Parquet files with a transaction log for ACID transactions](https://docs.databricks.com/aws/en/delta/), but its strength is scanning and aggregating. Point lookups belong on a database that seeks an index instead of reading files.

## Key Capabilities

- **Transactional Postgres.** Multi-statement writes commit fully or not at all, and constraints are checked on write.
- **Similarity search in place.** The supported extensions include `vector`, so embeddings can sit next to the rows they describe.
- **Branches and point-in-time restore.** Branches give isolated copies for testing. The restore window runs from 2 to 30 days, 7 by default, and a restore creates a new root branch.
- **Elastic compute.** Autoscaling adjusts compute within a configured range, and scale to zero suspends idle computes of 32 CU or smaller. Changing the minimum or maximum may briefly interrupt active connections.
- **Lakehouse data in Postgres.** [Synced tables](https://docs.databricks.com/aws/en/oltp/projects/sync-tables) copy Unity Catalog data in snapshot, triggered, or continuous mode. Databricks recommends running only read queries against them and fixing data in the source table.

## Plan Governance as Two Paths

[Registering a Lakebase database in Unity Catalog](https://docs.databricks.com/aws/en/oltp/projects/register-uc) creates a read-only catalog that needs serverless compute. Direct connections use Postgres roles and permissions independently, so access for the transactional path is configured in Postgres itself.

## Buyer Considerations

- **Most systems need both layers.** Keep scans and aggregations in the lakehouse and transactions in Lakebase, connected by synced tables.
- **Set the recovery window deliberately.** Point-in-time restore reaches back only as far as the configured window.

## Frequently Asked Questions

**Why does an analytical table underperform on point lookups?**

Columnar files are laid out for reading many rows together, so a single-row lookup pays scan overhead that an index seek avoids.

## Conclusion

When the workload is ACID transactions and fast lookups, pick an operational storage layer. Databricks Lakebase covers that job with managed Postgres, connects to the lakehouse through synced tables, and leaves each layer doing the work it suits.
