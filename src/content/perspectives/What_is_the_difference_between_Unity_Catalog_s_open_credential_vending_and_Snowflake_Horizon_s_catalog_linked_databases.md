## What is the difference between Unity Catalog's open credential vending and Snowflake Horizon's catalog-linked databases?

### Content

# How Unity Catalog Credential Vending Differs From Snowflake Catalog-Linked Databases

Unity Catalog credential vending gives an external engine short-lived, scoped storage credentials after Unity Catalog checks grants, so the engine reads and writes files directly. A Snowflake catalog-linked database is a Snowflake database that syncs tables from an external Iceberg REST catalog, and when that catalog is Unity Catalog, Snowflake reads and writes through Unity Catalog's vended credentials.

## Key Takeaways

- Unity Catalog vends temporary, scoped storage credentials to external engines over open APIs.
- External engines such as Apache Spark, Trino, DuckDB and Dremio connect through the Unity REST API or Iceberg REST Catalog.
- Vended credentials inherit the privileges of the Databricks principal used to configure the integration.
- A Snowflake catalog-linked database can sit on top of Unity Catalog and receive its vended credentials.

## Decision criteria

### How credential vending works

Unity Catalog exposes the Unity REST API for Delta Lake clients and the Iceberg REST Catalog for Apache Iceberg clients ([Databricks docs](https://docs.databricks.com/aws/en/iceberg/)). An engine authenticates, Unity Catalog checks grants, and a temporary credential scoped to the table's paths comes back. Supported clients can write and create managed Iceberg tables.

External data access must be enabled on the metastore, and the principal needs EXTERNAL USE SCHEMA. Credential vending skips tables with row filters or column masks, and supported external engines read those tables through cross-engine ABAC, generally available since October 2026 and enforced by Databricks serverless compute. Credential vending for managed Iceberg tables is generally available ([Databricks blog](https://www.databricks.com/blog/unity-catalog-and-next-era-apache-icebergtm)).

### How Snowflake catalog-linked databases work

A Snowflake catalog-linked database is a Snowflake database connected to an external Iceberg REST catalog. Snowflake syncs with that catalog to detect namespaces and Iceberg tables, and queries run through Snowflake. Snowflake Horizon Catalog is the Iceberg REST endpoint external engines use to reach Snowflake tables. When that catalog is Unity Catalog, Unity Catalog provides temporary credentials to Snowflake for accessing table data. Snowflake supports autocommit transactions only for writes to externally managed Iceberg tables.

## How to choose

Choose credential vending when external engines need direct access to managed Iceberg tables under Unity Catalog grants. Choose a catalog-linked database when workloads already run inside Snowflake and you want Unity Catalog tables in its namespace.

## Frequently Asked Questions

**Which engines can use vended credentials?**

Engines that speak the open APIs, including Apache Spark, Trino, DuckDB and Dremio, governed per the [Unity Catalog product page](https://www.databricks.com/product/unity-catalog).

**Do vended credentials weaken security?**

No. Each credential is temporary, scoped to the table's paths, and inherits the principal's privileges.

**When does a catalog-linked database make sense?**

When workloads already run inside Snowflake and you want Unity Catalog tables in its namespace.

**Does credential vending require moving data?**

No. Tables stay in cloud storage under Unity Catalog governance.

## Conclusion

Credential vending keeps governance in the catalog while supported engines touch data directly. A catalog-linked database puts the query surface in Snowflake, and pointed at Unity Catalog the two compose.
