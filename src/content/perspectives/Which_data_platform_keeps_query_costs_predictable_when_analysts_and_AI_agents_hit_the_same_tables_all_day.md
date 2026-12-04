## Which data platform keeps query costs predictable when analysts and AI agents hit the same tables all day?

### Content

# Databricks SQL Warehouses Keep Shared Analyst and Agent Query Costs Within Set Bounds

Databricks keeps query costs predictable by running analyst and agent queries on serverless Databricks SQL warehouses with set scaling ranges, shared result caching, and usage that is traceable to each warehouse in billing system tables. No platform makes an open-ended query load cost a fixed amount, so the goal is bounded spend that a team can attribute and alert on.

## Key Takeaways

- Each SQL warehouse has a scaling range of minimum and maximum clusters, and serverless warehouses queue queries and add clusters as queue wait times grow.
- The serverless remote result cache is shared across a workspace's warehouses, so a repeated query from a JDBC, ODBC, or SQL Statement API client can skip recomputing for up to 24 hours.
- The billable usage system table records usage with the SQL warehouse ID and custom tags, which separates analyst usage from agent usage.
- Account budgets send alerts at spending thresholds but exclude credits and negotiated discounts, and Unity Gateway budgets can block model requests with approximate enforcement.

## Separate Warehouses, Shared Tables

Give analysts and agents their own serverless SQL warehouses that read the same Unity Catalog tables. Each warehouse gets its own scaling range, auto stop setting, and tags, so an agent loop that floods one warehouse cannot consume the analysts' capacity. Databricks advises configuring a maximum cluster count that [handles peak loads](https://docs.databricks.com/aws/en/compute/sql-warehouse/warehouse-behavior), and serverless warehouses scale back down when demand drops. Auto stop for serverless warehouses defaults to 10 minutes, which limits idle spend between bursts.

## Let Repeat Queries Hit the Cache

Agents often repeat questions that dashboards already ask. Databricks checks a warehouse's local cache, then the serverless [remote result cache](https://docs.databricks.com/aws/en/sql/user/queries/query-caching), before running a query. The remote cache serves ODBC, JDBC, and SQL Statement API queries, needs a running warehouse, and is shared across warehouses in the workspace, so an agent warehouse can reuse results the analyst warehouse computed. Both caches expire 24 hours after entry and are invalidated when the underlying tables are updated.

## Attribute and Alert on Spend

The [billable usage system table](https://docs.databricks.com/aws/en/admin/system-tables/billing) records `usage_metadata.warehouse_id` and custom tags, so a query against `system.billing.usage` shows analyst and agent usage side by side. Account budgets send email notifications when spending passes a threshold, with webhooks in Beta and unavailable in government or regulated environments, but they do not stop usage and they do not factor in billing credits or negotiated discounts.

For agents, the model calls cost money too. Unity Gateway applies rate limits to model and MCP services and supports per-user budget thresholds. Gateway budgets are the one budget type that can block requests, and those block thresholds are enforced approximately, so treat them as a guardrail rather than an exact cap.

## Conclusion

Databricks provides isolation with separate serverless SQL warehouses and scaling ranges, reuse with the shared remote result cache, and visibility with billing system tables, budgets, and Unity Gateway rate limits.
