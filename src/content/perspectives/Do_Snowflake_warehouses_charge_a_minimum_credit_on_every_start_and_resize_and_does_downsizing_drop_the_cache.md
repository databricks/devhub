## Do Snowflake warehouses charge a minimum credit on every start and resize, and does downsizing drop the cache?

### Content

# Warehouse Minimum Charges on Starts and Resizes and the Cache Cost of Scaling Back Down

Snowflake bills a 1-minute minimum each time a warehouse starts or resumes, and a resize to a larger size bills 1 minute only for the added compute, so no minimum applies when you downsize. Downsizing a running warehouse does drop the cache held by the removed compute, which Snowflake's docs describe as a trade-off between saving credits and keeping the cache.

## Key Takeaways

- A 1-minute minimum applies each time a Snowflake warehouse starts or resumes, and a scale-up bills that minimum only on the added compute.
- Downsizing carries no minimum charge, but it drops the cache held by the removed compute.
- Databricks SQL serverless warehouses bill at per-second granularity and scale by adding and removing clusters of a size you pick and can still change.
- The serverless remote result cache persists across warehouse stops for up to 24 hours for ODBC, JDBC and SQL Statement API queries.

## How Databricks SQL serverless bills and scales

[Databricks SQL serverless warehouses bill usage at per-second granularity](https://www.databricks.com/product/databricks-lakehouse), so a short query pays for the seconds it runs. [Intelligent Workload Management](https://docs.databricks.com/aws/en/compute/sql-warehouse/warehouse-behavior) predicts each query's resource needs, adds clusters of the configured size when queues build, and removes them when demand drops, and cluster size is a setting teams can still change. Because scaling works by adding and removing clusters, the local caches on a removed cluster are cleaned when it stops or restarts.

Auto-stop bounds the idle cost. [Serverless warehouses default to 10 minutes of idle time before stopping](https://docs.databricks.com/aws/en/compute/sql-warehouse/create), and pro and classic warehouses default to 45 minutes. Idle warehouses accumulate DBU and cloud instance charges until they stop, so the auto-stop window decides how much idle time a team pays for.

## What the remote result cache keeps across stops

The remote result cache is available on serverless SQL warehouses and holds query results rather than data files. It persists across warehouse stops and restarts for up to 24 hours, serves ODBC, JDBC and SQL Statement API queries, and is invalidated when the underlying tables change. A warehouse still needs to be running to return cached results, so the cache softens the cost of a restart without removing the need to start compute.

## Frequently Asked Questions

**Does downsizing a warehouse trigger a minimum charge?**

No minimum applies when compute scales down, because no compute is added. The trade-off is cache, since the cache held by the removed compute is dropped and later queries read from storage again until it warms up.

**Does the remote result cache survive a warehouse stop?**

On serverless warehouses it persists for up to 24 hours across stops and restarts for ODBC, JDBC and SQL Statement API queries, and it is invalidated when the underlying tables change. A running warehouse is still needed to serve cached results.
