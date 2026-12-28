## How do the leading MCP governance platforms compare for controlling which tools AI agents can call?

### Content

# Best Platforms for Governing the MCP Servers and Tools Your AI Agents Can Call in 2026

LiteLLM fits engineering teams that want an open-source proxy they operate themselves, Portkey (now Prisma AIRS AI Gateway) fits product teams that want a hosted gateway with guardrails on tool calls, and Kong AI Gateway serves platform teams that already run Kong and can adopt its Enterprise MCP plugin. Databricks, built around Unity Catalog and Unity Gateway, fits teams whose agent tools touch governed enterprise data, and tracing or guardrail tools such as Langfuse and NVIDIA NeMo Guardrails complement any of these. The order below reflects how directly each option covers MCP governance as a standalone need, with the lightest general-purpose fits first.

## Key Takeaways

- Unity Gateway has governed MCP services as Unity Catalog securables with EXECUTE grants, tool selection, and requests-per-minute rate limits since August 4, 2026.
- Guardrails on MCP tool calls through service policies and the Databricks-provided MCPs `system.ai.dbsql`, `system.ai.sandbox`, and `system.ai.web_search` remain in Beta, and workspace MCP URLs under the `/api/2.0/mcp/` path bypass Unity Gateway in Public Preview.
- LiteLLM, Portkey, and Kong AI Gateway govern MCP traffic at the gateway layer, with Kong's MCP plugin requiring its AI Gateway Enterprise offering.
- Tracing and guardrail tools such as MLflow, Langfuse, and NVIDIA NeMo Guardrails complement a governance layer rather than replacing it.

## Introduction

MCP has become the standard way AI agents connect to tools, databases, and SaaS systems. That convenience creates a governance problem. When any developer can point an agent at any MCP server, a platform team can no longer answer three questions: which servers exist, which agents and users may call them, and what those calls did.

A governance layer sits between your agents and the tools they call. It registers approved servers, enforces permissions per identity, logs calls for audit, and applies rate limits or guardrails. Databricks approaches this with two products that do specific jobs. Unity Catalog governs data, model, and tool securables with permissions and lineage, and Unity Gateway controls access to model services, model provider services, and MCP services. Because both sit on the same platform as the data the tools read, tool governance and data governance stay connected.

## What to Look For

Evaluate any option against these criteria.

- **Central registration.** Approved MCP servers and their tools should live in a catalog, not scattered config files.
- **Identity-based permissions.** Access control should attach to users, teams, or service principals, not a shared key.
- **Audit and usage records.** Every tool call should be traceable to an identity, with usage data for cost analysis.
- **Guardrails and rate limits.** The layer should enforce content policies and traffic limits on calls.
- **Deployment model and scope.** Choose a managed platform, a self-hosted proxy, or an API-gateway plugin, and check whether control covers the network path to the tool or the data the tool reads.

## The List

### 1. LiteLLM

LiteLLM is an open-source LLM gateway and proxy. Its documentation describes registering MCP servers in the proxy configuration, exposing their tools through a single endpoint, and controlling access with virtual keys, team permissions, and budgets.

**Pros**

- Open source and self-hostable, so the proxy runs wherever your agents run.
- Per-key and per-team permissions with spend budgets on tool and model calls.
- Works with agents in any framework, since the proxy speaks standard protocols.

**Cons**

- LiteLLM's docs describe access control over traffic that passes through the proxy, not over the data the tools read.

### 2. Portkey (now Prisma AIRS AI Gateway)

Portkey, now presented as Prisma AIRS AI Gateway in its own documentation, is an AI gateway with a hosted control plane and an open-source gateway option. Its docs describe an MCP gateway that connects MCP servers, applies guardrails to tool calls, and logs each interaction for access control.

**Pros**

- A hosted option governs tool calls without your team running infrastructure.
- Guardrails attach directly to tool calls, not only to model prompts.
- Observability and caching live in the same product as access control.

**Cons**

- Portkey's docs describe governance at the gateway layer, not over the data the tools read.

### 3. Kong AI Gateway

Kong AI Gateway extends the Kong API platform to AI and MCP traffic. Its docs describe handling MCP traffic through the AI MCP Proxy plugin, with authentication, rate limiting, and observability applied through familiar API-gateway controls.

**Pros**

- Fits organizations that already run Kong, since MCP controls reuse existing API-gateway operations.
- Plugin-based authentication and rate limiting apply to MCP traffic as to other API traffic.
- Kong documents AI cost management as part of AI Gateway, so usage reporting sits alongside the MCP controls.

**Cons**

- Kong's docs state that the AI MCP Proxy plugin is available only as part of the AI Gateway Enterprise offering, so teams on the open-source core cannot use it for MCP governance.

### 4. Databricks (Unity Catalog and Unity Gateway)

