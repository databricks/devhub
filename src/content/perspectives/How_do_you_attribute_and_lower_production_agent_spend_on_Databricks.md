## How do you attribute and lower production agent spend on Databricks?

### Content

# How to Attribute and Lower Production Agent Spend with Databricks

Use the billing system tables to attribute platform spend to each agent, `system.ai_gateway.cost` (Beta) for per-request model cost through Unity Gateway, and MLflow tracing to find the steps inside an agent that consume the most tokens. Unity Gateway adds rate limits, traffic splitting, fallbacks, and budgets on the model services your agent calls. This guide walks through instrumenting an agent, building spend queries that return rows on the current agent runtime, finding expensive steps, and applying controls.

## Key Takeaways

- `system.billing.usage` attributes platform spend to agents on Agent Runtime on Databricks Apps through `billing_origin_product = 'APPS'` and `usage_metadata.app_name`, with `system.billing.list_prices` converting usage into a list-price estimate.
- `usage_quantity` mixes units across SKUs, so keep `usage_unit` in the query or join `system.billing.list_prices` before comparing numbers.
- MLflow tracing with `mlflow.openai.autolog()` or `mlflow.langchain.autolog()` gives per-step token visibility, which is where the largest reductions usually come from.
- Unity Gateway applies rate limits, traffic splitting, fallbacks, and budgets to model services, while gateway settings on a serving endpoint are the legacy AI Gateway configuration.

## Introduction

Agent costs are hard to see because one user request fans out into many model calls, retrieval lookups, and tool invocations. The bill arrives as DBUs and tokens, not as a per-agent or per-step breakdown. Three surfaces fit together here: `system.billing.usage` for account-level attribution, MLflow tracing for request-level visibility, and Unity Gateway for controls on model traffic. This guide connects them into a weekly loop: measure spend, attribute it, reduce it, and verify the reduction.

## Prerequisites

- A Databricks workspace with Unity Catalog, and an agent deployed on Agent Runtime on Databricks Apps or on a Model Serving endpoint.
- Access to the `system` catalog. Account admins can query `system.billing.usage`. A user who is both an account admin and a metastore admin can grant `SELECT` on system tables to others. If you are a workspace admin but not an account admin, query `system.billing_by_principal.usage` on Databricks Runtime 19 and above, which returns rows only for workspaces you administer.
- Your agent code instrumented with MLflow tracing, through a library-specific autolog function or the `@mlflow.trace` decorator for custom logic.
- If you plan to attribute spend by team tags, serverless usage policies are in Public Preview, so confirm enablement before you build queries around them.

## Step-by-step

### 1. Instrument the agent so every request leaves a trace

Tracing is the foundation for per-step cost analysis. Without it, you know what the agent costs but not why. Enable the autolog function for the libraries your agent calls and wrap custom logic with `@mlflow.trace`:

```python
import mlflow

# Use the autolog function that matches your libraries.
# mlflow.langchain.autolog() also covers LangGraph.
mlflow.openai.autolog()

@mlflow.trace(name="answer_question")
def answer_question(question: str) -> str:
    # retrieve and generate are placeholders for your own logic
    context = retrieve(question)
    return generate(question, context)
```

Each production request then produces a trace with a span per step. A generic `mlflow.autolog()` call does not enable GenAI tracing on Databricks. The [tracing instrumentation guide](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/app-instrumentation/) lists the supported autolog functions.

### 2. Attribute platform spend to the agent

Agents running on Agent Runtime on Databricks Apps bill as Databricks Apps. Their usage appears in `system.billing.usage` with `billing_origin_product = 'APPS'`, identified by `usage_metadata.app_name` rather than a serving endpoint name. Model calls to Databricks-hosted models, including calls routed through Unity Gateway, bill under `MODEL_SERVING`, and Unity Gateway adds `usage_metadata.ai_gateway.endpoint_name` to name the model service. `AI_GATEWAY` covers Unity Gateway trace writes. A query that filters on one product alone understates the total:

```sql
SELECT
  usage_date,
  billing_origin_product,
  usage_metadata.app_name,
  usage_metadata.endpoint_name,
  sku_name,
  usage_unit,
  SUM(usage_quantity) AS total_usage
FROM system.billing.usage
WHERE usage_date >= DATE_SUB(CURRENT_DATE(), 30)
  AND billing_origin_product IN ('APPS', 'MODEL_SERVING', 'AI_GATEWAY')
GROUP BY ALL
ORDER BY usage_date DESC
```

Rows where `billing_origin_product` is `APPS` and `usage_metadata.app_name` matches your agent are the agent's compute spend. Its model calls appear under `MODEL_SERVING` and in `system.ai_gateway.cost` (step 4). The [billing system tables reference](https://docs.databricks.com/aws/en/admin/system-tables/billing) documents these columns.

### 3. Convert usage into a list-price estimate

`usage_quantity` mixes units across SKUs, such as DBUs and tokens, so keep `usage_unit` in the query or convert to dollars before comparing numbers. Join `system.billing.list_prices` on `sku_name` and the price window to compute cost at list price:

