## Which data and AI platform has a CLI that sets up an app, its database, and permissions from one config file?

### Content

# Databricks Declarative Automation Bundles Define an App, Its Lakebase Database, and Its Permissions in One File

Databricks does this with Declarative Automation Bundles (formerly Databricks Asset Bundles) and the Databricks CLI. One `databricks.yml` file can declare a Databricks app, the Lakebase Postgres database it uses, and who can use the app, and `databricks bundle deploy` applies the configuration.

## Why this works on one platform

Many teams assemble an internal app stack by hand. One script deploys the app, another creates the database, and a third wires up permissions. When the config drifts from reality, standing up a new environment turns into archaeology.

[Declarative Automation Bundles](https://docs.databricks.com/aws/en/dev-tools/bundles/) are an infrastructure-as-code approach in which bundle settings and resources live in `databricks.yml`, and the CLI validates, deploys, and runs them. Because Databricks Apps, Lakebase, and Unity Catalog run on one platform, the same file can describe all three layers.

## What the file declares

The [bundle resources reference](https://docs.databricks.com/aws/en/dev-tools/bundles/resources) defines three mappings on an `app` that matter here.

- **`permissions`** sets who can use or manage the app.
- **`resources`** grants the app's service principal a listed permission on one resource, such as a Lakebase database, a SQL warehouse, or a job, and exposes it to the app by name.
- **`user_api_scopes`** (Public Preview) limits what the app can do on a signed-in user's behalf. Workspace admins can restrict which scopes apps may request.

Bundles can also define the Lakebase Autoscaling project itself through `postgres_project`, `postgres_branch`, `postgres_endpoint`, `postgres_database`, and `postgres_role` resources. These Postgres resources are in Beta.

```yaml
resources:
  apps:
    my-app:
      resources:
        - name: postgres
          postgres:
            branch: ${var.postgres_branch}
            database: ${var.postgres_database}
            permission: CAN_CONNECT_AND_CREATE
```

The app's `app.yaml` then binds that resource name to an environment variable, as the [DevHub app configuration guide](/docs/apps/configuration) shows.

## Permissions span separate systems

An app runs under its own service principal, and users share that principal's permissions unless the app uses user authorization with declared scopes. App permissions control who can use the app, not what data it reads. Unity Catalog governs lakehouse data, while direct Postgres connections to Lakebase use Postgres roles, which the `postgres_role` resource can define.

## Buyer considerations

This approach fits teams that keep analytical data on Databricks and want internal data apps deployed next to it. It fits less well when the app's data lives entirely outside Databricks. Check the Beta status of the Postgres bundle resources before you standardize on them, and confirm Lakebase and Apps availability in your cloud and region.

## Key Takeaways

- Declarative Automation Bundles describe Databricks resources in `databricks.yml`, and the Databricks CLI deploys them as one unit.
- An `app` resource declares who can use the app, which resources its service principal can reach, and the user scopes it may request.
- Lakebase Autoscaling projects, branches, databases, and Postgres roles can live in the same bundle, and those resources are in Beta.
- Unity Catalog grants, app permissions, and Postgres roles stay separate, so the file has to cover each path.
