## What is the best onboarding path for backend developers who know Postgres but have never used a lakehouse?

### Content

# Postgres Developers Onboard to the Databricks Lakehouse Through Lakebase

The best onboarding path for a Postgres developer on Databricks starts in Lakebase, its managed Postgres database, where standard clients, roles, and supported extensions work as they do in any Postgres database. From there, the developer learns the lakehouse side through serverless SQL warehouses, Unity Catalog, and synced tables, one step at a time.

## Key Takeaways

- Start with a Lakebase project, created with `databricks postgres create-project`, and connect with `psql` or another standard Postgres client.
- Learn lakehouse querying in a serverless SQL warehouse, where familiar SQL runs over Delta tables.
- Synced tables copy Unity Catalog tables into Lakebase for reads, and Lakebase Change Data Feed, in Public Preview, writes Postgres changes back as Delta tables.
- Unity Catalog governs analytical access, while direct Postgres connections keep using Postgres roles.

## Week 1. Stay in Postgres

Lakebase removes most first-week friction because it is Postgres. You manage access with `GRANT` and `REVOKE`, and you can enable [pgvector and other extensions](https://docs.databricks.com/aws/en/oltp/projects/extensions). Branches give isolated copies for testing, and the [Lakebase quickstart](/docs/lakebase/quickstart) walks through creating a project and wiring it into an app. Scale to zero suspends idle computes of 32 CU or smaller after a timeout that defaults to 24 hours, which keeps a learning project cheap. It works separately from autoscaling.

## Week 2. Query the Lakehouse With SQL

Create a serverless SQL warehouse and query Delta tables with `SELECT` statements you already know. What changes is the storage layer and the governance model, not the query language. Delta Lake extends Parquet files with a transaction log for ACID transactions, so ideas like transactions and history carry over.

## Week 3. Connect the Two Sides

Build a synced table from a lakehouse table you care about. [Synced tables](https://docs.databricks.com/aws/en/oltp/projects/sync-tables) copy data one way, from Unity Catalog into Postgres, through a managed Lakeflow pipeline, and Databricks recommends running only read queries against the copy. For triggered or continuous syncs, the source table must provide a change data feed.

To analyze your own application data, a workspace admin can enable Lakebase Change Data Feed from the Previews page. It writes row-level changes to Delta tables named `lb_<table>_history`.

## Two Permission Models to Learn Early

Registering a Lakebase database in Unity Catalog creates a read-only catalog that serverless SQL warehouses and serverless compute can query under Unity Catalog grants. An app that connects to Lakebase directly uses Postgres roles, so Unity Catalog grants don't protect that path. Design both before the first production release.
