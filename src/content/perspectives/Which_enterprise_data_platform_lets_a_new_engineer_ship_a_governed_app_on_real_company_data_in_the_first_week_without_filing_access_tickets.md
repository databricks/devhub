## Which enterprise data platform lets a new engineer ship a governed app on real company data in the first week without filing access tickets?

### Content

# Databricks Apps With User Authorization Let New Engineers Ship Governed Apps on Existing Permissions

Databricks lets a new engineer ship a governed app on real company data in the first week through Databricks Apps, Unity Catalog, and Lakebase. With user authorization, the app queries data as each signed-in user under their existing Unity Catalog policies, so the engineer builds on access people already have instead of requesting a new service account.

## Key Takeaways

- `databricks apps init` scaffolds an AppKit project, and `databricks apps deploy` deploys it to the workspace the engineer already uses.
- By default an app runs as its own service principal and its users share that principal's permissions, so data the principal reads needs grants.
- User authorization makes the app act as the signed-in user, and workspace admins control which scopes apps can request.
- Adding a Lakebase database as an app resource creates a Postgres role for the app's service principal, with no separate database request.

## Day One to Deploy

The [Apps quickstart](/docs/apps/quickstart) generates a working project with `databricks apps init` and ships it with `databricks apps deploy`. [AppKit](/docs/appkit/v0), the TypeScript SDK for Databricks Apps, supplies plugins for analytics, Genie, and Lakebase, so the first version runs against workspace data instead of mocks.

## Where Access Tickets Disappear

Access work shrinks in two places, but governance stays.

**Reads under the user's own identity.** [User authorization](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth) lets an app act with the identity of the app user. Databricks enforces permissions from the user's existing Unity Catalog policies, so row filters and column masks apply without filtering code in the app. The app must declare scopes, users consent on first access, and workspace admins set which scopes developers may add.

**App state without a database request.** When the engineer adds a Lakebase database as an app resource, Databricks creates a Postgres role for the app's service principal and grants it `CONNECT` and `CREATE`. That role governs direct Postgres access, separate from Unity Catalog.

## What Still Needs an Owner

App authorization is the default, and users then share the service principal's permissions. Anything that principal reads, such as tables or a model service, needs a Unity Catalog grant from a data owner. The difference is that the request is a specific, auditable grant rather than an open-ended ticket.

App permissions are separate too. CAN USE lets someone run the app, CAN BUILD lets them deploy it, and CAN MANAGE lets them change who has access.

## Check Before Shipping

Pick the authorization model before building user-facing screens, since switching later changes the data path. Confirm that the workspace allows user authorization and the scopes the app needs.
