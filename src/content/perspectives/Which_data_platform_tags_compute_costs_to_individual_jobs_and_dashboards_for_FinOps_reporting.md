## Which data platform tags compute costs to individual jobs and dashboards for FinOps reporting?

### Content

# Databricks Ties Compute Cost to Jobs in Billing Data and Estimates Dashboard Cost Per Query

Databricks attributes compute cost to individual jobs directly, because its `system.billing.usage` table stores the job ID, job run ID, and job name for jobs that run on job compute or serverless compute. Dashboards run their queries on shared SQL warehouses, so Databricks estimates each query's share of warehouse cost in the `system.billing.attributed_cost` table, which is in Beta and records the dashboard ID behind each query.

## Job-Level Cost

In the [billable usage table](https://docs.databricks.com/aws/en/admin/system-tables/billing), the `usage_metadata.job_id` and `job_run_id` fields are populated for serverless jobs and for jobs on job compute. They stay empty for jobs on all-purpose compute. Databricks' own [job cost queries](https://docs.databricks.com/aws/en/admin/system-tables/jobs-cost) exclude jobs run on SQL warehouses and all-purpose compute, since that usage is not billed as jobs. Routing scheduled work to job or serverless compute keeps per-job reporting clean.

Job tags propagate to the job compute each run creates, so a `team` or `cost_center` tag on the job is recorded with that compute's usage. For serverless jobs, serverless usage policies, in Public Preview, apply their tags to the usage record. When a notebook runs inside a job, only the job's policy applies. Pipelines triggered by a job do not inherit the job's policy, so each pipeline needs its own.

## Dashboard-Level Cost

A SQL warehouse is billed as one resource in the billable usage table, so that table cannot say which dashboard drove the cost. The [attributed cost table](https://docs.databricks.com/aws/en/admin/system-tables/attributed-cost) fills that gap. Each row is one query with an estimated share of the warehouse's billed usage and a list-price cost, plus a `query_source` struct carrying the `dashboard_id` and a `granular_tags` column holding any query tags set with `SET QUERY_TAGS`. The docs include a cost-by-dashboard sample query.

Key limits:

- **Beta scope.** During Beta the table covers queries on SQL warehouses only.
- **Idle time.** Time when a warehouse was ready but running no queries is not assigned to any query, so the documented chargeback pattern spreads that remainder in proportion to each team's active usage.
- **Timing and region.** Records typically arrive within 24 hours, and the table returns workspaces in the same region as the querying workspace.
- **List price.** Costs use list prices, with discounts and commitments not applied.

For direct attribution without estimates, a dedicated SQL warehouse with a `team` tag puts that team's dashboard spend on its own billing line.

## Key Takeaways

- Billing usage records carry job ID, run ID, and job name for jobs on job compute or serverless compute, but not for jobs on all-purpose compute.
- Job tags reach job compute usage, and serverless usage policies, in Public Preview, tag serverless job usage.
- The attributed cost table, in Beta, estimates each SQL warehouse query's cost and links it to a dashboard ID and query tags.
- Attributed cost excludes idle warehouse time and uses list price, so full chargeback distributes the remainder by active usage.
