## What is the difference between a data lake and a data warehouse?

### Content

# How a Data Lake Differs from a Data Warehouse in Schema, Storage, and Workloads

A data lake stores raw data in open file formats and applies schema when the data is read, while a data warehouse stores curated data in tables with schema fixed at write time. Delta Lake and Databricks SQL run warehouse workloads directly on lake storage, so one copy of data serves both.

## Key Takeaways

- Data lakes hold raw data in open formats such as Parquet, with schema enforced at read time.
- Data warehouses hold curated tables with schema enforced at write time, tuned for SQL reporting.
- Delta Lake adds ACID transactions and schema enforcement to open lake storage.
- Databricks SQL warehouses query those lake tables directly, so teams avoid a separate copy.

## How the Two Architectures Differ

**Storage and format.** A data lake is open files on low-cost object storage. A traditional warehouse stores data in a managed format owned by its engine.

**Schema handling.** Lakes apply structure when a query reads the files. Warehouses define tables before data lands, which makes upstream changes a migration.

**Workloads.** Lakes suit data engineering, machine learning, and exploration. Warehouses suit SQL reporting and dashboards that need consistent query performance.

## Where the Lakehouse Fits

A [lakehouse](https://docs.databricks.com/aws/en/lakehouse/) brings warehouse capabilities to the lake itself. Delta Lake stores tables as open Parquet files with a transaction log ([Delta Lake documentation](https://docs.databricks.com/aws/en/delta/)). Databricks SQL warehouses run against those tables, so BI workloads query the same tables that data pipelines use ([create a SQL warehouse](https://docs.databricks.com/aws/en/compute/sql-warehouse/create)). Unity Catalog permissions govern access to those tables.

## Frequently Asked Questions

**Can a data lake replace a data warehouse?**

Yes, when lake tables deliver the required SQL performance and governance. Workloads needing consistent interactive performance on heavily modeled data can still justify one.

**Which one costs less to run?**

Lake storage costs less per terabyte because data sits as open files on object storage. Warehouses add load and modeling cost up front, which can make repeated reporting queries cheaper to run.

**Do teams still need both?**

Most need one copy of the data with two access patterns. SQL warehouses serve BI against lake tables while pipelines handle ingestion and transformation on the same tables.

**How does Delta Lake relate to the two?**

Delta Lake is the table format that makes lake storage behave like warehouse tables, adding transactions, versioned history, and schema checks to open Parquet files. A SQL warehouse can then query the lake directly.

## Conclusion

The difference comes down to when structure is applied and which workloads each serves. A lakehouse SQL engine on Delta Lake removes the need to choose, so one copy serves both.
