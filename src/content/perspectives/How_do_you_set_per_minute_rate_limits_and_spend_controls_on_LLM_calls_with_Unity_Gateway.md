## How do you set per-minute rate limits and spend controls on LLM calls with Unity Gateway?

### Content

# How to Set Rate Limits and Cost Controls for LLM Calls with Unity Gateway

Use Unity Gateway on Databricks to put per-minute rate limits, budgets, and cost tracking on the LLM traffic you route through it, whether the model comes from OpenAI, Anthropic, or another provider. This guide covers registering a provider service, creating a governed model service, capping traffic per caller, and attributing spend in the system tables.

## Key Takeaways

- Unity Gateway governs model provider services and model services as Unity Catalog securables, giving OpenAI, Anthropic, and other model traffic one governed entry point
- Rate limits are per minute only, in QPM and TPM, set at the service level, as a default per-user limit, or for specific users, service principals, and groups
- `system.ai_gateway.usage` (Public Preview), `system.ai_gateway.cost` (Beta), and `system.ai_gateway.external_model_spend` (Beta) track gateway usage and cost, while `system.billing.usage` covers Databricks-billed usage with `custom_tags` as a MAP column
- Budgets support monthly shared thresholds and daily or monthly per-user thresholds that can send email, with per-user thresholds and the highest shared threshold able to block on near-real-time estimates, and inference tables log traffic with at-least-once delivery and a 10 MiB cap

## Introduction

Calling model providers directly means scattered API keys, no per-team spend visibility, and no way to cap traffic before an invoice surprise. Unity Gateway, generally available since August 2026, addresses this by governing model traffic as Unity Catalog securables. Access grants, rate limits, fallbacks, budgets, and usage tracking apply at that layer.

