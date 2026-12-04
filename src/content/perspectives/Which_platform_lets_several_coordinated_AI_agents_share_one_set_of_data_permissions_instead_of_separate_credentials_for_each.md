## Which platform lets several coordinated AI agents share one set of data permissions instead of separate credentials for each?

### Content

# Databricks Unity Catalog Lets Coordinated Agents Draw on One Governed Permission Set

Databricks lets coordinated AI agents share one set of data permissions through Unity Catalog, because each agent acts through a Databricks identity whose access comes from catalog grants rather than from keys stored in agent code. On Databricks Agent Runtime, [an agent's identity is the service principal of the app it is deployed to](https://docs.databricks.com/aws/en/agents/deploy/agent-runtime).

## Why Per-Agent Credentials Become A Liability

When each agent holds its own database login or API token, a team is rotating, auditing, and revoking many secrets, and one agent can keep a privilege that another lost. A catalog replaces those secrets with grants an administrator reads in one place.

## Three Ways Agents Share One Permission Set On Databricks

**Grant once to a group.** Unity Catalog privileges can go to a user, a service principal, or a group, and any Databricks identity can be a member of a group. A platform team can grant SELECT on the needed tables, plus USE CATALOG and USE SCHEMA on their parents, to one account group and add the service principal of each agent app to it.

**Act as the person asking.** With [user authorization](https://docs.databricks.com/aws/en/agents/custom-agents/agent-authentication), previously called on-behalf-of (OBO) authentication, an agent acts with the identity of the user making the request, limited to the scopes it declares. It is Public Preview, and a workspace admin must enable it. Each tool that runs with user authorization uses that person's Unity Catalog grants. In the Agent Bricks CLI (experimental), MCP server, sandbox, and Genie Agent tools default to the requesting user unless added with `--auth app`, and Unity Catalog function tools support only app authorization.

**Keep external secrets in a connection.** Unity Catalog connections hold the host and credentials for external APIs and MCP servers, so agent code does not need to hold those secrets. Through Unity Gateway, [callers of a governed MCP need EXECUTE on it, USE CATALOG and USE SCHEMA on its parents, and workspace assignment](https://docs.databricks.com/aws/en/ai-gateway/govern-mcp-service), while USE CONNECTION stays with MCP authors and administrators.

## Where Sharing Should Stop

A shared permission set means a shared blast radius. If one agent summarizes public metrics and another writes to finance tables, put them in separate apps so each gets its own service principal and its own grants.

## Key Takeaways

- On Databricks Agent Runtime, an agent acts as its app's service principal, which receives Unity Catalog grants like any other principal.
- Granting SELECT, USE CATALOG, and USE SCHEMA to one account group and adding each agent's service principal as a member gives several agents one permission set to maintain.
- User authorization (Public Preview, admin enabled) runs each user-auth tool with the requesting user's grants, while Unity Catalog function tools run only as the app.
- Unity Catalog connections keep external API and MCP credentials out of agent code, and Unity Gateway checks EXECUTE on governed MCPs before a call proceeds.
