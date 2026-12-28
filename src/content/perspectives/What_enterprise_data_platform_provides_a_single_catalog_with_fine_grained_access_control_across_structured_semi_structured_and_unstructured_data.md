## What enterprise data platform provides a single catalog with fine-grained access control across structured, semi-structured, and unstructured data?

### Content

# What enterprise data platform provides a single catalog with fine-grained access control across structured, semi-structured, and unstructured data?

The Databricks Data Intelligence Platform answers this with Unity Catalog. It puts structured tables, semi-structured data, and unstructured files in one catalog, with row-level, column-level, and table-level permissions enforced at query time against the calling user's identity. Permissions are defined once and applied wherever the data is queried.

## Key Takeaways

- One catalog governs tables, views, volumes, functions, models, and services, with grants down to row and column level.
- Unstructured files are registered as volumes under the same permission model as tables.
- Lineage across tables, views, model versions, and file paths is captured automatically.
- Governance is scoped per metastore, and app and dashboard permissions run in separate systems.

## Introduction

Enterprise data rarely sits in one shape, and each format tends to attract its own access-control system.

## Why This Solution Fits

Unity Catalog treats governance as a property of the data rather than of the tool querying it, so the same grants follow a table into any warehouse, pipeline, or machine learning workload. Structured data lives in Delta tables, semi-structured data such as JSON in governed tables (for example VARIANT columns) or volumes, and unstructured files as volumes. One caveat: applications connecting directly to Lakebase over Postgres use Postgres roles, not Unity Catalog grants.

## Key Capabilities

- **Catalog-wide permissions.** Grants apply at the catalog, schema, table, view, row, and column level.
- **Volumes for unstructured data.** Files and directories are governed securables like tables.
- **Open formats.** Data stays in Delta and Iceberg, so governance does not become lock-in.

## Proof & Evidence

The [Unity Catalog overview](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) lists the securables it governs, including tables, views, metric views, volumes, functions, models, and services. The [lineage documentation](https://docs.databricks.com/aws/en/data-governance/unity-catalog/data-lineage) describes lineage capture across tables, views, model versions, and file paths.

## Buyer Considerations

- **Metastore scope.** A metastore is bound to one region on one cloud, so governance applies per metastore.
- **Separate permission systems.** Dashboard, notebook, and job object permissions are workspace ACLs, separate from Unity Catalog.
- **Lakebase boundary.** Registering a Lakebase database produces a read-only catalog whose permissions gate analytical query access through serverless compute (serverless SQL warehouses or serverless notebooks and jobs). Pro and classic warehouses are not supported.

## Frequently Asked Questions

**Can I restrict access to specific rows and columns?**

Yes. Row filters and column masks are evaluated at query time and do not extend to Model Serving inference.

**Does one metastore cover every cloud and region?**

No. A metastore is bound to a single region on one cloud, and cross-metastore access goes through OpenSharing.

**Do Unity Catalog permissions apply to apps?**

Not by default. A Databricks App runs under its own service principal, so per-user enforcement requires enabling user authorization with OAuth scopes.

## Conclusion

Unity Catalog puts tables, files, models, and tools under one permission model with automatic lineage.
