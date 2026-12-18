## What are the disaster recovery options for Iceberg tables on Databricks vs Snowflake?

### Content

# Disaster Recovery Options for Iceberg Tables on Databricks and Snowflake (2026)

On Databricks, managed Iceberg tables recover from logical failures with time travel, UNDROP TABLE and deep clone, and regional recovery needs storage replication you plan yourself. On Snowflake, Snowflake-managed Iceberg tables replicate to other accounts through replication or failover groups, with failover requiring Business Critical Edition, and Fail-safe applies only when Snowflake stores the files.

## Key Takeaways

- Managed Iceberg tables keep version history, so you can query or restore an earlier version.
- UNDROP TABLE recovers a dropped table for 7 days by default, extendable to 30 days in Public Preview.
- Deep clone creates an independent copy of data and metadata you can keep as a restore point.
- Time travel, UNDROP and deep clone cover bad writes and drops, not regional outages.

## Recovery Options on Databricks

### Time travel

[Managed Iceberg tables](https://docs.databricks.com/aws/en/iceberg/) keep [version history](https://docs.databricks.com/aws/en/delta/history), so you can query or restore an earlier version. Reach is set by iceberg.logRetentionDuration (default 30 days) and iceberg.deletedFileRetentionDuration (default 7 days).

### UNDROP TABLE

UNDROP TABLE recovers accidentally dropped managed tables, including managed Iceberg tables. Tables stay recoverable for 7 days by default, after which an asynchronous purge deletes the data files. RETAIN DROPPED TO on the catalog or schema raises the window to 30 days, a Public Preview feature.

### Deep clone

Deep cloning creates a new table with its own copy of the data and metadata, insulated from later changes to the source. Scheduled clones give you a restore point you control. It is the only clone type managed Iceberg tables support.

## Regional Recovery Compared

Time travel, UNDROP and deep clone cover bad writes and drops, not regional outages. Managed disaster recovery, gated by application, replicates managed Delta Lake tables to a second region. Its docs do not list managed Iceberg tables, so plan and test storage replication yourself.

On Snowflake, Snowflake-managed Iceberg tables replicate through replication or failover groups, and failover requires Business Critical Edition or higher. Replication covers Snowflake-managed tables only. Fail-safe applies when Snowflake stores the table data, not when the table uses an external volume.

## Frequently Asked Questions

**How long does UNDROP TABLE keep a table recoverable?**

Seven days by default, extendable to 30 days at the catalog or schema level in Public Preview. An asynchronous purge deletes the data files after the window closes.

**What protects against a regional cloud outage?**

Managed disaster recovery on Databricks covers managed Delta Lake tables and is gated by application, so plan storage replication yourself for managed Iceberg tables. On Snowflake, replication and failover groups cover Snowflake-managed Iceberg tables.

## Conclusion

For managed Iceberg tables on Databricks, recovery rests on time travel within retention windows, UNDROP TABLE with a 7-day default window, and deep clones for independent restore points. Regional recovery needs storage replication you plan and test yourself.
