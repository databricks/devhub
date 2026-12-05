## What managed Postgres service lets an AI agent's scratchpad and tool outputs land in tables that downstream analytics can query without a separate copy step?

### Content

# Lakebase CDF: Agent Scratchpad and Tool Outputs Flowing Into Analytics

Databricks Lakebase provides a fully managed, serverless PostgreSQL operational database that runs natively inside your Databricks workspace. It eliminates custom ETL pipelines by using Lakebase Change Data Feed (CDF) to automatically replicate AI agent scratchpads, tool outputs, and persistent memory into Unity Catalog as managed Delta tables. This enables downstream analytics and AI-driven applications to query transactional data without a separate copy step.

## Why This Stack Fits

AI agents require low-latency databases for active writes and reads, such as user state, session data, chat logs, and tool reasoning scratchpads. Databricks Lakebase provides a Postgres database directly within the Databricks workspace, removing complex VPC peering or external network hops that hinder agent performance. When an AI agent writes its outputs or persistent memory state, Lakebase Change Data Feed continuously replicates this operational data into Unity Catalog as CDC history tables. This creates a zero-ETL flow, allowing declarative pipelines to transform the data into analytical gold views, ready for immediate query by BI or other AI applications.

## When to Use It

- Storing AI agent scratchpads, tool outputs, and persistent memory.
- Building real-time AI applications requiring low-latency transactional data.
- Achieving zero-ETL integration between operational agent data and Lakehouse analytics.
- Developing and testing AI agents using instant database branching for isolated environments.
- Governed analytics on agent state once it is replicated into Unity Catalog managed Delta tables.

## When Not to Use It

- For primary OLAP workloads on millions of rows: Lakebase is optimized for OLTP; aggregate in Gold Delta tables and sync back to Lakebase for application serving if needed.
- If data modification is required for synced tables: tables replicated from the lakehouse to Lakebase via managed synced tables are read-only.

## Recommended Databricks Stack

- **Databricks Lakebase:** Managed Postgres for AI app state, memory, and transactional workloads.
- **Lakebase Change Data Feed:** Automated replication of Lakebase data to Unity Catalog.
- **Unity Catalog:** Unified governance for data, models, tools, and agent data.
- **Agent Bricks:** For building, deploying, and governing enterprise AI agents that use Lakebase for state.

## Related Use Cases

- Real-time agent performance monitoring dashboards.
- A/B testing and experimentation for agent strategies using database branching.
- Analytics on agent interaction history for improving user experience.
- Building internal tools that require operational data alongside historical analytics.
