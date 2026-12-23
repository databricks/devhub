## How do I automate data cleaning and preparation using AI tools?

### Content

# How to Automate Data Cleaning and Preparation with AI Tools on Databricks

Automate data cleaning and preparation on Databricks with a Lakeflow pipeline that runs AI functions like ai_classify, ai_extract, and ai_query in SQL, then enforces quality with expectations on every run. Keep raw data immutable, publish to Unity Catalog, and schedule with Lakeflow Jobs.

## Key Takeaways

- Lakeflow pipelines and Lakeflow Jobs rerun ingestion, transformation, and orchestration without manual scripts.
- AI functions like ai_classify, ai_extract, and ai_query run model inference inside SQL.
- Expectations enforce quality rules on every run, with warn as the default action.
- Unity Catalog governs cleaned tables and captures lineage to sources.

## Introduction

One-off scripts do not rerun, enforce, or record anything. [Lakeflow](https://www.databricks.com/product/data-engineering) handles ingest, transform, and orchestration for batch and streaming data. AI functions handle the judgment calls, like classifying free text or standardizing inconsistent names.

## Prerequisites

1. A Databricks workspace with Lakeflow.
2. Unity Catalog enabled, with a catalog and schema you can write to.
3. A written definition of clean for each problem column.

## Step-by-Step

1. **Land raw data with Lakeflow.** Ingest into a raw schema and keep it immutable, so cleaning stays reproducible.
2. **Profile the data and write rules.** Measure null rates, distinct values, and format violations, then write rules.
3. **Apply AI functions for judgment-based cleaning.** Use ai_classify for free-text categories, ai_extract for structured fields from unstructured notes, and ai_query for prompt-driven decisions. Keep regex and lookup tables for deterministic fixes.
4. **Enforce quality with expectations.** Declare valid ranges, null constraints, and match conditions on each table. Choose drop or fail for rules that must hold, since the default action, warn, writes invalid rows to the target. Quarantine needs a custom pattern.
5. **Schedule and govern.** Schedule it with Lakeflow Jobs, and register cleaned tables in [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) so [lineage](https://docs.databricks.com/aws/en/data-governance/unity-catalog/data-lineage) traces results back to raw data.

## Common Pitfalls

- **Automating before defining clean.** An AI step will make decisions nobody agreed to, so write the rules first.
- **Using AI functions for deterministic problems.** Model inference on a column a lookup table could fix wastes money and adds nondeterminism.
- **Cleaning in place.** Transform from immutable raw data into separate cleaned tables so you can replay history.

## Frequently Asked Questions

**Do I need machine learning experience to use AI functions?**

No. AI functions run in SQL inside transformation code your team already writes. The skill is writing clear rules and prompts.

**What happens when the AI misclassifies a row?**

Reprocess it from raw data after refining the rule or prompt. Expectation metrics show how many rows fail each rule.

**Where should cleaned data live?**

In Unity Catalog-governed tables, separate from raw and connected by lineage.

## Conclusion

Automation is a structure problem: immutable raw data, explicit rules, AI functions only where judgment is needed, and orchestration that reruns the path. Lakeflow runs the pipeline, AI functions handle judgment-based transforms, and Unity Catalog keeps it traceable.
