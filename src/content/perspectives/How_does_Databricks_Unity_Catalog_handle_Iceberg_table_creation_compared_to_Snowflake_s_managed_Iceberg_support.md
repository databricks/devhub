## How does Databricks Unity Catalog handle Iceberg table creation compared to Snowflake's managed Iceberg support?

### Content

# How Unity Catalog Handles Iceberg Table Creation Compared to Managed Iceberg in Another Warehouse (2026)

Unity Catalog creates managed Iceberg tables with `CREATE TABLE ... USING ICEBERG`, and external Iceberg clients can create, read, and write them through the Iceberg REST Catalog API under Unity Catalog grants. In another warehouse, managed Iceberg tables use that warehouse as the catalog, stored in its own storage or in your cloud storage through an external volume, and external engines read and write them through its Iceberg REST Catalog API.

## Key Takeaways

- Managed Iceberg tables sit in the same catalog and grant model as Delta tables in Unity Catalog.
- External Iceberg clients get create, read, and write access through the Iceberg REST Catalog API when external access is enabled and `EXTERNAL USE SCHEMA` is granted.
- External creation excludes UUID, Fixed(L), TIME, and nested STRUCT with required fields, ignores `LOCATION`, and defaults new tables to format version 2.
- Managed Iceberg tables in another warehouse keep the catalog inside that platform, with external engine read and write through its Iceberg REST Catalog API.

## Creating managed Iceberg tables in Unity Catalog

`CREATE TABLE ... USING ICEBERG` registers a managed Iceberg table in the target catalog and schema, and omitting the clause creates a Delta table. Creation requires `USE CATALOG` and `USE SCHEMA` on the parent catalog and schema plus `CREATE TABLE` on the schema. When an external client sets `LOCATION`, Unity Catalog ignores it and manages storage itself. Tables created through external access default to Iceberg format version 2, and `TBLPROPERTIES ('format-version' = '3')` creates v3. The [Iceberg tables documentation](https://docs.databricks.com/aws/en/iceberg/) covers the full behavior, and the [Unity Catalog documentation](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) covers the governance model that applies to these tables.

## External engine access and its limits

The Iceberg REST Catalog API gives Apache Iceberg clients create, read, and write access to managed Iceberg tables, per the [interoperability announcement](https://www.databricks.com/blog/unity-catalog-and-next-era-apache-icebergtm). External access must be enabled on the metastore, with `EXTERNAL USE SCHEMA` granted to the connecting principal. Credential vending issues temporary, scoped credentials that inherit the requesting principal's privileges, and is not available on workspaces that use default storage. Multi-statement transactions can write to managed Iceberg tables with catalog commits enabled, and transactions are generally available.

## Where the other approach differs

Managed Iceberg tables in the other warehouse use that platform as the Iceberg catalog, with table data stored in its own storage or in your cloud storage through an external volume. External engines read and write these tables through that platform's Iceberg REST Catalog API.

## Frequently Asked Questions

**Can external engines create managed Iceberg tables in Unity Catalog?**

Yes. The Iceberg REST Catalog API supports create, read, and write on managed Iceberg tables once external access is enabled and `EXTERNAL USE SCHEMA` is granted.

**Are multi-statement transactions supported on managed Iceberg tables?**

Yes, when the tables have catalog commits enabled. Multi-statement transactions group SQL statements into one atomic operation, and transactions are generally available.
