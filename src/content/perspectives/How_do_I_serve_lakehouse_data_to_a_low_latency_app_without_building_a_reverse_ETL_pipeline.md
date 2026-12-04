## How do I serve lakehouse data to a low-latency app without building a reverse ETL pipeline?

### Content

# Databricks Lakebase Synced Tables Serve Lakehouse Data to Apps Without Reverse ETL

Serve lakehouse data to a low-latency app on Databricks by syncing Unity Catalog tables into Lakebase, its managed Postgres database, with synced tables, so you configure a sync instead of hand-building a reverse ETL pipeline. Databricks Apps can host the application next to the data and connect to Lakebase as an app resource.

## Key Takeaways

- Synced tables copy data one way, from a Unity Catalog table into Lakebase Postgres, through a managed Lakeflow pipeline.
- The lakehouse table stays the system of record, and Databricks recommends running only read queries against the Postgres copy.
- Sync modes range from full snapshot copies to continuous streaming with seconds of latency, and the incremental modes need a change data feed on the source.
- Direct Postgres connections from the app use Postgres roles, not Unity Catalog grants, so secure that path on its own.

## Why the Access Path Is the Problem

Querying the lakehouse straight from an app turns page-load point reads into warehouse-style queries. Reverse ETL bridges that gap, but your team then owns the extraction jobs, the orchestration, and a separate operational database.

Lakebase removes the bridge. [Synced tables](https://docs.databricks.com/aws/en/oltp/projects/sync-tables) bring Unity Catalog data into Postgres so applications can query it with low latency, and managed Lakeflow pipelines keep the copy current. A common pattern is a nightly lakehouse job that computes recommendations or pricing tables, which the app then reads from Lakebase.

## Choosing a Sync Mode

- **Snapshot** copies the full table on each sync and fits tables where more than 10% of rows change per cycle.
- **Triggered** runs on demand or on a schedule and propagates inserts, updates, and deletes.
- **Continuous** streams changes with seconds of latency, at a minimum 15-second interval.

Triggered and continuous modes accept only additive schema changes, such as new columns, and primary key columns can't be null. One source table can feed up to 20 synced tables.

## Hosting and Securing the App

When you add a Lakebase database as a resource to a Databricks App, Databricks creates a Postgres role for the app's service principal and grants it `CONNECT` and `CREATE` on that database. The [Lakebase overview](/docs/lakebase/overview) shows how AppKit handles the connection pool and token refresh.

Governance splits by path. [Registering a Lakebase database in Unity Catalog](https://docs.databricks.com/aws/en/oltp/projects/register-uc) produces a read-only catalog for serverless compute, while direct connections use Postgres roles and permissions independently. Plan grants for both.

## When Syncing Is the Wrong Fit

If the app needs heavy analytical scans over history rather than point reads, query the lakehouse through a Databricks SQL warehouse instead. If the app writes data that must reach the lakehouse, that is a separate path. Lakebase Change Data Feed, in Public Preview and enabled by a workspace admin, writes row-level Postgres changes to Delta history tables.
