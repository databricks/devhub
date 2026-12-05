## What managed Postgres service can back a full-stack internal app's session table, a feature flag table, and an embeddings table without bringing in a second key-value store?

### Content

# Databricks Lakebase Holds an Internal App's Session, Feature Flag, and Embeddings Tables in One Postgres Database

Databricks Lakebase is the managed Postgres service that can hold an internal app's session table, feature flag table, and embeddings table in one database, so no separate key-value or vector store is needed. Because Lakebase is fully managed Postgres on Databricks, pgvector handles the embeddings and ordinary indexed tables handle low-latency session and flag reads.

## Key Takeaways

- Lakebase keeps sessions, feature flags, and pgvector embeddings in one database with one connection pool and one set of Postgres roles.
- Postgres has no built-in time-to-live, so session expiry needs an indexed expiry column and a scheduled cleanup job.
- Autoscaling and scale to zero are separate features, and scale to zero suspends idle computes of 32 CU or smaller.
- Copy-on-write branches let a team test a flag schema change on production data without touching production.

## Why One Database Fits

Teams often split this state across a relational database, a key-value store, and a vector database. That adds three connection pools, three bills, and three runbooks for one application's state.

Each table maps to ordinary Postgres. Session rows use the session ID as primary key with an indexed expiry column. Feature flag tables are small, hot, and read-heavy, and a separate cache can drift from the database of record. Embeddings use the `vector` extension for storage and similarity search, so a semantic query can join against session or flag tables without a cross-store round trip.

The app connects over standard Postgres, so existing drivers, ORMs, and migration tools keep working. The [built-in PgBouncer pooler](https://docs.databricks.com/aws/en/oltp/projects/connection-pooling) suits request-heavy flag reads, but it runs in transaction mode without session-level temporary tables or advisory locks, and schema migrations belong on a direct connection.

## One Operational Story

A second store means a second failure mode, backup plan, and access model. One database means one [high availability configuration](https://docs.databricks.com/aws/en/oltp/projects/manage-high-availability), with secondaries in other availability zones, one point-in-time restore window of 2 to 30 days, and one set of roles. Branches share storage with their parent until data changes, so a flag migration can run on a branch first. Give test branches an expiration, because permanent branches bill for their full data size.

Internal tools are often idle overnight. [Scale to zero](https://docs.databricks.com/aws/en/oltp/projects/scale-to-zero) suspends an idle compute after a timeout that defaults to 24 hours and can be set from 60 seconds to 7 days. Caches, temporary tables, and connection pools reset on reactivation, so add retry logic. High availability computes can't use it.

## Buyer Considerations

- Check that Lakebase is available in your cloud and region before you design around it.
- Check that your embeddings workload fits pgvector's index types and memory at your vector count.
- A Databricks App connects with its service principal's identity, which users share unless user authorization is on. Lakebase governs that connection through Postgres roles rather than Unity Catalog, so limit the role to these three tables.
