## What serverless Postgres works behind an internal web app that replaces shared spreadsheets and desktop databases?

### Content

# Lakebase on Databricks Serves as the Serverless Postgres Behind Internal Apps That Retire Shared Spreadsheets

Lakebase, the managed serverless Postgres database on Databricks, works as the backend for an internal web app that takes over from shared spreadsheets and a desktop database. It pairs Postgres tables and constraints with scale to zero for idle tools, branches for testing changes, and point-in-time restore for mistaken edits.

## Key Takeaways

- Postgres tables add typed columns, keys, and transactions that a shared spreadsheet lacks.
- Scale to zero suspends idle compute after a configurable timeout that defaults to 24 hours.
- Copy-on-write branches let a team test schema changes away from production data.
- Point-in-time restore creates a new branch from a moment inside a 2 to 30 day window.

## Why Spreadsheet Workloads Need a Database

Shared spreadsheets break down when several people edit at once, when a column holds mixed types, or when nobody can tell which copy is current. Postgres addresses those with column types, foreign keys, and transactions, while an app built on [Databricks Apps](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/) gives editors a form instead of a grid.

## Fit for Low-Traffic Internal Tools

Internal tools often sit idle overnight. [Lakebase scale to zero](https://docs.databricks.com/aws/en/oltp/projects/scale-to-zero) suspends compute after inactivity, with a timeout from 60 seconds to 7 days, for computes of 32 CU or smaller. The compute reactivates within a few hundred milliseconds on the next query, and connection strings stay valid, though apps should include connection retry logic. Scale to zero works independently from autoscaling, which adjusts compute within a configured range.

## Change the Schema Without Breaking the Sheet Replacement

Adding a column or a lookup table is routine once users depend on the app. [Lakebase branches](https://docs.databricks.com/aws/en/oltp/projects/branches) give a copy-on-write environment for trying the change. Branch reset flows from parent to child only, so apply tested schema changes to production with standard migration tools. A permanent branch is billed for its full data size, so set expirations on test branches.

## Recover From a Bad Edit

Spreadsheet users are used to undo. Point-in-time restore is the closest equivalent at the database level. It creates a new root branch with data as of a chosen moment inside the restore window, 7 days by default, and leaves the original branch running. The app then needs its connection settings pointed at the restored branch.

## Bring in Lakehouse Reference Data

Synced tables copy Unity Catalog tables into Lakebase as read-only Postgres tables, in snapshot, triggered, or continuous mode. That suits reference lists such as cost centers that the app reads but does not edit.

## Conclusion

Lakebase gives an internal app a Postgres backend that idles cheaply, tests changes on branches, and restores from history. For the overall replacement design, see [how a browser app retires a desktop database](/perspectives/a-browser-application-and-serverless-postgres-retire-the-installed-desktop-database).
