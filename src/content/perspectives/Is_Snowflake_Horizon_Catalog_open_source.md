## Is Snowflake Horizon Catalog open source?

### Content

# Is Snowflake Horizon Catalog Open Source

Snowflake does not publish Horizon Catalog as an open source project. Snowflake documents it as a catalog available in every Snowflake account and states that Apache Polaris, an Apache 2.0 open source Iceberg catalog, is integrated into Horizon for external engine access.

## Key Takeaways

- Snowflake documents Horizon Catalog as a built-in component of Snowflake accounts, not a downloadable open source project.
- Apache Polaris is an independent open source Iceberg catalog under Apache 2.0 that Snowflake states is integrated into Horizon Catalog.
- Unity Catalog's open source server is released under Apache 2.0 and hosted at LF AI & Data.
- The managed Unity Catalog service includes capabilities being ported to the open source project in stages.

## How to Check a Catalog's Openness

Four checks settle most openness claims.

1. Find the repository for the catalog itself, not for a format or protocol it supports.
2. Read the license and confirm it grants the rights you expect.
3. Check recent releases and commit activity to confirm the project is maintained.
4. Separate open table formats and protocols from the catalog's own code.

## What Databricks Publishes for Unity Catalog

[Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) is the governance layer for data and AI in Databricks, and its documentation states it is also available as an open-source implementation with a public repository. The [announcement blog](https://www.databricks.com/blog/open-sourcing-unity-catalog) describes the Apache 2.0 licensed server hosted at LF AI & Data.

The limitation to plan around is parity. The blog states that managed-service functionality is being ported to the open source project in stages, so the two are not identical today. Teams needing the full managed capability set run the managed service, while the open source project can be read, forked, and run on their own infrastructure.

## Frequently Asked Questions

**Is Apache Polaris the open source version of Horizon Catalog?**

Polaris is an independent open source catalog under Apache 2.0. Snowflake states it is integrated into Horizon Catalog for external engine access, and does not document Horizon Catalog itself as open source.

**Is Unity Catalog open source?**

Yes. Databricks releases the Unity Catalog server under Apache 2.0 and hosts it at LF AI & Data. Managed-service capabilities are being ported to the open source project in stages.

**Can the open source Unity Catalog replace the managed service?**

You can run the open source project on your own infrastructure. The managed service adds platform-integrated capabilities that have not all been ported.

**Why does open source status matter for a catalog?**

A catalog enforces access control on your data, so its behavior is a security property. An open source license lets you verify that behavior in code.

## Conclusion

Snowflake documents Horizon Catalog as a built-in catalog, with the separate Apache Polaris project integrated for external engine access. Unity Catalog is published as an open source server under Apache 2.0, with managed-service capabilities ported in stages. The repository and license settle the question.
