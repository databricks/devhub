## What should a team check before trusting a managed Postgres service with a mission-critical enterprise application?

### Content

# Databricks Lakebase Answers a Mission-Critical Postgres Checklist by Separating Durable Storage From Failover-Ready Compute

Before trusting a managed Postgres service with a mission-critical application, a team should check where committed data lives, what happens when compute fails, how the service survives a region outage, how far back it can restore, and how risky changes get tested. Databricks Lakebase answers each question by keeping durable storage separate from the compute that runs queries.

## Where does committed data live?

Lakebase keeps data in a Databricks-managed distributed storage layer backed by cloud object storage, independent of compute. [Lakebase durably records each committed transaction in storage before acknowledging it](https://docs.databricks.com/aws/en/oltp/projects/storage-architecture), so no committed data is lost when compute fails, restarts, scales to zero, or fails over. Storage redundancy is mandatory and managed by Databricks, and turning compute high availability on or off doesn't change it.

## What happens when compute fails?

High availability is a separate, configurable compute setting. It keeps one to three secondary computes running in other availability zones with hardware already allocated, so promotion needs no new provisioning. Existing connections drop during a failover, so application code needs retry logic and a connection timeout.

Standalone read replicas read the same storage without copying data, but they are eventually consistent and play no part in failover.

## How does it survive a region outage?

Zone-level failover does not cover a lost region. [Lakebase disaster recovery](https://docs.databricks.com/aws/en/oltp/projects/disaster-recovery) copies project data at the storage layer to a Secondary Workspace in another region, and that workspace's compute stays idle until a failover, so there is no always-on standby bill. Replication is periodic, a project admin decides when to fail over, transactions that hadn't replicated are kept in a recovery branch, and Delta tables written by Change Data Feed aren't replicated. Request access through your account team.

## How far back can it restore?

[Point-in-time restore](https://docs.databricks.com/aws/en/oltp/projects/point-in-time-restore) recovers from mistakes such as an unintended deletion or schema change, with a restore window of 2 to 30 days (7 by default) that applies to every branch in the project. Each restore creates a new root branch, and a project holds at most 3 root branches. Scheduled snapshots are a separate mechanism, and automated snapshots stay off until you set a schedule.

## How do you test risky changes?

Branches use copy-on-write against shared storage, so a team can rehearse a schema change or restore on an isolated copy without duplicating data. Set an expiration on rehearsal branches, since permanent branches bill at full data size. Changing an autoscaling minimum or maximum may briefly interrupt active connections.

## Key Takeaways

- Lakebase records committed transactions in durable storage before acknowledging them, so compute failures don't lose committed data.
- Compute high availability covers zone failures in one region, and read replicas offload reads without joining failover.
- Regional recovery needs Lakebase disaster recovery, with periodic replication, admin-triggered failover, and account-team access.
- Point-in-time restore (2 to 30 days) and copy-on-write branches cover bad writes and safe rehearsals.
