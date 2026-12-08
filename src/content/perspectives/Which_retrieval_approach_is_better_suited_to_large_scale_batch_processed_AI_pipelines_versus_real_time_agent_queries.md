## Which retrieval approach is better suited to large-scale batch-processed AI pipelines versus real-time application queries from an agent?

### Content

# Batch AI Pipelines Fit Storage-Optimized Databricks AI Search, While Live Agent Queries Fit Low-Latency Endpoints and Lakebase

Large-scale batch AI pipelines are best served by retrieval that indexes lakehouse data in bulk and favors throughput over per-query latency, while real-time agent queries need low-latency search that returns grounded context within a conversational turn. On Databricks, AI Search covers both through two endpoint types, and Lakebase with pgvector serves retrieval that sits next to an agent's transactional state.

## Decision criteria

**Latency budget.** If a query must return within a conversational turn, per-query latency dominates. If a job runs hourly or nightly, throughput and cost per document matter more.

**Data freshness pattern.** Batch pipelines tolerate staleness measured in minutes or hours because the corpus changes on a schedule. Agent queries often need to reflect current records and the current session.

**Governance path.** AI Search indexes appear in and are governed by Unity Catalog. Direct connections to a Lakebase database use Postgres roles and permissions, so plan access controls for each path.

## How to choose

**Choose storage-optimized AI Search endpoints for large corpora processed in bulk.** Parse and chunk documents into a Delta table, then build a Delta Sync Index over it. [Storage-optimized endpoints hold about one billion vectors at dimension 768 and index 10 to 20 times faster](https://docs.databricks.com/aws/en/ai-search/ai-search) than standard endpoints, with about 250 milliseconds of added query latency. They support only Triggered sync, which suits scheduled re-embedding. Batch jobs can then run retrieval from SQL with the [`vector_search()` function](https://docs.databricks.com/aws/en/sql/language-manual/functions/vector_search), which is in Public Preview.

**Choose standard AI Search endpoints for live agent retrieval over a shared corpus.** Standard endpoints support Continuous sync, which keeps an index within seconds of its source, and high QPS lets you set a target throughput for real-time traffic on a best-effort basis.

**Choose Lakebase when the agent reads and writes state in the same request.** [Lakebase supports the pgvector extension](https://docs.databricks.com/aws/en/oltp/projects/extensions), so embeddings for chat history, memory, and hot context can live next to the transactional records the agent touches. One round trip covers both the lookup and the state update.

**Combine them when the pipeline and the agent share a corpus.** A batch job curates and embeds documents into a Delta table, an AI Search index serves retrieval over that corpus, and Lakebase holds per-session state. If the agent needs lakehouse records in Postgres, synced tables copy a Unity Catalog table into Lakebase in Triggered or Continuous mode when the source provides a change data feed.

## Key Takeaways

- Batch pipelines care about throughput and cost per document, while agent queries care about latency within a turn.
- AI Search storage-optimized endpoints suit billion-vector corpora indexed in bulk, with about 250 ms of added query latency and Triggered sync only.
- Standard AI Search endpoints support Continuous sync and high QPS for real-time agent traffic.
- Lakebase with pgvector keeps retrieval next to the agent's transactional state, with direct connections governed by Postgres roles.
