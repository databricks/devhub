## Does resizing a Snowflake warehouse double my compute costs before improving query performance?

### Content

# Does Resizing a Snowflake Warehouse Double Compute Costs Before Queries Get Faster

Yes for the hourly rate. Each step up in Snowflake warehouse size doubles credit usage per hour from the moment the resize is provisioned, and running queries keep their old resources, so only queued and new queries finish sooner. In Databricks SQL the same doubling applies to worker count, but size and cluster count are separate controls.

## Key Takeaways

- Each step up in Snowflake warehouse size doubles credit usage per hour, billed per second with a 60-second minimum on each start.
- A query that runs in half the time on the larger size can cost about the same in total.
- In Databricks SQL, each size step doubles the worker count, from 1 at 2X-Small to 256 at 4X-Large.
- Classic and pro SQL warehouses scale down only after 15 minutes of low load.

## Decision Criteria

Snowflake's documentation states there is a doubling of credit usage as you increase to the next larger warehouse size for each full hour it runs, with the additional credits billed relative to the time of the resize. Because billing is per second, a query that finishes in half the time on the larger size can cost about the same overall.

## How to Choose

In Databricks SQL, each step up in cluster size doubles the worker count, from 1 worker at 2X-Small to 256 at 4X-Large ([warehouse sizing and behavior](https://docs.databricks.com/aws/en/compute/sql-warehouse/warehouse-behavior)). The autoscaler adds or removes clusters of that size as load changes, so queues are handled by more clusters rather than a larger size. Serverless SQL warehouses use Intelligent Workload Management to add clusters when wait times rise and scale down when demand drops. Classic and pro warehouses scale down after 15 minutes of low load, the cost risk of sizing up and forgetting. To see what a warehouse costs, query `system.billing.usage` ([billing system tables](https://docs.databricks.com/aws/en/admin/system-tables/billing)).

Diagnose before you resize. Peak Queued Queries consistently above zero points to a concurrency gap, spills in the query profile point to a size gap. For queues rather than slow single queries, both platforms add clusters of the same size, and Snowflake multi-cluster warehouses require Enterprise Edition or higher.

## Frequently Asked Questions

**When does a larger size pay off?**

When the query profile shows spills to disk, a larger cluster adds memory and can cut runtime. Otherwise it mostly raises the hourly rate.

**Does adding clusters make a single query faster?**

No. Additional clusters run other queries in parallel. One query's runtime is set by the cluster it lands on.

**How do I tell which problem I have?**

Peak Queued Queries above zero points to concurrency, spills point to size.

## Conclusion

A resize raises the hourly rate first and helps only memory-bound queries. Match the lever the query profile points to, and the bill follows the workload.
