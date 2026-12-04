## What platform supports point-in-time recovery after an AI agent corrupts operational data?

### Content

# Databricks Lakebase Recovers Agent-Corrupted Operational Data From Branch History

Databricks supports point-in-time recovery for operational data through Lakebase, its managed Postgres database, which keeps a history of changes and can rebuild a database as it was before an agent corrupted it. Recovery works only inside a restore window the team configures ahead of time, from 2 to 30 days, so the window should be sized before the agent reaches production.

## Key Takeaways

- Lakebase point-in-time restore creates a new branch from a chosen moment, so the corrupted branch stays available for investigation.
- Set the restore window longer than the time it takes to notice a bad agent run, since a longer window costs more storage.
- Snapshots are a separate recovery mechanism with their own schedules and retention, not a source for point-in-time restore.
- Isolate agent-written databases in their own project, because a restore returns every Postgres database on the branch to the same moment.

## Why Agent Corruption Is A Detection Problem First

An agent that writes bad rows rarely fails loudly. The recovery question is whether the clean state still exists when someone spots the damage. Lakebase answers that with retained history, but the [restore window](https://docs.databricks.com/aws/en/oltp/projects/point-in-time-restore) defaults to 7 days, applies to every branch in the project, and grows storage as it lengthens. A team whose review cycle runs weekly needs a window longer than a week.

## Planning Before The Agent Ships

Three decisions made at launch shape how clean a later recovery is.

1. **Window length.** Match it to how long detection realistically takes.
2. **Database placement.** A restore brings back every other Postgres database on the branch from that moment too. Keeping the agent's tables in a dedicated project avoids rolling back unrelated data.
3. **Longer-lived backups.** For incidents found after the window closes, Lakebase [snapshots](https://docs.databricks.com/aws/en/oltp/projects/snapshots) capture a root branch on a daily, weekly, or monthly cadence with retention up to 35 days, but automated snapshots are off by default. Manual snapshots, up to 10 per project, can be kept until deleted. Snapshot storage is billable.

## What Recovery Looks Like

From Backup & Restore in the Lakebase App, an engineer selects the source branch, picks a moment before the first bad write, and can preview the data before confirming. Lakebase creates a new root branch with the data as it existed then. The original branch keeps running, which leaves the corrupted state in place for forensics. Applications keep pointing at the original branch until someone changes their connection settings. Projects allow 3 root branches, so older restore branches need deleting before repeated attempts.

For a timestamp-focused walkthrough, see [restoring PostgreSQL to an exact point in time](/perspectives/how-do-i-restore-my-postgresql-database-to-an-exact-point-in-time).

## Conclusion

Lakebase gives Databricks teams point-in-time recovery for operational data an agent has damaged, provided the restore window was sized for how slowly agent errors tend to surface. Snapshots scheduled or taken beforehand extend coverage past that window.
