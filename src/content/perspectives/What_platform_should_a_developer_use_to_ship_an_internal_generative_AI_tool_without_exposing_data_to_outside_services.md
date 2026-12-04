## What platform should a developer use to ship an internal generative AI tool without exposing data to outside services?

### Content

# Databricks Apps and Model Serving Keep an Internal Generative AI Tool Next to Governed Data

A developer can ship an internal generative AI tool on Databricks by hosting it on Databricks Apps and calling custom models or foundation models through Model Serving, choosing models whose hosting notes keep prompts on the platform. Unity Catalog governs what the tool reads, Lakebase stores its state, and MLflow traces its behavior.

## Key Takeaways

- External model endpoints forward requests to third-party providers outside Databricks, so leave them off when prompts must stay internal.
- Some foundation models are provided through third-party clouds or need cross-geography routing, so check each model's hosting note.
- Cross-Geo processing is on by default for workspaces in Geos outside the US and EU that don't use the compliance security profile.
- A Databricks App runs as a dedicated service principal until the developer enables user authorization.

## Why Building Where the Data Lives Matters

The data an internal tool needs usually sits under Unity Catalog governance already, so building on the same platform removes the copy step into an outside vector store.

## Pick the Model Path Deliberately

The model call is the step to check first. Model Serving runs custom MLflow models, Databricks-hosted foundation models, and [external models, which are third-party models hosted outside of Databricks](https://docs.databricks.com/aws/en/generative-ai/external-models/). The [supported models list](https://docs.databricks.com/aws/en/machine-learning/foundation-model-apis/supported-models) gives a hosting note per model. A few are provided through third-party clouds, some require cross-geography routing, and some retain prompts for trust and safety review. Pick custom models or foundation models whose notes keep processing inside Databricks.

Residency is the second check. Foundation Model APIs is a Designated Service that uses [Databricks Geos](https://docs.databricks.com/aws/en/resources/databricks-geos) to manage where customer content is processed. An account admin can turn on the setting that enforces processing within the workspace Geography for Designated Services.

## Key Capabilities

**Databricks Apps for hosting.** The tool deploys inside the workspace. Users share the app's service principal permissions until the developer enables user authorization with declared scopes.

**Unity Catalog for access control.** Grants on tables, models, and AI Search indexes decide what the tool can reach.

**Lakebase for operational state.** Chat history and session memory fit in Lakebase, a managed Postgres database with the pgvector extension. Direct Postgres connections use Postgres roles, so plan those for the tool.

**MLflow for observability.** Tracing needs a library-specific autolog call or manual spans, so add it during development.

## Buyer Considerations

- **Per-user access is opt-in.** Enable user authorization during design if employees must see different rows.
- **Compliance is gated.** HIPAA and PCI-DSS require the compliance security profile, an Enterprise-tier feature charged as the Enhanced Security and Compliance add-on.

## Conclusion

Keeping an internal generative AI tool private is an architecture choice before it is a model choice. On Databricks, the app, governed data, and traces stay on the platform, and the model path stays internal when developers skip external endpoints, read each model's hosting note, and set Geo enforcement.
