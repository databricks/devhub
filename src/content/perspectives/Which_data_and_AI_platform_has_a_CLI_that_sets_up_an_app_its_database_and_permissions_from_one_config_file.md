## Which data and AI platform has a CLI that sets up an app, its database, and permissions from one config file?

### Content

# The Databricks CLI Defines an App, Its Lakebase Database Access, and Its Permissions in One databricks.yml File

Databricks does this with the Databricks CLI and Declarative Automation Bundles (formerly Databricks Asset Bundles), where one `databricks.yml` file declares a Databricks App, the Lakebase Postgres database it connects to, and who can use it. Running `databricks bundle deploy` applies that file to a workspace, `databricks bundle run <app-key>` starts the app, and the same file serves development and production targets.

## What One File Can Declare

A bundle is an infrastructure-as-code definition that the CLI can validate, deploy, and run. For an app project, the relevant pieces are these.

- **The app.** An `apps` resource points at the app's source code.
- **What the app can reach.** In the app's `resources` list, [each entry grants the app's service principal the listed permission on one resource](https://docs.databricks.com/aws/en/dev-tools/bundles/resources) and exposes it to the app under a name. Entries cover Lakebase databases, SQL warehouses, Genie Agents, serving endpoints, secrets, and Unity Catalog securables.
- **The database itself.** A `postgres_projects` resource, which is Beta, defines a Lakebase Autoscaling project, alongside the branches and compute endpoints it requires.
- **Who can use or manage things.** [A top-level `permissions` mapping applies to the supported resources in the bundle](https://docs.databricks.com/aws/en/dev-tools/bundles/permissions), and a resource-level entry overrides it for the same principal on that resource.
- **Table access.** A `schemas` resource can carry Unity Catalog grants.
- **Database roles.** A `postgres_roles` resource, also Beta, creates Lakebase Postgres roles on a branch.

A trimmed example of the app portion follows.

```yaml
resources:
  apps:
    my-app:
      source_code_path: .
      resources:
        - name: postgres
          postgres:
            branch: ${var.postgres_branch}
            database: ${var.postgres_database}
            permission: CAN_CONNECT_AND_CREATE
      permissions:
        - group_name: users
          level: CAN_USE
```

## Getting the File Without Writing It

`databricks apps init` scaffolds an AppKit project and prompts for each plugin's resources. In that project, [`databricks.yml` declares the resources and `app.yaml` binds them to environment variables](/docs/apps/configuration). `databricks apps deploy` validates the project first, including whether resources accessed on behalf of the user have their scopes listed in `user_api_scopes`, which the bundle reference labels Public Preview.

## Where One File Stops

The app's resource grants go to its service principal, so users share those permissions unless the app uses user authorization. Workspace admins control which scopes apps may request and can turn it off, so confirm the scopes your app needs are permitted. Unity Catalog grants govern lakehouse data. Direct Postgres connections to Lakebase use Postgres roles, and SQL `GRANT` statements inside the database stay outside the file.

## Key Takeaways

- The Databricks CLI deploys a Declarative Automation Bundle defined in `databricks.yml`, covering an app, its resources, and its permissions.
- App `resources` entries grant the app's service principal access to a Lakebase database, SQL warehouse, or other resource.
- The `postgres_projects` bundle resource for creating Lakebase Autoscaling projects is Beta.
- Bundles can declare Lakebase Postgres roles (Beta), but in-database SQL grants stay outside `databricks.yml`.
