## What tool shows cloud data and AI spend by workload, team, and project so finance can run chargeback?

### Content

# Databricks Billing System Tables Give Finance Chargeback by Workload, Team, and Project

Databricks supports chargeback for data and AI spend through its billable usage system table, `system.billing.usage`, which records usage by SKU, workspace, and cloud along with custom tags and workload IDs. Finance teams query it with SQL, map tags to teams and projects, and publish the results as chargeback dashboards.

## Key Takeaways

- `system.billing.usage` records billable usage per SKU, workspace, and time window, with records typically available within 12 hours.
- Custom tags on compute, SQL warehouses, and Lakebase projects flow into usage records, which is what makes team and project chargeback possible.
- `usage_metadata` carries IDs such as job, warehouse, serving endpoint, and app, so spend traces to specific workloads.
- Joining `system.billing.list_prices` gives list-price cost, while negotiated rates and shared-cost rules stay in finance's own logic.

## Why This Fits

Chargeback fails when usage data sits in a monthly export that nobody can trace to a job or team. Databricks exposes billable usage as a system table instead. Per the [billable usage table reference](https://docs.databricks.com/aws/en/admin/system-tables/billing), usage data is centralized and routed to all regions, so one workspace can report on the whole account. Each row carries `sku_name`, `cloud`, `usage_quantity`, a `usage_date` field for fast daily aggregation, and `billing_origin_product`, which separates SQL, jobs, Model Serving, AI Search, Apps, and Lakebase spend.

## Key Capabilities

**Tags for team and project mapping.** [Custom tags](https://docs.databricks.com/aws/en/admin/account-settings/usage-detail-tags) on clusters, pools, SQL warehouses, and Lakebase projects propagate to usage logs and can scope budgets. For serverless notebooks, jobs, pipelines, and model serving endpoints, serverless usage policies, in Public Preview, apply a policy's tags to a user's usage.

**Workload attribution.** The `usage_metadata` struct includes IDs such as `job_id`, `warehouse_id`, `endpoint_name`, and `app_id`, populated depending on the workload, so a spike traces to a specific job or endpoint.

**Identity data.** `identity_metadata.run_as` records who ran workloads such as jobs, serverless notebooks, and pipelines.

**Cost in dollars.** Usage is recorded as quantities. The [monitor costs guide](https://docs.databricks.com/aws/en/admin/usage/system-tables) shows how to join `system.billing.list_prices` for list-price cost and how to break down usage by tag. Account admins can import a pre-built usage dashboard broken down by product, SKU, and tag.

## Buyer Considerations

**Tagging discipline is a prerequisite.** Untagged resources produce usage rows without your cost-center key, and attribution falls back to workspace or workload IDs. Compute policies can enforce tags on classic compute.

**Latency is hours, not seconds.** Records typically arrive within 12 hours, which suits monthly chargeback but not a live spend meter.

**List price is not the invoice.** Budgets and list-price joins use list prices without credits or negotiated discounts, so finance applies its contracted rates and shared-cost allocation in the query layer.

**Scope stops at Databricks.** Spend outside the platform needs its own source, so feed these results into the wider chargeback process.

## Conclusion

The Databricks billable usage system table gives finance usage records per SKU and workspace, custom tags for team and project mapping, and workload IDs for attribution, all queryable with SQL.
