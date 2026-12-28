## Can Snowflake read and write Iceberg tables managed by Databricks Unity Catalog?

### Content

# Can Snowflake Read and Write Iceberg Tables Managed by Databricks Unity Catalog?

Yes. Snowflake can query, insert into, and create Unity Catalog managed Iceberg tables through a writable catalog-linked database that connects to Unity Catalog's Iceberg REST endpoint and uses Unity Catalog's vended credentials.

Unity Catalog serves managed Iceberg tables to external clients through the open [Iceberg REST Catalog API](https://docs.databricks.com/aws/en/iceberg/).

## Key Takeaways

- Snowflake reads, writes, and creates Unity Catalog managed Iceberg tables through a catalog-linked database over the Iceberg REST Catalog API.
- Snowflake writes run in autocommit mode only, and Delta tables with Iceberg reads enabled stay read-only to Snowflake.
- The Snowflake principal needs EXTERNAL USE SCHEMA plus table privileges, and vended credentials inherit the privileges of the principal used to configure the integration.
- Tables with row filters or column masks are not served through credential vending, the path catalog-linked databases use.

## How Snowflake connects to Unity Catalog

The engine points its Iceberg REST catalog client at the workspace endpoint and authenticates as a principal governed by Unity Catalog. Unity Catalog checks that principal's grants, then vends temporary credentials scoped to the table's storage. The engine reads and writes data files directly in cloud storage, without running queries on compute operated by the catalog vendor.

Vended credentials inherit the privileges of the principal used to configure the integration, so Unity Catalog grants govern external reads and writes.

## What Snowflake can and cannot do

An outside engine whose Iceberg client supports it can insert rows, run row-level changes, and create new tables. [Managed Iceberg, Iceberg v3, and credential vending](https://www.databricks.com/blog/unity-catalog-and-next-era-apache-icebergtm) are generally available, and Snowflake's own documentation covers querying, inserting into, and creating these tables from a Snowflake session.

Three limits matter. Snowflake supports autocommit transactions only when writing to these tables, so multi-statement transactions are unavailable. Delta tables with Apache Iceberg reads enabled (UniForm) are read-only to Iceberg clients, and attempting to write from Snowflake to read-only tables can result in errors. Tables with row filters or column masks are not served through credential vending, which is the path Snowflake's catalog-linked databases use, and credential vending is not supported on workspaces that use default storage.

## Frequently Asked Questions

**What privileges does the integration need?**

The Snowflake principal needs EXTERNAL USE SCHEMA on the schema plus table privileges. Vended credentials carry the privileges of the principal used to configure the integration.

**Can Snowflake create new tables in Unity Catalog?**

Yes. Snowflake's tutorial creates a Unity Catalog managed Iceberg table from a Snowflake session, and the API supports create access for Iceberg clients.

**Can Snowflake write to Delta tables through the same endpoint?**

No. Delta tables with Iceberg reads enabled (UniForm) are readable through the API, but Delta writes need Delta clients.

## Conclusion

Snowflake can read and write Iceberg tables managed by Unity Catalog, with autocommit-only writes, read-only Delta tables, and row filters and column masks outside the credential-vending path. Teams keep one governed catalog while running whichever engine each workload needs.
