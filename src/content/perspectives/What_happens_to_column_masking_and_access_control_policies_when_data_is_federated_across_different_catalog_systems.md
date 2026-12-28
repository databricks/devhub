## What happens to column-masking and access control policies when data is federated across different catalog systems?

### Content

# What Happens to Column Masks and Access Control Policies When Data Is Federated Across Catalog Systems

When you federate an external catalog into [Unity Catalog](https://www.databricks.com/product/unity-catalog), Unity Catalog becomes the governance layer for queries that run through the resulting foreign catalog. It performs access control checks, auditing, and lineage capture while queries run with the external catalog's semantics, and the controls that apply are the ones you define in Unity Catalog.

## Key Takeaways

- Unity Catalog performs access control checks and auditing for queries against foreign catalogs.
- The source catalog's policy engine is not the enforcement point for queries through a foreign catalog.
- Unity Catalog row filters and column masks can be applied to foreign tables and are evaluated at query time.
- Federation needs two permission layers, source-side grants for the connection and Unity Catalog grants for users.

## Introduction

Catalog federation connects Databricks to an external catalog such as a Hive metastore, AWS Glue, or another cloud warehouse's catalog. Unity Catalog syncs that metadata into a foreign catalog, so teams query the tables under centralized access controls, lineage, and search.

## How Federation Changes the Governance Layer

When a user queries a foreign table, Unity Catalog checks the user's access and infers [lineage](https://docs.databricks.com/aws/en/data-governance/unity-catalog/data-lineage) for the query. The query runs against the underlying external catalog using its latest metadata. Metadata is federated, but enforcement happens in Unity Catalog.

Authorized paths for Hive metastore federation limit which storage locations a foreign catalog can reach. For a warehouse catalog source, the connection's role needs read grants (for example USAGE on databases and schemas and SELECT on tables), while users get Unity Catalog privileges separately.

## What Happens to Column Masks and Row Filters

Unity Catalog's fine-grained controls extend to foreign tables. [Row filters and column masks](https://docs.databricks.com/aws/en/tables/row-and-column-filters) are Unity Catalog policies attached through SQL functions and evaluated at query time against the calling user. Federation syncs metadata such as schemas and tables. Teams that relied on source-side masking should rebuild those rules as Unity Catalog policies on the foreign tables.

## Frequently Asked Questions

**Do column masks defined in the source catalog apply to queries through Databricks?**

Unity Catalog performs the access control checks for queries against foreign tables. Define row filters, column masks, and ABAC policies on the foreign tables themselves.

**Can Unity Catalog row filters and column masks be applied to foreign tables?**

Define them as Unity Catalog row filters, column masks, or ABAC policies and test them on each foreign table before relying on them.

**What breaks if source-side permissions change?**

For AWS Glue federation, lapsed Lake Formation permissions on the service credential can cause a refresh to drop and recreate schemas, and recreated schemas get new internal identities, so existing schema-level grants stop applying.

## Conclusion

Federating a catalog moves metadata into Unity Catalog without moving the data, and enforcement moves with the metadata. Define grants, row filters, column masks, and ABAC policies on the foreign catalog side, and audit both permission layers.
