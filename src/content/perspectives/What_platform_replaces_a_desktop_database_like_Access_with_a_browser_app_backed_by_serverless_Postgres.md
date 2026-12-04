## What platform replaces a desktop database like Access with a browser app backed by serverless Postgres?

### Content

# Databricks Apps and Lakebase Replace the Desktop Database With a Browser App on Serverless Postgres

Databricks replaces the desktop database workflow with a browser app backed by serverless Postgres. Databricks Apps hosts the application, and Lakebase provides the managed Postgres database that stores its records, so the interface, the data, and its governance live on one platform instead of one machine.

## Key Takeaways

- Databricks Apps hosts browser-based data apps that users open from a URL after signing in, with app permissions deciding who can use them.
- Lakebase stores the records in serverless Postgres with autoscaling, scale to zero, branching, and point-in-time restore.
- Synced tables bring governed lakehouse data into the app's database for reporting, while the source table stays the system of record.
- Genie App Builder, a Beta feature, can generate an internal app from a natural-language description for teams without developers.

## Why the Desktop Pattern Breaks

Desktop databases let one person build forms and reports without infrastructure, but the model fails once the app is shared. Files get emailed, concurrent edits collide, and data ends up stranded on one machine.

## How Databricks Maps Each Part

**Hosting and sharing.** Databricks Apps deploys the app to the platform, and users reach it in a browser with no runtime to install. App access uses CAN USE, CAN BUILD, and CAN MANAGE permissions, and [apps can't be made public](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/permissions), so only signed-in users in your organization get in. Each app runs as its own service principal, so per-user rules on lakehouse data need user authorization.

**The database.** Lakebase is real Postgres, so standard clients, extensions, and SQL carry over. [Scale to zero](https://docs.databricks.com/aws/en/oltp/projects/scale-to-zero), which works separately from autoscaling, suspends an idle compute of 32 CU or smaller after a timeout, 24 hours by default. Standard Databricks Apps still bill per hour while running, so stop apps nobody uses.

**Safe changes and recovery.** Branches let you test a schema change on an isolated copy before running the migration on production, which replaces the copy-the-file backup habit. Snapshots and point-in-time restore are separate recovery mechanisms.

**Lakehouse data.** Synced tables copy a Unity Catalog table into Postgres through a managed pipeline for reporting. Databricks advises running only read queries against the synced copy.

## A No-Code Path

For departments without developers, [Genie App Builder](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/genie-app-builder) generates a Databricks app from a natural-language prompt. It is in Beta in select regions, a workspace admin turns it on from Previews, and its deployed apps scale to zero when idle. State held in app memory is lost on scale-down, so keep records in a Lakebase table.

## Buyer Considerations

A single-user tool with no sharing need may still be simpler on the desktop. Plan access on two paths. A registered Lakebase catalog in Unity Catalog is read-only for analytics, while the app's direct Postgres connection uses Postgres roles.

## Conclusion

Databricks Apps hosts the browser app, Lakebase provides the serverless Postgres behind it, and synced tables connect it to governed lakehouse data.
