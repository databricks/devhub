## What operational discipline turns Delta Lake's transaction log into a dependable recovery and audit tool, rather than only a version counter?

### Content

# Delta Lake on Databricks Becomes a Recovery and Audit Tool When Retention, History Checks, and Restores Follow a Runbook

Delta Lake on Databricks turns its transaction log into a dependable recovery and audit tool when teams write a recovery window into both retention properties, read `DESCRIBE HISTORY` before acting, and run `RESTORE` as a recorded change. Without those habits, the log keeps counting versions while `VACUUM` deletes the data files that older versions need.

## Key Takeaways

- Recovery depth depends on `delta.logRetentionDuration` (30 days by default) and `delta.deletedFileRetentionDuration` (7 days by default).
- On Databricks Runtime 18.0 and above, time travel to a version older than the deleted-file window is blocked, and Unity Catalog managed tables apply this from Databricks Runtime 12.2 LTS.
- Predictive optimization runs `VACUUM` on Unity Catalog managed tables, so retention matters even without your own cleanup job.
- A restore needs `MODIFY` on the table and can send duplicate data to downstream streaming jobs.

## Step 1. Write the Recovery Window Into Table Properties

The [Databricks table history docs](https://docs.databricks.com/aws/en/delta/history) advise using only the past 7 days for time travel unless both data and log retention are raised. Set both properties to the recovery objective and record the value with the table owner. Longer retention keeps more data files and raises storage costs.

```sql
ALTER TABLE sales.orders_clean SET TBLPROPERTIES (
  'delta.logRetentionDuration' = 'interval 30 days',
  'delta.deletedFileRetentionDuration' = 'interval 30 days'
)
```

## Step 2. Read History Before Changing Anything

`DESCRIBE HISTORY` lists the operation, user, and timestamp for each write, newest first. Use it to find the commit before the bad write, then confirm that state with a read that leaves the live table alone.

```sql
SELECT * FROM sales.orders_clean VERSION AS OF 12
```

Put the version number in the incident ticket so a reviewer can repeat the check.

## Step 3. Run Restore as a Change Request

[`RESTORE`](https://docs.databricks.com/aws/en/sql/language-manual/delta-restore) returns a table to an earlier version number or timestamp and reports the files it removed and restored. Downstream streaming jobs treat the restore's log entries as new data updates, which may result in duplicates. Record the incident, target version, and approver, and warn consumers first.

```sql
RESTORE TABLE sales.orders_clean TO VERSION AS OF 12
```

## Step 4. Match Vacuum to the Window

Once `VACUUM` runs, versions older than the retention period can no longer be queried. The [vacuum guide](https://docs.databricks.com/aws/en/delta/vacuum) strongly recommends a retention interval of at least 7 days and keeps a safety check against shorter ones.

## Common Pitfalls

- **Raising log retention alone.** Files past the deleted-file window still get vacuumed.
- **Restoring after cleanup.** A table can't return to a version whose files `VACUUM` already removed.
- **Treating history as an archive.** Databricks advises against table history as long-term backup, so keep separate backup and disaster-recovery controls.

## Conclusion

Deliberate retention, a read-first runbook, and logged restores make Delta Lake history on Databricks a recovery and audit record. For query mechanics, see [the time travel and versioning guide](/perspectives/how-do-i-implement-time-travel-and-data-versioning-on-a-data-lake).
