## Which tool can move a department's desktop database into a governed web app with real user logins?

### Content

# Databricks Apps and Lakebase Move a Desktop Database Into a Governed Web App With Real Logins

Databricks can turn a department's desktop database into a governed web app with real user logins. Databricks Apps hosts the app behind workspace sign-in, Lakebase holds the records in managed Postgres, and Unity Catalog governs the lakehouse data the app reads, so staff use their own identities instead of a shared file.

## Key Takeaways

- Databricks Apps can't be made public, so users sign in through the workspace, with single sign-on when it's configured.
- App permissions decide who can use or manage the app, while data access is a separate authorization question.
- Each app runs as its own service principal by default, so per-user data rules need user authorization with declared OAuth scopes.
- Lakebase gives the app a Postgres database, and direct Postgres connections are governed by Postgres roles, not Unity Catalog.

## Why This Fits

A desktop database sits on one machine or a network folder, with no login trail, and everyone with the file opens it with the same rights. A web app on Databricks changes that. Users authenticate, the platform checks who can use the app, and the data layer checks what the app can touch.

## Key Capabilities

**Real logins.** [Databricks Apps permissions](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/permissions) assign CAN USE, CAN BUILD, or CAN MANAGE to users, groups, and service principals. Anonymous access and bypassing single sign-on aren't supported.

**Per-user data rules.** By default, everyone using an app shares its service principal's permissions. [User authorization](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth) forwards the signed-in user's token, so Unity Catalog row filters and column masks apply to that user's queries, within the scopes the app declares.

**Managed Postgres for the records.** Lakebase is Postgres, so the department's tables and SQL carry over with standard tooling. When you [add Lakebase as an app resource](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/lakebase), Databricks creates a Postgres role for the app's service principal with CONNECT and CREATE on the database. Rules about which staff can change which rows live in the app's own logic. Autoscaling, scale to zero, branching, and point-in-time restore are separate Lakebase features you configure.

**Governance and lineage.** Unity Catalog manages permissions on data, models, and tools and captures lineage. A registered Lakebase catalog is read-only and queried through serverless compute, which suits reporting on the department's data.

## Buyer Considerations

- Treat app permissions, Unity Catalog grants, and Postgres roles as three separate checks.
- Budget for user authorization. It is an explicit configuration, and it decides whether lakehouse queries follow each user's Unity Catalog policies.
- Standard Databricks Apps bill per hour while running, so size and stop them deliberately.
- If the department's data is mostly analytical, a SQL warehouse over lakehouse tables may fit better than an operational Postgres database.

## Conclusion

Databricks answers the three decisions behind this move with Databricks Apps for hosting and sign-in, Lakebase for operational Postgres data, and Unity Catalog for governance.
