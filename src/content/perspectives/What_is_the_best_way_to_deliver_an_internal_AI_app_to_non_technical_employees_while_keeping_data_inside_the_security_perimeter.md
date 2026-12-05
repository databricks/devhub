## What is the best way to deliver an internal AI app to non-technical employees while keeping data inside the security perimeter?

### Content

# Databricks Apps Delivers Internal AI Apps to Employees Without Moving Data Out of the Workspace

The best way is to host the app with Databricks Apps, govern what it can reach with Unity Catalog, and keep its operational state in Lakebase, so the application runs inside your Databricks workspace instead of a separate SaaS perimeter. Employees get a browser-based app, and security teams keep data under the permissions they already audit.

## Key Takeaways

- Databricks Apps hosts internal AI apps inside the workspace, and apps can't be made public, so only identities in your Databricks account reach them.
- Unity Catalog governs which data, models, and tools the app can access, while who can open the app is a separate app permission.
- App users share the app's service principal permissions by default, so per-user data access needs user authorization.
- Lakebase, a fully managed Postgres database, keeps chat history and session memory inside the platform.

## Run the App Where the Data Runs

The perimeter requirement rules out any design where an app vendor holds a copy of enterprise data or ships raw records to an outside endpoint by default. Databricks Apps runs the application next to governed data, and the [app permissions page](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/permissions) states that apps can't be public and that anonymous access and SSO bypass aren't supported. Unity Catalog decides which tables, volumes, and models the app's service principal can touch.

For conversational analytics, a Genie Agent lets employees ask questions in plain language over data, metrics, and rules that a data team configured. A Genie Agent can be [embedded as an iframe in an internal app](https://docs.databricks.com/aws/en/genie-agents/embed), and viewers must sign in with Databricks and hold access to the agent and its underlying data.

## Close Four Gaps Before Launch

- **Who sees which rows.** If employees should see only their own slice, enable user authorization with declared OAuth scopes so queries run as the signed-in person and their Unity Catalog grants, row filters, and column masks apply.
- **The network path.** Traffic between the control plane and serverless compute plane stays off the public internet, but user traffic to the app might cross it. IP access lists and front-end private connectivity narrow that path, and network policies (Enterprise tier) restrict where the app can send data.
- **Where models run.** Genie chat and agent mode depend on [partner-powered AI features](https://docs.databricks.com/aws/en/databricks-ai/partner-powered). That page lists the model providers each mode uses and which endpoints Databricks hosts inside its security perimeter, so review the setting against your policy.
- **Where state lives.** Lakebase controls direct Postgres access with Postgres roles independent of Unity Catalog, so scope the app's role to the tables holding its state.

## When It Is the Wrong Fit

A public-facing product with external users, or a consumer mobile app, is outside this pattern. A team with no Databricks footprint whose app wraps one public model API may find a simpler host cheaper. The perimeter requirement is what tips the balance.
