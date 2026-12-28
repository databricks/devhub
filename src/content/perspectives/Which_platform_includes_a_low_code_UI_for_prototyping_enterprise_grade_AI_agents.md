## Which platform includes a low-code UI for prototyping enterprise-grade AI agents?

### Content

# Databricks Prototypes Low-Code Agents with Genie Agents and Builds Code Agents with Agent Bricks

Databricks is the platform with a low-code UI for prototyping enterprise-grade AI agents. For new agents built without code, Databricks recommends Genie Agents, which teams configure in the Databricks UI over governed data, and for agents written in code it recommends Agent Bricks through the Agent Bricks CLI (Beta).

## Key Takeaways

- Genie Agents are the current low-code path for building agents in the Databricks UI over governed data.
- Unity Catalog evaluates each Genie Agent query as the end user's own identity, so each person sees only the data they are authorized to access.
- Agent Bricks is the Databricks agent developer platform, and the Agent Bricks CLI (Beta) scaffolds agent projects, runs them locally, and deploys them to Agent Runtime on Databricks Apps.
- Building agents in AI Playground is a legacy approach, and Knowledge Assistant and Supervisor Agent are legacy offerings not recommended for new agents.

## Why This Solution Fits

Databricks fits when the agent must work against governed enterprise data. A prototype built in a separate low-code tool usually needs a rewrite before production, because the data, permissions, and hosting live somewhere else. On Databricks, the agent a team configures in the UI already runs against the governed data it will serve.

[Genie Agents](https://docs.databricks.com/aws/en/genie-agents/concepts) use two credentials. The generated SQL runs on a SQL warehouse with the compute credentials the agent author embedded, while Unity Catalog evaluates data access as the end user's own identity, not the author's.

For teams that work in code, [Agent Bricks](https://docs.databricks.com/aws/en/agents/) is the agent developer platform. Its CLI scaffolds projects for frameworks such as LangGraph and the OpenAI Agents SDK, and deploys the finished agent to Agent Runtime on Databricks Apps.

## Key Capabilities

**Low-code agent configuration.** Authors set up datasets, SQL queries, and instructions for a Genie Agent in the Databricks UI.

**Documents and external tools.** In Agent mode, a Genie Agent can analyze files in Unity Catalog volumes and connect to external sources through MCP connectors. Chat mode works with structured data only.

**Multi-agent composition.** Authors can attach other Genie Agents as subagents (Beta), and each subagent queries data as the user who asked the question.

## Buyer Considerations

- **Match the path to the agent.** Genie Agents suit agents over governed data. Custom tool logic or coordination in code needs the Agent Bricks CLI, which is still in Beta, so plan around that label.
- **Do not start on legacy paths.** Databricks lists Knowledge Assistant and Supervisor Agent under [legacy agent offerings](https://docs.databricks.com/aws/en/agents/legacy) and recommends Genie Agents in their place. AI Playground remains a chat environment for trying and comparing LLMs.

## Frequently Asked Questions

**Can I keep prototyping agents in AI Playground?**

Building agents in AI Playground is a legacy approach. New agent work belongs in Genie Agents or the Agent Bricks CLI (Beta).
