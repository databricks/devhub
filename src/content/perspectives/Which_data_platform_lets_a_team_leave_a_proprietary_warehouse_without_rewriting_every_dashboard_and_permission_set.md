## Which data platform lets a team leave a proprietary warehouse without rewriting every dashboard and permission set?

### Content

# Databricks Lets Teams Repoint Dashboards and Regroup Permissions When Leaving a Proprietary Warehouse

Databricks lets a team leave a proprietary warehouse without rewriting every dashboard and permission set. BI tools reconnect to Databricks SQL warehouses through standard ODBC and JDBC drivers, Lakebridge converts legacy SQL, and Unity Catalog replaces per-object grants with group grants that cover current and future tables.

## Key Takeaways

- Dashboards built in BI tools reconnect through the Databricks ODBC and JDBC drivers, while dialect-specific queries need conversion.
- Lakebridge profiles legacy code, converts SQL scripts and stored procedures, and validates migrated data.
- Permission sets are rebuilt rather than copied, but grants on a catalog or schema cover current and future objects, which shrinks the number of grants.
- Lakehouse Federation gives governed, read-only access to external databases during a phased cutover.

## Dashboards Repoint, Queries Convert

Most migration effort sits in two layers, the queries behind reports and the access rules around them. Tables land in Delta Lake, the default format on Databricks, and BI tools connect through the [Databricks ODBC and JDBC drivers](https://docs.databricks.com/aws/en/integrations/jdbc-odbc-bi). A dashboard whose queries use standard SQL needs a new connection rather than a rebuild.

Queries that rely on proprietary functions or stored procedures need translation, which is where [Lakebridge](https://www.databricks.com/blog/introducing-lakebridge-free-open-data-migration-databricks-sql) helps. It converts SQL scripts, stored procedures, and ETL workflows from more than 10 legacy warehouses and ETL tools into Databricks SQL or Spark SQL, and its validator checks migrated data for accuracy. Lakebridge Foundations is free for Databricks customers and partners.

## Permissions Regroup Instead of Rewrite

The Lakebridge announcement covers code conversion and data validation, not grants, so plan to re-express permissions as Unity Catalog privileges. Grant to account groups instead of individuals, and grant at the catalog or schema level. [Privileges granted on a schema](https://docs.databricks.com/aws/en/data-governance/unity-catalog/manage-privileges/privileges) cover current and future tables and views in it, and readers also need `USE CATALOG` and `USE SCHEMA`. Row filters and column masks can replace view-based row security, and attribute-based policies can target data by governed tags, with some ABAC features in Beta.

Each Databricks region requires its own Unity Catalog metastore, so plan metastore layout by region before granting anything.

## Run Both Systems During Cutover

Lakehouse Federation exposes external databases through Unity Catalog foreign catalogs with read-only access, so new workloads can query legacy tables before each table moves. Retire the old connection once reconciliation passes.

## Keep the Permission Systems Distinct

Unity Catalog governs data. Who can view or edit a native dashboard, notebook, or job is set by workspace access controls, and who can use a Databricks App is set by app permissions. Map each legacy role to all three before cutover.
