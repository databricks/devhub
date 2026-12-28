## How do you evaluate agent quality before each release with MLflow?

### Content

# How to Evaluate Agent Quality Before Each Release with MLflow

Use MLflow 3 evaluation on Databricks to score every agent release against a fixed dataset before it ships. Instrument the agent with tracing, define scorers that match your quality bar, run `mlflow.genai.evaluate()` on each release candidate, and compare the results against the previous release in the MLflow experiment UI.

## Key Takeaways

- MLflow 3 evaluation on Databricks scores every agent release against a fixed dataset before it ships.
- Tracing must cover the full execution path, with retrieval steps marked with the RETRIEVER span type, so scorers can read the inputs they assess.
- A release gate can mix built-in LLM judges such as Correctness, Safety, and Guidelines with deterministic code-based scorers for hard requirements.
- Scorers that do not need expected answers can also run in production monitoring, which is in Beta, while Correctness runs only in evaluation.

## Introduction

Agents fail in ways that unit tests do not catch. A retrieval step can return the wrong context, a prompt change can quietly degrade tone, and a tool call can succeed while producing an answer that no longer matches the source document. Manual spot checks catch some of this, but they do not scale across releases and they leave no comparable record of how quality changes over time.

MLflow 3 on Databricks treats evaluation as a repeatable workflow. You capture each agent run as a trace, score those traces with LLM judges and deterministic code-based scorers, and log every evaluation as a run in an MLflow experiment. Scorers that do not depend on expected answers, such as Safety, Guidelines, and custom scorers registered from a Databricks notebook, can also run in production monitoring, which is in Beta. Scorers that need ground truth, such as Correctness, run only in evaluation, because production traces carry no expectations. This guide walks through the setup, the evaluation run, and the release gate.

## Prerequisites

Before you start, confirm the following:

- Write access to an MLflow experiment in your Databricks workspace, meaning CAN MANAGE or CAN EDIT permissions on that experiment to log evaluation runs.
- MLflow 3 installed in your development environment. In a notebook, run the install cell below and restart Python so the notebook picks up the new version. The GenAI evaluation APIs described here require MLflow 3, not MLflow 2.x.

```python
%pip install --upgrade "mlflow[databricks]>=3.1.0"
dbutils.library.restartPython()
```

- Your agent exposed as a Python function whose keyword arguments match the keys in each record's `inputs` (here, `question`) and that returns the agent response. This function is the `predict_fn` that the evaluation harness calls for every record.
- If you want a managed evaluation dataset, CREATE TABLE permission on a Unity Catalog schema. Managed datasets are Unity Catalog tables attached to your experiment. The examples below use an in-memory list.
- A set of representative inputs, ideally with expected responses or guidelines attached as expectations. The default judge model is a Databricks-hosted LLM that requires partner-powered AI features to be enabled on the workspace. If those features are off, or no judge model is available in your workspace's Databricks Geo, pass your own model to each judge with the `model` argument.

## Step-by-step

### 1. Instrument the agent with tracing

Scorers parse traces to extract inputs, outputs, retrieved context, and tool calls, so tracing must cover the full execution path. Supported libraries can be captured through autologging, and custom logic can be wrapped with the `@mlflow.trace` decorator. Retrieval judges read the documents they assess from spans with the `RETRIEVER` span type, so mark your retrieval function explicitly. See the Databricks tracing instrumentation guide for the supported approaches.

```python
import mlflow

@mlflow.trace(span_type="RETRIEVER")
def retrieve_docs(query: str) -> list[dict]:
    return [{"page_content": doc.text} for doc in my_vector_store.search(query, k=5)]

def my_agent(question: str) -> str:
    docs = retrieve_docs(question)
    return my_llm.generate(question, context=docs)
```

Return each document with a `page_content` field (or as an `mlflow.entities.Document`) so retrieval judges can read it.

Run the agent once locally and open the trace in the MLflow UI to confirm that retrieval, tool calls, and generation all appear as spans. If a step is missing from the trace, scorers that depend on it will not produce reliable results.

### 2. Build a fixed evaluation dataset

Start with a list of records where each record holds the inputs and, where you have them, expectations such as a reference answer. Keep this dataset versioned and unchanged across releases so score differences reflect agent changes, not dataset changes.

```python
eval_data = [
    {
        "inputs": {"question": "What is our refund window for annual plans?"},
        "expectations": {"expected_response": "Annual plans can be refunded within 30 days."},
    },
    {
        "inputs": {"question": "How do I rotate an API key?"},
        "expectations": {"expected_facts": ["Keys rotate from the admin console", "Old keys stay valid for 24 hours"]},
    },
]
```

For larger teams, managed evaluation datasets are Unity Catalog tables attached to the experiment, which makes them easier to curate and share over time. The key requirement is the same either way: the release gate must always run against the same records.

### 3. Add built-in judges and guidelines

MLflow ships built-in LLM judges for common quality dimensions such as correctness, relevance, safety, and groundedness. Guidelines judges let you express house rules in natural language and check each response against them. Both types run directly with `mlflow.genai.evaluate()`.

