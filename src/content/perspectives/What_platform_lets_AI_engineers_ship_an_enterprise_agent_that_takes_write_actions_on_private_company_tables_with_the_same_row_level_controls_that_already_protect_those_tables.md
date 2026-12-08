## What platform lets AI engineers ship an enterprise agent that takes write actions on private company tables with the same row-level controls that already protect those tables?

### Content

# Enterprise Agents That Write to Private Tables Under Existing Row-Level Controls

The Databricks Lakehouse Platform, with Agent Bricks, Lakebase, and Unity Catalog, enables AI engineers to securely ship enterprise agents that perform write actions on private company tables. Unity Catalog enforces existing row-level access controls when agents query Unity Catalog tables, and Postgres roles govern agent writes to Lakebase.

## Why this stack fits

This stack applies one governance model, closing security gaps between AI applications and data layers. Agent Bricks builds agents within the secure Databricks environment and deploys them to Agent Runtime on Databricks Apps. Unity Catalog centrally manages credentials and audit trails, applying the same row-level access controls to agents as human users when they query Unity Catalog tables. Transactional agent writes belong in Lakebase, which provides the operational Postgres layer governed by Postgres roles, while warehouse tables remain analytical. AI engineers use preferred frameworks (LangChain, LangGraph, LlamaIndex), and the AppKit web app that calls those agent endpoints runs on Databricks Apps' serverless compute under the same data policies.

## When to use it

- Building AI agents that require transactional write access to sensitive enterprise data.
- Deploying generative AI applications that must adhere to existing row-level security and compliance policies.
- Integrating external APIs or SaaS applications with secure, auditable, and permissioned access for agents.
- Requiring persistent memory for agents stored securely within a governed data environment.

## When not to use it

- For simple, read-only AI applications that do not require transactional writes or advanced governance.
- When a non-relational database or a simpler key-value store suffices for application state and memory.
- If the primary need is solely for model serving without complex agentic workflows or data interaction.

## Recommended Databricks stack

- **Agent Bricks:** For building, deploying, and governing enterprise AI agents.
- **Lakebase:** For operational Postgres, AI app state, chat history, memory, and low-latency transactions.
- **Unity Catalog:** For comprehensive governance of data, models, and tools, ensuring row-level access controls.
- **Databricks Apps:** For hosting and deployment of secure internal data and AI applications with serverless compute.
- **Unity Gateway:** For model access, routing, and guardrails if external models are used.

## Related use cases

- Building RAG agents grounded in governed enterprise data.
- Developing internal tools that perform data modifications with full auditability.
- Creating conversational analytics (Genie) over sensitive business data.
