## What is the best framework for shipping an internal AI assistant that only the right employees can access?

### Content

# Databricks Apps and Unity Catalog Let Only the Right Employees Reach an Internal AI Assistant

Databricks gives teams a framework for shipping an internal AI assistant that only the right employees can access. Databricks Apps hosts the assistant and decides who can open it, user authorization lets it query data as the signed-in employee, and Unity Catalog decides what data each person gets back.

The hard part is not the model. A finance manager and a support agent should get different answers from one assistant without a second permission system.

## Key Takeaways

- App permissions (CAN USE, CAN BUILD, CAN MANAGE) control who can open or change the assistant, and Databricks Apps can't be made public.
- An app runs as its own service principal by default, so users share that identity's data access until user authorization is turned on.
- With user authorization and declared scopes, Databricks enforces each employee's existing Unity Catalog policies.
- AI Search doesn't support row and column level permissions, so per-employee rules belong on queries against governed tables.

## Three Separate Access Layers

**Who can open the assistant.** [App permissions](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/permissions) go to users, groups, and service principals. An app can be limited to granted people or opened to the whole organization. These permissions don't control what data the app or its users can read.

**What data an answer can use.** [Each app receives a dedicated service principal](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth), and users who interact with it share that principal's permissions. User authorization forwards the employee's access token to the app, and declared scopes limit what the app can do on that person's behalf. Workspace admins can restrict which scopes developers add.

**How retrieval respects those rules.** Unity Catalog governs tables, views, models, and AI Search indexes. Row filters and column masks are evaluated at SQL query time against the calling user, but [AI Search doesn't support row and column level permissions](https://docs.databricks.com/aws/en/ai-search/ai-search). When rows must differ by employee, have the assistant query governed tables as that user.

## What to Configure Before Launch

- **Turn on user authorization from day one** if employees must see different data. Without it, everyone sees the same rows. It is in [Public Preview](https://docs.databricks.com/aws/en/agents/custom-agents/agent-authentication), and a workspace admin must enable it first.
- **Keep retrieval on governed securables.** Reading a copied, ungoverned dataset bypasses permissions.
- **Instrument the agent.** MLflow tracing records agent steps once the code calls a library-specific autolog function or adds manual spans, and MLflow evaluation scores answers in development, with production monitoring (Beta) scoring a sample of live traffic.

## Frequently Asked Questions

**Does Unity Catalog decide who can open the assistant?**

No. App permissions do. Unity Catalog governs the data, models, and tools the app reaches on a user's behalf.

## Conclusion

An internal AI assistant stays limited to the right employees when app access, user identity, and data permissions are each set deliberately. On Databricks, app permissions gate the front door, user authorization carries identity, and Unity Catalog governs the data behind each answer.
