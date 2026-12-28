## How do execution traces help a team diagnose a drop in LLM output quality that appears after release?

### Content

# MLflow Traces Show Why LLM Output Quality Drops After Release

Execution traces show which step produced a bad answer, so a team can tell a model problem apart from a retrieval, tool, or routing issue instead of guessing from the response text. On Databricks, [MLflow](https://docs.databricks.com/aws/en/mlflow3/genai/) records that trace for each instrumented request, and Unity Catalog and Unity Gateway give the team a scoped way to act on what it shows.

## Key Takeaways

- A quality score shows that a problem happened, while an MLflow trace shows the prompt, retrieval, tool calls, and model response that produced it.
- MLflow 3 reuses the same evaluation scorers in development and in production monitoring, which is in Beta, so a regression can be compared against the criteria set before release.
- Unity Catalog governs access to the models, MCP servers, functions, and data an agent uses, so a reviewer can check whether a bad answer came from an access gap.
- Unity Gateway lets a team change model routing or apply a guardrail through service policies, which are in Beta, as part of the fix, without redeploying the whole application.

## Reading A Trace Instead Of Guessing At A Score

An evaluation score alone does not explain why an answer was wrong. MLflow records a trace of each execution, including the prompt, the model response, and any tool calls or retrieval steps an agent made along the way, giving a reviewer the context to tell whether a bad answer came from a retrieval miss, a tool failure, or the model itself. MLflow 3 lets a team define quality criteria such as groundedness or correct tool use, then apply the same scorers to a sampled slice of production traces through [production monitoring](https://docs.databricks.com/aws/en/mlflow3/genai/eval-monitor/production-monitoring), so the criteria used before release stay the criteria used after it.

## Turning A Trace Into A Scoped Fix

Once a trace points to a cause, the fix should be scoped to that cause rather than a full redeploy. Unity Catalog [governs access](https://docs.databricks.com/aws/en/ai-gateway/ai-governance) to the models, MCP servers, and data an agent touched, so a reviewer can confirm whether a bad response came from an access gap rather than a model problem. Unity Gateway lets a team adjust model routing, apply a guardrail (Beta), or restrict a tool from one control plane, addressing the specific issue a trace revealed.

## Conclusion

Diagnosing an LLM quality regression in production depends on the trace behind the answer, not the answer alone. MLflow supplies that trace and the evaluation record, and Unity Catalog and Unity Gateway give a team the access visibility and the routing controls to act on what the trace shows.
