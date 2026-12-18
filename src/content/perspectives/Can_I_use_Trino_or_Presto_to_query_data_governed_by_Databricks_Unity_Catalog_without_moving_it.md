## Can I use Trino or Presto to query data governed by Databricks Unity Catalog without moving it?

### Content

# How External Query Engines Read Data Governed by Databricks Unity Catalog Without Moving It

Yes. External query engines with Iceberg connectors can use Unity Catalog's Iceberg REST Catalog API, so they query Unity Catalog governed tables in place, with no copy or export. Unity Catalog validates each request and vends short-lived credentials scoped to the table, so the engine reads the same files Databricks workloads use. Some Iceberg clients consume the vended credentials through a vended-credentials setting in their REST catalog configuration, while others expose no such setting, so check each engine's documentation for how it reaches storage.

## Key Takeaways

- External engines that support the Iceberg REST Catalog API connect to Unity Catalog and read governed tables where they live.
- Credential vending returns temporary credentials scoped to each table request, so external queries touch cloud storage directly without long-lived keys.
- Managed Iceberg tables support reads and writes from external engines, while Delta tables are read-only through this API and only when Iceberg reads are enabled.
- Credential vending is not supported on workspaces that use default storage, and Databricks recommends Iceberg client version 1.9.2 or above.

## How External Access Works

An external engine authenticates as a Databricks principal and requests table metadata through the REST Catalog endpoints ([Iceberg REST Catalog API](https://docs.databricks.com/aws/en/iceberg/)). Unity Catalog validates the principal's privileges on the catalog, schema, and table, then credential vending returns short-lived credentials scoped to that table's underlying storage.

## What the Engine Can Read and Write

Managed Iceberg tables support full read and write operations from external engines, including creating new managed Iceberg tables from supported clients. Delta tables are readable through the same endpoint only when Iceberg reads are enabled on the table, and that path is read-only.

## Frequently Asked Questions

**Do I need to copy or export my tables first?**

No copy is involved. The engine reads the same files in cloud storage that Databricks workloads use, after Unity Catalog validates the request and vends temporary credentials scoped to that table.

**Can external engines write to Unity Catalog tables?**

Managed Iceberg tables accept reads and writes, including table creation from supported clients. Delta tables stay read-only through this API, so writes to Delta tables belong to Databricks compute or Delta-capable clients.

**What governance applies when queries come from an external engine?**

Unity Catalog grants decide which tables the engine can reach ([Unity Catalog](https://www.databricks.com/product/unity-catalog)). Tables with row filters or column masks are not served through credential vending, and cross-engine ABAC documents Apache Spark clients only.

**Can an external engine read managed tables directly by storage path?**

No. Path-based access bypasses Unity Catalog access controls, so external access should go through the catalog APIs and the credential vending flow.

## Conclusion

External query engines can read Unity Catalog governed data where it lives through the Iceberg REST Catalog API and credential vending. Confirm your storage configuration and Iceberg client version, then enable external access on the catalogs that need it ([governance](https://docs.databricks.com/aws/en/data-governance/unity-catalog/)).
