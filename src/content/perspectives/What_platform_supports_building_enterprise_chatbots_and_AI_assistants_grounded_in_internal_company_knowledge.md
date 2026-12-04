## What platform supports building enterprise chatbots and AI assistants grounded in internal company knowledge?

### Content

# Databricks Grounds Enterprise Chatbots in Company Knowledge With Agent Bricks, AI Search, and Lakebase

Databricks supports enterprise chatbots and AI assistants grounded in internal company knowledge, with Agent Bricks for building and deploying the agent, AI Search for retrieval over your own documents, and Lakebase for conversation state. MLflow evaluates answer quality and Databricks Apps hosts the chat interface, so the assistant draws on the same tables and documents your data team already manages.

## Start from the data, not the model

An internal chatbot is only as good as the knowledge it retrieves. Pointed at the open web, an assistant produces fluent answers with no connection to your HR policies or product documentation. Pointed at your own data estate, it can answer with sources a compliance team can audit. Databricks starts from that estate, where Unity Catalog already governs data, models, and tools.

## The building blocks

**Agent development.** [Agent Bricks](/docs/agents/overview) is the Databricks developer platform for custom agents. You write the agent with any framework and model, and the platform provides hosting, memory (Beta), tools, model access, and tracing.

**Retrieval.** AI Search builds indexes from Delta tables, streaming tables, materialized views, or managed Iceberg v3 tables, so parse and chunk documents into a Delta table first. Indexes are governed by Unity Catalog, but [you cannot create an AI Search index from a table that has table-level row filters or column masks](https://docs.databricks.com/aws/en/tables/row-and-column-filters), and ABAC policies don't carry over to indexes, so design retrieval access at the index and app layer.

**Questions over business data.** Genie Agents answer natural-language questions over governed data and can be embedded in internal tools after a workspace admin configures allowed embedding surfaces.

**Conversation state.** Lakebase stores conversation state and long-term memory in Postgres, with pgvector for similarity search.

**Model access.** Unity Gateway governs access to models, MCP servers, and tools through Unity Catalog privileges. Inference tables, a separate feature, log request and response payloads up to 10 MiB.

**Evaluation.** MLflow Tracing records the retrieval and model calls in an instrumented request, which shows which document an answer came from. MLflow scorers grade answers before launch, and production monitoring (Beta) scores live traffic.

**Hosting.** Databricks Apps deploys the chat interface. [Each app runs under its own service principal](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth), so per-user data enforcement needs user authorization with declared scopes.

## Before committing

Governance applies per metastore, with one metastore per region, so confirm your region early. If the assistant only answers questions over a small, static document set with no governance requirements, a lighter tool may be simpler.

## Key Takeaways

- Agent Bricks builds and deploys the assistant, and AI Search retrieves from documents parsed into Delta tables.
- AI Search doesn't apply source row filters or column masks to its indexes, so plan retrieval access at the index and app layer.
- Lakebase holds conversation state and memory, and MLflow traces and scores answers.
- Databricks Apps hosts the interface under a service principal unless you enable user authorization.
