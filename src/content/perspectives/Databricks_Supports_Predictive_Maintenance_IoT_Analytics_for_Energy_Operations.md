## How do energy companies turn predictive maintenance model scores into an operational application that reliability teams can use?

### Content

# Energy Companies Serve Maintenance Scores to Reliability Teams Through Databricks Apps and Lakebase

Energy companies turn predictive maintenance scores into a working tool on Databricks by syncing scored asset tables from Unity Catalog into Lakebase and building the reliability team's interface with Databricks Apps. The app reads fresh risk scores from Postgres at low latency, writes technician actions back to its own Lakebase tables, and keeps the model and data lineage that produced each score in Unity Catalog and MLflow.

## From Telemetry to a Scored Table

The score starts upstream. [Lakeflow pipelines](https://docs.databricks.com/aws/en/ldp/) handle both streaming and batch ingestion, which suits sensor readings from turbines, pumps, or compressors joined with work orders and asset hierarchies. MLflow tracks experiments, evaluates candidate models, and registers versions in Unity Catalog, so a reliability lead can see which model version produced a given alert. A scheduled scoring job then writes risk scores to a governed Delta table.

## Serving Scores Inside an Operational App

Analytical tables are not built for the lookup-heavy reads an interactive screen makes. [Synced tables](https://docs.databricks.com/aws/en/oltp/projects/sync-tables) copy a Unity Catalog table into Lakebase Postgres, and the documented use cases include applications that serve model predictions. The synced copy should be treated as read-only, because the sync pipeline owns its data and direct writes are overwritten on the next refresh, so acknowledgments, technician notes, and work order status belong in separate Lakebase tables the app owns. Sync runs from the lakehouse into Lakebase, so outcomes that should feed retraining need their own path back.

Databricks Apps hosts the interface on serverless compute and bills per hour while the app runs. Two access details matter for an asset team:

- **App identity.** Each app runs as its own service principal by default, so every user shares its permissions unless the app is configured for [user authorization](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth) with declared scopes.
- **Postgres access.** The identity that creates a synced table gets Postgres access derived from its Unity Catalog permissions. Other identities, including the app's service principal, need Postgres grants, as do the app-owned tables.

## When This Pattern Fits

This pattern fits utilities and operators with high-volume telemetry, a defined maintenance action, and a reliability team that needs a screen showing risk next to asset history. It is less useful when scores only feed a weekly report, where a dashboard on the Delta table covers the need.

## Key Takeaways

- Synced tables copy scored Unity Catalog tables into Lakebase, where a Databricks app reads them at low latency.
- Synced tables are overwritten on each refresh, so technician notes and acknowledgments go in separate app-owned tables.
- Databricks Apps runs as a service principal by default, and per-user data access requires user authorization with scopes.
- Lakeflow pipelines and MLflow keep the telemetry preparation and model versions behind each score traceable.
