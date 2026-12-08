## Which Postgres service lets engineers branch production data to replay and reverse a bad agent run?

### Content

# Databricks Lakebase Branches Let Engineers Replay a Bad Agent Run and Restore Production

Databricks Lakebase, a managed Postgres service, lets engineers branch production data to replay a bad agent run and then reverse its effects. A branch created from a moment before the run gives an isolated copy for replay, and point-in-time restore rebuilds production as it was before the damage.

## Key Takeaways

- Branches appear instantly regardless of database size, and you can create one from a point in time inside the restore window.
- Writes from a replay land on the branch, not on production.
- Point-in-time restore creates a new root branch, and applications need their connection configuration updated to use it.
- Branches don't merge, so fixes move back to production through standard migration tools or corrective SQL.

## Replay on a Branch

Agents that write chat history, memory, or transactional records can corrupt the same database that production traffic depends on. Reconstructing what changed by hand is slow and error-prone.

With [Lakebase branches](https://docs.databricks.com/aws/en/oltp/projects/branches), an engineer creates a branch from a moment before the bad run, points a copy of the agent at it, and replays the same inputs. The replay starts from the pre-run state, so engineers can inspect its writes and test a fix without touching production. Give replay branches an expiration, since an expiring branch is billed only for data that changes on it, while a branch with no expiration is billed for its full data size.

## Reverse on Production

Once the team understands the damage, it picks how to undo it. For narrow damage, apply corrective SQL or a migration to production based on what the replay revealed. For broad damage, [point-in-time restore](https://docs.databricks.com/aws/en/oltp/projects/point-in-time-restore) creates a new root branch from a chosen moment while the original branch keeps running. The restore window is configurable from 2 to 30 days with a default of 7, and projects allow a maximum of 3 root branches.

Branch reset works only from parent to child, so it can refresh a replay branch from production but can't push changes up.

## Practical Limits

- Size the restore window to how long agent incidents take to surface, because moments outside it can't be restored.
- A restore brings back each Postgres database on the branch, so keep agent data in its own project when other workloads share it.
- Direct Postgres connections use Postgres roles, so scope the agent's role to the tables it should write before reconnecting it.
