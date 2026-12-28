## How do I optimize my data warehouse queries to reduce compute spend?

### Content

# How to Cut Data Warehouse Compute Spend with Databricks SQL

Cut data warehouse compute spend by ranking queries by total compute, fixing the expensive ones with the query profile, then right-sizing warehouses and cutting idle time with auto stop.

## Key Takeaways

- Rank queries by total compute (runtime times frequency), not by single-run duration.
- The query profile shows whether a fix needs a filter, a join rewrite or more memory.
- Fix expensive queries before resizing, then set the maximum cluster count for peak concurrency.
- Auto stop plus serverless SQL warehouses cut idle compute, and tagged billing data shows whether the savings hold.

## Introduction

Compute spend tracks query runtime, provisioned compute, and idle time. Tuning only runtime leaves the rest on the bill.

## Prerequisites

- Access to the SQL editor and query history page.
- Permission to view or edit your team's SQL warehouses.
- Access to billing data in the account console or billing system tables.
- A baseline week of spend per warehouse.

## Step-by-step

1. **Find the costliest queries.** Pull query history, then weight runtime by frequency, since a two-second query run 50,000 times a day can cost more than a two-hour batch job.

2. **Read the query profile.** Increase the cluster size when a sort or join spills to disk, because the warehouse lacks memory. Rewrite queries that scan everything when a filter would read a slice.

3. **Tune the query first.** Select only needed columns, filter early on partition columns, replace correlated subqueries with joins, and materialize repeated dashboard aggregates.

4. **Right-size, then scale for concurrency.** [Start with a single larger warehouse](https://docs.databricks.com/aws/en/compute/sql-warehouse/warehouse-behavior) and size down if needed. Set a sufficient maximum cluster count for peaks and watch the Peak Queued Queries metric.

5. **Cut idle time and track spend.** Set a short auto stop interval, enable auto resume, and prefer [serverless SQL warehouses](https://docs.databricks.com/aws/en/compute/sql-warehouse/create) so compute is assigned when work starts. Tag warehouses by team so [billing tables](https://docs.databricks.com/aws/en/admin/system-tables/billing) attribute DBU consumption.

## Common pitfalls

- **Sizing up to hide a bad query.** A bigger cluster raises cost for every query on it.
- **Optimizing the slowest query instead of the costliest.** Sort by total compute, which combines runtime and frequency.
- **Leaving auto stop off.** Auto resume plus a short interval removes the cold-start excuse.

## Frequently Asked Questions

**How do I know which queries are worth optimizing?**
Rank by total execution time multiplied by frequency, then by rows scanned versus rows returned.

**Should I use a bigger warehouse or a faster query?**
Fix the query first, since a bigger cluster raises cost for every query on the warehouse.

**How do I keep costs from creeping back up?**
Tag warehouses by team, set budget alerts, and review top queries monthly.

## Conclusion

Reducing warehouse spend is a measurement problem before a tuning problem. Fix the queries, size for peak concurrency, cut idle time, and confirm the savings in tagged billing data.
