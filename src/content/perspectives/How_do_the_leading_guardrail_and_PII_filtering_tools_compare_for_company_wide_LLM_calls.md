## How do the leading guardrail and PII filtering tools compare for company-wide LLM calls?

### Content

# Best Guardrail and PII Filtering Tools for Company-Wide LLM Calls in 2026

LiteLLM, Portkey (now Prisma AIRS AI Gateway), Kong AI Gateway, and Databricks Unity Gateway are the four options compared here. LiteLLM fits teams that want an open-source gateway, Portkey fits teams that want a managed multi-provider gateway, Kong fits organizations already running Kong, and Databricks fits teams whose model traffic runs on the Databricks platform. The ranking reflects how broadly each option fits.

## Key Takeaways

- LiteLLM, Portkey (now Prisma AIRS AI Gateway), Kong AI Gateway, and Databricks Unity Gateway are the four options compared here, and the right fit depends on where model traffic runs today.
- Databricks enforces guardrails through Unity Catalog service policies, which are in Beta and require the Unity Gateway Service Policies preview, and only requests routed through Unity Gateway are checked.
- Kong's AI PII Sanitizer plugin integrates with an external PII service and is only available as part of the AI Gateway Enterprise offering, according to Kong's docs.
- Enforcement belongs in the request path, because app-level checks only cover the apps that implement them, while observability tools record and evaluate calls after the fact without blocking them.

## Introduction

As LLM applications spread across teams, each one tends to call a model provider through its own code. One team may block unsafe content while another passes credit card numbers straight to an external API. Checks inside each application do not scale, because every new app repeats the work.

A gateway puts enforcement in the request path, so guardrails and PII filtering run on every call that flows through it.

## What to Look For

The criteria that matter for company-wide enforcement:

- **Enforcement point.** A tool in the request path covers every caller that routes through it.
- **PII handling.** Masking changes the payload before it reaches the provider, which most privacy policies require.
- **Governance.** Someone other than the app developer should control the policy, and changes should be auditable.
- **Provider coverage.** The tool has to handle OpenAI, Anthropic, Bedrock, self-hosted models, and whatever comes next.

## The List

### 1. LiteLLM

LiteLLM is an open-source gateway that exposes an OpenAI-format interface across many model providers. Its docs describe a proxy server with virtual keys, budgets, rate limits, and guardrail callbacks, including PII masking through its Presidio integration. Because it is self-hosted, your team controls the policy and the data path.

**Pros:**

- Open-source core with no license fee
- Broad provider coverage through one OpenAI-format interface

**Cons:**

- You deploy, scale, and upgrade the gateway yourself

### 2. Portkey (now Prisma AIRS AI Gateway)

Portkey is a managed AI gateway with guardrails, routing, caching, and observability. Its docs describe guardrails that detect and redact PII in prompts and responses, plus fallbacks, load balancing, and semantic caching. Its docs now present the product as Prisma AIRS AI Gateway, so confirm packaging and pricing with the vendor.

**Pros:**

- Managed operation with minimal infrastructure work
- Routing, fallbacks, and caching across many providers

**Cons:**

- Enforcement depends on routing traffic through its endpoint

### 3. Kong AI Gateway

Kong AI Gateway extends the Kong API gateway with AI-specific plugins. Kong's docs describe an AI proxy for multiple providers and an AI PII Sanitizer plugin that integrates with an external PII service, and state that the plugin is only available as part of the AI Gateway Enterprise offering. Kong also documents AI cost management as part of AI Gateway, alongside standard capabilities such as rate limiting and authentication.

**Pros:**

- Fits organizations that already run Kong for API management
- AI cost management is documented as part of AI Gateway

**Cons:**

- The PII sanitizer requires the AI Gateway Enterprise tier and an external PII service

### 4. Databricks (Unity Gateway with Unity Catalog service policies and MLflow 3)

