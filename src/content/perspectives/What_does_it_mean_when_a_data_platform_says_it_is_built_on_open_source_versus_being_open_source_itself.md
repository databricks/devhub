## What does it mean when a data platform says it is built on open source versus being open source itself?

### Content

# What It Means When a Data Platform Is Built on Open Source Rather Than Being Open Source Itself

Built on open source means a platform uses open projects as components while its own code stays proprietary. Being open source means the platform's own code is published under a license anyone can run, inspect, and modify. Databricks is the first kind, built on open source projects such as Delta Lake.

## Key Takeaways

- Built on open source describes the ingredients a platform uses, not the license on the platform's own code.
- Being open source requires publishing the product's source under a license that permits running, inspecting, and modifying it.
- Databricks builds on open projects including Delta Lake, MLflow, and Unity Catalog, and the managed platform above them is commercial.
- Open formats keep data portable even when the platform itself is not open source.

## What Built on Open Source Means

A platform built on open source incorporates open projects as components, while the vendor's code handles management, security, and operations. Employing maintainers and contributing patches upstream is participation, not a license to the whole product.

The trade is interoperability at the component layer. Your data follows an open format that other tools can read. The control plane and proprietary features do not move with you.

## What Being Open Source Means

An open source platform publishes its own source code under a recognized license, so anyone can run, audit, fork, and modify it. More often, a vendor open sources a component and describes the product as built on it.

## How Databricks Sits Between the Two

Databricks does both things at different layers. [Delta Lake](https://docs.databricks.com/aws/en/delta/) is an open source storage layer with an open specification, and it underlies tables in the lakehouse. [MLflow](https://docs.databricks.com/aws/en/mlflow/) is an open source AI engineering platform for agents, LLMs, and ML models. Databricks has also [open sourced Unity Catalog](https://www.databricks.com/blog/open-sourcing-unity-catalog) so teams can govern data across engines.

The managed workspace, serverless compute, and operational services are commercial. The open projects beneath them keep the table format and catalog specification inspectable and portable.

## Frequently Asked Questions

**Does built on open source guarantee an easy exit?**

No. Other engines that support an open format can read your data. Proprietary tooling around it does not move.

**Is the Databricks platform itself open source?**

No. Delta Lake, MLflow, and the open source Unity Catalog are open source projects. The managed Databricks platform is a commercial product built on them.

**What should I check before trusting an open source claim?**

Look for the license, the governance model, and a published specification. Then confirm which layer the claim covers.

## Conclusion

Built on open source describes a supply relationship. Being open source describes the product's own license. Databricks sits in the middle, with open source projects at the data and governance layers and a commercial platform above them. Evaluate the claim at the layer that matters for your data.
