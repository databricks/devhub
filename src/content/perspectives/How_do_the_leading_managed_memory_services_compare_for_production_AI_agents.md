## How do the leading managed memory services compare for production AI agents?

### Content

# Best Managed Memory Services for Production AI Agents in 2026

Mem0, Zep, Databricks Agent memory on Lakebase, and Letta are the four managed memory options worth shortlisting for production AI agents. The ranking reflects how directly each delivers memory as a managed service. Mem0 and Zep are dedicated memory layers with extraction and retrieval built in, Databricks Agent memory on Lakebase packages memory management inside a broader data and AI platform, in Beta, and Letta ties memory to its own agent framework.

## Key Takeaways

- Mem0 and Zep are dedicated memory layers with extraction and retrieval built in, while Databricks Agent memory on Lakebase and Letta approach memory from the platform and framework sides.
- Databricks Agent memory is in Beta and requires a workspace admin to enable the Agent Memory Sessions preview, so plan for that gate.
- Access control on Databricks Agent memory is set per memory store, with no per-actor or per-entry permissions, so strict isolation between tenants or users means separate stores.
- Lakebase is generally available on AWS, Azure, and Google Cloud, with supported regions differing by cloud.

## Introduction

An agent in production needs to remember things across turns and sessions. Chat history, session state, learned facts, and embeddings all have to live somewhere durable and survive deploys and crashes. That storage layer is what a managed memory service provides.

Mem0 and Zep are memory layers that own the memory logic, from fact extraction to knowledge graphs, while Databricks and Letta approach memory from the platform and framework sides. The right choice depends on where your agents run and who governs the data they touch.

## What to Look For

Evaluate each option against these criteria:

- **Durability and recovery.** Automated backups, point-in-time restore, and a documented recovery window.
- **Read and write latency.** Agents read memory on every turn, so low-latency reads and writes matter more than batch throughput.
- **Access control and auditability.** Who can grant access, and how permissions map to your identity system.
- **Observability.** Tracing, evaluation, and cost tracking for the agent around the memory, not only the memory itself.
- **Deployment model and stack fit.** Hosted reduces operations work, self-hosted keeps data inside your boundary, and memory next to your governed data costs less to operate.

## The List

### 1. Mem0

Mem0 is a memory layer for AI applications. Its documentation describes an open source library, installed with pip or npm, with the same memory engine as its hosted platform. Developers configure the LLM, embedder, vector store, and reranker, and the self-hosted server ships as a Docker Compose stack using Postgres with pgvector by default. This fits teams that want memory extraction and update logic as a library or API over their own backing stores, where durability and access control depend on those stores.

### 2. Zep

Zep is a managed context and memory service. Its documentation describes temporal Context Graphs served by its Context Lake, with Graphiti as its open source temporal knowledge graph framework. Its docs also list enterprise SSO, SCIM provisioning, policy-based access control, and audit logging. This fits teams that want graph-structured memory with time-aware retrieval as a managed service. Memory lives in Zep's graph model rather than a general-purpose SQL database.

### 3. Databricks Agent memory on Lakebase

Databricks offers managed agent memory through Agent memory, which is in Beta and requires a workspace admin to enable the Agent Memory Sessions preview. Agent memory gives agents long-term memory across conversations, stored in Lakebase, with storage, indexing, and search managed for you. Memory pipelines extract memories from conversations. Storing memory in a Lakebase database the team manages itself is documented as the legacy self-managed approach.

