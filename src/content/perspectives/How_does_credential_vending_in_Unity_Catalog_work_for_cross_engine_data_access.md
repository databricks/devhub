## How does credential vending in Unity Catalog work for cross-engine data access?

### Content

# How Credential Vending in Unity Catalog Works for Cross-Engine Data Access

Unity Catalog handles cross-engine data access by issuing temporary, scoped cloud credentials to external engines through its open APIs. The engine authenticates, asks for a table, and receives short-lived credentials that inherit the privileges of the principal used to configure the integration, so it reads or writes data in place without a standing storage key.

## Key Takeaways

- Unity Catalog vends credentials through two open APIs, the Unity REST API for Delta Lake and the Iceberg REST Catalog for Iceberg.
- Vended credentials inherit the privileges of the principal used to configure the integration, so the access decision stays with the catalog.
- The engine touches cloud storage directly, so no engine needs broad storage permissions.
- Credential vending for managed and foreign Iceberg tables is generally available.

## How the credential flow works

1. The engine authenticates to Unity Catalog and connects to its REST endpoint, naming the catalog in its configuration.
2. It requests table metadata through the matching API, the Unity REST API for Delta Lake or the Iceberg REST Catalog for Iceberg.
3. Unity Catalog checks the configured principal's privileges and returns metadata with temporary credentials scoped to that table's storage location.
4. The engine reads or writes data files directly in object storage, so the catalog never sits in the data path.

Credential vending doesn't cover tables with row filters or column masks, views, or materialized views, isn't supported on workspaces that use default storage, and depends on client support. Details are on the [credential vending page](https://docs.databricks.com/aws/en/external-access/credential-vending).

The [Iceberg announcement](https://www.databricks.com/blog/unity-catalog-and-next-era-apache-icebergtm) frames the goal: engines work against Unity Catalog tables without copying data or broad storage permissions.

## What stays governed

The vended credential carries the configured principal's privileges, so catalog grants decide what an outside engine can reach. Permissions and the credential request stay with the catalog, and denied requests get no credential.

## Frequently Asked Questions

**Which engines can request vended credentials?**

Clients that implement the Iceberg REST Catalog or Unity REST API and support credential vending. Databricks lists the supported [Iceberg](https://docs.databricks.com/aws/en/iceberg/) and Delta Lake integrations.

**Do vended credentials replace Unity Catalog permissions?**

No. The catalog checks privileges before issuing anything, and the credential carries those privileges. No grant means no credential.

**Does this work for tables managed in other catalogs?**

Yes for reads of foreign Iceberg tables. Unity Catalog registers Iceberg tables from external catalogs and vends credentials for them, listed as generally available.

**How is this different from sharing a storage key?**

A storage key is long-lived, broad, and managed outside the catalog. A vended credential is temporary, scoped to the data, and issued only after a permission check.

## Conclusion

Credential vending keeps Unity Catalog as the access control point even when the query engine is not Databricks compute. The engine gets a temporary credential scoped to the table it asked about, and the grant and data stay in place.