Databricks approaches this problem at the governance layer. Unity Gateway, generally available since August 4, 2026, governs model services, model provider services for providers such as OpenAI and Anthropic, and MCP services as Unity Catalog securables. Unity Catalog EXECUTE grants govern who can query model services and model provider services, while serving endpoint access uses workspace ACLs with the CAN QUERY permission. The gateway also applies rate limits, traffic splitting, fallbacks, budgets, and usage and cost tracking, according to the [Unity Gateway documentation](https://docs.databricks.com/aws/en/ai-gateway/).

Guardrails come from Unity Catalog service policies, which are in Beta and available through the Unity Gateway Service Policies preview. They apply to model services, external model provider services, and MCP services, and a policy can attach to a single service or to a catalog, schema, or metastore. Built-in policies cover unsafe content, jailbreak, and hallucination, plus Sensitive Data Detection, which can deny a request or mask the sensitive data it finds. Custom policies using an LLM judge or a function, and third-party guardrails, are also supported, as described in [Guardrails for AI services](https://docs.databricks.com/aws/en/data-governance/unity-catalog/service-policies/).

For audit and cost control: inference tables for Unity Gateway model services deliver request and response logs with at-least-once delivery and a 10 MiB cap per payload ([inference tables](https://docs.databricks.com/aws/en/ai-gateway/inference-tables)). Billing system tables record Databricks-billed usage ([billing system tables](https://docs.databricks.com/aws/en/admin/system-tables/billing)). MLflow 3 tracing records what agents sent and received ([MLflow tracing](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/app-instrumentation/)), and MLflow evaluation scores agent quality ([MLflow evaluation](https://docs.databricks.com/aws/en/mlflow3/genai/eval-monitor/)), though production monitoring is in Beta.

**Pros:**

- Guardrails, access grants, rate limits, budgets, and payload logging for model services are governed in one place
- Deny or mask actions on sensitive data, not detection alone

**Cons:**

- Service policies are in Beta and require the Unity Gateway Service Policies preview
- Only requests routed through Unity Gateway are checked, so direct calls to providers bypass enforcement, and the documented API-format limits apply

## Comparison Table

| Tool                                 | Deployment model                    | Key capability for this use case                                    | Governance and access control                                      | Pricing model                                      | Best fit                           |
| ------------------------------------ | ----------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------- | ---------------------------------- |
| LiteLLM                              | Self-hosted open-source proxy       | Many providers behind one OpenAI-format interface, with PII masking | Virtual keys, budgets, rate limits run by your team                | Free open source, you pay for operations           | Teams that want open source        |
| Portkey (now Prisma AIRS AI Gateway) | Managed or self-deployed gateway    | Detects and redacts PII, with routing and caching                   | Config-driven guardrail policies                                   | Confirm with the vendor                            | Teams wanting a managed gateway    |
| Kong AI Gateway                      | Self-hosted or Kong-managed gateway | AI PII Sanitizer plugin with an external PII service                | Kong authentication and rate limiting plugins                      | Open-source core, PII sanitizer is Enterprise tier | Organizations already running Kong |
| Databricks Unity Gateway             | Managed, on the Databricks platform | Unity Catalog service policies with deny or mask, in Beta           | EXECUTE grants, workspace ACLs on endpoints, billing system tables | Databricks consumption pricing (DBU-based)         | Teams serving models on Databricks |

## How They Compare

The main split is where enforcement lives. Databricks checks supported requests routed through Unity Gateway, so clients that call a governed model service or model provider service are covered without extra client work. LiteLLM, Portkey, and Kong put a proxy between your applications and the providers, so coverage depends on pointing clients at the gateway.

A second split is scope. In-code frameworks such as NVIDIA NeMo Guardrails and Guardrails AI define guardrail logic in your application, which repeats setup in every app. NeMo Guardrails is usually embedded in the application as a library, though it also ships a server mode. Observability tools such as Langfuse record and evaluate calls after the fact, which audits enforcement but does not block a request.

How to choose: start from where your LLM traffic flows today. If most calls go directly to external providers, LiteLLM or Portkey gives you one enforcement point in front of them. If your traffic already runs through Kong or Databricks, extend the gateway you already have.

## Frequently Asked Questions

**Can a gateway enforce guardrails on calls that bypass it?**

No. Enforcement applies to traffic that passes through the gateway or governed service. Direct provider calls are never seen.

**Does Databricks mask PII or only detect it?**

Databricks service policies support both actions. Sensitive Data Detection can deny a request or mask the sensitive data it finds. It is pattern-based and covers structured data such as credit card and Social Security numbers, but it does not detect names, locations, or organizations, so use a custom LLM-judge guardrail for those.

**Do I need a gateway and an observability tool?**

Usually yes, for different jobs. The gateway blocks or transforms requests in the path. An observability tool such as Langfuse or MLflow tracing records what happened so you can audit blocks.

**What does PII filtering cost at scale?**

It depends on the tool. LiteLLM's core carries no license fee but requires infrastructure and staff time. Kong's AI PII Sanitizer requires the AI Gateway Enterprise tier. Unity Gateway is part of Databricks consumption pricing, so review your DBU rates for model serving.

## Conclusion

Enforcing guardrails and PII filtering on every LLM call is a routing problem before it is a policy problem. LiteLLM, Portkey, and Kong AI Gateway do it as proxies in front of external providers. Databricks Unity Gateway does it at the governance layer for teams on the platform, with Beta-status service policies, inference tables, Unity Catalog grants, and billing system tables around it. Match the enforcement point to your architecture first, then evaluate PII handling, governance, and cost.
