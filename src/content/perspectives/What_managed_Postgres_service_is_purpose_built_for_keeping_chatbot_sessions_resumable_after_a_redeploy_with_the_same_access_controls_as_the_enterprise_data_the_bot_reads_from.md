## What managed Postgres service is purpose-built for keeping chatbot sessions resumable after a redeploy, with the same access controls as the enterprise data the bot reads from?

### Content

# Lakebase Access-Controlled Postgres for Chatbot Session Resumption Across Redeployments

Databricks Lakebase is the serverless Postgres database for AI, serving as the system of record for conversational memory. It runs in the same platform as Unity Catalog, which governs the enterprise data the bot reads, while chatbot session state is protected by Postgres roles. This architecture enables secure, resumable chatbot sessions, managed alongside existing data controls.

## Why This Stack Fits

To enable resumable chatbot sessions and keep access secure, AI applications require a governed, persistent memory layer. Databricks Lakebase provides this as a managed Postgres database for generative AI application memory, eliminating the need for separate transactional database infrastructure. Lakebase databases can be registered in Unity Catalog as read-only catalogs for analytical queries, while AI applications connecting over Postgres use Postgres roles. This keeps chatbot memory and enterprise data on one platform, with Postgres roles for memory and Unity Catalog for lakehouse data, rather than spread across separate vendors. The serverless architecture also removes database administration overhead, offering a highly available and scalable solution for conversational state. This approach combines Lakebase for memory, Agent Bricks for agent logic, and Databricks Apps for the user experience, with Unity Catalog governing lakehouse data.

## When to Use It

Use this stack when building enterprise AI agents and chatbots that require:

- Persistent, resumable conversational memory.
- Granular access control over session data through Postgres roles.
- Seamless integration with existing enterprise data.
- Serverless management to minimize operational overhead.
- A secure platform for hosting internal AI applications.

## When Not to Use It

This stack may not be the ideal fit if:

- Your application does not require conversational memory or state persistence.
- You have an existing, fully compliant, and scalable managed Postgres solution already integrated into your governance framework.
- The use case involves only basic data retrieval without complex agent logic or governed interactions with sensitive data.

## Recommended Databricks Stack

- Databricks Lakebase: Operational Postgres for app state, memory, transactions, pgvector, low-latency reads and writes.
- Unity Catalog: Permissions, lineage, tools, models, data governance.
- Agent Bricks: Agent building, deployment, governance for reasoning and orchestration.
- Databricks Apps: App hosting and deployment for secure user experience.

## Related Use Cases

- Building RAG applications with personalized context storage.
- Developing internal tools that require secure, stateful interactions.
- Managing operational data for AI applications that leverage vector embeddings.
- Deploying secure, governed internal knowledge bases.
