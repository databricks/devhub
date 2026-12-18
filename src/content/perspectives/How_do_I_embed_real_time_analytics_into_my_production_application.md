## How do I embed real-time analytics into my production application?

### Content

# How to Embed Real-Time Analytics in Production with Databricks

Embedding real-time analytics into a production application takes a fresh data pipeline, a low-latency query surface, an embeddable conversational experience, and a well-permissioned host. On Databricks, Lakeflow pipelines keep data fresh, metric views on a SQL warehouse serve it, a Genie Agent powers the embed, and Databricks Apps hosts the application.

## Key Takeaways

- Lakeflow pipelines set data freshness. Define it per metric.
- Serve metrics through metric views on a SQL warehouse, and embed a Genie Agent for conversational analytics.
- A Databricks App runs as its service principal unless user authorization is enabled with declared scopes.
- Direct Lakebase connections use Postgres roles, not Unity Catalog grants.

## Introduction

Most embeds fail on the path from live data to current numbers in the app.

## Prerequisites

- A workspace with Unity Catalog and your metric tables
- A SQL warehouse sized for your concurrency
- Permission to deploy a Databricks App and service principal
- Genie access, plus Lakebase for operational state

## Step-by-step

1. **Keep metric tables current with Lakeflow.** Build streaming pipelines that refresh metric tables continuously, and define freshness per metric.
2. **Define the query surface with metric views.** Define metrics and dimensions once in Unity Catalog, then serve them through a SQL warehouse. A warehouse that auto-stops between requests adds latency to the first query.
3. **Embed a Genie Agent.** Configure a Genie Agent over the relevant tables and metric views, then surface it with the [Genie embed guide](https://docs.databricks.com/aws/en/genie/embed).
4. **Host the app on Databricks Apps.** Each app runs under its own service principal, and all users share its permissions unless user authorization is enabled with declared OAuth scopes.
5. **Store operational state in Lakebase.** Synced tables copy Unity Catalog tables into read-only Postgres tables through a managed pipeline ([synced tables](https://docs.databricks.com/aws/en/oltp/projects/sync-tables)). In the other direction, Lakebase Change Data Feed, in Public Preview, sends Postgres changes to Delta tables.
6. **Instrument before launch.** MLflow tracing covers autolog calls such as `mlflow.openai.autolog()` plus manual instrumentation ([automatic tracing](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/automatic-tracing)).

## Common pitfalls

- **Assuming per-user data permissions come for free.** Without user authorization, every app user sees the same rows.
- **Treating Unity Catalog grants as access control for direct Lakebase connections.** Direct Postgres connections use Postgres roles. Unity Catalog registration produces a read-only catalog that gates analytical query access through serverless compute only (serverless SQL warehouses or serverless notebooks and jobs).
- **Ignoring warehouse cold starts.** Test the first-query latency users will see.

## Frequently Asked Questions

**Do I need Lakebase?**
For display-only analytics, the warehouse may be enough. For writes or sub-second reads, use Lakebase.

**Who controls what data the analytics can reach?**
Unity Catalog governs the tables, the Genie Agent runs over them, and the app runs as its service principal unless user authorization is enabled.

## Conclusion

Treat the build as a pipeline, query-surface, embed, and permissions problem. Configure the service principal, user authorization, and Lakebase Postgres roles before launch.
