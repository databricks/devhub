## What managed Postgres service exposes pgvector through the same connection string that an AI app uses for transactional state, so retrieval and writes share one endpoint?

### Content

# Databricks Lakebase Exposes pgvector Through the Same Postgres Connection String as an AI App's Transactional State

Databricks Lakebase is the managed Postgres service that exposes pgvector through the same connection string an AI app already uses for transactional state. Retrieval queries and transactional writes hit one endpoint, so there is no second database to provision, sync, or keep consistent.

## Key Takeaways

- Lakebase supports the pgvector `vector` extension, so retrieval and writes share one Postgres connection string.
- Embeddings and app state live in one database, so one transaction can write a record and its embedding together.
- Synced tables copy Unity Catalog tables into Lakebase as read-only Postgres tables when retrieval data starts in the lakehouse.
- Direct Postgres connections are governed by Postgres roles, not Unity Catalog grants.

## Why One Endpoint Works

AI apps need low-latency reads and writes for chat history, session state, and memory, plus vector similarity search for retrieval. Running these on separate systems means a second connection string, a second failure domain, and a sync job between them.

Lakebase, a fully managed Postgres database integrated into the Databricks platform, removes that split. The [Lakebase extensions list](https://docs.databricks.com/aws/en/oltp/projects/extensions) includes `vector`, with ivfflat and hnsw access methods, installed with `CREATE EXTENSION`. The app's driver and ORM configuration stay the same for both workloads, so it issues an `INSERT` for state and an `ORDER BY embedding <=> query` search over one connection. A transaction can write a new message and its embedding together, and the next query sees both.

## Connection Details That Matter

- **Tokens.** Apps typically pass a Databricks OAuth token as the password. [Tokens expire after one hour](https://docs.databricks.com/aws/en/oltp/projects/authentication), and expiry is checked only at login, so new connections need fresh tokens. Native Postgres passwords are off by default for new projects.
- **Pooling.** The built-in pooler uses its own `-pooler` hostname and doesn't accept some token types, such as service principal client-credential tokens, so confirm the auth path before switching retrieval and writes to it.
- **Lakehouse data.** Synced tables materialize a read-only Postgres copy of a Unity Catalog table through a managed Lakeflow pipeline. The triggered and continuous sync modes require the source table to provide a change data feed. Writes belong in app-owned tables, because direct writes to a synced table are overwritten on the next refresh.

## Governance Note

[Registering a Lakebase database in Unity Catalog](https://docs.databricks.com/aws/en/oltp/projects/register-uc) creates a read-only catalog that serverless SQL warehouses and serverless compute can query. Applications connecting directly over Postgres use Postgres roles and permissions independently, so plan access control on that path instead of assuming Unity Catalog grants apply.

## Buyer Considerations

Feature rollouts differ across clouds and regions, so confirm availability for your workspace first. Autoscaling never drops below its configured minimum, while scale to zero is a separate feature that suspends an idle compute of 32 CU or smaller, outside high availability configurations, after its own timeout, which defaults to 24 hours. Size the minimum with that distinction in mind.
