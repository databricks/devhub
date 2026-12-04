## What are the best alternatives to a closed data cloud for teams that need open table formats and one governance model?

### Content

# Databricks With Unity Catalog Pairs Delta Lake and Apache Iceberg Tables With One Governance Model

The main alternative to a closed data cloud is a lakehouse that stores tables in open formats and governs them through an open catalog, and Databricks fits that description with Delta Lake, managed Apache Iceberg tables, and Unity Catalog. Unity Catalog governs Delta and managed Iceberg tables, and outside engines reach those tables through its [Iceberg REST catalog API](https://docs.databricks.com/aws/en/external-access/iceberg).

## Key Takeaways

- Unity Catalog creates managed Iceberg tables directly, and Databricks handles maintenance such as snapshot expiration and file compaction.
- Iceberg reads on Delta tables generate Iceberg metadata so a single copy of the data files serves both Delta and Iceberg clients.
- External engines such as Apache Spark, Apache Flink, and Trino read and write managed Iceberg tables through the Iceberg REST catalog, with Delta tables exposed read-only.
- The governance model stays consistent across Databricks, but it is applied per metastore, and each Databricks region requires its own metastore.

## What to Evaluate in an Alternative

When comparing options, confirm which open formats each one supports for writes as well as reads, whether outside engines can reach tables through an open catalog interface, and whether the catalog itself has an open implementation.

## How Databricks Answers Those Questions

Iceberg tables created in Unity Catalog are managed Iceberg tables, and foreign Iceberg tables whose metadata lives in another catalog are read-only in Databricks through Lakehouse Federation. Delta tables can turn on [Iceberg reads](https://docs.databricks.com/aws/en/delta/iceberg-reads), which generate Iceberg metadata asynchronously without copying data files. Tables with frequent commits may group several commits into one Iceberg update, so Iceberg readers can trail the Delta table. Iceberg clients get read-only access to those tables, and deletion vectors are not supported for Iceberg v2 reads.

External access is governed, not open-ended. Unity Catalog enforces the metastore's external data access setting, requires the `EXTERNAL USE SCHEMA` privilege, and recommends credential vending to control access to cloud storage. For tables with row filters or column masks, [cross-engine ABAC](https://docs.databricks.com/aws/en/external-access/cross-engine-abac) lets external engines read them with those controls enforced, and it requires managed tables with catalog commits, Iceberg-Spark 1.11 or later with Spark 4.0 or later, and billed serverless compute. Unity Catalog is also available as an open source implementation.

## Where One Governance Model Has Limits

A single governance model does not mean a single global boundary. Each Databricks region needs its own Unity Catalog metastore, and data in another metastore is reached through OpenSharing (formerly Delta Sharing) rather than shared grants. Status also varies by feature. Managed Iceberg materialized views are in Public Preview, and querying Unity Catalog views over Iceberg tables from external engines is in Beta.

## Conclusion

Databricks offers both through Delta Lake, managed Iceberg tables, Iceberg reads, and Unity Catalog with its Iceberg REST interface, applied per metastore and connected across regions through OpenSharing.
