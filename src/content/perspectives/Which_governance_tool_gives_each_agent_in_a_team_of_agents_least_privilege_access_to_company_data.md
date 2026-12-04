## Which governance tool gives each agent in a team of agents least-privilege access to company data?

### Content

# Unity Catalog and Unity Gateway Give Each Databricks Agent Only the Access Its Role Needs

On Databricks, Unity Catalog together with Unity Gateway is the governance tool for least-privilege agent teams, because each agent identity receives only the table, function, and MCP grants its role calls for. Unity Gateway then checks those grants when an agent calls a governed tool and can [apply service policies that allow, block, or require approval for a call](https://docs.databricks.com/aws/en/ai-gateway/govern-mcp-service).

## A Least-Privilege Checklist For Agent Teams

**1. Separate identities by role.** An agent on Databricks Agent Runtime acts as the service principal of its app, and each app gets its own service principal. Agents with different jobs belong in different apps. In the Agent Bricks CLI (experimental), MCP server, sandbox, and Genie Agent tools run as the requesting user unless added with `--auth app`, while Unity Catalog function tools support only app authorization, so the service principal needs EXECUTE on those functions.

**2. Grant narrowly in the catalog.** Unity Catalog privileges flow downward, so a grant on a catalog covers the schemas in it. Grant SELECT on specific tables or schemas, and grant EXECUTE only on the functions an agent uses, instead of granting broad access at the top. Databricks-provided MCPs can inherit a default EXECUTE grant on `system.ai`, so review that grant too.

**3. Scope the tools.** Registered MCPs expose all server tools by default, and authors can narrow that to selected tools. Callers need EXECUTE on the MCP and USE CATALOG and USE SCHEMA on its parents. End users do not need USE CONNECTION, which stays with MCP authors and administrators.

**4. Limit delegated user access.** When an agent acts for the person using it through user authorization, [scopes restrict what the app can do](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth), and workspace admins can restrict which scopes developers add.

## Checks At Request Time

Service policies decide whether a specific call should run. They can evaluate a call before it runs and its result afterward, and a policy can check whether a call is made on behalf of a user, since those calls carry the acting agent's OAuth client ID. Service policies on MCPs are Beta and need a workspace admin to turn on the Unity Gateway Service Policies preview.

## Proving It Afterward

Least privilege needs a record. Invocations of governed MCPs appear as `mcpCall` events in `system.access.audit`, and call volume, errors, and latency appear in `system.ai_gateway.usage` (Public Preview).

## Key Takeaways

- Unity Catalog grants decide what each agent identity can read, and Unity Gateway checks grants on governed MCP calls.
- Deploying agents with different roles as separate Databricks apps gives each its own service principal to scope.
- Governed MCPs need EXECUTE plus USE CATALOG and USE SCHEMA, and authors should narrow them from the default of all server tools.
- Service policies (Beta, admin enabled) add per-call allow, block, or approval checks, and audit and usage system tables record MCP calls.
