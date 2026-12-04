## Which database lets a team undo or roll back what a production AI agent wrote to its tables?

### Content

# Databricks Undoes Agent Writes With Delta RESTORE and Lakebase Point-in-Time Restore

On Databricks, the undo path depends on where the agent wrote. Writes to Delta tables in the lakehouse roll back with Delta Lake `RESTORE`, and writes to Lakebase Postgres tables roll back with Lakebase point-in-time restore, which recreates the database as it stood before the bad run.

## Key Takeaways

- Map each agent write target to its store before an incident, because Delta tables and Lakebase tables use different undo commands.
- Delta `RESTORE` reverts one table to an earlier version or timestamp and counts as a data-changing operation.
- Lakebase point-in-time restore builds a new branch from a past moment and leaves the damaged branch running.
- Both undo paths depend on retention that a team sets in advance, so the setting matters more than the command.

## Two Stores, Two Undo Paths

Analytical outputs, such as scored rows, land in Delta tables governed by Unity Catalog. Operational state, such as tickets or session records an app reads back, often lands in Lakebase, the managed Postgres database inside Databricks.

|                        | Delta table                                                  | Lakebase Postgres table                                  |
| ---------------------- | ------------------------------------------------------------ | -------------------------------------------------------- |
| Undo mechanism         | `RESTORE TABLE ... TO VERSION AS OF` or `TO TIMESTAMP AS OF` | Point-in-time restore from the Lakebase App              |
| Scope of the undo      | One table                                                    | The whole branch, including its other Postgres databases |
| Where the result lands | Same table, as a new version                                 | A new root branch                                        |
| How far back           | Version history kept 30 days by default, data files 7 days   | Restore window of 2 to 30 days, 7 by default             |

## What Each Undo Changes

Per-table scope suits an agent that corrupted one output while its other tables stayed healthy. The [table history docs](https://docs.databricks.com/aws/en/delta/history) note that restore needs `MODIFY` permission and can produce duplicate data for downstream readers, so jobs that consume the table incrementally need a check after the rollback. Once `VACUUM` removes old data files, versions that reference them can no longer be restored.

Lakebase works at the branch level. [Point-in-time restore](https://docs.databricks.com/aws/en/oltp/projects/point-in-time-restore) creates a new branch holding the data from the chosen moment, and the original branch keeps serving traffic. Applications move only after someone updates their connection settings. A project holds at most 3 root branches, so stale restore branches need cleanup.

## Choosing Where Agents Write

An agent whose writes may need per-table rollback fits a Delta target. An agent serving transactional reads fits Lakebase, ideally in a project apart from unrelated workloads, because a restore returns every database on the branch to one moment. For a step-by-step Delta recovery, see [restoring a governed Delta table after a bad agent write](/perspectives/delta-lake-time-travel-undoes-what-a-production-agent-already-wrote).

## Conclusion

Databricks gives teams an undo for both kinds of agent writes. Delta `RESTORE` rolls back individual lakehouse tables, and Lakebase point-in-time restore rebuilds operational Postgres data on a fresh branch from before the bad run.
