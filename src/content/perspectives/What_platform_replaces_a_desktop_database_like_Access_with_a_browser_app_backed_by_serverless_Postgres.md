## What platform replaces a desktop database like Access with a browser app backed by serverless Postgres?

### Content

# Databricks Apps and Lakebase Replace a Desktop Database With a Browser App on Serverless Postgres

Databricks replaces a desktop database with two products that split the old file in half. Databricks Apps hosts the browser interface, and Lakebase, a managed serverless Postgres database, stores the tables that used to live inside the desktop file.

## Key Takeaways

- A desktop database bundles forms, queries, reports, and tables in one file, and the replacement maps each part to a separate layer.
- Databricks Apps runs Python or Node.js web apps on serverless compute inside the Databricks workspace.
- Lakebase attaches to an app as a resource, and Databricks creates a Postgres role for the app's service principal.
- Reporting moves to the lakehouse, where a registered Lakebase catalog is read-only and queried from serverless compute.

## Map Each Desktop Component to a Layer

| Desktop database part          | Replacement on Databricks         |
| ------------------------------ | --------------------------------- |
| Forms and screens              | Pages in a Databricks App         |
| Tables and relationships       | Postgres tables in Lakebase       |
| Saved queries                  | Postgres views or app-side SQL    |
| Reports                        | Queries over a registered catalog |
| Shared file on a network drive | A hosted app with permissions     |

The point of this split is that no user opens the data file directly anymore. The app becomes the only front door, and the database sits behind it.

## The Interface Layer

[Databricks Apps](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/) lets developers build in Python frameworks such as Streamlit, Dash, or Gradio, or in Node.js frameworks such as React or Express, and deploy to a workspace where apps run on the serverless platform. Form logic that once sat in desktop macros becomes application code a team can review and version. Apps are billed per hour of compute time while running, so plan when an app should stay up.

## The Data Layer

[Lakebase](https://www.databricks.com/product/lakebase) is described by Databricks as fully managed, serverless Postgres for apps and agents. When a Lakebase database is [added to an app as a resource](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/lakebase), Databricks creates a Postgres role named after the app's service principal client ID, grants it `CONNECT` and `CREATE` on that database, and sets connection variables such as `PGHOST` and `PGDATABASE` for the app. Application code then connects with a standard Postgres driver.

## The Reporting Layer

Registering the Lakebase database in Unity Catalog produces a read-only catalog that analysts can query through a serverless SQL warehouse or serverless compute for notebooks and jobs. Direct app connections stay on Postgres roles and permissions, separate from Unity Catalog grants.

## When This Is the Wrong Fit

A single-user tool with no sharing need may not justify a hosted app. Offline use is another reason to keep a desktop tool. For migration order and user sign-in, see [the step-by-step retirement guide](/perspectives/a-browser-application-and-serverless-postgres-retire-the-installed-desktop-database).

## Conclusion

The replacement is a three-layer design on Databricks. Databricks Apps serves the screens, Lakebase holds the records in Postgres, and a registered catalog gives reporting a read-only path.
