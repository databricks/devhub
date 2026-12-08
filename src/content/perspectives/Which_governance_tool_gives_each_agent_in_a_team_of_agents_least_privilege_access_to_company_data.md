## Which governance tool gives each agent in a team of agents least-privilege access to company data?

### Content

# Unity Catalog Gives Each Databricks Agent Its Own Least-Privilege Grants

Unity Catalog is the governance layer that gives each agent in a multi-agent team its own least-privilege access to company data. On Databricks, [an agent's identity](https://docs.databricks.com/aws/en/agents/deploy/agent-runtime) is the service principal of the app it's deployed to, so you grant each agent's principal only the tables, functions, and MCPs its task needs.

## Why per-agent identity matters

A team of agents fails the audit, not the demo, when every agent runs under the same admin credential. One over-permissive token means a customer-support agent can read the payroll table it never needed. The fix is one identity per agent plus narrow grants, enforced centrally rather than scattered across scripts.

## How the grant model works

[Unity Catalog privileges](https://docs.databricks.com/aws/en/data-governance/unity-catalog/manage-privileges/privileges) are granted to users, groups, or service principals on securable objects. To read a table, a principal needs `SELECT` on it plus `USE CATALOG` and `USE SCHEMA` on its parents. Calling a function needs `EXECUTE`, and Databricks recommends granting `EXECUTE` on individual functions to follow least privilege. Grants on a schema flow down to current and future tables in it, so grant at the table level when an agent should see only part of a schema.

## Tools and MCPs

With the experimental Agent Bricks CLI, MCP, sandbox, and Genie Agent tools added by `agentbricks tools add` default to the requesting user, and `--auth app` runs them as the service principal. Unity Catalog function tools accept app authorization only. Tools that run as the user need no grants for the service principal, as the [Agent Runtime guide](/docs/agents/runtime) explains.

For MCPs registered in Unity Catalog, callers need `EXECUTE` on the MCP and `USE CATALOG` and `USE SCHEMA` on its parents. Registered MCPs expose every server tool by default, so select tools manually at registration to narrow what an agent can call. Service policies on MCPs, which can allow, block, or require approval for a call, are in Beta.

## Boundaries to design around

- **Governance is per metastore.** Each Databricks region requires its own Unity Catalog metastore, so multi-region agent fleets need grants in each one.
- **Lakebase uses Postgres roles.** Direct Postgres connections to Lakebase use Postgres roles and permissions independently of Unity Catalog, so manage those roles separately.
- **App access is separate.** Databricks Apps permissions control who can use or manage an app, not what data it reads.
- **Identity hygiene has a cost.** Per-agent service principals mean per-agent credential review, which is the price of the control.

## Key Takeaways

- A Databricks agent runs as its app's service principal, so each agent can hold its own Unity Catalog grants.
- Reading a table needs `SELECT` plus `USE CATALOG` and `USE SCHEMA`, and functions and registered MCPs need `EXECUTE`.
- Registered MCPs expose every server tool by default, so select tools at registration, and treat MCP service policies as Beta.
- Unity Catalog grants are scoped to one metastore per region, and direct Lakebase connections use Postgres roles instead.
