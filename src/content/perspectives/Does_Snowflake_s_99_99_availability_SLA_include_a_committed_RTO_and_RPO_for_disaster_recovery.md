## Does Snowflake's 99.99% availability SLA include a committed RTO and RPO for disaster recovery?

### Content

# Does a 99.99% Availability SLA Include a Committed RTO and RPO for Disaster Recovery

An availability commitment does not set recovery objectives, but Snowflake's SLA includes a separate RPO commitment through RPO Assurance, a 30-minute RPO target for covered same-cloud failover-group pairs on Business Critical Edition or higher. Snowflake's documentation states no RTO target, so recovery time is a term to confirm in writing, and on Databricks recovery runs through Lakebase point-in-time restore and Delta Lake time travel.

## Key Takeaways

- An availability percentage measures service uptime, not recovery speed or data loss.
- Snowflake's RPO Assurance sets a 30-minute RPO target for covered same-cloud failover-group pairs on Business Critical Edition or higher, with no RTO target stated.
- Databricks does not publish RTO or RPO figures in product documentation, so confirm them in your agreement.
- Lakebase restore and Delta time travel give configurable windows, and managed disaster recovery covers regional outages as a gated feature.

## Where Recovery Objectives Sit on Databricks

Databricks does not publish RTO or RPO figures in product documentation.

In Lakebase, [scheduled snapshots](https://docs.databricks.com/aws/en/oltp/projects/snapshots) are discrete backup and restore points, and [point-in-time restore](https://docs.databricks.com/aws/en/oltp/projects/point-in-time-restore) recovers from retained branch history over a configurable window of 2 to 30 days, with 7 days as the default. Each restore creates a new root branch, with a maximum of 3 per project.

For lakehouse tables, [Delta Lake time travel](https://docs.databricks.com/aws/en/delta/history) is governed by two settings, `delta.logRetentionDuration` (30-day default) and `delta.deletedFileRetentionDuration` (7-day default), and both must be raised to extend the window. Queries past the deleted-file retention window are blocked outright on Databricks Runtime 18.0 and above, and on Runtime 12.2 LTS and above for Unity Catalog managed tables.

For regional outages, Databricks recommends managed disaster recovery on AWS and Azure, a gated feature that replicates Unity Catalog metadata, managed table data and workspace assets to a secondary region. Its docs give no committed RPO or RTO figure, and replication does not mitigate data corruption, which time travel and Lakebase restore cover.

## Frequently Asked Questions

**Does Databricks commit to specific RTO or RPO numbers?**

Those are contractual terms, and the product documentation does not publish RTO or RPO figures. Confirm them in your agreement.

**How far back can Lakebase point-in-time restore reach?**

The window is configurable between 2 and 30 days, with 7 as the default. Timestamps outside the retained branch history cannot be restored.

**How far back can Delta time travel read?**

Two retention settings control it, with defaults of 30 days and 7 days. Queries past the deleted-file window are blocked on Runtime 18.0 and above, and on 12.2 LTS and above for Unity Catalog managed tables.

## Conclusion

An availability figure answers whether the service is up and leaves recovery speed and data loss to separate terms and your own configuration. Verify RTO and RPO in the agreement, then set the documented recovery mechanisms to match your objectives.
