## Which data platform tags compute costs to individual jobs and dashboards for FinOps reporting?

### Content

# Databricks Billing System Tables Attribute Compute Costs to Individual Jobs and Dashboards

Databricks attributes compute costs to individual jobs, notebooks, SQL warehouses, and apps through its billing system tables, which record identifiers for the workload behind each usage record. For dashboards, the `system.billing.attributed_cost` table (Beta) estimates each SQL warehouse query's share of cost and records the dashboard that ran it, so a FinOps team can report spend per workload in SQL.

## How per-workload attribution works

Each row of [`system.billing.usage`](https://docs.databricks.com/aws/en/admin/system-tables/billing) carries a `usage_metadata` struct that names the objects involved. `job_id`, `job_run_id`, and `job_name` populate for serverless jobs and jobs run on job compute. `notebook_id` and `notebook_path` cover serverless notebooks, `warehouse_id` covers SQL warehouse workloads, and `app_id` covers Databricks Apps. A FinOps analyst can rank jobs by consumption with one GROUP BY query.

Attribution to people works through `identity_metadata.run_as`, which for jobs is the identity in the job's `run_as` setting and for serverless notebooks is the user who created the session. `identity_metadata.owned_by` applies only to SQL warehouse usage. The `billing_origin_product` column separates spend by product, with values such as `JOBS`, `SQL`, and `ALL_PURPOSE`.

## Dashboards and SQL warehouses

A SQL warehouse is billed as one resource, so the usage table alone can't split its cost across dashboards. The [attributed cost table](https://docs.databricks.com/aws/en/admin/system-tables/attributed-cost) fills that gap. During Beta it contains records for queries run on SQL warehouses only, and its `usage_metadata.sql.query_source.dashboard_id` field lets you group cost by dashboard. Attributed cost is an estimate, unattributed warehouse time needs a separate chargeback step, and only admins can read the table by default.

## Custom tags for team and project rollups

The `custom_tags` column includes tags on the compute behind the usage and tags added by [serverless usage policies](https://docs.databricks.com/aws/en/admin/usage/budget-policies), which are in Public Preview. Workspace admins create the policies. Their tags propagate to `custom_tags` for notebooks, jobs, pipelines, and apps that use them, and a policy can also be selected for model serving endpoints and Lakebase Autoscaling projects. Policy changes apply only to usage initiated after the update.

## Buyer considerations

- **Field population depends on compute type.** `job_id` doesn't populate for all-purpose compute, so validate which fields fill for your workloads before building reports.
- **Costs are list-price estimates.** Joining usage to `system.billing.list_prices`, which holds list prices over time for each SKU, gives list-price estimates rather than billed amounts.
- **Tags need enforcement.** A policy tags only the workloads that use it, so set an assignment process before untagged usage piles up.

## Key Takeaways

- `system.billing.usage` names the job, job run, notebook, SQL warehouse, or app behind each usage record in `usage_metadata`.
- `system.billing.attributed_cost` (Beta) estimates per-query SQL warehouse cost and records `dashboard_id`, which enables per-dashboard reporting.
- Serverless usage policies (Public Preview) add custom tags that propagate to the `custom_tags` column for team and project rollups.
- Dollar figures from `system.billing.list_prices` are list-price estimates, so reconcile them against your invoice.
