## Which platform ships sample apps with authentication and row-level permissions already wired in for internal tools?

### Content

# Databricks Apps Templates Ship With Sign-In Built In and Inherit Unity Catalog Row Filters Once User Authorization Is On

Databricks ships sample internal-tool apps through DevHub templates and `databricks apps init`, and each one runs on Databricks Apps, where sign-in comes from the platform rather than from code in the app. Row-level permissions come from Unity Catalog rather than from the sample code, and they reach each viewer once user authorization is on and the app queries data on behalf of the signed-in user.

## What Comes Prebuilt

DevHub publishes sample apps such as an operations console, a subscription tracker, and an inventory tool, plus smaller templates for Lakebase, Genie, and file uploads. When deployed, each one inherits the hosting model of Databricks Apps. The app gets a fixed URL and built-in OAuth, and by default its users must be authenticated identities in the Databricks account. Who may open the app is set with [app permissions, which are CAN USE, CAN BUILD, and CAN MANAGE](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/permissions).

## Where Row-Level Permissions Come From

The row rules live on the table, not in the template. A row filter is a SQL function evaluated at query time that drops rows the user may not see, and a column mask returns the original value or a masked one. With user authorization, [a region-based row filter returns only the rows each user may query, with no filtering logic in the app](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth).

The AppKit scaffold exposes this as a switch. [`databricks apps init --auth-mode obo` sets resources to on-behalf-of-user access by default](/docs/apps/development), falling back to the service principal for resources that cannot be reached that way. It needs Databricks CLI v1.20.0 or later. Inside the app, a query file ending in `.obo.sql` runs as the signed-in user, and AppKit's Genie routes run as the user by default.

## What You Still Configure

- The app lists its scopes in `user_api_scopes`. Workspace admins control which scopes apps may request and can turn user authorization off, so confirm yours are permitted.
- Without user authorization, the app runs as its service principal and users share its permissions.
- If a needed scope is missing, the user-scoped request fails instead of falling back to the service principal.
- The tables need row filters or column masks defined in Unity Catalog. For a deeper look at this trade-off, see [our page on row-level permissions in hosted apps](/perspectives/which-internal-app-hosting-approach-lets-unity-catalog-enforce-the-same-row-level-permissions-in-the-app-as-it-does-in-the-underlying-tables-without-c).

Test with two users from different groups and compare returned rows, since an admin account can hide a misconfigured filter.

## Key Takeaways

- Databricks Apps samples get platform sign-in with built-in OAuth, so templates contain no login code.
- Row-level permissions come from Unity Catalog row filters and column masks, which apply when the app queries as the signed-in user.
- `databricks apps init --auth-mode obo` and `.obo.sql` query files are the AppKit switches for per-user data access.
- User authorization needs declared scopes that the workspace permits, and app permissions control who can open the app.
