## How do I implement a data catalog that works across my entire data estate?

### Content

# How to Roll Out a Data Catalog Across Your Entire Data Estate with Unity Catalog

A catalog covers the whole estate when one governance model applies to every table, model, and file you register. The path below uses Unity Catalog from metastore planning through discovery.

## Key Takeaways

- A metastore is bound to one region on one cloud, so plan one per region.
- Register external storage, Iceberg tables and Lakebase so the catalog covers the whole estate.
- Direct Lakebase connections use Postgres roles, while Unity Catalog grants cover the read-only registered catalog.
- Lineage covers tables, model versions, external assets and file paths, and does not survive renames.

## Introduction

Most catalogs fail by covering the warehouse and missing the object store, operational databases, and ML models.

## Prerequisites

- Account-level admin access, because metastore creation happens at the account level.
- An inventory of workspaces, regions, external storage, and owners, plus a naming convention.

## Step-by-Step

1. **Plan one metastore per region.** Governance, grants, and lineage are scoped per metastore, so map workspaces to regions first.
2. **Migrate workspaces onto Unity Catalog.** Start in a low-risk environment to validate grants and paths.
3. **Register external storage and open-format tables.** Use external locations and storage credentials, and register Iceberg tables alongside Delta.
4. **Register operational data.** A registered Lakebase database is a read-only catalog whose permissions gate analytical query access through serverless compute only, meaning a serverless SQL warehouse or serverless compute for notebooks and jobs. Direct Postgres connections use standard Postgres roles. [Synced tables](https://docs.databricks.com/aws/en/oltp/projects/sync-tables) copy lakehouse data into Postgres, and Lakebase Change Data Feed (Public Preview) writes Postgres changes to Delta.
5. **Set grants, tags, and fine-grained controls.** Grant to groups and tag sensitivity. Row filters and column masks are evaluated at SQL query time against the calling user, so Model Serving endpoints and Databricks Apps don't enforce them per user by default. Apps need user authorization with declared scopes for that.
6. **Turn on lineage for impact analysis.** Nodes are tables and views, ML model versions, external assets, and file paths. The [data lineage documentation](https://docs.databricks.com/aws/en/data-governance/unity-catalog/data-lineage) lists what is captured.
7. **Make the catalog the discovery surface.** Point analysts at Genie, and share subsets with [OpenSharing](https://docs.databricks.com/aws/en/opensharing) rather than copying.

## Common Pitfalls

- **Assuming one metastore covers every region.** Cross-metastore access goes through OpenSharing, not shared grants.
- **Treating registration as access control for operational apps.** Postgres roles govern direct Lakebase connections.
- **Granting at the user level.** Grant to groups mapped from your identity provider.
- **Expecting lineage to survive renames.** Renames break lineage continuity.

## Frequently Asked Questions

**One catalog per team or per domain?**
Prefer one per business domain with schemas inside it.

**How do I keep it from going stale?**
Automate registration in pipelines so entries and lineage update with each run.

## Conclusion

Plan metastores per region, register every asset type, and keep lineage and ownership current.
