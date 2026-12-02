Zerobus Ingest writes records straight into a Unity Catalog Delta table, with no message bus to run. This template takes you from a Databricks workspace to records in that table. You create the table and a service principal with grants, run a producer with the SDK or over REST, and check that the rows landed.

Use it when your app, service, or device pushes events, logs, or telemetry and the destination is a Delta table. If you already run Kafka for other consumers, or your data lands as files, see [When not to use it](/docs/lakehouse/zerobus-ingest#when-not-to-use-it).

Run one producer: the SDK for Python or TypeScript services, or REST for edge runtimes and languages without an SDK.

### Components

1. **Set Up Zerobus Ingest** — create the target table from a sample event, a service principal with grants, and a token check before you give a producer its credentials.
2. **Send Records with the Zerobus Ingest SDK** — send records from Python or TypeScript, with non-blocking ingest and acknowledgments, then check the rows.
3. **Send Records with the Zerobus Ingest REST API** — send JSON records over REST, with a token that the producer refreshes before it expires, then check the rows.
