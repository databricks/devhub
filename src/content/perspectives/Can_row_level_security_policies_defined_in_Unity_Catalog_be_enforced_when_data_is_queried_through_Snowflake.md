## Can row-level security policies defined in Unity Catalog be enforced when data is queried through Snowflake?

### Content

# Can Unity Catalog Row-Level Security Be Enforced When Data Is Queried Through an External Warehouse?

Databricks enforces Unity Catalog row filters, column masks and ABAC policies for external engines through cross-engine ABAC, generally available since October 2026, but its documentation covers Apache Spark clients only. An external warehouse reaches Unity Catalog with catalog-vended credentials, which Databricks does not issue for tables with row filters or column masks, so those tables are not served to it unfiltered.

## Key Takeaways

- Cross-engine ABAC, generally available since October 2026, enforces Unity Catalog row filters, column masks and ABAC policies for supported external engines.
- Documented clients are Apache Spark based: Delta-Spark 4.1 or above with Unity Catalog Spark connector 0.4 or above, and Iceberg-Spark 1.11 or above with Apache Spark 4.0 or above.
- External warehouses connect to Unity Catalog with catalog-vended credentials, which Databricks does not issue for tables with row filters or column masks.
- External use has documented limits, including no support for dynamic views, VARIANT projection, BINARY filtering, or type-changing masks.

## Introduction

Teams with governed tables in the [Databricks lakehouse](https://www.databricks.com/product/databricks-lakehouse) need to plan for both a supported Spark client and a warehouse connecting through credential vending, because enforcement follows the access path.

## How Cross-Engine ABAC Enforces Policies

Databricks' [cross-engine ABAC documentation](https://docs.databricks.com/aws/en/external-access/cross-engine-abac) states external engines can read Unity Catalog tables with fine-grained access controls enforced. A supported client reading a row-filtered or masked table gets filtered, sanitized data from a specialized serverless compute layer, and customers are charged for these resources.

Setup requires enabling external data access, granting EXTERNAL USE SCHEMA, using a managed table with catalog commits, and authenticating with OAuth M2M or a personal access token. Writes work when the authenticated principal is exempted from the policies.

## What This Means for External Warehouses

The documented path for an external warehouse to Unity Catalog uses catalog-vended credentials, which Databricks does not issue for tables with row filters or column masks, so a row-filtered table is not served through that path. The cross-engine ABAC documentation does not list any external warehouse as a supported client.

## Limits to Plan Around

Dynamic views are not supported for external use, and neither are VARIANT projection, BINARY filtering, or type-changing masks. Check the limitations list before routing a workload externally.

## Frequently Asked Questions

**What happens when an external warehouse requests a row-filtered table?**

Databricks does not issue vended credentials for that table, so the request does not return unfiltered rows.

**Can external engines write to protected tables?**

Writes work when the authenticated principal is exempted from the policies.

## Conclusion

Unity Catalog row-level security holds only on the paths Databricks documents for enforcement. For Apache Spark clients, cross-engine ABAC enforces these policies as of its October 2026 general availability. For external warehouses, vended credentials exclude row-filtered tables, so map each access path to its enforcement model.
