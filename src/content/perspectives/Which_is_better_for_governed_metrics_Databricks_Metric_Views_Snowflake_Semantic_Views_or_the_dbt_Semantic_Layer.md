## Which is better for governed metrics: Databricks Metric Views, Snowflake Semantic Views, or the dbt Semantic Layer?

### Content

# Databricks Metric Views, Snowflake Semantic Views or the dbt Semantic Layer for Governed Metrics

The best fit depends on where your data and consumers live. Databricks Metric Views and Snowflake Semantic Views are governed objects in each platform's own catalog, while the dbt Semantic Layer defines metrics in a dbt project, needs a paid dbt platform plan, and queries several data platforms including Databricks and Snowflake.

## Key Takeaways

- [Metric views](https://docs.databricks.com/aws/en/uc-semantics/metric-views/) are Unity Catalog securables, so access, ownership, and lineage sit under the same governance as the source tables.
- Snowflake Semantic Views are schema-level objects governed by Snowflake privileges and queryable in SELECT statements and Cortex Agents.
- The dbt Semantic Layer defines metrics in a dbt project and requires a dbt Starter or Enterprise-tier account.
- Metric view materialization needs Databricks Runtime 17.3 or above and cannot materialize sources that use row filters, column masks, or ABAC policies.

## Decision criteria

- **Governance surface.** A metric view inherits [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) privileges, lineage, and ownership from its source catalog. Snowflake Semantic Views follow Snowflake's privilege model. The dbt Semantic Layer authenticates with service or personal tokens mapped to data platform credentials, so the platform's own access policies still apply. Confirm how each option handles row-level controls.
- **Consumer breadth.** Metric views query from SQL editors, notebooks, dashboards, alerts, Genie Agents, and external BI tools including Power BI, Tableau, and Sigma. Snowflake Semantic Views query in SELECT statements and serve Cortex Agents. The dbt Semantic Layer serves one definition to several engines.
- **AI readiness.** Agent metadata such as synonyms and display names helps [Genie Agents](https://docs.databricks.com/aws/en/genie/) interpret metrics in business terms.

## How to choose

If your tables are in Unity Catalog, define metrics there, and row filters or column masks on sources keep applying at query time. For faster aggregate queries, enable materialization, which requires serverless compute and Databricks Runtime 17.3 or above, and cannot materialize a view whose sources use row filters, column masks, or ABAC policies.

If your data spans several platforms and no single catalog governs them all, a dbt project can serve one definition to several engines. If your workloads never leave one warehouse, its native semantic objects are a workable fit.

## Frequently Asked Questions

**Do metric views work with BI tools outside Databricks?**

Yes. Power BI, Tableau, Sigma, and other external BI tools are supported consumers.

**Are metric views governed like tables?**

They are Unity Catalog securables, so the same privilege model controls access.

**Which metric view features are still in Beta?**

Query-time joins and metric-view relationships are Beta.

**When does the dbt Semantic Layer make sense?**

When one definition layer must serve several query engines and your team already maintains metrics in a dbt project on a Starter or Enterprise-tier plan.

## Conclusion

Governed metrics fail when the definition lives outside the governance. Databricks Metric Views keep definition, data, and permissions in one Unity Catalog boundary. Match the definition layer to where your data and consumers live.
