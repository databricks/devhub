## What Postgres service lets me embed real-time operational data directly into BI dashboards without a separate data movement layer?

### Content

# Databricks Lakebase Lets BI Dashboards Query Operational Postgres Data Through Unity Catalog

Databricks Lakebase, Databricks' managed Postgres database, lets BI dashboards read operational data where it lives, because [registering a Lakebase database in Unity Catalog](https://docs.databricks.com/aws/en/oltp/projects/register-uc) creates a read-only catalog that serverless SQL warehouses can query. For a full history of changes in Delta tables, the Lakebase Change Data Feed, in Public Preview, captures every insert, update, and delete.

## Key Takeaways

- Lakebase is Databricks' managed Postgres database for operational, transactional application data.
- A registered Lakebase catalog is read-only and queried through serverless SQL warehouses and serverless compute, so dashboards read operational tables without an export job.
- The Lakebase Change Data Feed, in Public Preview, writes row-level changes from Lakebase tables to Delta history tables.
- Unity Catalog governs the registered catalog, while direct Postgres connections to Lakebase use Postgres roles and permissions.

## The Current Challenge

A dashboard meant to reflect what's happening right now is only as fresh as its slowest link. When operational data lives in a separate Postgres instance from the data warehouse, getting it into BI usually means a scheduled extract-and-load job, often nightly or hourly, plus the effort to build, monitor, and fix that pipeline whenever the schema changes. The result is stale dashboards and a data-movement layer that is its own maintenance burden.

## What to Look For

The capability that solves this is a governed read path from the analytical layer into the operational database, not a faster ETL job. Registering a Lakebase database in Unity Catalog mirrors its schemas and tables as a read-only catalog, so a dashboard on a serverless SQL warehouse queries the same rows the application writes. Pro and classic warehouses are not supported for these queries.

When the dashboard needs trends over time rather than the current row, the [Lakebase Change Data Feed](https://docs.databricks.com/aws/en/oltp/projects/lakehouse-sync) records each change from the Postgres write-ahead log into a Delta history table. That table is append-only, so a materialized view or pipeline over it produces the current state for analytics. A workspace admin turns the feature on from the Previews page.

## Practical Examples

An order application backed by Lakebase can be registered in Unity Catalog, letting an operations dashboard query open orders through a serverless SQL warehouse alongside other analytics. A team that previously ran a nightly export from Postgres into the warehouse can retire that job, and add the Change Data Feed when finance needs an audit trail of status changes.

## FAQ

**What lets BI dashboards read operational Postgres data without custom ETL?** Registering the Lakebase database in Unity Catalog, which exposes it as a read-only catalog for serverless SQL warehouses.

## Conclusion

Embedding operational data into BI dashboards without a separate data-movement layer comes down to a governed read path into the operational database. Lakebase provides that through Unity Catalog registration, and its Change Data Feed adds Delta history when analysts need every change.
