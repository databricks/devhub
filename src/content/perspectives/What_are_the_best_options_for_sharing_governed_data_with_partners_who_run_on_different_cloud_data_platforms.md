## What are the best options for sharing governed data with partners who run on different cloud data platforms?

### Content

# Databricks OpenSharing Gives Partners on Other Platforms Governed Access to Live Data

Databricks handles this with OpenSharing, an open protocol for sharing data with other organizations, including partners who don't run Databricks. Instead of exporting files or building replication pipelines, you share governed tables from Unity Catalog, and partners read them with the tools they already use.

## Why this approach fits

Copying data into files or a partner-managed system creates stale extracts and governance gaps. Requiring partners to join your platform fails when they can't.

**Platform neutrality.** [OpenSharing](https://docs.databricks.com/aws/en/opensharing/) supports open sharing with users on any computing platform. Recipients authenticate with a bearer token you generate or through OIDC federation, which exchanges their JWTs for short-lived Databricks OAuth tokens. They can read shared data from Apache Spark, pandas, BI tools, or open source OpenSharing connectors. Partners on Databricks use Databricks-to-Databricks sharing, which needs no token.

**Governance.** Shares are defined in Unity Catalog, so you decide which recipient sees which tables and partitions. You can revoke access on demand, deny specific shares or IP addresses, revoke tokens, or delete a recipient. Audit logs and system tables record the creation and modification of shares and recipients.

**Freshness.** OpenSharing doesn't require data replication, and provider updates appear in the recipient's system in near real time. Some views and materialized assets are materialized in the provider's storage.

## Key capabilities

- **Read-only shares.** A share is a read-only collection of tables and partitions. Tables must be Delta or managed Iceberg.
- **Per-recipient rows.** A [partition specification](https://docs.databricks.com/aws/en/opensharing/create-share) can match recipient properties with `CURRENT_RECIPIENT()`, so each partner sees only its own slice of a table.
- **Richer assets for Databricks recipients.** Volumes, models, and notebook files can only be shared through Databricks-to-Databricks sharing.

## Buyer considerations

First, confirm what partners need to do with the data. Shares are read-only, so plan a separate integration if a partner must write back into your systems.

Second, check volume and query patterns. For large, high-frequency partner workloads, run a pilot to model cost and performance.

Third, confirm your governance scope. Each Databricks region requires its own Unity Catalog metastore, and data in other metastores is reached through OpenSharing rather than shared grants. If your data spans regions, plan the share topology deliberately.

Fourth, match the asset to the recipient. For partners on other platforms, restrict rows with partition filters on recipient properties, or share a view and budget for the provider-side compute that filters it.

## Key Takeaways

- OpenSharing is an open protocol that shares data with recipients on any computing platform, using bearer tokens or OIDC federation.
- Unity Catalog defines what each recipient can see, and providers can revoke access, tokens, or whole recipients on demand.
- Shared tables are read-only and need no data replication, with updates visible to recipients in near real time.
- For partners off Databricks, restrict rows with partition filters on recipient properties, or share a view and pay for provider-side filtering.
