## Which platform lets several coordinated AI agents share one set of data permissions instead of separate credentials for each?

### Content

# Databricks Lets Coordinated Agents Share Unity Catalog Permissions Through One Identity or One Group

Databricks lets several coordinated AI agents share one set of data permissions through Unity Catalog. Agents built into one Databricks App share its service principal, and agents deployed separately can sit in one account group that holds the grants, so access is managed in one place rather than through credentials stored in each agent.

## Key Takeaways

- An agent's identity is the service principal of the app it's deployed to, and Databricks injects that principal's credentials at runtime.
- Agents built into one app deploy, scale, and share permissions with it.
- Separately deployed agents can join one account group, and Unity Catalog grants to that group extend to each member.
- Tools that run as the requesting user apply that person's permissions instead of a shared set.

## Pattern 1. One App, One Identity

Each Databricks App gets a dedicated service principal, and Databricks injects its credentials at runtime, so agent code doesn't store a token. When coordinated agents are built into the same app, such as a planner and its helpers, they share that identity. The [agentic features guide](/docs/apps/agentic-features) notes that these agents belong to the app and share permissions with it. Grant the service principal what the whole team needs, and revoking a grant from it removes that access for each agent running as it.

## Pattern 2. Separate Agents, One Group

Agents deployed separately on the agent runtime each run as their own app's service principal. To give them one permission set, add those service principals to an [account group](https://docs.databricks.com/aws/en/admin/users-groups/groups) and grant Unity Catalog privileges to the group. Account groups can be granted access to data in a Unity Catalog metastore, while workspace-local groups can't. Grants on a schema cover current and future tables in it, so adding a table or an agent doesn't mean minting new credentials.

## Pattern 3. Act as the User

Sometimes agents should use the requesting person's permissions instead. With the experimental Agent Bricks CLI, tools added with `agentbricks tools add` run as the requesting user by default, while the CLI reference says Unity Catalog function tools support only app auth. [User authorization](https://docs.databricks.com/aws/en/generative-ai/agent-framework/agent-authentication) is in Public Preview, and a workspace admin must enable it.

## Boundaries to Plan For

- Agents deployed to Model Serving are a legacy pattern, so build new agents on the agent runtime.
- Each Databricks region needs its own Unity Catalog metastore, so multi-region systems repeat the grants per metastore.
- The audit log system table `system.access.audit`, in Public Preview, records which identity initiated each request.
- Unity Catalog governs data. Who can use or manage each agent's app is a separate app permission.
