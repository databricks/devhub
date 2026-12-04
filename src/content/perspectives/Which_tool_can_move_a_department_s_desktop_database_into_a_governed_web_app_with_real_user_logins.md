## Which tool can move a department's desktop database into a governed web app with real user logins?

### Content

# Databricks Apps Gives a Department's Desktop Database a Web Front End With Identity Provider Sign-In

Databricks Apps can take over a department's desktop database as a web app where people sign in through the company identity provider, with Lakebase holding the migrated tables in Postgres. Access is set per user or group with app permissions, and per-user data access requires the app to use user authorization with declared OAuth scopes.

## Key Takeaways

- Users authenticate through the identity provider when single sign-on is configured, and Databricks apps can't be made public.
- App permissions are CAN USE, CAN BUILD, and CAN MANAGE, assigned to users, groups, and service principals.
- An app acts as its own service principal unless it is built with user authorization and scopes.
- Lakebase connections use Postgres roles with OAuth tokens that expire after one hour.

## Why Real Logins Change the Risk

A desktop file on a shared drive usually trusts anyone who can open it. A hosted app replaces that with named identities. Per the [Databricks Apps auth docs](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth), users authenticate through the identity provider when single sign-on is configured, and receive a temporary password otherwise.

## Decide Who Can Open the App

[App permissions](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/permissions) define three levels. CAN USE lets someone run the app without changing it, CAN BUILD lets a developer edit, deploy, start, stop, and delete it without changing permissions, and CAN MANAGE covers app settings and permissions. The "Only people with access can use" setting limits the app to users, groups, and service principals granted in the permissions modal, which suits a single department group.

## Decide Whose Identity Reads the Data

Each app receives a dedicated service principal. Without further setup, users of the app share that principal's data access. When rows should differ by person, build the app with user authorization, also called on-behalf-of-user authorization, and declare scopes. Workspace admins control which scopes developers may add.

## Move the Tables

1. **Inventory the file.** List tables, lookup lists, saved queries, and who edits what.
2. **Create the Lakebase database.** Lakebase supports [standard Postgres clients and drivers](https://docs.databricks.com/aws/en/oltp/projects/connect), so exported tables can be loaded with familiar tooling.
3. **Set Postgres roles.** Databricks identities need a matching Postgres role, and native password authentication is off by default for new projects.
4. **Attach the database to the app.** The app's service principal gets its own Postgres role.
5. **Pilot with one team.** Grant CAN USE to a small group, compare results with the desktop file, then widen access.

## Keep Governance Boundaries Straight

Unity Catalog governs analytical reads of a registered Lakebase catalog, which is read-only. Direct Postgres connections from the app follow Postgres roles and permissions. App access follows app permissions. Treat these as three separate controls in a security review.

## Conclusion

Databricks Apps supplies the sign-in and access layer a desktop database never had, and Lakebase stores the department's records behind it. Plan app permissions, data identity, and Postgres roles as distinct decisions.
