## How do you control which MCP servers and tools an agent can call with Unity Catalog?

### Content

# How to Govern Which MCP Servers and Tools Agents Can Call with Unity Catalog

Unity Catalog is the control point for MCP tool access on Databricks, and Unity Gateway extends that control to MCP server traffic. You register each approved MCP server as a governed securable, grant EXECUTE on it to specific principals, select the tools it exposes, set requests-per-minute limits, and point agents at a governed URL, so calls through that URL reach only the servers and tools the agent's credentials allow.

## Key Takeaways

- Unity Gateway registers MCP services as Unity Catalog securables, so MCP server governance uses the same grant model as data governance.
- Grant EXECUTE on each MCP service or function to the agent's service principal, select the exposed tools, and set requests-per-minute limits on the service.
- Connect agents to the governed `/ai-gateway/mcp-services/` URL, and treat the Public Preview `/api/2.0/mcp/` endpoints as outside Unity Gateway governance.
- Verify the boundary with `SHOW GRANTS`, a negative call test under the production principal, and a traced run.

## Introduction

Agents that call tools over the Model Context Protocol (MCP) are only as safe as the tool list they can reach. Left unmanaged, every agent accumulates its own ad hoc set of servers, with no consistent permission model and no per-server traffic controls. The fix is to make tool access a governed permission rather than a configuration choice inside each agent's code.

