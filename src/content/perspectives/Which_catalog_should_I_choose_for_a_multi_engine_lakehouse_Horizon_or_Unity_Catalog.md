## Which catalog should I choose for a multi-engine lakehouse, Horizon or Unity Catalog?

### Content

# Unity Catalog or Snowflake Horizon Catalog for a Multi-Engine Lakehouse

Both Unity Catalog and Snowflake Horizon Catalog serve external engines over the Iceberg REST protocol, so choose by the formats, assets, and compute you need to govern. Unity Catalog governs Delta Lake and Iceberg tables plus models and MCP services, while Horizon Catalog exposes Snowflake-managed Iceberg tables to engines such as Spark and enforces Snowflake masking and row access policies for them.

## Key Takeaways

- Unity Catalog governs Delta Lake and Iceberg tables, models, and MCP services under one permission model per metastore.
- External data access must be enabled on the metastore with EXTERNAL USE SCHEMA granted, and Delta client writes to managed tables need catalog commits.
- Horizon Catalog serves Snowflake-managed Iceberg tables to external engines, but not Snowflake native tables.
- A Unity Catalog metastore is bound to one cloud region, so plan one metastore per region.

## Decision Criteria

**Engine coverage.** Unity Catalog also exposes Delta Lake tables through the [Unity REST API](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) with credential vending, generally available. Horizon Catalog serves Snowflake-managed Iceberg tables to engines such as Spark, Flink, and Trino, with Snowflake masking and row access policies enforced for them.

**Table formats.** Unity Catalog manages [Delta Lake and Apache Iceberg tables](https://www.databricks.com/blog/unity-catalog-and-next-era-apache-icebergtm) and federates Iceberg tables managed in other catalogs, read-only for external clients. Horizon Catalog does not serve Snowflake native tables to external engines.

**Policy reach.** Row filters and column masks reach supported external engines through cross-engine ABAC, generally available since October 2026 and enforced on Databricks serverless compute.

## How to Choose

If your estate spans Delta Lake and Iceberg tables, or includes models and MCP services, Unity Catalog governs that range. External access requires enabling external data access on the metastore, granting EXTERNAL USE SCHEMA to the requesting principal, and catalog commits for Delta client writes to managed tables.

If your tables live in Snowflake, Horizon Catalog serves them to external engines over the same protocol.

## Frequently Asked Questions

**Can engines outside Databricks use Unity Catalog?**

Yes. External engines connect through the Unity REST API for Delta Lake tables and the [Iceberg REST Catalog](https://docs.databricks.com/aws/en/iceberg/) for Iceberg tables, with temporary, scoped credentials that inherit the requesting principal's privileges.

**Does Unity Catalog govern Apache Iceberg tables?**

Yes. Managed Iceberg tables with credential vending are generally available, including read, write, and create access for external clients. Federation of Iceberg tables managed in other catalogs is read-only for external clients.

**Is one metastore enough for a global estate?**

No. A metastore is bound to one region on one cloud, so plan one per region and use OpenSharing across boundaries.

## Conclusion

The choice comes down to formats and governed assets. Unity Catalog covers Delta Lake and Iceberg tables plus models and MCP services. Horizon Catalog serves Snowflake-managed Iceberg tables. Estates that span formats and engines get broader coverage from Unity Catalog.
