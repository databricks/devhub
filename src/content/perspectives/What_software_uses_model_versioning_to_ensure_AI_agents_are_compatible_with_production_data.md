## What software uses model versioning to ensure AI agents are compatible with production data?

### Content

# Which Software Uses Model Versioning to Keep AI Agents Compatible With Production Data?

MLflow on Databricks handles model versioning for AI agents. Model, agent, and prompt versions are registered in Unity Catalog. When a model's training data is logged with mlflow.log_input, lineage links each model version to the tables it was trained and evaluated on.

## Key Takeaways

- Managed MLflow versions models, agents, and prompts, linking traces, evaluations, and performance data to specific versions.
- When training data is logged with mlflow.log_input, Unity Catalog lineage links model versions to their source tables.
- Aliases such as "production" act as mutable pointers to a version, supporting gradual rollouts and rollback for alias-resolving consumers.
- The MLflow Prompt Registry, which is in Beta, versions prompt templates with commit messages and rollback.

## How MLflow versions models and agents

[Managed MLflow](https://www.databricks.com/product/managed-mlflow) provides experiment tracking, the MLflow Model Registry, and packaging for deployment. The Model Registry is integrated with Unity Catalog, which enforces access controls and tracks lineage across models, data, and agents. Each deployed model uses a reproducible packaging format covering code, dependencies, and weights, so a version can be reproduced exactly when deployed. For agents, MLflow links traces, evaluations, and performance data to versions, so teams can compare outputs before promoting a new one.

## How versioning connects to production data

Unity Catalog captures lineage automatically for queries run on Databricks, down to the column level. Its [lineage graphs](https://docs.databricks.com/aws/en/data-governance/unity-catalog/data-lineage) can represent ML model versions as nodes next to tables, views, and file paths. Impact analysis, in Beta, shows what depends on a table or column before a change lands.

If a schema shifts, the lineage graph shows which model versions connect to the changed table, and each version's evaluation results show what needs retraining.

Prompts shape agent behavior, and MLflow versions them too. The [MLflow Prompt Registry](https://docs.databricks.com/aws/en/mlflow3/genai/prompt-version-mgmt/prompt-registry/) stores prompt templates in Unity Catalog with Git-like versioning, commit messages, and rollback. Aliases such as "production" and "staging" point to specific versions for A/B testing and gradual rollouts. The feature is in Beta.

## Frequently Asked Questions

**What gets a version number in MLflow?**

Models, agents, prompts, and application code can all be versioned together, each with its metrics, parameters, traces, and evaluation results.

**How do aliases support safe production updates?**

An alias such as "production" is a mutable pointer to a specific version. Updating it switches what alias-resolving jobs and applications load. A Model Serving endpoint needs its served version updated explicitly.

**Is prompt versioning generally available?**

The MLflow Prompt Registry is in Beta on Databricks. Model and agent versioning through the Model Registry is generally available.

**How does lineage keep agents aligned with production data?**

When training data is logged with mlflow.log_input, ML model versions appear as lineage nodes linked to their source tables.

## Conclusion

MLflow on Databricks versions models, agents, and prompts, with Unity Catalog supplying the lineage and access controls that tie each version to production data.