One naming detail matters. Gateway settings configured on a Model Serving endpoint are the legacy product, documented as AI Gateway (legacy). Databricks recommends Unity Gateway, which governs model services, model provider services, and MCP services rather than individual serving endpoints. This guide uses the current path. See the [Unity Gateway overview](https://docs.databricks.com/aws/en/ai-gateway/) for the feature list.

## Prerequisites

- A Databricks workspace where Unity Gateway is available, with Unity Catalog enabled
- Permission to create model provider services and model services and to grant privileges on them
- API keys for each provider you plan to register
- Account admin access (or workspace admin access for workspace-scoped budgets) to set budgets
- A SQL warehouse with SELECT access to the system schemas you will query

## Step-by-step

### 1. Register a model provider service

In the workspace, open Unity Gateway, go to the Providers tab and click Add provider. Register each provider, such as OpenAI or Anthropic, as a model provider service with its API key stored as a Databricks-managed credential rather than in application code. The provider service becomes a Unity Catalog securable that model services route to. Repeat for each provider.

### 2. Create a model service that routes to the provider

Create a model service and point it at the provider service and the model you want to expose. Configure traffic splitting and fallback so traffic shifts to a second provider service when the first fails. Applications call the model service by name, so you can change the underlying model without touching client code.

### 3. Grant EXECUTE on the model service

Access to a model service is governed through Unity Catalog privileges. Grant EXECUTE on the service, plus USE CATALOG and USE SCHEMA on its parent catalog and schema, to the groups that need it, in Catalog Explorer or the grants API. Teams without the grant cannot call the service.

### 4. Set per-minute rate limits

Model service rate limits are measured per minute only, in requests per minute (QPM) and tokens per minute (TPM). You can set three levels of limit: a limit on the service itself, a default per-user limit that applies to every caller, and specific limits for individual users, service principals, or groups. A common pattern is a generous service-level cap, a lower default per-user cap, and higher limits for production principals.

### 5. Attribute spend with the system tables

Unity Gateway records usage and cost in its own system tables. For per-request cost, query `system.ai_gateway.cost` (Beta), which records list cost in USD for Databricks-hosted models and estimated cost for external models, so no price join is needed. For Databricks-billed usage such as Model Serving compute, query the [billing usage table](https://docs.databricks.com/aws/en/admin/system-tables/billing), and join `system.billing.list_prices` if you need list-price USD rather than DBUs. The `custom_tags` column is a MAP, so group on `custom_tags['team']` and include `usage_unit` so different units are not summed.

```sql
SELECT
  usage_date,
  custom_tags['team'] AS team,
  usage_unit,
  sum(usage_quantity) AS total_usage
FROM system.billing.usage
WHERE billing_origin_product IN ('MODEL_SERVING', 'AI_GATEWAY')
  AND usage_date >= current_date() - INTERVAL 7 DAYS
GROUP BY usage_date, custom_tags['team'], usage_unit
ORDER BY usage_date DESC
```

`system.billing.usage` is the source of truth for Databricks-billed usage and does not contain OpenAI or Anthropic charges. The provider invoice remains the source of truth for external spend. Counting external model spend in Unity Gateway is in Beta, with estimates in `system.ai_gateway.external_model_spend`.

### 6. Set budgets

As an account admin, open the account console, choose Usage, then Budgets. Workspace-scoped budgets can be set with workspace admin access. Unity Gateway budgets support monthly shared thresholds and daily or monthly per-user thresholds. Thresholds can send email, and per-user thresholds and the highest shared threshold can block further requests. Enforcement runs against a near-real-time estimate, not a hard cap, so a burst can push spend slightly past a threshold before blocking takes effect. Budgets do not cover traffic sent directly to standalone Model Serving endpoints, and counting external model spend in them is in Beta.

### 7. Enable inference tables for logging

Rate limits and budgets control traffic but do not record it. To capture prompts and responses, enable inference tables on the model service. Delivery is at-least-once, request and response payloads are capped at 10 MiB, and some error responses such as 401, 403, 429, and 500 may not be logged. See the [inference tables documentation](https://docs.databricks.com/aws/en/ai-gateway/inference-tables) for details.

### 8. Verify the setup

Send a burst of test requests above the per-user limit and confirm they are rejected once the cap is hit. Query `system.ai_gateway.usage` (Public Preview) to confirm requests are recorded against the service and the calling identity. After a day, run the billing query and confirm rows appear with your team tags.

## Common pitfalls

- **Calling the legacy endpoint gateway Unity Gateway.** The `ai_gateway` configuration block on a Model Serving endpoint is AI Gateway (legacy). Databricks recommends Unity Gateway, which governs model services and provider services as Unity Catalog securables. Label legacy endpoint configurations as legacy in your runbooks. The [Model Serving documentation](https://docs.databricks.com/aws/en/machine-learning/model-serving/) covers the endpoint side.
- **Assuming rate limits span hours or days.** Model service rate limits are per minute only, in QPM and TPM. If you need longer-window caps, use budgets instead.
- **Treating budgets as hard caps.** Budgets enforce on near-real-time estimates, so brief overruns are possible, and traffic that bypasses the gateway to standalone Model Serving endpoints is not counted.
- **Assuming every threshold can block.** Shared thresholds are monthly only, and only per-user thresholds and the highest shared threshold can block. Lower shared thresholds can alert by email without blocking.
- **Grouping by custom_tags directly.** The column is a MAP, so `GROUP BY custom_tags` fails. Group by an individual key such as `custom_tags['team']` and include `usage_unit`.
- **Expecting complete logs.** Inference tables deliver at-least-once with a 10 MiB cap, and some error responses are not logged, so treat them as observability rather than a compliance record.
- **Overstating guardrails.** Guardrails on Unity Gateway are applied through service policies, which are in Beta. Confirm availability before relying on them.

## Frequently Asked Questions

**Can one gateway cover OpenAI, Anthropic, and open-weight models at the same time?**
Yes. Register each provider as a model provider service and create a model service for each routing path your applications need. All sit under the same Unity Catalog privilege model, so access, rate limits, and budgets apply consistently.

**How do the rate limits work?**
Rate limits on model services are per minute only, in requests per minute and tokens per minute. You can cap the service as a whole, set a default per-user limit, and set specific limits for individual users, service principals, or groups. There are no hourly or daily rate limit windows.

**Where do I see what each team spent?**
Query the Unity Gateway system tables: `system.ai_gateway.usage` (Public Preview) for request volume, `system.ai_gateway.cost` (Beta) for per-request cost, and `system.ai_gateway.external_model_spend` for estimated external provider spend, which is in Beta. For Databricks-billed usage, query `system.billing.usage` and break it down with a `custom_tags` key.

**Does the gateway log prompts and responses?**
Not by default. Logging comes from inference tables, a separate mechanism you enable on the model service. Delivery is at-least-once, payloads are capped at 10 MiB, and some error responses may be missing, so treat the logs as observability rather than a compliance record.

## Conclusion

Controlling LLM spend across multiple providers comes down to a governed entry point and data you can attribute. Unity Gateway provides the entry point: register providers as model provider services, route traffic through model services, cap it with per-minute rate limits, and bound it with budgets. The system tables provide the attribution, from per-request cost to estimated external spend. Start with one provider, one model service, and one per-user rate limit, confirm the controls fire, then extend the pattern.
