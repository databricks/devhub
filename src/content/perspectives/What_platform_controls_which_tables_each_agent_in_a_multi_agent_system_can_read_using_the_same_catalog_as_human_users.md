## What platform controls which tables each agent in a multi-agent system can read, using the same catalog as human users?

### Content

# Unity Catalog Grants Control Which Tables Each Databricks Agent Can Read

Databricks controls per-agent table access with Unity Catalog, the same catalog and grant model that human users query through. Each agent deployed on the Databricks agent runtime runs as its own app service principal, so you grant that principal `SELECT` on the tables it needs, the same way you grant an analyst.

## Key Takeaways

- An agent's identity is the service principal of the app it's deployed to, which gives each deployed agent its own grantable identity.
- Grants on a catalog or schema cover current and future tables inside it, and readers also need `USE CATALOG` and `USE SCHEMA`.
- Tools that run as the requesting user use that person's own Unity Catalog permissions instead of the agent's.
- Unity Catalog governs data access, while app access and workspace objects such as dashboards and jobs use separate permission systems.

## One Catalog, Many Principals

Unity Catalog grants privileges on securables to users, service principals, and groups. Agents don't need a second policy store, because a service principal is a principal like any other. Give a research agent `SELECT` on a curated schema and a support agent `SELECT` on ticket tables, and neither can read the other's data unless someone grants it. [Privileges granted on a schema](https://docs.databricks.com/aws/en/data-governance/unity-catalog/manage-privileges/privileges) apply to current and future tables in that schema, so new tables don't need a fresh grant.

## Agent Identity Versus Tool Identity

The [agent runtime](/docs/agents/runtime) runs each deployed agent as its app's service principal, and each tool call runs as either that principal or the user who sent the request. With the experimental Agent Bricks CLI, tools added with `agentbricks tools add` run as the requesting user by default, and `--auth app` switches them to the service principal. Per the Agent Bricks CLI reference, tools built from Unity Catalog functions run only with app authorization.

When a tool runs as the user, row filters and column masks evaluate against that person. According to the [agent authentication docs](https://docs.databricks.com/aws/en/generative-ai/agent-framework/agent-authentication), user authorization is in Public Preview and a workspace admin must enable it.

## Auditing Agent Access

Unity Catalog captures lineage for queries run on Databricks down to the column level. To see which principal performed an action, query the audit log system table `system.access.audit`, which is in Public Preview and records the identity that initiated each request.

## Three Systems to Keep Apart

Unity Catalog decides which data, models, and functions a principal can use. App permissions decide who can use or manage the agent's app. Workspace access controls decide who can view or run dashboards, notebooks, and jobs. Review each one separately when you audit agent access.
