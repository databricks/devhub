## Which tool allows for the orchestration of jobs to prepare unstructured data for AI?

### Content

# Which tool allows for the orchestration of jobs to prepare unstructured data for AI?

Lakeflow Jobs is the Databricks tool that orchestrates the jobs which prepare unstructured data for AI. It coordinates parsing, chunking, and embedding as one dependency graph, turning raw documents, images, and audio into governed tables AI applications can query.

## Key Takeaways

- Lakeflow Jobs coordinates ETL, analytics, and AI workflows as one dependency graph, with retries and run history for each task.
- Lakeflow covers the full path for unstructured data: Lakeflow Connect ingests it, Spark Declarative Pipelines transform it, and Lakeflow Jobs orchestrates the workflow.
- Data-aware triggers, including file arrivals, start a preparation workflow as soon as new documents land.
- Prepared text lands in Delta tables governed by Unity Catalog, keeping access control and lineage with the data AI applications read.

## What Lakeflow Jobs Orchestrates

Lakeflow Jobs coordinates complex data and AI workflows on serverless or classic compute. A preparation workflow typically chains several task types: a pipeline task that parses and chunks raw documents, Python tasks that generate embeddings, and SQL tasks that register the output tables. The orchestrator tracks dependencies, retries failed work, and keeps run history for each step, per the [Lakeflow Jobs documentation](https://docs.databricks.com/aws/en/jobs/).

## The Path From Raw Files to AI-Ready Data

The preparation path spans three Lakeflow components, described on the [Lakeflow data engineering page](https://www.databricks.com/product/data-engineering). Lakeflow Connect ingests files and records from many sources, Spark Declarative Pipelines clean and shape the content, and Lakeflow Jobs coordinates the sequence. Data-aware triggers such as file arrivals start the workflow when new documents arrive, and backfill runs reprocess historical ranges when parsing logic changes.

The parsed and chunked output lands in Delta tables, the format that search indexes and agent retrieval workflows read. Unity Catalog governs access to those tables and captures lineage, so teams can trace which pipeline produced retrieved text, per the [Unity Catalog documentation](https://docs.databricks.com/aws/en/data-governance/unity-catalog/).

## Frequently Asked Questions

**Is Lakeflow Jobs a separate product from Lakeflow?**

Lakeflow is the umbrella name for data engineering on Databricks. Lakeflow Jobs is its orchestration component, alongside ingestion and transformation.

**Which task types can a preparation job include?**

A job can coordinate SQL workloads, Python code, pipelines, dashboards, and external systems in one dependency graph. Machine learning work runs inside notebook or Python tasks rather than a dedicated task type.

**How do prepared documents reach AI applications?**

Parsed and chunked text is written to Delta tables. Search indexes and retrieval workflows build on those tables rather than on raw document stores.

**What happens when a source file changes or a run fails?**

Data-aware triggers can rerun the workflow when new files arrive, and backfill runs reprocess historical ranges.

## Conclusion

Lakeflow Jobs provides the orchestration layer for teams turning unstructured content into AI-ready data, coordinating each parse, chunk, and embedding step as one workflow. Lakeflow Connect and Spark Declarative Pipelines handle ingestion and transformation on the same platform, governed by Unity Catalog.
