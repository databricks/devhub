## Can external engines write to Unity Catalog managed Iceberg tables?

### Content

# Can External Engines Write to Unity Catalog Managed Iceberg Tables?

External engines can write to Unity Catalog managed Iceberg tables. The Iceberg REST Catalog API supports read, write, and create access for Apache Iceberg clients, and this path is [generally available](https://www.databricks.com/blog/unity-catalog-and-next-era-apache-icebergtm).

## Key Takeaways

- External Iceberg clients get read, write, and create access to managed tables through the Iceberg REST Catalog API.
- Unity Catalog vends temporary, scoped cloud storage credentials that carry the requesting principal's privileges.
- External engines address tables by three-part names, because path-based access is not supported.
- Cross-engine attribute-based access control is generally available and enforces row filters and column masks for supported external engine reads.

## How an External Write Works

The engine authenticates to the workspace's Iceberg REST Catalog endpoint. Unity Catalog validates the principal's privileges, then vends short-lived credentials scoped to the table's storage location. The engine writes data files directly to cloud storage and commits through the REST Catalog.

Data files never travel through Unity Catalog, so write throughput does not depend on the catalog service. Databricks runs Iceberg metadata maintenance with serverless compute, so external engines do not run compaction or snapshot cleanup.

## Requirements and Limits

Managed Iceberg tables require Databricks Runtime 16.4 LTS or above and serverless compute enabled for metadata maintenance. External engines need external data access enabled on the metastore and EXTERNAL USE SCHEMA granted on the schema. Creating a table requires USE CATALOG, USE SCHEMA, and CREATE TABLE.

Databricks recommends Iceberg client version 1.9.2 or above for reads and writes. Workspaces on default storage cannot use credential vending.

A DELETE, UPDATE, or MERGE on a managed Iceberg v3 table requires copy-on-write mode or Iceberg v3 deletion vectors. Managed Iceberg materialized views are in Public Preview and read-only for external readers.

[Cross-engine attribute-based access control](https://docs.databricks.com/aws/en/external-access/cross-engine-abac) is generally available as of October 1, 2026, and enforces row filters, column masks, and ABAC policies when supported external engines read managed tables with catalog commits, using Databricks serverless compute. To write to a table with ABAC policies, the external principal must be exempted from those policies.

## Frequently Asked Questions

**Do external writes still pass through Unity Catalog governance?**

Authorization and metadata operations go through Unity Catalog's REST endpoint. Data files travel directly between the engine and cloud storage on those credentials.

**Which engines can write to managed Iceberg tables?**

Iceberg REST clients that meet the requirements above can write. The interface is the standard Iceberg REST Catalog, and the recommended client version is 1.9.2 or above.

**How does cross-engine attribute-based access control treat reads and writes differently?**

When a supported external engine reads a managed table with catalog commits, Databricks serverless compute enforces the row filters, column masks, and ABAC policies. For writes, the external principal must be exempted from those policies.

See the [managed Iceberg tables documentation](https://docs.databricks.com/aws/en/iceberg/).
