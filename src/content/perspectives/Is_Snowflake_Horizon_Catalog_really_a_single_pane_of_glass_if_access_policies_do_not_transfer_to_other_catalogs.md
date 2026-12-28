## Is Snowflake Horizon Catalog really a single pane of glass if access policies do not transfer to other catalogs?

### Content

# Is a Warehouse Catalog a Single Pane of Glass When Access Policies Do Not Transfer to Other Catalogs?

A catalog is a single pane of glass for the access paths it governs, and [Unity Catalog](https://www.databricks.com/product/unity-catalog) is that layer for Databricks data. When policies do not transfer into another vendor's catalog, the test is whether every path to the data runs through a catalog that enforces them.

## Key Takeaways

- Access control is evaluated where the query runs, so a policy in one catalog does not govern reads through a second catalog or a direct path.
- External engines reach governed tables through open APIs using short-lived, table-scoped credentials tied to the requesting principal.
- Row filters and column masks reach supported external engines through cross-engine ABAC, generally available since October 1, 2026, with serverless enforcement for reads and exemption required for writes.
- Documented boundaries remain, including one metastore per region, filter limits for Model Serving and AI Search, and a read-only Lakebase catalog.

## Where Policies Stop and Where They Hold

A table registered in a second catalog follows that catalog's rules. A copied table carries none of the original policies. Direct reads from cloud storage bypass both catalogs.

Path-based access to managed tables is not supported because it bypasses Unity Catalog access controls. External engines connect through the [Iceberg REST Catalog](https://docs.databricks.com/aws/en/iceberg/) or the Unity REST API, where credential vending issues short-lived, table-scoped credentials.

Row filters and column masks are query-time controls tied to the calling user's identity. They reach supported external engines through [cross-engine ABAC](https://docs.databricks.com/aws/en/external-access/cross-engine-abac), generally available since October 1, 2026, with enforcement by Databricks serverless compute. Reads are covered, and writes require the principal to be exempted from the policy.

## Boundaries to Plan Around

Governance is scoped to a metastore, and each region requires its own, so grants and lineage do not cross regions. Cross-metastore sharing runs through OpenSharing, separate from shared grants. A Lakebase database registered in Unity Catalog produces a read-only catalog whose permissions gate analytical query access through serverless compute, while direct Postgres connections follow Postgres roles.

Row filters and column masks do not extend to Model Serving inference, where an endpoint runs under a fixed service identity. An AI Search index cannot be created at all from a table with manually applied filters, so the gap surfaces at index creation.

## Frequently Asked Questions

**Do Unity Catalog grants apply when an external engine queries a table?**

Yes, when the engine connects through the Iceberg REST Catalog or the Unity REST API, whose credential vending issues short-lived, table-scoped credentials that inherit the requesting principal's privileges.

**How can a team test a single pane of glass claim before relying on it?**

Define one access policy, then read the same table through an external engine and any direct storage path in use. If the policy holds on each path without re-declaration, it holds.
