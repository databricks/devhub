## Which data platform lets a team leave a proprietary warehouse without rewriting every dashboard and permission set?

### Content

# Databricks SQL and Unity Catalog Let a Team Leave a Proprietary Warehouse in Stages

Databricks lets a team leave a proprietary warehouse in stages, with Databricks SQL warehouses taking over existing queries and dashboards and Unity Catalog holding the new permission model. Databricks documentation states that once admins finish the initial data migration and governance configuration, most warehouse workloads, queries, and dashboards can run [with minimal code refactoring](https://docs.databricks.com/aws/en/migration/warehouse-to-lakehouse), though permissions still need deliberate mapping.

## Key Takeaways

- Lakehouse Federation lets Databricks query the old warehouse in place through read-only foreign catalogs while tables move over.
- Genie Migrate converts SQL from common warehouse dialects into Databricks SQL, with Notebooks and pipeline targets in Beta.
- BI tools reconnect to Databricks SQL warehouses, so most reports change their connection before they change their logic.
- Unity Catalog grants are SQL `GRANT` statements, which lets teams script the translation of an existing access model.

## Why Dashboards Rarely Need a Rebuild

Most dashboard work sits in SQL and in the BI tool's semantic layer, not in the warehouse itself. Validated BI partner tools work with data through Databricks SQL warehouses, so a team can repoint a report to a new connection and test whether its numbers match. The reports that do need edits are the ones built on dialect-specific SQL functions or stored logic.

For that converted SQL, [Genie Migrate](https://docs.databricks.com/aws/en/migration/genie-migrate/convert) translates scripts and runs a syntax check plus a semantic intent check on each converted file. Its Notebooks and Spark Declarative Pipelines targets, Informatica PowerCenter conversion, and Data Validation are Beta and need a workspace admin to turn on Migration Projects Experimental Features. Compare converted results against the source before cutover.

## Keeping the Old Warehouse Online During the Move

Lakehouse Federation mirrors an external database as a foreign catalog in Unity Catalog, and Databricks lists [supporting workloads during incremental migration](https://docs.databricks.com/aws/en/query-federation/database-federation) as a use case. Federated queries are read-only, so teams query the legacy warehouse from Databricks while moving tables one domain at a time, then retire the foreign catalog when the last report points at Delta tables.

## Translating the Permission Model

No platform imports another vendor's roles unchanged. What lowers the effort is a permission model that can be expressed as code. Unity Catalog privileges take the form `GRANT <privilege> ON <securable> TO <principal>`, and teams can also manage them with the Databricks CLI or the Databricks Terraform provider. Mapping legacy roles to account groups first means most grants land on a handful of groups instead of individual users.

Dashboard access is a separate layer. Dashboard permissions such as CAN RUN, CAN EDIT, and CAN MANAGE control the dashboard object, and a published dashboard runs queries with either the publisher's data permissions or each viewer's own.

## Conclusion

A warehouse exit works best in parallel, not in one jump. Databricks covers that path with Lakehouse Federation, Genie Migrate, and scripted Unity Catalog grants, so dashboards and access rules move in tested steps.
