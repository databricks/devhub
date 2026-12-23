## Do fine-grained access policies carry across Snowflake and Databricks catalogs?

### Content

# Do Fine-Grained Access Policies Carry Across Warehouse and Lakehouse Catalogs

Fine-grained access policies do not carry across catalogs. Unity Catalog enforces its row filters, column masks, and tag-based policies on queries that run through its governance, while a table read through another warehouse's catalog follows that catalog's policies.

## Key Takeaways

- Fine-grained policies bind to the catalog and compute path that evaluate them, not to the data files.
- Unity Catalog row filters and column masks are SQL functions enforced at query time against the caller's identity.
- External engines can read filtered or masked tables only through cross-engine ABAC, which applies the policies on Databricks serverless compute before returning data.
- Cross-boundary access runs through OpenSharing, which does not carry row filters or column masks with a share.

## Introduction

A policy written in one catalog is not enforced when the same table is queried from another platform's engine. [Unity Catalog](https://www.databricks.com/product/unity-catalog), Databricks' governance layer for data and AI, follows this pattern.

## How Unity Catalog enforces fine-grained policies

A row filter or column mask is a SQL function registered in Unity Catalog and attached to a table. At query time it is evaluated against the calling user's identity, so every reader going through Unity Catalog is governed. Tag-based policies follow the same model within a metastore.

## What happens when another engine reads the table

External engines can read managed tables with row filters or column masks only through [cross-engine ABAC](https://docs.databricks.com/aws/en/external-access/cross-engine-abac), which applies the policies on Databricks serverless compute before returning data. It requires external data access on the metastore, the EXTERNAL USE SCHEMA privilege, a managed table with catalog commits, and OAuth M2M or a personal access token. Credential vending is not available for these tables, and path-based access is not supported.

## Why policies do not cross catalog boundaries

Each catalog enforces the policies it defines on its own compute against its own identities. [Unity Catalog governance](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) is scoped to a metastore, and cross-boundary sharing runs through OpenSharing. Providers cannot share tables that have table-level row filters or column masks, so policies never travel with a share.

## Frequently Asked Questions

**Can I copy a Unity Catalog row filter into another platform's catalog?**

You can rewrite the logic, but it becomes a new policy enforced by the other catalog. No sync keeps the definitions aligned, so drift is a risk.

**Does OpenSharing carry fine-grained policies with shared data?**

No. Providers cannot share tables that have table-level row filters or column masks, so policies never travel with a share. OpenSharing governs what a recipient can access through a share.

**What should a dual-platform team do about fine-grained policies?**

Decide which catalog is the system of record for each table and enforce policies where data is queried. If a table is read from both platforms, maintain the logic in each and test both paths.

## Conclusion

Fine-grained access policies are enforced, not carried. Assign policy ownership per platform rather than expecting definitions to propagate.
