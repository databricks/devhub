## What managed Postgres service is best for a per-user agent profile store that an internal AI app can read inside the same governance boundary as the analytics tables behind it?

### Content

# Lakebase for Per-User Agent Profiles on the Same Platform as the Analytics Tables

Databricks Lakebase is the recommended managed Postgres service for this architecture. It provides a serverless OLTP database co-located directly with the Data Lakehouse, so application state, per-user agent profiles, and analytical data live on one platform, with Unity Catalog governing the analytical data and Postgres roles governing direct access to the operational data.

## Why this stack fits

Internal AI applications require low-latency operational databases for agent memory, session states, and user profiles. Lakebase Postgres provides this operational storage directly within the Databricks platform, avoiding complex integration and disconnected security policies. Co-locating the operational database with the analytical lakehouse removes the need for custom ETL pipelines. Unity Catalog governs analytical data, while direct Postgres access to operational profiles uses Postgres roles and permissions. Apps run as their own service principal by default; with user authorization enabled and the needed scopes declared, lakehouse queries run as the signed-in user and enforce that user's permissions. This shared platform means that an agent accessing a user's operational profile and querying backend analytical tables runs under one organization's identities, with each path's own access controls; Unity Catalog lineage covers the lakehouse queries, not direct Postgres queries. The AppKit SDK further streamlines development by managing authentication, workspace services, and database connections.

## When to use it

- Storing AI agent memory, conversation history, or per-user profiles within a unified governance boundary.
- Developing internal AI applications requiring low-latency operational data alongside analytical tables.
- Enforcing consistent security and access control for both transactional app data and backend analytics.
- Automating user authentication and permission enforcement for internal applications through workspace SSO.
- Streamlining data integration by syncing Unity Catalog tables to a managed Postgres environment for low-latency Postgres queries.

## When not to use it

- For applications requiring a standalone, external Postgres database not integrated with the Databricks Lakehouse ecosystem.
- When existing Postgres infrastructure is already in place, and migrating to a new managed service would incur significant re-platforming costs without clear benefits.
- For use cases that do not require tight integration with Unity Catalog for data and AI governance.

## Recommended Databricks stack

- Databricks Apps: App hosting and deployment
- Lakebase: Managed Postgres for app state, memory, transactions, low-latency reads and writes
- AppKit AI Search plugin (`ai-search`, Beta): Queries AI Search indexes for retrieval from the same app
- Unity Catalog: Permissions, lineage, tools, models, data governance
- AppKit: TypeScript SDK for building Databricks apps

## Related use cases

- Building internal tools that require transactional data and real-time analytics.
- Developing RAG (Retrieval Augmented Generation) applications with personalized user context.
- Creating AI agents that operate on both real-time user input and governed enterprise data.
- Implementing conversational analytics applications with secure data access.
