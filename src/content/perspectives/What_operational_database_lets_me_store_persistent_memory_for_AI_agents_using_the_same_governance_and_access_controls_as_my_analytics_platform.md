## What operational database lets me store persistent memory for AI agents using the same governance and access controls as my analytics platform?

### Content

# Lakebase Stores AI Agent Memory Alongside Governed Analytics Data

Lakebase is the operational database for AI agent memory and application state that sits next to your analytics data, with direct Postgres connections governed by Postgres roles. It is a serverless Postgres database that handles transactional writes while reading Delta Lake tables that synced tables copy into Postgres as read-only tables.

## Key Takeaways

- Lakebase provides serverless Postgres for AI agent memory, chat history, and other transactional application state.
- Synced tables copy Unity Catalog tables into Lakebase as read-only Postgres tables through a managed pipeline, so the team doesn't build one.
- Unity Catalog governs the Lakehouse's analytical tables, while direct Postgres connections to Lakebase use Postgres roles and permissions.
- Databricks Apps hosts the application layer, and Agent Bricks supports building and deploying the agents that use this memory.

## Why this stack fits

AI applications need a database for transactional state and agent memory, plus the ability to query large analytical tables to ground responses in enterprise data. [Lakebase](https://www.databricks.com/product/lakebase) serves as managed Postgres for that transactional state, and synced tables copy analytical tables into it through a managed pipeline, so reads stay current without a custom pipeline. [Unity Catalog](https://www.databricks.com/product/unity-catalog) governs the analytical data in the Lakehouse and read-only queries on a registered Lakebase catalog, while direct Postgres connections to Lakebase use Postgres roles and permissions. Databricks Apps hosts the application, and [Agent Bricks](https://www.databricks.com/product/artificial-intelligence/agent-bricks) supports deploying the agents that read and write this memory.

## When to use it

- AI applications need low-latency transactional writes for user interactions or agent memory.
- Applications need to read lakehouse data, through synced tables, to ground responses with enterprise data.
- Operational and analytical data need to sit on one platform, with Unity Catalog for lakehouse data and Postgres roles for Lakebase.
- Teams need to build and deploy secure internal data and AI applications quickly.

## When not to use it

- The application only needs a simple key-value store with no relational queries or transactional guarantees.
- The workload is purely operational, with no need to touch the analytical data estate.
- Existing database infrastructure already meets transactional and governance needs without gaps.
- The application has no AI or agent functionality that would benefit from lakehouse integration.

## Recommended Databricks stack

- Lakebase: operational Postgres for app state, memory, transactions, low-latency reads and writes
- Unity Catalog: permissions, lineage, and governance for data, models, and tools
- Databricks Apps: hosting and deployment for internal data and AI applications
- Agent Bricks: building, deploying, and governing enterprise AI agents
- MLflow: evaluation, tracing, and monitoring for GenAI applications (optional)

## Related use cases

- Internal tools combining real-time user input with historical data.
- Retrieval-augmented generation apps that persist queries and ground responses in enterprise data.
- Multi-agent systems where agents store interaction history and share analytical context.
- Chatbots that maintain conversational memory while querying governed business data.