```python
from mlflow.genai.scorers import Correctness, Guidelines, Safety

scorers = [
    Correctness(),
    Safety(),
    Guidelines(
        name="tone",
        guidelines="Responses must be professional, concise, and free of speculation.",
    ),
]
```

You can change the model that powers a judge with the `model` argument, for example `Correctness(model="databricks:/databricks-gpt-6-1-terra")`. Pick the endpoint from the current Foundation Model APIs supported-models page rather than from memory, because the available endpoints change over time and vary by workspace region.

### 4. Add deterministic code-based scorers

LLM judges are the right tool for subjective dimensions, but deterministic checks belong in code. Custom code-based scorers handle exact matching, format validation, and policy checks that should never depend on a model's judgment.

```python
from mlflow.genai.scorers import scorer

@scorer
def response_not_empty(outputs):
    return len(outputs.strip()) > 0
```

Add this scorer to the list from step 3. A typical release gate mixes both types: code-based scorers for hard requirements and judges for quality dimensions that resist exact rules.

### 5. Run the evaluation

Call `mlflow.genai.evaluate()` with the dataset, the agent function, and the scorer list. The harness runs the agent on every record, produces a trace for each run, applies every scorer, and logs the results as an evaluation run in your experiment.

```python
import mlflow

results = mlflow.genai.evaluate(
    data=eval_data,
    predict_fn=my_agent,
    scorers=scorers,
)
```

Judge-based scorers call an LLM for each record, so a larger dataset costs more per run and takes longer. Start with a dataset small enough to iterate on, then expand it once the scorer definitions stabilize.

### 6. Review the results and gate the release

Open the experiment in the MLflow UI. Each evaluation run shows per-scorer metrics across the dataset and the individual trace with feedback attached, so a failed record can be traced to the exact retrieval or generation step that caused it. Compare the release candidate's run against the previous release's run on the same dataset.

Make the gate explicit before you need it. A common pattern is to require every code-based scorer to pass and to require judge pass rates to meet a threshold you set per dimension. If the candidate regresses on any gate condition, it does not ship. Because evaluation runs are logged like any MLflow run, this check can run in a scheduled job or CI pipeline against the same experiment.

## Common pitfalls

- **Tracing gaps produce blind scorers.** If custom retrieval or tool logic is not instrumented, judges that depend on retrieved context cannot assess groundedness. Verify a full trace before trusting any score.
- **A single aggregate score hides regressions.** A stable average can mask a new failure mode that affects a small subset of records. Review per-record feedback, not only the summary metrics.
- **Judge scores drift without calibration.** LLM judges are probabilistic. When a judge disagrees with your team's judgment, use judge alignment to tune it against human labels rather than editing the prompt ad hoc.
- **Tuning to the eval set inflates scores.** If you add records specifically because the current agent fails them, the next run will look better without any real improvement. Keep a held-out set for spot checks.
- **Pre-release evaluation is not production monitoring.** Scheduled scorers over sampled production traces are a separate capability that is in Beta, and scorers that need expected answers, such as Correctness, cannot run there because production traces have no expectations. Confirm current status in the evaluation and monitoring documentation before relying on monitoring in production.

## Frequently Asked Questions

**Do I need a separate LLM to power the judges?**
No. Built-in judges use a Databricks-hosted judge model by default, which requires partner-powered AI features to be enabled on the workspace. If those features are off, or no judge model is available in your workspace's Databricks Geo, pass your own model to the judge with the `model` argument.

**Can the same scorers be reused after release?**
Scorers that do not need ground truth can run in both `mlflow.genai.evaluate()` and production monitoring, which is in Beta. That group includes Safety, Guidelines, and custom scorers registered from a Databricks notebook. Correctness runs only in evaluation, because production traces carry no expected answers to score against.

**How large should the evaluation dataset be?**
Large enough to cover the input categories your agent sees in production, including the failure cases from past releases. Quality of coverage matters more than record count, and every record adds judge cost and runtime to each evaluation run.

**What permissions do I need to run evaluations?**
You need permission to write to the MLflow experiment that stores the evaluation runs, typically CAN MANAGE or CAN EDIT. If you create a managed evaluation dataset, you also need CREATE TABLE permission on the Unity Catalog schema that holds it. Team members who only review results need read access to the same experiment.

## Conclusion

Releasing an agent without an automated quality check means every deploy is a judgment call. With MLflow 3 on Databricks, the check becomes a fixed routine: trace the agent, score a versioned dataset with judges and code-based scorers, log the run, and compare it against the previous release before anything ships. Start with a small dataset and a handful of scorers, calibrate the judges against human review, and expand the gate as the agent matures. The result is a release process where quality regressions surface in the experiment UI, not in production feedback.

Further reading: the [MLflow evaluation and monitoring documentation](https://docs.databricks.com/aws/en/mlflow3/genai/eval-monitor/) covers scorers and evaluation runs in depth, and the [automatic tracing guide](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/automatic-tracing) and [manual tracing guide](https://docs.databricks.com/aws/en/mlflow3/genai/tracing/manual-tracing) cover autologging and manual tracing. Managed MLflow on Databricks handles the experiment backend, so no separate tracking server is required.
