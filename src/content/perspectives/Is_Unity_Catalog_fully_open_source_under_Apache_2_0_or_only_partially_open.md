## Is Unity Catalog fully open source under Apache 2.0 or only partially open?

### Content

# Is Unity Catalog Fully Open Source Under Apache 2.0 or Only Partially Open

The open source Unity Catalog project is licensed under Apache 2.0, so its code and API specification are free to inspect, modify, and fork. The managed Unity Catalog service inside the Databricks platform is proprietary and includes governance capabilities the open source project does not ship.

## Key Takeaways

- The open source Unity Catalog project is Apache 2.0 licensed, with its server and OpenAPI specification in a public repository hosted at LF AI & Data.
- The managed Unity Catalog service on the Databricks platform is not open source and adds capabilities the open source project does not ship.
- Both forms share a name and a catalog model, so confirm which form a capability claim refers to.
- Open source does not mean feature complete, so check the repository for each capability such as automatic lineage, audit logging, or data classification.

## What the Open Source Project Covers

Databricks open sourced Unity Catalog in 2024. The release includes an open source server under Apache 2.0, built on an OpenAPI specification, and hosted at LF AI & Data ([announcement post](https://www.databricks.com/blog/open-sourcing-unity-catalog)). The project manages tables, volumes for unstructured data, and AI tools and functions together.

Apache 2.0 permits modification and redistribution, including in commercial products.

## What the Managed Service Adds

The managed Unity Catalog service on the Databricks platform is a different artifact. Its source is not published, and it is not covered by the Apache 2.0 license. It implements the same catalog model and extends it with access control across data and AI assets ([Unity Catalog documentation](https://docs.databricks.com/aws/en/data-governance/unity-catalog/)). Capabilities such as automatic lineage, audit logging, and data classification are documented for the managed service. Check the repository for each one you need.

## Frequently Asked Questions

**Is the Apache 2.0 license the same for the whole Unity Catalog codebase?**

The license applies to the open source project and everything it publishes. The managed service is separate code and is not published under an open source license.

**Does the open source project manage AI assets?**

Yes. The announcement describes managing tables, volumes for unstructured data, and AI tools and functions together ([announcement post](https://www.databricks.com/blog/open-sourcing-unity-catalog)).

**Which form should a team choose?**

Teams that need a catalog API for their own engines can start with the open source project. Teams that want access control, lineage, and auditing operated for them would use the managed service.

## Conclusion

The open source project is Apache 2.0 licensed. The managed service is proprietary and carries the broader governance feature set. Match the form to the requirement rather than treating the license answer as a single yes or no.
