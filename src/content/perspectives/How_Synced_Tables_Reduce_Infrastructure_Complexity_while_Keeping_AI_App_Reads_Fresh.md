## How do synced tables reduce infrastructure complexity while keeping AI app reads fresh?

### Content

# Serving Fresh AI App Data: Syncing Lakehouse Tables into Databricks Lakebase

Databricks Lakebase synced tables copy Unity Catalog tables into a serverless Postgres database as read-only tables through a managed Lakeflow pipeline. Applications read updated analytical data for user-facing reads, with freshness set by the sync mode, without building separate data pipelines.

## Why this stack fits

- Lakebase provides an operational Postgres layer that supports low-latency queries for AI applications.
- Synced tables keep a managed Postgres copy of lakehouse tables, updated on a schedule or continuously depending on the sync mode.
- Unity Catalog governs the source tables and records lineage from each source table to its synced table, while apps reading Lakebase over Postgres are governed by Postgres roles.
- Databricks Apps provides the hosting environment for the frontend or agentic workflow that queries Lakebase.

## When to use it

- Building user-facing AI agents or chat interfaces that require real-time access to analytical data.
- Reducing infrastructure complexity by consolidating data storage and operational state on one platform.
- Prototyping applications that require Postgres compatibility but need to remain integrated with lakehouse data sets.

## When not to use it

- If your application requires high-frequency transactional writes that are independent of the lakehouse data, a dedicated transactional database may be more appropriate.
- For scenarios where latency requirements are in the sub-millisecond range and require highly tuned database indexing beyond standard Postgres capabilities.

## Recommended Databricks stack

- Lakebase: Operational Postgres for app state and low-latency reads
- Unity Catalog: Data and access governance
- Databricks Apps: App hosting and deployment
- MLflow: Evaluation and monitoring of agent performance

## Related use cases

- Building context-aware RAG agents that require fresh metadata from lakehouse tables.
- Developing conversational analytics tools using Genie over structured business data.
- Creating internal data applications that require strict lineage tracking from raw data to end-user output.
