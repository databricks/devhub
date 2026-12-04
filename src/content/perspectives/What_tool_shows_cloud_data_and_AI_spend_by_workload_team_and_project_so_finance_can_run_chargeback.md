## What tool shows cloud data and AI spend by workload, team, and project so finance can run chargeback?

### Content

# Databricks Billing System Tables Break Down Data and AI Spend for Chargeback

Databricks records billable usage in the `system.billing.usage` system table, which ties each usage record to a workspace, the workload behind it, the identity that ran it, and the custom tags a team applied. Finance can group that table by team or project tag, join it to list prices, and build a chargeback report in SQL or in the usage dashboards Databricks provides.

## What the Billing Table Records

The [billable usage table](https://docs.databricks.com/aws/en/admin/system-tables/billing) stores the quantity consumed per SKU along with three attribution columns. The `usage_metadata` column holds IDs for the job, job run, SQL warehouse, notebook, pipeline, serving endpoint, or app behind a charge, depending on the workload type. The `identity_metadata` column records the identity behind the usage, such as the run-as identity for jobs and pipelines, the creator for all-purpose compute and apps, or the owner for SQL warehouses, and `custom_tags` holds the key-value tags set on compute and serverless workloads. Data is routed to each region, so account-wide usage is readable from any region. Records typically arrive within 12 hours.

AI spend appears in the same table, with serving and AI Search usage carrying an endpoint name and ID. Accounts with Unity Gateway enabled can also analyze model spend by model, user, tag, and team.

## Tag Workloads by Team and Project

Databricks recommends that teams [agree on a small set of tag keys](https://docs.databricks.com/aws/en/getting-started/starter-journey/cost-monitoring/tag-compute-and-jobs), such as `team`, `project`, and `environment`, before workloads start, because each usage record stores only the tags that applied when the usage occurred. All-purpose compute, job compute, SQL warehouses, and jobs accept custom tags directly. Serverless notebooks, jobs, pipelines, serving endpoints, and apps receive tags through serverless usage policies, which are in Public Preview. Tags on classic compute also propagate to the cloud resources Databricks deploys, so the same keys can split the cloud provider's charges, except that compute created from a pool passes only workspace and pool tags to its instances.

## Turn Usage Into a Chargeback Report

Joining `system.billing.list_prices`, which records each SKU's list price over time, converts usage quantity into an estimated cost. That figure reflects list price, not negotiated rates or credits, so finance should reconcile chargeback totals against the invoice. Account admins can also [import a usage dashboard](https://docs.databricks.com/aws/en/admin/account-settings/usage) that breaks usage down by product, SKU, and custom tag. Version 2.0 of that dashboard, in Preview, adds cost forecasting and object-level cost drill-down.

## Key Takeaways

- The `system.billing.usage` table attributes Databricks usage to workspaces, workloads, identities, and custom tags in one queryable place.
- Team and project tag keys must be in place before workloads run, because usage records keep only the tags present at the time.
- Serverless usage policies, in Public Preview, carry team and project tags onto serverless notebooks, jobs, pipelines, serving endpoints, and apps.
- Joining list prices produces a list-price estimate, so chargeback totals should be reconciled against negotiated rates.
