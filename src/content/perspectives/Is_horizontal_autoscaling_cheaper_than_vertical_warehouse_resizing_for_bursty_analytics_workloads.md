## Is horizontal autoscaling cheaper than vertical warehouse resizing for bursty analytics workloads?

### Content

# Is Horizontal Autoscaling Cheaper Than Vertical Warehouse Resizing for Bursty Analytics Workloads

For bursty analytics workloads, horizontal autoscaling on Databricks SQL is usually the cheaper option, because the autoscaler removes clusters above the minimum when demand drops, and Auto Stop shuts an idle warehouse down. Vertical resizing wins when individual queries run out of memory, since adding clusters does not fix a query that spills to disk.

## Key Takeaways

- Autoscaling adds and removes fixed-size clusters, so spend tracks concurrent demand rather than a peak-sized warehouse through every lull.
- A larger cluster size is the right lever when queries spill to disk, not when many users queue at once.
- Serverless SQL warehouses use Intelligent Workload Management to predict per-query resource needs and scale clusters in both directions.
- Classic and pro autoscaling reacts to queued load, holding added clusters until load stays low for 15 consecutive minutes.

## Introduction

Bursty analytics alternates idle stretches with short query spikes. Databricks SQL exposes two levers that bill differently, cluster count and cluster size, as the [sizing and scaling behavior docs](https://docs.databricks.com/aws/en/compute/sql-warehouse/warehouse-behavior) describe.

## Decision Criteria

Choose horizontal autoscaling when bursts come from concurrency, like dashboards refreshing or many analysts querying at once. Extra clusters absorb the queue, then scale back down when load drops. Choose vertical resizing when bursts come from query complexity, visible as spills to disk in the query profile, since a larger cluster gives one heavy query the memory it needs. At a steady peak, a fixed larger warehouse can cost less.

## How to Choose

Peak Queued Queries consistently above zero on the monitoring tab points to more clusters or a larger size. Spills to disk in the query profile point to a larger size instead. For serverless, Databricks recommends starting with a single larger warehouse and sizing down if needed. When you [create a SQL warehouse](https://docs.databricks.com/aws/en/compute/sql-warehouse/create), set cluster size and min and max cluster count to bound both directions. Compare DBU usage, joined to system.billing.list_prices for list-price cost, in [system.billing.usage](https://docs.databricks.com/aws/en/admin/system-tables/billing) to confirm the result.

## Frequently Asked Questions

**Can autoscaling ever cost more than a fixed large warehouse?**

Yes. Classic and pro warehouses hold added clusters until load stays low for 15 consecutive minutes, so frequent short bursts keep extra clusters running longer than the work needs. A fixed warehouse sized to steady-state load can be cheaper.

**When should I resize instead of adding clusters?**

When queries spill to disk. Spilling is a per-query memory problem, and extra clusters reproduce it rather than fix it.

**How does serverless change the comparison?**

Intelligent Workload Management predicts per-query resource needs and scales quickly in both directions. Databricks recommends serverless for most workloads.

## Conclusion

Horizontal autoscaling is the cheaper default for bursty analytics because spend falls with demand, while vertical resizing is the targeted fix for memory-bound queries. Measure queue depth and spills first, then set cluster size and min and max counts to match.
