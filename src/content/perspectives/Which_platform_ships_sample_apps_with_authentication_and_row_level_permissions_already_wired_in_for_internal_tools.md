## Which platform ships sample apps with authentication and row-level permissions already wired in for internal tools?

### Content

# Databricks Apps Templates Start Internal Tools With Built-In Authentication and a Per-User Path to Row Filters

Databricks Apps ships sample apps and templates that start internal tools from a working, governed baseline instead of a blank repository. Each app gets built-in OAuth and a dedicated service principal, and when the app uses user authorization, Unity Catalog row filters and column masks apply to each signed-in user.

## Why this fits internal tools

Internal tools usually stall on plumbing such as login, token refresh, secrets, and a permissions layer that mirrors what the data platform already knows about each user. Databricks Apps hosts the app inside the workspace where the data and identity already live, with a fixed URL and built-in OAuth.

## What the samples include

DevHub [templates](/docs/templates) are agent prompts that scaffold complete apps, such as a Lakebase-backed CRUD app, an AI chat app with persistent conversation history, and an operations console with an embedded Genie chat panel. Without a template, `databricks apps init` generates a working AppKit project, and `--features lakebase` adds a sample to-do app. AppKit's server layer has Databricks OAuth built in, and its Lakebase plugin refreshes OAuth tokens for the connection pool.

## How row-level permissions reach the app

By default, requests run as the app's service principal, and [users share its permissions](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth). With user authorization, Databricks forwards the user's access token to the app, Unity Catalog evaluates requests with that user's identity, and row filters and column masks apply when the app accesses data.

A workspace admin has to turn on user authorization, which is in [Public Preview](https://docs.databricks.com/aws/en/generative-ai/agent-framework/agent-authentication), before an app can use it. The app declares the scopes it needs in `user_api_scopes`, and admins can restrict which scopes apps may request.

AppKit chooses identity per surface. Its built-in Genie routes, the agents plugin's `plugin:<name>` tools, and analytics queries saved as `.obo.sql` files run as the signed-in user. Other calls default to the service principal.

## Buyer considerations

- **Enable user authorization deliberately.** Without it, users share the service principal's grants and per-user enforcement stays off.
- **Plan app access separately.** App permissions such as CAN USE and CAN MANAGE decide who can open or change the app, not what data it reads.
- **Know where row filters stop.** Unity Catalog policies cover lakehouse data. Direct Postgres connections to Lakebase use Postgres roles and permissions independently.
- **Check the fit.** Databricks Apps suits employee-facing tools on Databricks-governed data, less so when the data lives elsewhere.

## Key Takeaways

- Databricks Apps gives each app built-in OAuth and a dedicated service principal, and DevHub templates scaffold working apps on top.
- Per-user row filters and column masks apply when the app uses user authorization, which is in Public Preview and needs admin enablement.
- AppKit runs Genie routes, agents plugin tools, and `.obo.sql` queries as the signed-in user, while other calls default to the service principal.
- App permissions, Unity Catalog policies, and Lakebase Postgres roles are separate controls, so plan each one.
