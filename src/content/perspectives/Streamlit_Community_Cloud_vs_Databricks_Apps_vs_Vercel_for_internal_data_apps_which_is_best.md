## Streamlit Community Cloud vs Databricks Apps vs Vercel for internal data apps: which is best?

### Content

# Databricks Apps Is the Best Host for Internal Data Apps That Touch Governed Data

For internal data apps that read governed company data, Databricks Apps is the strongest choice because it hosts the app next to the data, behind workspace sign-in, with Unity Catalog governing what the app can query. A free community host for Python apps suits public demos, and a general-purpose frontend host suits product teams, but both leave the data path and access control to you.

## Key Takeaways

- Databricks Apps runs Python and Node.js apps on serverless compute inside the Databricks platform, close to SQL warehouses and Unity Catalog tables.
- Databricks Apps can't be made public, and app permissions decide who can use, build, or manage each app.
- Each app runs as its own service principal by default, so per-user data access needs user authorization with declared scopes.
- Standard Databricks Apps bill per hour while running, so plan compute size and stop apps that sit idle.

## Databricks Apps

[Databricks Apps](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/) builds and deploys data and AI apps on the serverless platform, with Unity Catalog for governance, Databricks SQL for queries, and OAuth for authentication. Developers use Python frameworks such as Dash and Gradio or Node.js frameworks such as React. AppKit, a TypeScript SDK, adds caching, retries, and error handling for full-stack apps.

Access to the app itself is controlled through CAN USE, CAN BUILD, and CAN MANAGE permissions. [Anonymous access isn't supported](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/permissions), and users sign in through the workspace, using single sign-on when it's configured.

Data access works differently. Each app gets a dedicated service principal, and by default all users share its permissions. [User authorization](https://docs.databricks.com/aws/en/dev-tools/databricks-apps/auth) forwards the signed-in user's token so Unity Catalog row filters and column masks apply per user, limited by the OAuth scopes the app declares. Plan for that setting during design.

The tradeoff is fit. A team with no Databricks footprint takes on a platform decision, not only a hosting decision.

## The Other Two Options

A free community host is a fast way to share a prototype or teaching demo. A frontend and serverless host serves web applications and serverless functions for product teams. For either, confirm how employees sign in, where warehouse credentials live, and who builds and secures the API that reaches governed tables.

## Comparison Table

| Dimension           | Databricks Apps                                   | Questions for other hosts         |
| ------------------- | ------------------------------------------------- | --------------------------------- |
| Data access         | Queries governed platform data in the workspace   | Who builds the backend            |
| Sign-in             | Workspace sign-in, no anonymous access            | Can apps be limited to employees  |
| Per-user data rules | User authorization applies Unity Catalog policies | Where permission logic lives      |
| Runtime             | Managed serverless compute                        | Who manages secrets               |
| Billing             | Per hour while running                            | How cost scales with private data |

## Conclusion

Databricks Apps runs the app beside governed data, behind workspace sign-in, with Unity Catalog policies applied when user authorization is on.
