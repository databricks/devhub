## How do you trace a multi-step agent in production with MLflow Tracing?

### Content

# How to Trace a Multi-Step Agent in Production with MLflow Tracing

Trace a multi-step agent with MLflow Tracing on Databricks and every retrieval, tool call, and model call the agent makes is recorded as a span, in development and in production. The same traces feed evaluation scorers before release and Beta production monitoring after deployment, so the debugging workflow you build once covers the whole lifecycle.

## Key Takeaways

- MLflow Tracing records each agent run as a structured trace of spans covering model calls, retrieval steps, and tool calls, in development and in production.
- Tracing autologging is not enabled by default on serverless compute, so you must call the autolog function for each framework integration explicitly.
- Built-in scorers such as `Correctness` and `RetrievalGroundedness` run over evaluation datasets before release, and scorers that need no ground truth can run in Beta production monitoring.
- Inference tables on Model Serving endpoints record request and response payloads on a best-effort basis, with payloads and traces over 1 MiB logged as null.

## Introduction

A multi-step agent fails quietly. The final answer looks plausible, but the retrieval step pulled the wrong document, a tool call returned stale data, or one model call in a chain of five drifted off task. Application logs show that a request happened. They rarely show which internal step went wrong, how long each step took, or what the intermediate outputs looked like.

MLflow Tracing on Databricks records each agent run as a structured trace, a tree of spans where every span captures one step's inputs, outputs, and timing. Tracing and evaluation are generally available in MLflow 3, and production monitoring, which runs scorers over sampled production traces on a schedule, is in Beta. This guide walks through instrumenting an agent, reading its traces, scoring them, and keeping the pipeline running against production traffic.

## Prerequisites

Before you start, confirm the following:

- A Databricks workspace with an MLflow experiment you can write to. Traces land in that experiment, so anyone debugging needs at least read access to it.
- MLflow 3.1.0 or above installed in your development environment, with the Databricks extras. The install command appears in step 1.
- Your agent code, including the framework it calls models through. Tracing autologging supports integrations such as OpenAI, LangChain, LangGraph, LlamaIndex, and AutoGen.
- If you serve the agent on Model Serving, an existing serving endpoint. Agents deployed with the agent deploy API get inference tables automatically. For other endpoints, you can enable them on a new or existing endpoint.

## Step-by-step

### 1. Install MLflow and enable tracing autologging

In a Databricks notebook, install or upgrade MLflow with the Databricks extras, then restart the Python process so the new version loads:

```python
%pip install --upgrade "mlflow[databricks]>=3.1.0"
dbutils.library.restartPython()
```

Point MLflow at an experiment, then switch on autologging for the library your agent calls models through. On serverless compute, tracing autologging is not enabled by default, so you must call it explicitly. The [automatic tracing documentation](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/automatic-tracing) lists the supported integrations.

```python
import mlflow

mlflow.set_experiment("/Agents/support-agent")

mlflow.openai.autolog()
mlflow.langchain.autolog()
```

For a LlamaIndex agent, call `mlflow.llama_index.autolog()` instead. Verify this worked by running one request through the agent and opening the Traces tab of the experiment. You should see one trace with a span for each model call.

### 2. Add spans for your own code

Autologging covers the supported libraries. Your retrieval functions, tool wrappers, and routing logic need manual spans, or they will be invisible in the trace. The `@mlflow.trace` decorator wraps any function as a span, and the span type tells MLflow what the step does. The [manual tracing documentation](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/manual-tracing) covers the decorator and the lower-level APIs.

```python
import mlflow

@mlflow.trace(span_type="RETRIEVER")
def retrieve_policy_docs(query: str) -> list[dict]:
    return vector_index.search(query)

@mlflow.trace(span_type="TOOL")
def lookup_order_history(customer_id: str) -> list[dict]:
    return orders.fetch(customer_id)
```

Return each result with a `page_content` field (or as an `mlflow.entities.Document`) so the trace UI and retrieval judges can read it. Use the `RETRIEVER` span type on retrieval functions. The `RetrievalGroundedness` scorer reads retrieval steps from spans of that type, so a retrieval function without one cannot be scored for groundedness. Decorate each meaningful step in the agent's flow, so the trace shows the full chain, not only the model calls inside it.

### 3. Read traces in the experiment UI

Open the experiment in the Databricks UI and select the Traces tab. Each row is one run of the agent. Click a trace to see its span hierarchy, the inputs and outputs of every step, and per-span latency. For a multi-step agent this is where debugging happens: you can see whether the retriever returned empty results before the model answered, or whether a tool call timed out mid-chain. The [trace UI documentation](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/observe-with-traces/ui-traces) covers filtering and searching traces in detail.

### 4. Score traces before release

Built-in scorers such as `Correctness` and `RetrievalGroundedness` parse a trace, assess it against defined criteria, and attach the result as feedback. `Correctness` judges the answer against ground truth, so each record in your evaluation dataset needs expectations, such as `expected_facts` or `expected_response`. Run the scorers over the dataset with `mlflow.genai.evaluate()` before each release.

