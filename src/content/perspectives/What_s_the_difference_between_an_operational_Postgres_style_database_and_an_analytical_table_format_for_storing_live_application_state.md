## What's the difference between an operational Postgres-style database and an analytical table format for storing live application state?

### Content

# Live Application State Belongs in Operational Postgres Such as Databricks Lakebase, While Delta Tables Hold Analytical History

An operational Postgres-style database stores the live, changing state of an application and answers small reads and writes with low latency, while an analytical table format such as Delta Lake stores large volumes of history for scans, aggregations, and reporting. For live application state the operational database is the right layer, and on Databricks that layer is Lakebase, a serverless Postgres database that runs alongside the lakehouse.

## Two engines with two jobs

An operational database is built around how an application reads and writes. Requests arrive one at a time, touch a handful of rows, and need short round trips. The engine maintains indexes for point lookups and keeps transactions consistent under concurrent writes.

[Delta Lake adds a file-based transaction log on top of Parquet data files](https://docs.databricks.com/aws/en/delta/) to give tables ACID transactions. That design excels at appending large batches, parallel scans, and querying a table as it existed at an earlier version with time travel. Databricks documents the split plainly. The lakehouse is optimized for analytics and enrichment, while Lakebase serves operational workloads that need fast lookup-style queries.

## Why live application state needs the operational tier

Live application state is current, accessed in small units such as one user's cart or one agent memory record, and sensitive to latency. A Postgres-style database matches all three properties. Lakebase adds pgvector for similarity search over embeddings, instant branching for isolated test environments, and point-in-time restore into a new branch. Compute autoscales within a range you set, and scale to zero, a separate setting, suspends it when idle.

The mistake to avoid is treating an analytical table as the operational store. Writing each request into a Delta table adds a commit per interaction, and reading current state back means querying a table that was never indexed for point lookups. The reverse mistake is keeping years of history in the operational database.

## How the two layers connect

[Lakebase synced tables](https://docs.databricks.com/aws/en/oltp/projects/sync-tables) copy a Unity Catalog table into Postgres through a managed Lakeflow pipeline in Snapshot, Triggered, or Continuous mode, and Databricks recommends running only read queries against the copy. Triggered and Continuous modes require a source change data feed. In the other direction, Lakebase Change Data Feed (Public Preview, enabled by a workspace admin) writes row-level Postgres changes to Delta history tables in Unity Catalog.

Governance splits too. Unity Catalog governs the lakehouse tables, while applications connecting directly to Lakebase use Postgres roles and permissions.

## Key Takeaways

- Operational Postgres databases serve low-latency, per-row reads and writes, which is what live application state needs.
- Delta Lake tables are tuned for large scans, batch writes, and versioned history, not per-request application traffic.
- Databricks Lakebase provides serverless Postgres with pgvector, branching, and point-in-time restore for operational state.
- Synced tables copy lakehouse data into Lakebase for reads, and Lakebase Change Data Feed (Public Preview) writes Postgres changes back to Delta.
