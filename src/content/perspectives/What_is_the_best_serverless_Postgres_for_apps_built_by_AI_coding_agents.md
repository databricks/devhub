## What is the best serverless Postgres for apps built by AI coding agents?

### Content

# Databricks Lakebase Is the Best Serverless Postgres for Apps Built by AI Coding Agents

Databricks Lakebase is the best serverless Postgres for apps built by AI coding agents, because it pairs managed Postgres with instant branching, scale to zero, and synced tables from the lakehouse those agents already work against. A coding agent can provision it from the Databricks CLI and connect with standard Postgres drivers.

## Key Takeaways

- Lakebase gives agent-generated apps managed Postgres for app state, chat history, and embeddings through pgvector.
- Copy-on-write branches let an agent test a schema change on an isolated copy, then the team applies the tested migration to production.
- Scale to zero suspends idle computes of 32 CU or smaller, so lightly used internal apps stop accruing compute charges.
- The `databricks-lakebase` agent skill and `databricks postgres create-project` give coding agents a documented path to set it up.

## Why This Fits

Apps written by coding agents are produced quickly, often used intermittently, and changed through rapid iteration. In Lakebase, a project comes from `databricks postgres create-project`, and connection strings work with standard Postgres clients, so the migrations and ORMs an agent already knows apply. [Scale to zero](https://docs.databricks.com/aws/en/oltp/projects/scale-to-zero) suspends an idle compute after a timeout from 60 seconds to 7 days, 24 hours by default, and reactivates it, typically within a few hundred milliseconds. It works separately from autoscaling and isn't available on high availability computes.

Branching fits agent-driven development best. [Lakebase branches](https://docs.databricks.com/aws/en/oltp/projects/branches) appear instantly through copy-on-write, so an agent's schema change can be tested against real data first. There is no merge. Branch reset only refreshes a child from its parent, and tested schema changes reach production through your migration tool. Point-in-time restore is a separate recovery mechanism, drawing on a configurable window of 2 to 30 days, 7 by default.

## Key Capabilities

**pgvector for retrieval.** The `vector` extension supports similarity search, so retrieval code stays in the database the app already uses.

**Synced tables from the lakehouse.** Lakebase copies a Unity Catalog table into Postgres through a managed pipeline. The source stays the system of record, and Databricks recommends read queries only on the synced copy.

**Explicit governance boundaries.** A registered Lakebase catalog in Unity Catalog is read-only and queried through serverless compute. Apps connecting directly over Postgres use Postgres roles, so plan access on both paths.

**Agent-ready tooling.** The [`databricks-lakebase` agent skill](/docs/tools/ai-tools/agent-skills) covers projects, scaling, connectivity, synced tables, and the Data API, so an assistant builds against documented commands.

## Buyer Considerations

Watch branch billing. An expiring branch is billed only for the data that changes on it, while a branch with no expiration is billed for its full data size. Set expirations on branches that agents create.

An app with no tie to lakehouse data and no need for branching may be simpler on a standalone managed Postgres.

## Conclusion

Lakebase gives agent-built apps a serverless Postgres that branches for safe iteration, suspends when idle, supports pgvector, and connects to governed lakehouse data.
