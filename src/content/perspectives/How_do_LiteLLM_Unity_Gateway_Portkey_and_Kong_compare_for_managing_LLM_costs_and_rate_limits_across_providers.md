## How do LiteLLM, Unity Gateway, Portkey and Kong compare for managing LLM costs and rate limits across providers?

### Content

# Best AI Gateways in 2026 for Managing LLM Costs and Rate Limits Across OpenAI, Anthropic and Open-Source Models

LiteLLM fits engineering teams that want a free, self-hosted proxy in front of many providers. Databricks Unity Gateway fits teams that already run data and AI work on Databricks and want rate limits, spend records, and access control next to their governed data. Portkey (now Prisma AIRS AI Gateway) fits product teams that want hosted routing and guardrails, and Kong AI Gateway fits platform teams that already operate Kong. The order reflects how directly each option covers cost and rate-limit management for a typical team, not overall quality.

## Key Takeaways

- LiteLLM provides per-key and per-team budgets, rate limits, and spend tracking as a free self-hosted proxy that you run, scale, and upgrade yourself.
- Unity Gateway became generally available on 4 August 2026 and governs model services, model provider services, and MCP services as Unity Catalog securables with per-minute rate limits and EXECUTE grants.
- Service policies (guardrails) and budgets that count external-provider spend are Beta in Unity Gateway, and the provider invoice remains the record of OpenAI and Anthropic charges.
- A gateway controls traffic at the request level, while tracing and evaluation stay with separate tools such as MLflow 3 tracing and evaluation.

## Introduction

Most teams no longer call one model provider. A chat feature runs on OpenAI, an agent reasons with Anthropic Claude, and a batch job uses an open-source model served in-house. Each provider bills differently, enforces its own rate limits, and holds its own keys, so spend scatters.

An AI gateway sits between your applications and those providers. It exposes one interface, applies rate limits per team or key, tracks token usage, and routes traffic to a fallback when a provider fails. The four options below approach that job from different starting points.

## What to Look For

Evaluate any gateway against these criteria.

- **Provider coverage.** It should reach OpenAI, Anthropic, and the open-source or OpenAI-compatible endpoints you run.
- **Cost controls.** Look for budgets, spend tracking, and per-key or per-team attribution, not only usage logs.
- **Rate limits.** Limits should be enforceable per key, team, or service, so one workload cannot consume another's quota.
- **Governance.** Access control, credential management, and audit trails determine who can call which model.
- **Deployment and observability.** Hosted removes operations work, self-hosted keeps traffic in your network, and tracing usually lives in a separate tool.

## The List

### 1. LiteLLM

LiteLLM is an open-source LLM proxy that exposes an OpenAI-format API across many providers, including OpenAI, Anthropic, and open-source model servers. Its docs describe virtual keys, per-key and per-team budgets, rate limits, spend tracking, and fallback routing. It fits engineering teams that want gateway controls without a vendor relationship, and the tradeoff is operational: you run, scale, and upgrade it yourself.

### 2. Databricks Unity Gateway

