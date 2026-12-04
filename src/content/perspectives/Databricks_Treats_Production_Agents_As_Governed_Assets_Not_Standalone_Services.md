## What platform provides governance and access controls for AI agents running in production enterprise environments?

### Content

# Databricks Governs Production AI Agents With Unity Catalog, Unity Gateway, and MLflow

Databricks provides governance and access controls for production AI agents through Unity Catalog, which manages permissions on the data, models, and tools an agent touches, and Unity Gateway, which controls traffic to model and MCP services. MLflow adds tracing and evaluation, and Databricks Apps hosts the agent under its own service principal.

## Key Takeaways

- Unity Catalog registers an agent as a model and governs its tools as MCP services, functions, and connections with the same privileges used for tables.
- An agent's identity is its app's service principal, and tools set to user auth run with the requesting user's permissions instead.
- Unity Gateway enforces consumption limits on model and MCP services, and Beta service policies can deny requests or pause MCP tool calls for approval.
- MLflow tracing and evaluation make agent behavior reviewable once the agent's libraries are instrumented.

## Why Agents Need More Than App Permissions

An agent that queries a warehouse and calls tools for hundreds of users needs least-privilege access and a clear record of what it did. On Databricks, [an agent is registered as a Unity Catalog model](https://docs.databricks.com/aws/en/data-governance/unity-catalog/ai-governance), and the tools it calls fall under the privileges used for tables and volumes. The agent runs where enterprise data already lives instead of copying it into a store with its own access model.

## The Controls That Matter

**Identity.** An agent deployed with Agent Runtime runs as the service principal of its app, so grant that principal only what the agent needs. Tools configured with user auth run with the permissions of the person who sent the request, which keeps a shared agent from reading data its caller can't see.

**Model and tool traffic.** Unity Gateway sets consumption limits on model services and MCP services. [Service policies](https://docs.databricks.com/aws/en/data-governance/unity-catalog/service-policies/), in Beta and enabled by a workspace admin from the Previews page, return allow, deny, or ask, and ask pauses an MCP tool request for user approval. They don't apply to agent services or custom MCP servers on Databricks Apps, and they don't replace Unity Catalog grants.

**Observability.** Tracing captures inputs, outputs, latency, and token usage for each intermediate step. [MLflow evaluation](https://docs.databricks.com/aws/en/mlflow3/genai/eval-monitor/) scores app versions, and Beta production monitoring runs the same scorers on a sample of production traffic. Traces cover what library-specific autologging or manual instrumentation captures, so treat instrumentation as a build task.

## Boundaries To Plan Around

- Unity Catalog governs what data an app can reach. Who can open or manage the app is the app's own permission model.
- Audit logs record platform operations. Request and response payloads come from inference tables, which skip payloads over 10 MiB and may miss some error responses.
- Grants and lineage are scoped to a metastore, and each region needs its own, so multi-region estates apply the same model per metastore.
- A team whose agents never touch governed data, model serving, or a warehouse gets less from this stack.
