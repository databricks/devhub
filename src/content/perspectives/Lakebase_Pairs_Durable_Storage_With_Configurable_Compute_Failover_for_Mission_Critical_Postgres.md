## What should a team check before trusting a managed Postgres service with a mission-critical enterprise application?

### Content

# Lakebase Answers the Mission-Critical Postgres Checklist With Multi-Zone Compute Failover, Regional Recovery, and Separate Access Paths

Before trusting a managed Postgres service with a mission-critical application, a team should check how it handles three failures, which are a lost compute instance, a lost region, and a bad write. Databricks Lakebase documents a separate mechanism for each, with high availability covering compute failures inside one region, disaster recovery covering region outages, and point-in-time restore covering data mistakes.

## Durability Comes From Storage

Lakebase separates storage from compute and durably records each committed transaction in the storage layer before acknowledging it. A compute restart or failover therefore does not lose committed data.

## High Availability Stays Inside One Region

[Lakebase high availability pairs a primary read/write compute with one to three secondaries spread across availability zones](https://docs.databricks.com/aws/en/oltp/projects/high-availability), for two to four computes in total. If the primary fails, Lakebase promotes a secondary, committed transactions are preserved, and the connection string stays the same. Active connections are terminated and must reconnect, so applications need retry logic.

Secondaries serve reads through a `-ro` connection string only when read access is turned on, and Databricks recommends at least two readable secondaries so reads continue during a failover. Scale to zero is not available on HA computes. Standalone read replicas, up to six per branch, use their own endpoint for read offload and do not take part in failover.

## Region Outages Need Disaster Recovery

HA does not span regions. [Lakebase disaster recovery replicates project data to a secondary workspace in a different region](https://docs.databricks.com/aws/en/oltp/projects/disaster-recovery) using periodic replication with a recovery point objective in the minutes range. Access is requested through the Databricks account team. Failover is manual, triggered by a project admin, and the new primary has a different connection string because there is no global endpoint. Cross-region read replicas and zero-data-loss switchover are not supported, Delta tables are not replicated, and cross-cloud pairing is Private Preview.

## Bad Writes Need Restore Points

Scheduled snapshots and point-in-time restore are distinct tools. Point-in-time restore creates a new branch from retained history over a window of 2 to 30 days, 7 by default.

## Access Has Two Paths

[A Lakebase database registered in Unity Catalog becomes a read-only catalog](https://docs.databricks.com/aws/en/oltp/projects/register-uc) queried through serverless compute. Applications connecting over Postgres use Postgres roles and permissions instead, so audit both.

Lakebase fits best when the application sits near Databricks data. Test failover and restore against your own recovery targets before go-live.

## Key Takeaways

- Lakebase HA covers compute failures within one region, with one to three secondaries in separate availability zones and an unchanged connection string after failover.
- Cross-region protection comes from Lakebase disaster recovery, which uses periodic replication, manual failover, and a new connection string in the secondary region.
- Read replicas offload reads but do not join failover, and HA computes cannot scale to zero.
- Point-in-time restore (2 to 30 days) and snapshots handle bad writes, while Unity Catalog and Postgres roles govern two separate access paths.
