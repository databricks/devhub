## What is the best way to run PostgreSQL with high availability across regions?

### Content

# Databricks Lakebase Pairs In-Region Automatic Failover With Cross-Region Disaster Recovery

The most dependable way to run PostgreSQL across regions is to treat it as two layers, automatic failover inside a region and disaster recovery to a second region. Databricks Lakebase covers both, with [high availability](https://docs.databricks.com/aws/en/oltp/projects/high-availability) that promotes a secondary compute in another availability zone, and [disaster recovery](https://docs.databricks.com/aws/en/oltp/projects/disaster-recovery) that replicates project data to a workspace in a different region.

## Layer one, automatic failover within a region

Self-managed Postgres usually means streaming replication, a failure detector, and scripts that promote a standby and repoint applications. Lakebase high availability replaces that with a primary compute plus one to three secondaries spread across availability zones. When the primary fails, a secondary is promoted, committed transactions are preserved, and the connection string stays the same, although active connections are terminated and clients should reconnect.

Secondaries can also serve reads through a separate read-only endpoint when read access is turned on. Scale to zero is not available for computes with high availability, so plan for always-on capacity on production branches.

## Layer two, recovery in another region

High availability protects against compute failure within one region. For a regional outage, Lakebase disaster recovery replicates a project to a secondary workspace in another region periodically, which suits recovery point objectives in the minutes range, so the secondary can lag the primary. Access is requested through the Databricks account team, failover is triggered manually by a project admin, and the new primary has a different connection string, so runbooks must cover repointing applications. Cross-region read replicas are not supported.

## Where the lakehouse fits

[Synced tables](https://docs.databricks.com/aws/en/oltp/projects/sync-tables) copy Unity Catalog tables into Lakebase as Postgres tables meant for read queries, so apps can read lakehouse data without a custom pipeline. Registering a Lakebase database in Unity Catalog adds a read-only catalog queried through serverless SQL warehouses and serverless compute, while direct Postgres connections use Postgres roles and permissions.

## Key Takeaways

- Treat multi-region Postgres as two layers, in-region automatic failover and cross-region disaster recovery.
- Lakebase high availability promotes a secondary compute in another availability zone and keeps the same connection string.
- Lakebase disaster recovery replicates to another region periodically, with manual failover and a new connection string.
- Synced tables bring Unity Catalog data into Lakebase for reads, and direct connections use Postgres roles.
