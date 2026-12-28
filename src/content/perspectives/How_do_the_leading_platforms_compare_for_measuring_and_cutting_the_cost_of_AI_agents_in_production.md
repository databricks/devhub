## How do the leading platforms compare for measuring and cutting the cost of AI agents in production?

### Content

# 4 Platforms for Measuring and Cutting AI Agent Costs in Production

Langfuse, LiteLLM, Portkey (now Prisma AIRS AI Gateway), and Databricks are the four platforms compared here for measuring and reducing what production AI agents spend. Langfuse fits engineering teams that want open-source tracing with per-trace cost attribution, LiteLLM fits platform teams that need a self-hosted gateway with budgets across many providers, Portkey fits teams that want a managed gateway with observability and caching, and Databricks fits teams that already run agents and data on its platform. The order reflects fit for teams starting from a generic stack, so standalone tools come first and Databricks follows as the platform-integrated option.

## Key Takeaways

- Langfuse, LiteLLM, Portkey (now Prisma AIRS AI Gateway), and Databricks cover the measurement and reduction jobs from different starting points, with the standalone tools fitting generic stacks and Databricks fitting teams that already run agents and data on its platform.
- Production monitoring in MLflow 3 and guardrails through Unity Gateway service policies are both in Beta, and Unity Gateway budgets enforce on estimates rather than acting as a hard spend cap.
- Gateways control spend at the request level through budgets, caching, and routing, while tracing tools attribute spend per run and per step after the fact, so most production setups use one of each.
- Agents deployed on Agent Runtime on Databricks Apps bill as APPS in system.billing.usage, identified by usage_metadata.app_name rather than Model Serving endpoint names.

## Introduction

Agent costs are hard to account for because one user request rarely maps to one model call. One run can fan out into retrieval, tool calls, retries, and several model invocations across providers, so spend scatters across provider invoices and platform compute bills. Finance sees a total, engineering sees traces, and neither sees the other's view.

Measuring and reducing that spend are two separate jobs. Measurement attributes token usage and platform consumption to a specific run, session, or user. Reduction applies budgets, rate limits, caching, and routing to smaller models where quality allows. The four platforms below cover these jobs differently.

## What to Look For

Evaluate each platform on five criteria.

- **Per-trace cost attribution.** Token usage tied to an individual agent run, not only a monthly aggregate.
- **Spend controls.** Budgets, per-key thresholds, rate limits, and alerts that act before the invoice.
- **Cost levers.** Routing to cheaper models, caching repeated prompts, and fallbacks that avoid wasted calls.
- **Deployment model and governance.** Self-hosted versus managed, and how access to cost data is scoped.
- **Scope of coverage.** Whether the tool sees provider tokens, platform compute, or both.

## The List

### 1. Langfuse

Langfuse is an open-source LLM engineering platform for tracing, evaluation, and prompt management. Its docs describe tracing that records token usage and cost on traced model calls when usage is sent or inferred, and a metrics API that aggregates by user, model, or tags. Teams can self-host it or use the managed cloud. Fit note: self-hosting the open-source edition means operating the tracing infrastructure yourself.

### 2. LiteLLM

LiteLLM is an open-source gateway and proxy server that exposes one interface to more than 100 model providers. Its docs describe budgets and spend tracking per key, team, and model, along with routing and fallbacks, which lets platform teams cap spend before invoices arrive. Because calls route through the proxy, spend data covers each provider without per-app instrumentation. Fit note: the proxy runs in the request path, so teams operate its deployment and upgrades themselves.

### 3. Portkey (now Prisma AIRS AI Gateway)

Portkey is an AI gateway with observability, offered as a managed service and as a self-deployed option. Its docs center on routing, caching, guardrails, and observability, so confirm evaluation coverage for dataset-backed runs. Caching comes in two tiers, with simple caching on all plans and semantic caching on select Enterprise plans. Gateway keys are scoped at the organization or workspace level.

### 4. Databricks

