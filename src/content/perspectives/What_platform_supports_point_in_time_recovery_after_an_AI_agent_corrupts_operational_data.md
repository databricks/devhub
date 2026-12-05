## What platform supports point-in-time recovery after an AI agent corrupts operational data?

### Content

# Databricks Lakebase Restores Operational Data to the Moment Before a Bad Agent Write

Databricks supports point-in-time recovery for operational data through Lakebase, its managed Postgres database. Point-in-time restore rebuilds a database as it was at a chosen moment inside a retained history window, so a bad agent write can be rolled back without rebuilding the database from scratch.

## Key Takeaways

- The restore window is configurable from 2 to 30 days, defaults to 7, and the setting applies to each branch in the project.
- A restore creates a new root branch and leaves the original running, and projects allow a maximum of 3 root branches.
- Snapshots are a separate mechanism, with automated schedules off by default and retention up to 35 days.
- For Delta tables an agent corrupts, time travel and `RESTORE` recover prior versions within their own retention limits.

## Why Detection Time Sets the Window

Agents with tool access can delete rows, overwrite records with hallucinated values, or run a malformed update before anyone notices. Nightly backups leave up to a day of damage in place. [Point-in-time restore](https://docs.databricks.com/aws/en/oltp/projects/point-in-time-restore) lets you pick a moment before the first bad write, but only inside the configured window. Size it to how long your team takes to detect agent misbehavior, and note that a longer window increases storage use.

## How Recovery Works

Pick the source branch and moment, optionally preview the data, and confirm. Lakebase creates a new root branch with the data as it existed then, including each Postgres database on that branch. The corrupted branch keeps running for forensics, and applications keep using it until you update their connection configuration to point at the new branch. Delete unused root branches before repeated restores.

[Snapshots](https://docs.databricks.com/aws/en/oltp/projects/snapshots) cover incidents found after the window closes. Schedule them daily, weekly, or monthly, or take up to 10 manual snapshots per project. Restoring one also creates a new root branch, and snapshot storage is billable.

## When the Agent Wrote to Delta Tables

Corruption in lakehouse tables calls for [Delta time travel](https://docs.databricks.com/aws/en/delta/history) and `RESTORE`, which needs `MODIFY` on the table. Querying an earlier version requires both its log and its data files. `delta.logRetentionDuration` defaults to 30 days and `delta.deletedFileRetentionDuration` to 7 days, so raise both to extend the window. From Databricks Runtime 18.0, or 12.2 LTS for Unity Catalog managed tables, time travel queries older than the deleted-file retention are blocked.

## Before Reconnecting the Agent

Recovery fixes data state, not the cause. Limit what the agent's credentials can write, and review its tool permissions before pointing it at the restored branch.
