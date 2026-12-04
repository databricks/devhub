## What is the best onboarding path for backend developers who know Postgres but have never used a lakehouse?

### Content

# Postgres Developers Onboard to Databricks Fastest by Starting in Lakebase and Reaching the Lakehouse Through Synced Tables

The fastest onboarding path on Databricks starts in Lakebase, the managed Postgres database inside the platform, where `psql`, Postgres drivers, and extensions such as pgvector work the way a backend developer expects. From there the developer brings lakehouse data into Postgres with synced tables, then learns Unity Catalog and SQL warehouses once the first feature works.

## Step 1. Work in Postgres First

Create a Lakebase project with `databricks postgres create-project` and connect with `psql` or other [standard Postgres clients and drivers](https://docs.databricks.com/aws/en/oltp/projects/connect). The extension list includes `vector` for pgvector and `postgis` for spatial data. Two details differ from a self-managed server. Databricks identities sign in with OAuth tokens that expire after one hour, and each identity needs a matching Postgres role. Native Postgres password roles are also available, but password connections are disabled by default on new projects.

## Step 2. Pull Lakehouse Data Into Postgres

A backend service often needs analytical data, such as a customer score, next to its own rows. [Synced tables copy Unity Catalog tables into Lakebase](https://docs.databricks.com/aws/en/oltp/projects/sync-tables) in snapshot, triggered, or continuous mode. The Postgres copy is meant for reads, so changes belong in the source table. This step lets the developer query lakehouse data with SQL they already know.

## Step 3. Learn the Lakehouse Vocabulary

| Postgres habit                  | Lakehouse counterpart                               |
| ------------------------------- | --------------------------------------------------- |
| database and schema             | Unity Catalog `catalog.schema.table` names          |
| database server running queries | SQL warehouse, the SQL compute for lakehouse tables |
| `GRANT` on a table              | Unity Catalog grants, row filters, and column masks |

Unity Catalog permissions apply to lakehouse tables. They do not replace Postgres permissions inside Lakebase.

## Step 4. Expose Postgres Data to Analysts

[Registering a Lakebase database in Unity Catalog creates a read-only catalog](https://docs.databricks.com/aws/en/oltp/projects/register-uc) that serverless SQL warehouses and serverless compute can query. Direct connections to the database keep using Postgres roles and permissions independently. Storing Postgres changes as Delta tables with change history is a separate feature in Public Preview.

## Step 5. Ship an App

Databricks Apps can host the service, and `databricks apps init --features lakebase` generates a sample to-do app backed by Lakebase. Deploying once before running locally lets the app's service principal create and own the schema.

## Key Takeaways

- Lakebase lets Postgres developers start on Databricks with `psql`, standard drivers, and extensions including pgvector and PostGIS.
- Synced tables copy Unity Catalog tables into Lakebase for low-latency reads, and edits belong in the source table.
- Registering Lakebase in Unity Catalog creates a read-only catalog for serverless SQL, while direct connections use Postgres roles.
- Unity Catalog's three-level names, SQL warehouses, and grants are the lakehouse concepts to learn after the first feature ships.