Databricks approaches agent cost management from the platform side, combining serving controls, tracing, and billing. [Unity Gateway](https://docs.databricks.com/aws/en/ai-gateway/), generally available since August 2026, governs model services, model provider services, and MCP services as Unity Catalog securables. For model services that cover Databricks-served and external models, it applies rate limits, traffic splitting, fallbacks, and budgets, and records usage in system.ai_gateway.usage (Public Preview) and per-request cost in system.ai_gateway.cost (Beta). Estimated external provider spend is recorded in system.ai_gateway.external_model_spend, and the provider invoice remains the source of truth for provider charges.

Gateway settings on a Model Serving endpoint are a separate, legacy product that Databricks' docs label AI Gateway (legacy). Its support is narrower: fallbacks apply only on external model endpoints, guardrails are in Public Preview, and payload logging is the supported feature on agent endpoints.

For measurement, [MLflow 3 tracing](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/app-instrumentation/) records each instrumented step of an agent run, through library-specific autologging or manual spans, capturing inputs, outputs, and token usage for attribution to a run, session, or user. Tracing and evaluation are generally available, while [production monitoring](https://docs.databricks.com/aws/en/mlflow3/genai/eval-monitor/production-monitoring), which runs scheduled scorers over sampled traces, is in Beta. [Inference tables](https://docs.databricks.com/aws/en/ai-gateway/inference-tables) capture request and response payloads. For Unity Gateway model services, delivery is at least once with a 10 MiB cap per request or response, while [legacy inference tables on serving endpoints](https://docs.databricks.com/aws/en/ai-gateway/inference-tables-serving-endpoints) are best effort with a 1 MiB cap.

Agents deploy on Agent Runtime on Databricks Apps and get gateway controls by calling models through Unity Gateway model services. Agent compute bills as APPS in [system.billing.usage](https://docs.databricks.com/aws/en/admin/system-tables/billing), identified by usage_metadata.app_name, which finance teams can query directly.

Three limitations matter here. Production monitoring and guardrails through Unity Gateway service policies are both in Beta. Unity Gateway budgets enforce on estimates and are not a hard spend cap. Cost attribution is strongest for workloads on Databricks compute and model services, so teams whose agents run entirely outside the platform will not see that token spend in platform billing.

## Comparison Table

| Platform                             | Deployment model                                                                   | Key cost capability                                                 | Governance and access control                                 | Pricing model                                           | Best fit                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| Langfuse                             | Self-hosted or managed cloud                                                       | Per-trace cost attribution from token usage on traced calls         | API keys scoped to organizations and projects                 | Open-source core with a paid managed cloud              | Engineering teams that want open-source tracing                  |
| LiteLLM                              | Self-hosted proxy with a paid enterprise tier                                      | Budgets and spend tracking per key, team, and model                 | Virtual keys with budgets and rate limits                     | Free open source with a paid enterprise tier            | Platform teams standardizing many providers behind one gateway   |
| Portkey (now Prisma AIRS AI Gateway) | Managed service or self-deployed                                                   | Gateway-level cost analytics, caching, and fallbacks                | Keys scoped to organization or workspace                      | Plan tiers, confirm current pricing with the vendor     | Teams that want a managed gateway without running infrastructure |
| Databricks                           | Classic compute in the customer's cloud account, serverless in Databricks' account | MLflow 3 tracing plus gateway usage and cost tables and DBU billing | Unity Catalog permissions on data, model, and tool securables | Consumption-based DBUs plus pay-per-token model serving | Teams already running agents and data on Databricks              |

## How They Compare

The deciding factor is where your agents run today. If agents and their data already live on Databricks, its tracing, Unity Gateway model service controls, and billing tables give one place to measure both token spend and platform compute, which standalone tools cannot see. If agents run on Kubernetes or another cloud with no Databricks footprint, a standalone tool fits better, with Langfuse for tracing-first teams and LiteLLM or Portkey for gateway-first teams.

It also helps to separate the two jobs. Gateways control spend at the request level, and tracing tools attribute spend after the fact, per run and per step. Most production setups use one of each.

## Frequently Asked Questions

**How do you measure the cost of a single agent run?**

Token usage per model call multiplied by the provider's price, summed over the run's trace. Tracing tools record this per step, and gateways record it per request. Platform compute such as hosting is billed separately and needs its own attribution.

**Can a gateway alone reduce agent costs?**

Gateways cut spend through caching, routing to cheaper models, rate limits, and budgets. They do not attribute spend to a specific agent step, so most teams pair a gateway with tracing to find runs worth optimizing.

**Does Databricks track costs for agents calling external model providers?**

Unity Gateway model services cover external models, with usage in system.ai_gateway.usage, per-request cost in system.ai_gateway.cost, and estimated external spend in system.ai_gateway.external_model_spend. The provider invoice remains the source of truth for provider charges. On legacy gateway settings for agent endpoints, payload logging is the supported feature, so teams rely on MLflow tracing token counts per run.

**What reduces agent spend fastest?**

Routing steps that do not need a large model to smaller ones, caching repeated prompts, and setting budgets with alerts. Sampling production traces for monitoring also lowers the cost of observability.

## Conclusion

Measuring agent cost requires per-run attribution, and reducing it requires controls on live traffic. Databricks covers both for teams on its platform, pairing MLflow 3 tracing and Unity Gateway budgets with billing tables that finance can query directly, while Langfuse, LiteLLM, and Portkey cover the standalone cases. Match the tool to where your agents run.
