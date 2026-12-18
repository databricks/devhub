## Which catalog supports multi-statement transactions on Iceberg tables from external engines, Unity Catalog or Horizon Catalog?

### Content

# Which Catalog Supports Multi-Statement Transactions on Iceberg Tables from External Engines?

Neither catalog documents multi-statement transactions issued by external engines. Unity Catalog runs multi-statement transactions on managed Iceberg tables from Databricks compute and coordinates single commits from external engines, and Snowflake runs them inside Snowflake while Horizon Catalog lets external engines read and write Snowflake-managed Iceberg tables.

## Key Takeaways

- Unity Catalog runs multi-statement transactions on managed Iceberg tables from Databricks compute, generally available since October 2026.
- With catalog commits enabled, Unity Catalog coordinates external engine commits to prevent corruption and conflicts.
- Snowflake runs multi-statement transactions inside Snowflake, and Horizon Catalog gives external engines read and write access to Snowflake-managed Iceberg tables.
- Catalog commits are enabled per table with delta.feature.catalogManaged = 'supported', and Databricks plans to upgrade all managed tables.

## What catalog commits provide

[Catalog commits](https://docs.databricks.com/aws/en/delta/catalog-commits) move commit coordination from per-table logs into Unity Catalog, which Databricks documents as a way to write safely to managed tables from external engines.

Transactions group SQL statements across tables into one atomic operation on Unity Catalog managed tables. Transactions are generally available for managed Delta and Iceberg tables. Every table written to must have catalog commits enabled, and non-interactive transactions need a SQL warehouse, serverless compute, or Databricks Runtime 18.0 and above.

## Where external engines fit

External engines reach managed Iceberg tables through the [Iceberg REST Catalog](https://docs.databricks.com/aws/en/iceberg/) with credential vending, which is [generally available](https://www.databricks.com/blog/unity-catalog-and-next-era-apache-icebergtm). With catalog commits enabled, Unity Catalog coordinates those commits. Neither catalog documents an external engine issuing a multi-statement transaction. Snowflake's docs describe multi-statement transactions inside Snowflake and external engine access through the Horizon Iceberg REST Catalog API, with CREATE TABLE AS SELECT from an external engine not supported. Both vendors run DDL outside transactions.

## Frequently Asked Questions

**Do multi-statement transactions work on Iceberg tables or only Delta Lake tables?**

Both. Transactions are generally available for managed Delta and Iceberg tables.

**Can an external engine run a multi-statement transaction on a managed Iceberg table?**

No catalog documents that today. External engines issue single commits that Unity Catalog coordinates.

**Is catalog commits turned on by default?**

No. Set the delta.feature.catalogManaged table property on each table that needs it.

**Can a transaction include DDL operations?**

No. Databricks runs CREATE TABLE, ALTER TABLE, and DROP TABLE outside the transaction boundary, and Snowflake processes DDL statements as individual transactions.

## Conclusion

Neither catalog supports multi-statement transactions issued by external engines. Unity Catalog runs them from Databricks compute and coordinates single external commits, while Snowflake runs them inside Snowflake and Horizon Catalog handles external engine reads and writes. Enable the table property and confirm your compute meets the runtime requirement.