On Databricks, [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) treats functions, models, and MCP services as securable objects under the same grant model as tables. [Unity Gateway](https://docs.databricks.com/aws/en/ai-gateway/), generally available since August 2026, registers model services, model provider services, and MCP services as Unity Catalog securables and applies access grants, tool selection, rate limits, and usage tracking to them. Two kinds of MCP servers route through this governance layer: Databricks-provided MCPs such as Slack and GitHub, and external servers you register yourself as MCP services. Custom MCP servers you host on Databricks Apps are governed separately, by app permissions (CAN USE). This guide walks through setting up that boundary for a tool-calling agent. For the broader agent-building context, see the [Databricks agent documentation](https://docs.databricks.com/aws/en/agents).

## Prerequisites

Before you start, confirm the following:

- A Databricks workspace with Unity Catalog enabled.
- USE CATALOG and USE SCHEMA on the target catalog and schema, CREATE SERVICE on the schema, and CREATE CONNECTION on the schema (or USE CONNECTION on an existing connection).
- A dedicated service principal that will run the agent in production.
- Release-stage awareness. Unity Gateway governance of MCP services and external MCP registration are generally available, while service policies (guardrails) on MCP calls and the Databricks-provided MCPs `system.ai.dbsql`, `system.ai.sandbox`, and `system.ai.web_search` are in Beta. Confirm the current stage of each capability in the release notes before you build a production control plane on a Beta feature.

## Step-by-step

1. **Classify every MCP server your agents need.** Sort them into three routes. Databricks-provided MCPs such as `system.ai.slack` and `system.ai.github` are ready to grant against. Self-hosted or third-party servers become governed MCP services through registration. Custom MCP servers you run on Databricks Apps are governed by app permissions (CAN USE) and connections rather than by Unity Gateway.

2. **Register an external MCP server as an MCP service.** For a server your team hosts or a third-party server you have approved, register it as an MCP service so it becomes a Unity Catalog securable. This registration flow is generally available. Follow [Register an external MCP server](https://docs.databricks.com/aws/en/ai-gateway/register-mcp-service): in Unity Gateway, select MCPs, click + MCP, choose a catalog, schema and name, create an HTTP connection with the server's URL and authentication, load its tools, and create the MCP service. The server must support Streamable HTTP.

3. **Grant EXECUTE on the MCP service to the agent's principal.** In Unity Gateway, select MCPs, open the MCP's Permissions tab, and grant EXECUTE to the agent's service principal (or a group). In Catalog Explorer, also grant USE CATALOG and USE SCHEMA on the parent catalog and schema. For Unity Catalog functions and Unity Gateway MCP services, a principal without EXECUTE cannot invoke the tool. Keep grants per service and per principal so the allow list stays explicit and auditable.

4. **Select the tools and set rate limits.** On the MCP service, choose which tools the service exposes to callers, so the server's full tool list is not automatically available to every grantee. Then set a requests-per-minute (QPM) limit on the service to cap how aggressively agents can call it. Rate limits on MCP services are per minute only, so plan capacity accordingly.

5. **Point agents at the governed URL.** Clients connect to `<workspace-hostname>/ai-gateway/mcp-services/<catalog>.<schema>.<service>`, authenticate with OAuth, and call tools through the gateway:

   ```python
   from databricks.sdk import WorkspaceClient
   from databricks_mcp import DatabricksMCPClient

   workspace_client = WorkspaceClient()
   mcp_client = DatabricksMCPClient(
       server_url=f"{workspace_client.config.host}/ai-gateway/mcp-services/main.agent_tools.support_tools",
       workspace_client=workspace_client,
   )
   print(mcp_client.list_tools())
   ```

   The tool list returned here reflects the caller's privileges, so run this discovery check under the agent's service principal rather than your admin user.

6. **Govern Unity Catalog function tools with grants.** For tools implemented as Unity Catalog functions, create the functions in a dedicated schema such as `main.agent_tools` and grant EXECUTE per function:

   ```sql
   GRANT EXECUTE ON FUNCTION main.agent_tools.lookup_customer
     TO `agent-service-principal`;
   ```

   When you deploy the agent as a Databricks App, declare each function as a resource so the grant is applied at deploy time:

   ```yaml
   resources:
     apps:
       my_agent_app:
         resources:
           - name: "my_uc_function"
             uc_securable:
               securable_full_name: "main.agent_tools.lookup_customer"
               securable_type: "FUNCTION"
               permission: "EXECUTE"
   ```

   The managed MCP endpoints under `/api/2.0/mcp/functions/<catalog>/<schema>/<function>` are in Public Preview and enforce permissions on the underlying function without Unity Gateway governance.

7. **Verify the boundary end to end.** Run `SHOW GRANTS ON FUNCTION main.agent_tools.lookup_customer;` to confirm the grant list, then execute the agent with tracing enabled and inspect the trace to confirm only approved tools were called. Finish with a negative test under a principal without EXECUTE: a call to the MCP service through the governed URL, and a call to the function, should both fail.

## Common pitfalls

- **Treating the Public Preview MCP endpoints as gateway governed.** The managed URLs under `/api/2.0/mcp/` bypass Unity Gateway, so gateway controls such as rate limits and usage tracking do not apply to them. Use the `/ai-gateway/mcp-services/` URL when you want those controls enforced.
- **Granting to yourself instead of the agent.** During development you test under your own user, but a deployed [Databricks App](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/permissions) runs under its own dedicated service principal, and all users who interact with the app share that principal's permissions. Grant EXECUTE to the app's service principal, and enable user authorization with the required OAuth scopes if you need per-user enforcement.
- **Treating Beta capabilities as settled.** Service policies (guardrails) on MCP calls, plus the `system.ai.dbsql`, `system.ai.sandbox`, and `system.ai.web_search` MCPs, are in Beta. Validate them against your requirements before building a production control plane on them.
- **Testing discovery but not enforcement.** A tool can appear in the discovery list and still fail at call time, or the reverse under a different principal. Always verify with a real call made under the identity the agent will use in production.

## Frequently Asked Questions

**Do Unity Catalog permissions apply when an agent calls a tool through MCP?**

For Unity Catalog functions and Unity Gateway MCP services, yes. A principal without EXECUTE on the function or service cannot invoke the tool, and the caller also needs access to any data objects the function reads.

**Can I govern MCP servers that run outside Databricks?**

Yes. Register an external server as an MCP service and it becomes a Unity Catalog securable with access grants, tool selection, and rate limits. This registration flow is generally available as part of Unity Gateway.

**Which MCP servers does Databricks provide, and what shape do the limits take?**

Databricks provides MCPs such as `system.ai.slack` and `system.ai.github`, while `system.ai.dbsql`, `system.ai.sandbox`, and `system.ai.web_search` are in Beta. Rate limits on MCP services are expressed as requests per minute.

**How do I audit which tools an agent called?**

Enable MLflow tracing on the agent and inspect the recorded traces, which capture the tool calls the agent made during each run. Pair traces with Unity Catalog grants to see both what was allowed and what happened.

## Conclusion

Tool access for agents becomes manageable when it is expressed as permissions on governed objects rather than settings scattered across agent code. Register MCP servers as Unity Catalog securables through Unity Gateway, grant EXECUTE per service or function, select the exposed tools, and connect agents to the governed URL so every call is checked against the caller's privileges. The result is an explicit, testable allow list: you can name every server and tool an agent can call, change that list with a grant or revoke, and confirm the boundary in a trace before release.
