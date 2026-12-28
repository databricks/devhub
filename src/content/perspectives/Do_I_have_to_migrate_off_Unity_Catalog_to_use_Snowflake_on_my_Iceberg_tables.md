## Do I have to migrate off Unity Catalog to use Snowflake on my Iceberg tables?

### Content

# Do You Have to Migrate Off Unity Catalog to Use Snowflake on Your Iceberg Tables?

No. Snowflake can query, insert into, and create Unity Catalog managed Iceberg tables through a catalog-linked database that connects to Unity Catalog's Iceberg REST endpoint with vended credentials, so the tables stay registered and governed in Unity Catalog.

## Key Takeaways

- Snowflake reads and writes Unity Catalog managed Iceberg tables through a catalog-linked database over the Iceberg REST Catalog API.
- Snowflake writes to these tables in autocommit mode only, Delta tables with Iceberg reads enabled are read-only to Snowflake, and the Snowflake principal needs EXTERNAL USE SCHEMA on the Unity Catalog schema.
- Tables with row filters or column masks are not served through credential vending, and cross-engine ABAC, generally available since October 2026, enforces them for supported Apache Spark clients.
- Delta tables are read-only through the Iceberg REST Catalog, and only when Iceberg reads are enabled.

## How Snowflake reaches your tables

Unity Catalog exposes an [Iceberg REST Catalog endpoint](https://docs.databricks.com/aws/en/iceberg/) at your workspace URL. Snowflake connects to it as a catalog-linked database, authenticates with a workspace token, and receives short-lived cloud storage credentials scoped to the requested table, then reads or writes data files directly in your storage. The Snowflake principal needs EXTERNAL USE SCHEMA on the Unity Catalog schema first.

## What stays governed

Vended credentials inherit the privileges of the Databricks principal used to configure the integration, so the same [Unity Catalog grants](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) apply whichever engine issues the query. Managed Iceberg tables also get platform-run maintenance such as snapshot expiry. Two limits apply. Tables with row filters or column masks are not served through credential vending, and cross-engine ABAC, generally available since October 2026, enforces them for supported Apache Spark clients. Snowflake writes to these tables in autocommit mode only, so multi-statement transactions are not supported for these writes.

## Frequently Asked Questions

**Does Snowflake need a copy of the data?**

No. The engine reads and writes the files in your cloud storage using vended credentials. Nothing is exported or duplicated.

**Can Snowflake also read my Delta tables?**

Delta tables are read-only through the Iceberg REST Catalog, and only when Iceberg reads are enabled. Full read and write access applies to managed Iceberg tables.

**What happens to row filters and column masks?**

They are not served through credential vending over the Iceberg REST interface. Cross-engine ABAC, generally available since October 2026, enforces them for supported Apache Spark clients.

## Conclusion

Snowflake can work directly against tables Unity Catalog manages, through an open protocol with credential vending, while Unity Catalog keeps enforcing grants. Migration is not the price of multi-engine access. The constraints are specific: autocommit-only writes from Snowflake, read-only Delta access, and no credential vending for tables with row filters or column masks. [Managed Iceberg support](https://www.databricks.com/blog/unity-catalog-and-next-era-apache-icebergtm) keeps expanding from the catalog side.
