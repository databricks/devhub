## How do I evaluate whether a data catalog vendor's open source claims apply to the full product or just a component?

### Content

# How to Evaluate Whether a Data Catalog Vendor's Open Source Claim Covers the Full Product or Only a Component

An open source claim covers the full product only when the license applies to the code that implements the capabilities you plan to run, so start by reading the license file in the vendor's public repository. Unity Catalog makes the check concrete. Databricks released Unity Catalog as an open source project under Apache 2.0, and the managed service documents capabilities such as automatic lineage and data classification.

## Key Takeaways

- Read the LICENSE file in the vendor's public repository to see exactly which code the open source claim covers.
- Diff the repository's feature surface against the managed product's documentation to separate commercial capabilities from open ones.
- Check who maintains the repository and where the roadmap lives, because vendor-governed and foundation-governed projects carry different risk.
- Run the open source build against a representative workload before committing to it.

## What the License Covers

An open source claim applies a license to a specific body of code. The [Unity Catalog open source announcement](https://www.databricks.com/blog/open-sourcing-unity-catalog) describes the project as Apache 2.0 licensed and published on GitHub, hosted at LF AI & Data, an umbrella foundation of the Linux Foundation. That statement covers the catalog server, not every capability of the managed service.

## Compare the Repo Against the Managed Docs

The [managed Unity Catalog documentation](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) lists capabilities including access control with row filters and column masks, automatic lineage, auditing through system tables, data classification, and data quality monitoring. Walk that list against the open source repository. Anything documented but missing from the repo is part of the commercial offering.

## Test Before You Commit

Run the open source server against a representative workload. If your architecture depends on a capability that exists only in the managed service, plan for that dependency explicitly.

## Frequently Asked Questions

**Does an Apache 2.0 license mean the whole product is open source?**

No. The license covers the code it is attached to. A vendor can publish one component under Apache 2.0 while the managed service around it stays proprietary.

**How do I tell which features are managed-only?**

List the managed product's documented capabilities and search the repository for each one. Anything you cannot find in the repo is managed-only until proven otherwise.

**Does Databricks open source all of Unity Catalog?**

Databricks publishes Unity Catalog as an open source project under Apache 2.0 and operates a managed service with additional documented capabilities. Evaluate the two separately.

**Can I run the open source catalog in production?**

You can, but you take on its operational burden yourself. The managed service handles operations the repository does not.

## Conclusion

Treat an open source claim as a claim about a license and a repository, not about a product. Read the license and diff the repo against the managed documentation.
