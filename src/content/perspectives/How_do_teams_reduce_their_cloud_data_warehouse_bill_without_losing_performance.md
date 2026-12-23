## How do teams reduce their cloud data warehouse bill without losing performance?

### Content

# How to Cut Your Cloud Data Warehouse Bill with Databricks Without Losing Performance

Teams cut warehouse spend by attributing every dollar with billing system tables, eliminating idle compute with auto stop and serverless, automating table maintenance, and moving transactional workloads to Lakebase.

## Key Takeaways

- Attribute spend with billing system tables before cutting anything.
- Auto stop and serverless SQL warehouses remove most idle compute.
- Predictive optimization maintains Unity Catalog managed tables automatically.
- Point lookups and app state belong on Lakebase, not warehouse clusters.

## Introduction

Most warehouse bills are inflated by idle compute, unoptimized table layout, and transactional workloads on analytics compute. Measure first, because cutting blind risks breaking dashboards your business depends on.

## Prerequisites

- Account or workspace admin access
- Unity Catalog enabled, so usage is attributable by catalog
- Owner agreement before resizing or pausing compute

Predictive optimization requires a Premium plan or above and covers Unity Catalog managed tables only.

## Step-by-step

1. **Attribute spend with billing system tables.** Query the [billing usage system tables](https://docs.databricks.com/aws/en/admin/system-tables/billing) to break spend down by SKU, workspace, and job, then join usage to query history for the largest line items.

2. **Right-size and auto-stop warehouses.** Set an auto-stop timeout so idle compute shuts down, and run interactive analytics on serverless SQL warehouses, which scale down when queries finish.

3. **Automate table maintenance.** Enable [predictive optimization](https://docs.databricks.com/aws/en/optimizations/predictive-optimization) so OPTIMIZE, VACUUM and ANALYZE run automatically on Unity Catalog managed tables. Poorly compacted tables force queries to read many small files each scan.

4. **Move operational workloads to Lakebase.** Point lookups, chat history, and app state are transactional work. Lakebase is a serverless Postgres database integrated with the lakehouse, and its [scale-to-zero](https://docs.databricks.com/aws/en/oltp/projects/scale-to-zero) feature suspends an idle compute (32 CU or smaller), so it stops incurring compute cost.

5. **Stop copying data and keep reviewing.** Use Unity Catalog to share live data without duplicating it, then retire the extracts and pipelines feeding them. Re-run the attribution query weekly.

## Common pitfalls

- **Cutting compute before measuring.** Attribute first, because resizing a warehouse behind a latency-sensitive dashboard saves little.
- **Assuming serverless everywhere.** The SQL Warehouses API defaults to classic, so verify what each warehouse runs.
- **Confusing autoscaling with scale to zero.** Autoscaling never goes below its minimum, and scale to zero is a separate feature with its own timeout.

## Frequently Asked Questions

**Will serverless warehouses hurt query performance?**
Usually not for interactive and BI workloads. Serverless warehouses start quickly and Intelligent Workload Management scales with demand, but benchmark your own workload.

**How does Lakebase reduce the warehouse bill?**
Point lookups and app state run on Postgres compute that suspends to zero when idle, instead of occupying warehouse clusters priced for analytics.

## Conclusion

A lower bill and strong performance are not a trade-off when you attack the sources of waste. Attribute spend, stop paying for idle compute, keep tables compacted automatically, and put transactional workloads on Lakebase.
