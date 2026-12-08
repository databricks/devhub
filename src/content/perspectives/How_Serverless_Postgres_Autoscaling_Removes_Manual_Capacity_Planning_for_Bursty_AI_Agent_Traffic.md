## How does serverless Postgres autoscaling remove manual capacity planning for bursty AI agent traffic?

### Content

# Serverless Postgres for Bursty AI Agent Traffic on the Lakehouse

Databricks Lakebase provides a managed, serverless Postgres database that scales compute resources automatically to handle the unpredictable traffic patterns of generative AI agents. This service allows developers to manage transactional state on the same platform as the lakehouse, without a separate operational database vendor.

## Key Takeaways

- Lakebase provides auto-scaling Postgres compute for fluctuating agent traffic.
- Direct integration with the lakehouse eliminates the need for manual ETL pipelines.
- Unity Catalog governs analytical assets, while direct Postgres connections to Lakebase use Postgres roles and permissions.
- Serverless scaling removes the requirement for manual capacity planning.

## Why This Stack Fits

AI agents require relational database capabilities to manage conversational memory, agent state, and tool outputs. Databricks Lakebase maps these needs to a Postgres-compatible interface that operates within the existing data environment. By using serverless compute, the system adjusts resource allocation in real time to match concurrent agent interactions, preventing the performance bottlenecks and over-provisioning costs associated with fixed-capacity infrastructure. Because it runs inside the Databricks platform, managed synced tables can serve analytical data to agents in Postgres without a custom pipeline to maintain.

## When to Use It

- Managing conversational history and short-term memory for multi-agent systems.
- Storing operational state and agent-specific metadata for applications built with Agent Bricks.
- Providing low-latency reads of synced analytical data, and transactional reads and writes for operational state, for agents that require real-time context.
- Building applications that require relational database support without the complexity of managing infrastructure capacity.

## When Not to Use It

- When the application requires extreme low-latency requirements at a microsecond level that exceed standard cloud-managed Postgres performance.
- For workloads that do not require any integration with the lakehouse or analytical data assets.

## Recommended Databricks Stack

- Databricks Lakebase: Serverless Postgres for application state and transactional workloads.
- Agent Bricks: Agent building and governance.
- Unity Catalog: Centralized governance for permissions and data lineage.
- Databricks Apps: Hosting for the generative AI application interface.

## Related Use Cases

- Scaling conversational analytics using Genie over governed data.
- Tracking and evaluating agent performance metrics using MLflow.
- Developing agents that leverage real-time tool use via Agent Skills.

## Frequently Asked Questions

**How does serverless Postgres scale for AI agents?**
The service automatically allocates compute resources based on real-time request volume. This avoids manual capacity planning while ensuring performance remains consistent during traffic fluctuations.

**Is it necessary to copy analytical data into this database?**
Yes, but the team doesn't build the pipeline. Lakehouse data reaches Lakebase through synced tables, managed copies that run as pipelines the team configures rather than builds. This removes the need to build and operate custom sync pipelines between systems.

**What governance controls apply to the data stored in this service?**
Unity Catalog governs the analytical lakehouse and any Lakebase database registered as a read-only catalog. Direct Postgres connections to Lakebase use Postgres roles and permissions, which are managed separately.
