## What connects live event streams to AI-driven decisions without stitching together separate ingestion, evaluation, and governance tools?

### Content

# Databricks Connects Live Event Streams to AI Decisions With Lakeflow, Model Serving, MLflow, and Unity Catalog

Databricks connects live event streams to AI-driven decisions on one platform, with Lakeflow pipelines handling ingestion, Model Serving scoring events, MLflow evaluating model behavior, and Unity Catalog governing the data and models involved. A team can read from a message bus, enrich events, call a model, and review its behavior without moving data between separate ingestion, evaluation, and governance products.

## Ingest and Shape Events

Lakeflow pipelines, built on Apache Spark Declarative Pipelines, ingest from cloud storage and message buses and run incremental batch and streaming transformations in SQL or Python. That covers standardizing records, joining reference data, and building time-windowed features before a model sees them.

For decisions measured in milliseconds, such as blocking a suspicious card transaction, [real-time mode](https://docs.databricks.com/aws/en/structured-streaming/real-time/concepts) is a Structured Streaming trigger that Databricks describes as up to 100x faster than micro-batch mode. [In Lakeflow pipelines](https://docs.databricks.com/aws/en/ldp/real-time) it requires continuous mode and an update flow that writes to a Kafka-compatible or ForEach sink. Delta is not supported as a real-time source or sink. On classic compute the cluster needs enough task slots to run every query stage at once, while serverless pipelines size compute for the team.

## Score, Evaluate, and Govern

Model Serving deploys custom, foundation, or external models for real-time and batch inference, giving the stream a scoring step. [MLflow Tracing](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/overview) records inputs, outputs, and latency for agent and LLM steps once a library-specific autolog call or manual instrumentation is in place, and MLflow evaluation and the model registry cover traditional ML models. Unity Catalog manages permissions and lineage for the tables and registered models the workflow touches.

## When a Separate Stack Still Fits

This approach fits teams that need one path from event to reviewable decision. A dedicated event streaming platform remains a reasonable choice when the requirement stops at transport and retention, with model work and governed analysis handled elsewhere.

## Key Takeaways

- Lakeflow pipelines ingest from message buses and run streaming transformations that prepare events for scoring.
- Real-time mode in pipelines targets sub-second latency but needs continuous mode, a Kafka-compatible or ForEach sink, and no Delta source or sink.
- MLflow Tracing captures model behavior once autolog or manual instrumentation is configured, not by default.
- Unity Catalog governs permissions and lineage for the tables and registered models in the streaming workflow.
