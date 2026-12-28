## Databricks Metric Views vs Snowflake Semantic Views

### Content

# Databricks Metric Views Compared With Snowflake Semantic Views

Databricks Metric Views and Snowflake Semantic Views both define a metric once as a governed object in the platform's own catalog, so the deciding factors are where your data lives and which tools read the metrics. A [metric view](https://docs.databricks.com/aws/en/uc-semantics/metric-views/) is a Unity Catalog object queried from SQL, dashboards, Genie Agents and BI tools, while a Snowflake semantic view is a schema-level object queried with SELECT, used by Cortex Agents and shareable through Snowflake listings.

## Key Takeaways

- Metric views separate measures from dimensions, so analysts group by any field at query time.
- As Unity Catalog objects, metric views inherit the permissions model of the tables they measure.
- One definition serves SQL editors, notebooks, AI/BI dashboards, Genie Agents, alerts, and BI tools.
- Materialization pre-computes aggregations through a managed Lakeflow pipeline, and the optimizer rewrites queries to use them.

## Decision Criteria

- **Governance scope.** A metric view is governed by [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/), the same system that controls its source tables and lineage. Snowflake semantic views follow Snowflake's own privileges, and Snowflake documents sharing them through listings.
- **Consumption surfaces.** Metric views query from SQL editors, notebooks, AI/BI dashboards, Genie Agents, alerts, and BI tools.
- **AI readability.** Agent metadata adds display names, format specifications, and up to 10 synonyms per field.
- **Performance at scale.** Materialization builds materialized views through a managed Lakeflow pipeline, balancing freshness and query speed.

## How to Choose

If your data sits in Databricks, define metrics as metric views governed by Unity Catalog. If all reporting stays inside Snowflake, its semantic views fit. Query-time joins and declared relationships between metric views are in Beta, so plan production joins accordingly. Materialization requires Databricks Runtime 17.3 or above and is blocked when the view or a source table uses row-level security, column masks, or attribute-based access control policies.

## Frequently Asked Questions

**Are metric views generally available?**

Core metric views are documented as Unity Catalog objects without a preview gate. Check feature pages for Beta labels first.

**Can BI tools outside Databricks query a metric view?**

Yes. Tableau and Sigma use custom SQL or BI compatibility mode, Power BI can use a published semantic model, and Excel and Google Sheets use Databricks connectors.

**How does Databricks speed up queries on large metric views?**

Materialization pre-computes aggregations into materialized views maintained by a managed Lakeflow pipeline, and the optimizer falls back to source data when no materialization matches.

**What does Snowflake document for semantic views?**

Snowflake documents semantic views as schema-level objects queried with SELECT, usable in Cortex Agents, shareable through private, public, and organizational listings, and ingestible from Tableau and Power BI.

## Conclusion

Both define a metric once so every consumer sees the same number. Metric Views keep the definition, the data, and the governance in Unity Catalog under one permission model and one lineage graph.
