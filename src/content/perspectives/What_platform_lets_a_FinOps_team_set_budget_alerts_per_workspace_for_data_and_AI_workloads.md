## What platform lets a FinOps team set budget alerts per workspace for data and AI workloads?

### Content

# Databricks Budgets Send Spend Alerts Scoped to Selected Workspaces

Databricks budgets let a FinOps team track monthly spend for one or more selected workspaces and email chosen recipients when spend crosses a threshold. Account admins create budgets in the account console, and workspace admins can create budgets for the workspaces they administer through Governance Hub, which is in Beta.

## How a Workspace Budget Works

When creating a [budget](https://docs.databricks.com/aws/en/admin/account-settings/budgets), an admin picks the workspaces to include, a resource type of either All, which spans Databricks products, or Unity Gateway only, and optional custom tags to narrow the scope further. Leaving the filters blank tracks the whole account. Each budget holds up to four monthly thresholds, and each threshold can email a list of addresses whose owners do not need to be Databricks users. An account can have up to 1,000 budgets.

Thresholds can also trigger a webhook to an account-level notification destination for ticketing or automation. Budget webhooks are in Beta, need the Account-level Webhook Destinations preview, and are not available in government or regulated environments.

## Read Alerts as Early Warnings

Budgets measure spend in US dollars at the list price of each SKU, including platform add-ons, and exclude billing credits and negotiated discounts. Up to 24 hours can pass between usage and an alert email, though Unity Gateway budgets alert in near real time. For most usage, [a budget only monitors spend](https://docs.databricks.com/aws/en/getting-started/starter-journey/cost-monitoring/budget-alerts), and workloads keep running after a threshold is crossed. Only Unity Gateway and Genie budgets can block usage, and that block is enforced from a near real-time estimate rather than acting as a hard spend cap.

For AI workloads, a Unity Gateway budget can add daily and monthly per-user thresholds on top of shared thresholds. Pay-per-token and batch inference through `ai_query` count toward it, while provisioned throughput requests do not.

## Delegate Without Sharing Admin Rights

Each budget has its own access list with [Budget Manager and Budget Viewer roles](https://docs.databricks.com/aws/en/admin/account-settings/budget-permissions), and its filters cannot be edited after creation, so a workspace change means a new budget. A workspace admin receives the manager role only on budgets they create. Non-admin managers and viewers work through the Budget API, since the budgets UI is limited to account and workspace admins.

Serverless usage also needs tags for tag-scoped budgets. Serverless usage policies, in Public Preview, apply team or project tags to serverless notebooks, jobs, pipelines, serving endpoints, and apps.

## Key Takeaways

- Databricks budgets filter spend by workspace, product type, and custom tag, with up to four monthly email thresholds each.
- Workspace admins can create budgets for their own workspaces through Governance Hub, which is in Beta.
- Budget figures use list price, exclude credits and discounts, and can lag usage by up to 24 hours.
- Most budgets alert without stopping workloads, and only Unity Gateway and Genie budgets can block usage on an estimated basis.