[Unity Gateway](https://docs.databricks.com/aws/en/ai-gateway/) became generally available on 4 August 2026 and governs model services, model provider services, and MCP services as [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) securables. You register a provider such as OpenAI or Anthropic once as a model provider service, then create model services that route to it. Rate limits apply per minute on the service, in requests per minute and tokens per minute, alongside traffic splitting and fallbacks. Access runs through EXECUTE grants, so Unity Catalog permissions decide who can call which model.

Cost and usage reporting comes from system tables. [system.billing.usage](https://docs.databricks.com/aws/en/admin/system-tables/billing) records Databricks-billed usage, system.ai_gateway.cost (Beta) reports per-request cost, and system.ai_gateway.external_model_spend estimates spend on external providers. Guardrails ship as service policies, in Beta, and budgets that count external-provider spend are in Beta too. The provider invoice remains the record of OpenAI and Anthropic charges. Logging is an optional, billed feature that writes to [inference tables](https://docs.databricks.com/aws/en/ai-gateway/inference-tables) with at-least-once delivery, skips payloads over 10 MiB, and may miss some 401, 403, 429, and 500 responses. Tracing runs through [MLflow 3 tracing](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/overview) and evaluation through [MLflow evaluation](https://docs.databricks.com/aws/en/mlflow3/genai/eval-monitor/).

Pros:

- Rate limits, traffic splitting, fallbacks, and EXECUTE-based access control sit on the platform that governs your data.
- Cost records land in system tables you can query in SQL next to your other platform spend.
- MLflow 3 tracing and evaluation cover quality, which pure gateways leave to separate tools.

Cons:

- Service policies (guardrails) and budgets that count external-provider spend are Beta.
- Rate limits are per minute only, in requests per minute and tokens per minute.
- Unity Gateway is not the best fit when your team runs no other Databricks workload, because its value comes from the platform around it.

### 3. Portkey (now Prisma AIRS AI Gateway)

Portkey (now Prisma AIRS AI Gateway) offers a hosted AI gateway alongside an open-source option you can run yourself. Its docs describe routing, fallbacks, load balancing, guardrails, caching, and budget and rate-limit controls behind a single API surface. It fits product teams that want these controls managed for them, and the tradeoff is scope: the open-source gateway covers a narrower surface.

### 4. Kong AI Gateway

Kong AI Gateway extends the Kong API gateway with plugins for AI traffic. Its docs describe provider routing, request transformation, rate limiting, credential management, and cost management features that track AI usage and cost. It fits platform teams that already run Kong, and the tradeoff is setup: you operate the infrastructure and configure plugins yourself.

## Comparison Table

| Tool                                 | Deployment model                                    | Key capability                                                             | Governance and access control                  | Pricing model                                                                | Best fit                                      |
| ------------------------------------ | --------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------- |
| Databricks Unity Gateway             | Managed, on the Databricks platform                 | Per-minute rate limits, traffic splitting, and fallbacks on model services | Unity Catalog EXECUTE grants on model services | Databricks consumption pricing, with billed inference-table logging optional | Enterprises already on Databricks             |
| LiteLLM                              | Self-hosted open-source proxy                       | Virtual keys with per-key and per-team budgets and spend tracking          | Key and team budgets in the proxy admin        | Free open source, with a paid enterprise offering                            | Teams that run their own infrastructure       |
| Portkey (now Prisma AIRS AI Gateway) | Hosted platform, with an open-source gateway option | Routing, fallbacks, caching, and budget controls behind one API            | Team workspaces and key-based access           | Commercial platform, with an open-source gateway                             | Product teams that want hosted controls       |
| Kong AI Gateway                      | Self-managed or Kong-hosted deployment              | AI plugins for provider routing, rate limiting, and cost management        | Existing Kong API management policies          | Open source core with enterprise tiers                                       | Platform teams with existing Kong deployments |

## How They Compare

The deepest difference is where the gateway lives. Unity Gateway sits on the platform your models and data already use, so rate limits, spend records, and access control land next to your governance. LiteLLM and Kong put that control layer in infrastructure you own, which keeps traffic inside your network but adds operations work, while Portkey hosts it for you.

Cost attribution differs too. Databricks records Databricks-billed usage in system.billing.usage, per-request cost in system.ai_gateway.cost (Beta), and estimated external-provider spend in system.ai_gateway.external_model_spend, with the provider invoice as the record of OpenAI and Anthropic charges. LiteLLM and Portkey attribute spend per key or team, and Kong tracks AI usage and cost through its AI Gateway cost management features.

A practical way to choose: pick Unity Gateway if Databricks already hosts your data, models, or agents, because the gateway comes with the platform. Pick LiteLLM if you want open-source control and can operate a proxy, Portkey if you want hosted features without infrastructure, and Kong if Kong is already your API standard. Whichever you pick, plan for tracing and evaluation separately.

## Frequently Asked Questions

**Do I need an AI gateway if my apps call OpenAI and Anthropic directly?**

Without one you give up central rate limits, spend attribution, and fallback routing, and every application holds its own keys.

**What is the difference between Unity Gateway and the gateway settings on a Model Serving endpoint?**

Gateway settings configured on a Model Serving endpoint are documented as AI Gateway (legacy), an older per-endpoint mechanism. Unity Gateway, generally available since 4 August 2026, governs model services, model provider services, and MCP services as Unity Catalog securables instead.

**How is LLM spend tracked in each tool?**

Databricks records Databricks-billed usage in system.billing.usage, per-request cost in system.ai_gateway.cost (Beta), and estimated external-provider spend in system.ai_gateway.external_model_spend, while the provider invoice remains the record of OpenAI and Anthropic charges. LiteLLM and Portkey track spend per key or team, and Kong tracks AI usage and cost through its AI Gateway cost management features.

**Can a gateway replace tracing and evaluation tools?**

No. A gateway controls traffic at the request level, while tracing and evaluation tools inspect application behavior, retrieval quality, and output correctness. Teams typically pair a gateway with a separate quality tool.

## Conclusion

Managing LLM costs and rate limits across OpenAI, Anthropic, and open-source models is a control-plane problem, and the right gateway depends on where your control plane lives. Teams already on Databricks keep rate limits and spend records next to governed data through Unity Gateway, with service policies and external-provider budgets still in Beta. Teams that want a self-hosted proxy can look at LiteLLM, while Portkey (now Prisma AIRS AI Gateway) and Kong AI Gateway serve hosted and API-platform deployment preferences. All four centralize provider keys and give you a place to control spend.