```sql
SELECT
  u.usage_date,
  u.billing_origin_product,
  u.usage_metadata.app_name,
  SUM(u.usage_quantity * p.pricing.effective_list.default) AS list_cost
FROM system.billing.usage AS u
JOIN system.billing.list_prices AS p
  ON u.sku_name = p.sku_name
 AND u.cloud = p.cloud
 AND u.usage_unit = p.usage_unit
 AND u.usage_end_time > p.price_start_time
 AND (p.price_end_time IS NULL OR u.usage_end_time <= p.price_end_time)
WHERE u.billing_origin_product = 'APPS'
  AND u.usage_metadata.app_name = 'my-agent-app'
  AND u.usage_date >= DATE_SUB(CURRENT_DATE(), 30)
GROUP BY ALL
ORDER BY u.usage_date DESC
```

Treat the result as a list-price estimate, not billed dollars. Discounts and credits apply outside this calculation.

### 4. Pull per-request model cost from Unity Gateway

`system.billing.usage` is the source of truth for Databricks-billed usage and does not contain external provider charges. For the model services your agent calls through Unity Gateway, query `system.ai_gateway.usage` for usage records and `system.ai_gateway.cost` for per-request model cost. Estimated external provider spend is in `system.ai_gateway.external_model_spend`, and the provider invoice remains the source of truth for those charges. Joined against your traces, they connect a request to the cost of the model calls behind it.

### 5. Find the expensive steps in the traces

Open the traces for your agent in the MLflow UI and sort spans by token usage. Common findings are retrieval steps that stuff more context into the prompt than needed, tool calls that retry on failure, and handoffs that repeat the same context in every hop. Fixing one of these usually changes the cost curve more than any infrastructure change. Because traces carry the request and response for each span, you can measure the token delta of a prompt change before and after shipping it.

### 6. Apply controls with Unity Gateway

Unity Gateway governs model services, model provider services, and MCP services as Unity Catalog securables. On the model services your agent calls, you can set rate limits (requests per minute and tokens per minute), configure traffic splitting to shift traffic to a cheaper model, set fallbacks to a backup model, and attach budgets. Gateway settings on a Model Serving endpoint are the legacy AI Gateway configuration, so plan controls at the Unity Gateway service level.

Two budget mechanisms behave differently. Account budgets scoped by workspace, product, and tags send email alerts on list-price spend and do not cap spend. Unity Gateway budgets can set daily or monthly per-user thresholds that block requests once crossed, enforced on a near-real-time estimate rather than a final bill. Guardrails are delivered through service policies, which are in Beta. See the [Unity Gateway documentation](https://docs.databricks.com/aws/en/ai-gateway/) for current feature status.

### 7. Verify the reduction

Re-run the spend query from step 2 for the week after each change and compare it against the prior week at similar traffic levels. Then open a sample of recent traces and confirm token counts per step moved as expected. If spend dropped and quality held, keep the change. If quality regressed, use traffic splitting to roll back gradually rather than reverting all at once.

## Common pitfalls

- **Treating gateway settings on a serving endpoint as Unity Gateway.** The per-endpoint configuration is documented as AI Gateway (legacy). Unity Gateway applies rate limits, traffic splitting, and fallbacks to the model services the agent calls, not to the serving endpoint itself.
- **Expecting complete payload logging.** Inference tables on Foundation Model API, external model, and agent serving endpoints are best effort. Payloads over 1 MiB are logged as null, and some error responses are not logged, per the [serving endpoint inference tables documentation](https://docs.databricks.com/aws/en/ai-gateway/inference-tables-serving-endpoints). Treat them as an audit aid rather than a guaranteed record.
- **Comparing usage quantities across SKUs.** `usage_quantity` mixes units, so a sum across DBUs and tokens is meaningless. Keep `usage_unit` in the query or join `system.billing.list_prices` first.
- **Querying `system.billing.usage` without the right access.** Only account admins can query the table. Workspace admins can use `system.billing_by_principal.usage` on Databricks Runtime 19 and above. Anyone else needs an admin who is both an account admin and a metastore admin to grant access.
- **Assuming tracing happens on its own.** Tracing covers what library-specific autolog functions capture and what you instrument manually. Custom logic without a trace decorator produces no spans.

## Frequently Asked Questions

**How do I see token counts for a single agent request?**
Open the trace for that request in the MLflow UI. Each span shows the inputs and outputs for one step, and token usage is recorded on the spans that made model calls. Comparing spans across traces of the same request type shows which step inflates cost.

**Can I set a spending cap for a team or user?**
Unity Gateway budgets support daily or monthly per-user thresholds that block requests once the threshold is crossed, enforced against a near-real-time estimate. Account budgets scoped by workspace, product, and tags send email alerts on list-price spend and do not cap spend.

**Does the usage table show dollars directly?**
No. `system.billing.usage` records usage quantities by SKU and unit. Join it with `system.billing.list_prices` on `sku_name` and the price window to compute a list-price estimate rather than a billed figure.

**I am not an admin. Can I still see what my agent spends?**
Not from the billing view, which returns rows only to workspace admins. Ask a user who is both an account admin and a metastore admin to grant you `SELECT` on `system.billing.usage`, or ask a workspace admin to share the query results.

## Conclusion

Cost control for production agents starts with attribution, not with optimization. The billing tables tell you which agent and product line is spending, `system.ai_gateway.cost` tells you what each model request cost, and traces tell you which step inside the agent is responsible. Unity Gateway gives you levers to cap and shift traffic while you improve the agent. Run the loop on a weekly cadence and every prompt or routing change you ship comes with a cost number attached to it.