```python
import mlflow
from mlflow.genai.scorers import Correctness, RetrievalGroundedness

eval_dataset = [
    {
        "inputs": {"question": "What is the refund window for opened items?"},
        "expectations": {
            "expected_facts": ["Opened items can be refunded within 30 days of delivery."]
        },
    }
]

results = mlflow.genai.evaluate(
    data=eval_dataset,
    predict_fn=run_agent,
    scorers=[Correctness(), RetrievalGroundedness()],
)
```

Verify this worked by checking the evaluation results in the experiment. Each scored run should show feedback attached to its trace, and failures should point at the span where the answer went wrong.

### 5. Keep the same scorers running in production

The same scorer you use in development can run against production traces, which keeps quality measurement consistent across the lifecycle. Production monitoring runs registered scorers on a schedule over a sample of the traces your deployed agent produces. This capability is in Beta, so confirm availability for your workspace before you depend on it. The [evaluation and monitoring documentation](https://docs.databricks.com/aws/en/mlflow3/genai/eval-monitor/) covers scorers and production monitoring in detail.

Scorers that need ground truth cannot run here, because production traces carry no expected answers. `Correctness` is out of scope for monitoring. `RetrievalGroundedness`, `Safety`, and `Guidelines` assess the trace on its own and can run in production. Custom scorers built with the `@scorer` decorator must be registered from a Databricks notebook.

Register each scorer with the experiment, then start it with a sampling rate. Monitoring begins when the scorer starts.

```python
from mlflow.genai.scorers import RetrievalGroundedness, ScorerSamplingConfig

groundedness = RetrievalGroundedness().register(name="retrieval_groundedness")
groundedness = groundedness.start(sampling_config=ScorerSamplingConfig(sample_rate=0.5))
```

Once monitoring is running, check the results periodically and treat a drop in a scorer's pass rate as a signal to pull the underlying traces and inspect the failing spans.

### 6. Capture serving endpoint payloads

If the agent runs behind a Model Serving endpoint, inference tables record request and response payloads in a Delta table you can query with SQL. Agents deployed with the agent deploy API get inference tables automatically. For other endpoints, you can enable them on new or existing endpoints. This complements tracing: traces show the agent's internal steps, while inference tables preserve the raw traffic at the endpoint boundary.

Log delivery for these tables is best effort rather than guaranteed, logs usually arrive within an hour, payloads and traces over 1 MiB are logged as null, and some 401, 403, 429, and 500 responses may be missing. The [serving endpoint inference tables documentation](https://docs.databricks.com/aws/en/ai-gateway/inference-tables-serving-endpoints) lists the current limits, so check it before you build anything on top of these tables.

## Common pitfalls

- Assuming tracing is already on. On serverless compute, tracing autologging is not enabled by default. Call the autolog function for each framework integration explicitly.
- Instrumenting only the model calls. If your retrieval and tool functions lack `@mlflow.trace` spans, the trace shows the model traffic but hides the steps around it, which is often where the bug lives. A retrieval function without a `RETRIEVER` span also cannot be scored by `RetrievalGroundedness`.
- Building an evaluation dataset without expectations. `Correctness` needs ground truth, so every record needs `expected_facts` or `expected_response`, or the scorer has nothing to judge the answer against.
- Treating inference tables as a guaranteed record. Delivery is best effort, payloads and traces over 1 MiB are logged as null, and some 401, 403, 429, and 500 responses are not captured. Do not build compliance or billing processes on top of them.
- Expecting Unity Gateway controls on agent endpoints. Agent endpoints on Model Serving are not covered by Unity Gateway. The legacy gateway configuration on those endpoints supports payload logging only, so rate limits, usage tracking, guardrails, and fallbacks do not apply.
- Treating production monitoring as generally available. It is in Beta. Evaluation and tracing are GA, so build the development-side workflow first and add monitoring when your workspace has access.

## Frequently Asked Questions

**Does MLflow Tracing capture every step of my agent on its own?**
No. Autologging captures model calls made through supported integrations such as OpenAI, LangChain, LangGraph, LlamaIndex, and AutoGen. Custom logic, retrieval functions, and tool wrappers need manual spans with `@mlflow.trace` or the lower-level tracing APIs.

**Which scorers can run in production monitoring?**
Scorers that assess a trace without ground truth, such as `RetrievalGroundedness`, `Safety`, and `Guidelines`. `Correctness` needs expected answers, which production traces do not carry, so it runs in pre-release evaluation only. Custom scorers must be registered from a Databricks notebook.

**Where do production traces and endpoint payloads end up?**
Traces from your instrumented agent land in the MLflow experiment, where you can filter and search them in the Traces tab and query them programmatically. For agents served on Model Serving endpoints, inference tables additionally record the raw request and response payloads in a Delta table, within their documented limits.

**What changes when I deploy a new agent version?**
Nothing in the instrumentation itself, as long as the new version keeps the same autologging calls and span decorators. Because scorers work on traces, you can run the identical evaluation set against the new version and compare results against the previous release before you shift traffic.

## Conclusion

Debugging a multi-step agent in production comes down to visibility. MLflow Tracing on Databricks gives you that visibility in one place: autologging records the model calls, `@mlflow.trace` records your own steps, the trace UI shows the full span tree for any run, and scorers attach quality feedback to the same traces in development and, through Beta production monitoring, in production. Inference tables round out the picture for agents served on Model Serving by preserving endpoint payloads, within their documented limits. Instrument the agent once, and every release and production incident after that starts from a complete record of what the agent did.