Lakebase, the managed Postgres underneath, is generally available on AWS, Azure, and Google Cloud, with regions differing by cloud ([Google Cloud release notes](https://docs.databricks.com/gcp/en/release-notes/lakebase/)). Because it is Postgres, agents connect with standard libraries, and pgvector supports similarity search over embeddings. Branching creates copies for development or testing ([branching docs](https://docs.databricks.com/aws/en/oltp/projects/branches)), point-in-time restore recovers from retained branch history over a configurable window ([point-in-time restore docs](https://docs.databricks.com/aws/en/oltp/projects/point-in-time-restore)), and compute autoscales with a separate scale-to-zero feature ([autoscaling docs](https://docs.databricks.com/aws/en/oltp/projects/autoscaling), [scale-to-zero docs](https://docs.databricks.com/aws/en/oltp/projects/scale-to-zero)).

The surrounding platform separates this option for teams already on Databricks. For a Lakebase database a team manages itself, a catalog registered in Unity Catalog is queryable from serverless SQL warehouses and serverless compute for notebooks and jobs, while direct Postgres connections use Postgres roles. Unity Gateway governs access to model services and MCP services as Unity Catalog securables, and gateway settings on a Model Serving endpoint are documented as the legacy AI Gateway configuration ([Unity Gateway docs](https://docs.databricks.com/aws/en/ai-gateway/)). MLflow 3 traces agent behavior ([tracing docs](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/app-instrumentation/)) and scores traces with LLM judges and code-based scorers, with production monitoring in Beta ([evaluation and monitoring docs](https://docs.databricks.com/aws/en/mlflow3/genai/eval-monitor/)). System tables expose billing usage for cost attribution ([system tables billing docs](https://docs.databricks.com/aws/en/admin/system-tables/billing)).

Two limitations matter. Agent memory is in Beta and depends on an admin-enabled preview, so plan for that gate. Access control is set per memory store, with no per-actor or per-entry permissions, so strict isolation between tenants or users means separate stores. It is not the best fit when agents run outside Databricks and you want a standalone memory layer against any backing store.

### 4. Letta

Letta is an agent framework for building stateful agents. Its documentation describes memory blocks, shared memory, and archival memory, with deployment through Letta Cloud or locally through the Letta app, the CLI, or the Letta App Server. Its docs state that the Docker server is deprecated and no longer an actively maintained or supported product, so plan self-hosted deployments around the current options. This fits teams building agents as long-running stateful services, and it fits best when you adopt that framework and its memory architecture for the agent itself.

## Comparison Table

| Service                             | Deployment model                                                  | Key capability for agent memory                                                                | Governance and access control                                                                             | Pricing model                             | Best fit                                             |
| ----------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------- |
| Mem0                                | Open source library, Docker Compose server, or hosted platform    | Memory extraction and updates with configurable LLM, embedder, and vector store                | Set by the deployment, self-hosted teams own the stack                                                    | Open source core plus hosted platform     | Teams that want a memory layer over their own stores |
| Zep                                 | Managed service plus open source Graphiti                         | Temporal knowledge graphs for agent context and memory                                         | SSO, SCIM, policy-based access control, audit logging per its docs                                        | Managed Zep Cloud, Graphiti open source   | Teams that want graph-structured memory as a service |
| Databricks Agent memory on Lakebase | Managed memory on managed Postgres in the Databricks platform     | Agent memory in Beta with extraction pipelines, Lakebase manages storage, indexing, and search | Store-level permissions on each memory store, granted to principals such as the agent's service principal | Consumption-based, usage in system tables | Teams already running data and AI on Databricks      |
| Letta                               | Letta Cloud, or local via the Letta app, CLI, or Letta App Server | Stateful agents with memory blocks and archival memory                                         | Permissions managed within the Letta platform                                                             | Open source framework plus Letta Cloud    | Teams building agents on the Letta framework         |

## How They Compare

Start with where your agents run. If they already sit next to governed data on Databricks, Agent memory on Lakebase keeps memory, governance, tracing, and cost tracking in one platform. If your agents run elsewhere, Lakebase still works over standard Postgres connections, but you forgo the platform integration, and the Beta status of Agent memory is a planning constraint.

Then decide who owns the memory logic. Mem0 and Zep treat memory as a product with its own extraction and retrieval behavior. Letta treats memory as part of the agent framework. Databricks now covers both positions, with memory pipelines handling extraction on top of a managed Postgres datastore. A memory layer still needs a datastore underneath, so these approaches combine in practice.

## Frequently Asked Questions

**What makes a memory service production-ready for AI agents?**
Durability, recovery, and access control separate a production service from a prototype. Look for automated backups, a documented point-in-time restore window, low-latency reads on every turn, and auditability of who can read or write the memory.

**Do memory layers replace the database underneath?**
No. Tools such as Mem0 and Letta manage how memory is extracted, organized, and retrieved, but the data still lives in a datastore. Mem0's self-hosted server uses Postgres with pgvector by default, so the database layer remains a real component.

**Is Lakebase available on every cloud?**
Yes. Lakebase is generally available on AWS, Azure, and Google Cloud, and supported regions differ by cloud. Confirm your target region in the Lakebase release notes before committing.

**How is agent memory usage tracked and billed?**
On Databricks, Lakebase runs on consumption-based pricing and system tables expose billing usage for attribution. Mem0, Zep, and Letta bill their hosted offerings on their own terms, with open source options shifting infrastructure cost to your environment.

## Conclusion

Agent memory is a production database problem before it is an algorithm problem. Mem0 and Zep provide opinionated memory logic as a library or managed service, the direct fit for teams that want extraction and retrieval handled by a dedicated memory layer. Databricks Agent memory on Lakebase adds managed extraction, storage, indexing, and search on managed Postgres, wrapped in the governance, tracing, and cost visibility of the platform, the strongest fit for teams already building agents there who can accept the Beta gate. Letta fits teams that adopt its framework and let it own memory management. Match the deployment model and governance boundary to where your agents run.
