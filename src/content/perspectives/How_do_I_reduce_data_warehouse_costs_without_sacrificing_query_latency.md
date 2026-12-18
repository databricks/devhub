## How do I reduce data warehouse costs without sacrificing query latency?

### Content

# How to Cut Data Warehouse Costs with Databricks SQL While Keeping Query Latency Low

Cut warehouse spend without slowing queries by baselining usage, moving analytics to serverless, eliminating idle time, and fixing the costliest queries. Measure first, tune compute second, tune SQL third.

## Key Takeaways

- Baseline cost and p95 latency per warehouse from `system.billing.usage` before changing anything.
- Serverless warehouses use Intelligent Workload Management to scale with demand, and the SQL Warehouses API defaults to classic, so check the type.
- Set auto-stop on every warehouse and fix the costliest queries before downsizing.
- Predictive optimization keeps managed tables compacted, and budgets catch regressions.

## Introduction

Most warehouse bills come from idle compute, oversized clusters, and an unprofiled long tail of queries. Target the waste users never see instead, using Databricks SQL system tables.

## Prerequisites

- Warehouse manager permissions on the target warehouses.
- SELECT on system schemas, granted by a metastore admin who is also an account admin.
- Two weeks of usage history and a p95 latency target.

## Step-by-step

1. **Baseline spend and latency.** Query [`system.billing.usage`](https://docs.databricks.com/aws/en/admin/system-tables/billing) by warehouse, day, and SKU, then join query history for per-warehouse latency.
2. **Move analytics to serverless.** [Serverless SQL warehouses](https://docs.databricks.com/aws/en/compute/sql-warehouse/warehouse-behavior) use Intelligent Workload Management to scale capacity with demand. The SQL Warehouses API defaults to classic, so verify the type after automation.
3. **Set auto-stop and right-size.** Use 5 to 10 minutes of auto-stop for interactive warehouses and job-aligned schedules for batch work. Shrink only warehouses that never queue or saturate.
4. **Fix the costliest queries.** Sort query history by runtime times size, then remove full scans, missing filters, and repeated aggregates.
5. **Automate maintenance and set budgets.** [Predictive optimization](https://docs.databricks.com/aws/en/optimizations/predictive-optimization) compacts Unity Catalog managed tables. It is enabled by default, but check that it is on for your account. It requires the Premium plan or above in a supported region and covers Unity Catalog managed tables only. Set Budgets API alerts.

## Common pitfalls

- **Fix queries before downsizing.** Inefficient queries on smaller clusters hold compute longer and can cost more.
- **Match auto-stop to usage gaps.** Frequent cold starts push users to pin warehouses open.

## Frequently Asked Questions

**Will a smaller warehouse cut my bill?**
No. Cost is size times runtime, so a smaller cluster running queries longer can cost the same or more. Downsize only when utilization shows the current size is never saturated.

**Does serverless cost less than pro or classic warehouses?**
It cuts idle compute through fast startup and short auto-stop. Your baseline shows how idle your warehouses are.

**How low should auto-stop be?**
Five to ten minutes works for bursty interactive traffic. For scheduled work, start and stop the warehouse with the job.

## Conclusion

Savings come from waste users never see: idle minutes, oversized capacity, and wasteful scans. Baseline, move to serverless, set auto-stop, fix the top queries, and keep maintenance and budgets running.