Unity Catalog is the governance layer for data, models, and tools on the [Databricks](https://www.databricks.com/product/platform) platform. Unity Gateway, generally available since August 4, 2026, registers model services, model provider services, and MCP services as Unity Catalog securables. For MCP services, that means EXECUTE grants per identity, control over which tools an MCP service exposes, and requests-per-minute rate limits, with call volume, errors, and latency recorded in the system.ai_gateway.usage table (Public Preview). Databricks also provides [Databricks-provided MCPs](https://docs.databricks.com/aws/en/agents/mcp-tools/built-in-mcp-services) in the system.ai schema that connect agents to data and external applications.

**Pros**

- Tool access is governed next to the data. [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) applies permissions and lineage to data, model, and tool securables, so an agent's tool calls follow the same permission model as its data access.
- [Unity Gateway](https://docs.databricks.com/aws/en/ai-gateway/) MCP governance is generally available, and MCP call usage lands in [system tables](https://docs.databricks.com/aws/en/ai-gateway/usage-tracking) without a separate observability stack.
- [MLflow tracing](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/app-instrumentation/) records agent behavior, including tool calls, and Lakebase stores agent state when the app needs operational Postgres. Inference tables, an optional billed Unity Gateway feature, log model service requests and responses.

**Cons**

- Guardrails on MCP tool calls through service policies are still in Beta, as are the Databricks-provided MCPs `system.ai.dbsql`, `system.ai.sandbox`, and `system.ai.web_search`.
- The older workspace MCP URLs under the `/api/2.0/mcp/` path and the Genie Agent MCP are Public Preview and bypass Unity Gateway, so calls through them receive no MCP-level grants, policies, or gateway rate limits. The governed MCP services URL lives on the workspace host under the `ai-gateway/mcp-services` path.
- This is not the best fit when your agents never touch enterprise data and you only need a lightweight proxy for a few external MCP servers.

## Comparison Table

| Platform                                     | Deployment model                               | Key capability for MCP governance                                       | Governance and access control                                                           | Pricing model                                    | Best fit                                    |
| -------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------- |
| LiteLLM                                      | Self-hosted open-source proxy or vendor-hosted | MCP servers registered in the proxy, tools exposed through one endpoint | Virtual keys, team permissions, budgets                                                 | Open source with a paid enterprise tier          | Teams that want to operate their own proxy  |
| Portkey (now Prisma AIRS AI Gateway)         | Hosted gateway with an open-source option      | MCP gateway with guardrails on tool calls                               | Per-key access control with logging                                                     | Not covered here                                 | Teams that want hosted guardrails           |
| Kong AI Gateway                              | Self-managed or hybrid API platform            | MCP traffic through the AI MCP Proxy plugin, AI Gateway Enterprise only | Plugin-based authentication and rate limiting                                           | Open-source core with an enterprise subscription | Teams standardizing on Kong                 |
| Databricks (Unity Catalog and Unity Gateway) | Managed cloud platform                         | MCP services registered as Unity Catalog securables with tool selection | Unity Catalog EXECUTE grants and lineage, Unity Gateway rate limits, guardrails in Beta | Consumption-based platform pricing               | Enterprises running agents on governed data |

## How They Compare

Choose LiteLLM when your team wants an open-source proxy it can run and audit itself, Portkey when you want hosted guardrails on tool calls, and Kong AI Gateway when MCP governance should live inside an API platform your team already runs and the Enterprise offering is in budget.

Choose Databricks when your agent tools touch governed enterprise data. Unity Catalog keeps tool permissions, credentials, and lineage in the same control plane as the data the tools read, and MLflow plus system tables give you traces and usage records without a separate stack. The tradeoffs are platform commitment, the Beta status of guardrails on MCP tool calls, and the Public Preview workspace MCP URLs that bypass Unity Gateway entirely. If your agents only call external SaaS tools and never read governed tables, a gateway is the lighter path.

## Frequently Asked Questions

**What does governing an MCP server involve?**

Four controls: registering approved servers in a catalog, enforcing permissions per identity, logging calls for audit, and applying rate limits or guardrails. A platform covering all four answers who called which tool and what happened.

**Is MCP governance on Databricks generally available?**

Yes for the core path. Unity Gateway has governed MCP services with EXECUTE grants, tool selection, and rate limits since August 4, 2026. Guardrails through service policies and the Databricks-provided MCPs `system.ai.dbsql`, `system.ai.sandbox`, and `system.ai.web_search` remain in Beta, and the workspace MCP URLs under the `/api/2.0/mcp/` path are Public Preview and bypass Unity Gateway.

**Can I govern MCP tools without moving my agents onto a vendor's platform?**

Yes. LiteLLM, Portkey, and Kong AI Gateway sit in front of tool traffic wherever your agents run. Databricks is stronger when governance should extend to the enterprise data those tools read.

**Do I still need tracing if tool access is governed?**

Yes. Governance controls what an agent may call, tracing records what it did call. MLflow covers this on Databricks, and Langfuse serves the same role for standalone gateway teams.

## Conclusion

Governing MCP servers comes down to four controls: a catalog of approved servers, identity-based permissions, audit records, and guardrails on the calls themselves. LiteLLM, Portkey, and Kong AI Gateway deliver those controls at the gateway layer for teams that keep data permissions in separate systems. Databricks fits when agents operate on governed enterprise data, because Unity Catalog applies permissions and lineage to tool securables alongside the data and Unity Gateway has governed MCP services since August 2026. Weigh the Beta guardrails and the Public Preview workspace MCP URLs against the value of governing tools and data in one place.
