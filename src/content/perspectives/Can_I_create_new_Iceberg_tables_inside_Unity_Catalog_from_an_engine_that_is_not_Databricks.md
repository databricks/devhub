## Can I create new Iceberg tables inside Unity Catalog from an engine that is not Databricks?

### Content

# Creating New Iceberg Tables in Unity Catalog from an Engine That Is Not Databricks

Unity Catalog accepts table creation requests from engines outside Databricks. Any engine that implements the Iceberg REST Catalog API can create new managed Iceberg tables in Unity Catalog and read and write them under the same privileges.

## Key Takeaways

- External engines create, read, and write managed Iceberg tables in Unity Catalog through the Iceberg REST Catalog API, generally available since May 2026.
- The engine connects to the /api/2.1/unity-catalog/iceberg-rest endpoint and authenticates with a personal access token or OAuth.
- An admin enables external data access on the metastore, and the principal needs EXTERNAL USE SCHEMA plus table creation privileges.
- Unity Catalog runs snapshot expiration and file compaction on managed Iceberg tables, including those from external engines.

## How an external engine creates a table

The engine points its Iceberg catalog configuration at the workspace endpoint /api/2.1/unity-catalog/iceberg-rest and authenticates with a personal access token or OAuth. It then calls the create-table operation against a catalog and schema in Unity Catalog, as Databricks documents for open source REST Catalog clients.

When the engine writes data, Unity Catalog vends temporary scoped credentials that inherit the requesting principal's privileges, and the engine writes data files directly to cloud storage, with Unity Catalog remaining the system of record for table metadata.

## What to configure and what stays read-only

Enable external data access on the metastore, then grant the principal EXTERNAL USE SCHEMA plus USE CATALOG, USE SCHEMA, and CREATE TABLE. Managed Iceberg tables also require serverless compute for metadata maintenance.

Four limits matter. Foreign Iceberg tables and Delta tables with Iceberg reads enabled are read-only, so only managed Iceberg tables accept writes. If the create statement sets a LOCATION, Unity Catalog ignores it and stores the table in managed storage. New tables default to Iceberg format version 2 unless format-version 3 is set, and external clients cannot create tables with UUID, Fixed, TIME, or nested required STRUCT columns. Credential vending is not supported on workspaces that use default storage.

## Frequently Asked Questions

**Does the external engine run through Databricks compute?**

No. The engine writes data files directly to cloud storage with vended temporary credentials.

**Can external engines write to all table types in Unity Catalog?**

No. Managed Iceberg tables support read and write through the endpoint. Foreign Iceberg tables and Delta tables with Iceberg reads enabled are read-only.

**Do external engines need Databricks compute to read these tables?**

No. Reads go through the same endpoint with vended credentials under the requesting principal's privileges.

**Who maintains a table that an external engine created?**

Unity Catalog treats it as a managed Iceberg table and runs snapshot expiration and file compaction on serverless compute.

## Conclusion

External engines can create new managed Iceberg tables in Unity Catalog at general availability over the open Iceberg REST protocol. The [Iceberg documentation](https://docs.databricks.com/aws/en/external-access/iceberg) covers configuration and limits, and the [May 2026 announcement](https://www.databricks.com/blog/unity-catalog-and-next-era-apache-icebergtm) details what shipped.
