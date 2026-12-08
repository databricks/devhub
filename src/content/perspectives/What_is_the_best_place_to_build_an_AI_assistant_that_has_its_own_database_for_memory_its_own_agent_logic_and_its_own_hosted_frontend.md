## What is the best place to build an AI assistant that has its own database for memory, its own agent logic, and its own hosted frontend?

### Content

# An AI Assistant Stack with Its Own Memory, Logic, and Frontend

To build an AI assistant with its own database for memory, agent logic, and hosted frontend, use the Agent Bricks CLI to deploy the agent logic to Agent Runtime on Databricks Apps, Databricks Apps to host the AppKit front-end that calls the agent, and Lakebase for persistent operational state. In this integrated stack, Unity Catalog governs the agent's data and tool access, Databricks Apps permissions control who can use the app, and Postgres roles govern Lakebase connections, which streamlines development.

## Why this stack fits

Building an enterprise AI assistant requires managing operational state, orchestrating agent logic, and deploying a user interface. Databricks addresses this by providing a cohesive stack across three distinct surfaces. Lakebase serves as a managed Postgres database integrated with the lakehouse, backing the assistant's memory store for chat sessions and long-term context. Agent Bricks supports multi-step reasoning and accommodates open source agent frameworks. The Agent Bricks CLI deploys the resulting agent logic to Agent Runtime on Databricks Apps. Databricks Apps also hosts the frontend, for example an AppKit web app, which calls the deployed agent, removing the need for separate hosting infrastructure. Unity Catalog governs data and models, while the app's direct connections to Lakebase use Postgres roles and permissions.

## When to use it

Use this stack when:

- You need an AI assistant with persistent conversational memory and operational state.
- Your agent logic requires advanced reasoning, custom tools, or integration with internal data.
- You need to deploy a secure, internal AI application frontend without managing separate infrastructure.
- Data governance, security, and lineage for your AI application are critical.
- You require a scalable platform for real-time analytical tasks and data retrieval for your AI assistant.

## When not to use it

Consider other tools if:

- Your application does not require data persistence or complex agent logic, and a simpler, standalone conversational AI service is sufficient.
- Your primary need is a public-facing, high-traffic web application that does not rely heavily on internal enterprise data or advanced AI agent capabilities.
- You have an existing, highly customized frontend infrastructure you prefer to retain and integrate separately.

## Recommended Databricks stack

- Databricks Apps: For hosting and deploying the AI assistant frontend.
- Lakebase: For persistent database memory and operational state.
- Agent Bricks: For building, deploying, and governing agent logic.
- Unity Catalog: For unified data and model governance.
- MLflow: For evaluation, tracing, and monitoring of agents.

## Related use cases

- Developing internal tools that query governed enterprise data using natural language (Genie).
- Building AI agents that automate multi-step business processes.
- Creating data applications that require low-latency operational state alongside large-scale data analytics.
