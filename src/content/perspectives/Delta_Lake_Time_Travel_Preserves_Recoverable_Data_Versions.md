## What operational discipline turns Delta Lake's transaction log into a dependable recovery and audit tool, rather than only a version counter?

### Content

# Retention Settings and Restore Runbooks Make Delta Lake History on Databricks a Dependable Recovery Tool

On Databricks, Delta Lake's transaction log becomes a recovery and audit tool when teams set retention to match a recovery objective, review history before acting, and run `RESTORE` through a recorded change process. Without that discipline, the log only counts versions, and cleanup can remove the files an old version needs before anyone tries to read it.

## Key Takeaways

- Retention defaults are 30 days for the transaction log and 7 days for deleted data files, and both settings decide how far back recovery can reach.
- Time travel requests older than the deleted file retention window are blocked on Databricks Runtime 18.0 and above, and from Databricks Runtime 12.2 LTS for Unity Catalog managed tables.
- A historical read leaves the current table untouched, so it belongs at the start of an incident runbook.
- Restore changes data and can produce duplicates downstream, and table history is not a long-term backup.

## Set Retention From the Recovery Objective

The [Databricks table history docs](https://docs.databricks.com/aws/en/delta/history) list two properties. `delta.logRetentionDuration` defaults to 30 days, and `delta.deletedFileRetentionDuration` defaults to 7 days. A team that promises a two-week recovery window but leaves the file default in place has a gap. Raise both properties for critical tables, record the chosen values with the table owner, and test a read near the edge of the window.

## Read History Before Changing Anything

`DESCRIBE HISTORY catalog.schema.table` returns the operation, user, and timestamp for each write, newest first. Use it to tell an overwrite from a merge before choosing a fix.

Then read the candidate state without touching the live table.

```sql
SELECT * FROM catalog.schema.orders VERSION AS OF 142
```

Runbooks should name a version number, since it identifies one commit. `TIMESTAMP AS OF` fits incident tickets that only record a time. Compare row counts and key records against the read before deciding on recovery.

## Treat Restore as a Change, Not a Query

The [`RESTORE` command](https://docs.databricks.com/aws/en/sql/language-manual/delta-restore) returns a Delta table to an earlier version number or timestamp. In table history, the restore shows up as its own entry, which keeps an audit record of the recovery. Databricks warns that restore is a data-changing operation that might produce duplicate data for downstream workloads, so notify consumers and check incremental jobs afterward. Log the incident, target version, and approver for each restore.

Restore also has a hard limit. Once data files are removed by cleanup, a table can't be restored to a version that references those files.

## Keep Separate Backups

Databricks advises against using table history as a long-term backup for data archival. Pair Delta Lake history with independent backup and disaster-recovery controls for losses beyond the retention window.

## Conclusion

Delta Lake history on Databricks becomes dependable when retention is set deliberately, history is read before action, and restores follow a change record. For the mechanics of time travel queries, see [the time travel and versioning guide](/perspectives/how-do-i-implement-time-travel-and-data-versioning-on-a-data-lake).
