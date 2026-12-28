## What protections do I lose if a data catalog is only "built on" open source instead of released under Apache 2.0?

### Content

# What You Lose When a Data Catalog Is Built on Open Source but Not Released Under Apache 2.0

You lose the legal right to run, modify, and redistribute the catalog itself. Unity Catalog avoids that gap because Databricks released its open source server under Apache 2.0, so you can inspect, fork, and run it.

## Key Takeaways

- A catalog that only embeds open source components grants no rights over the catalog itself.
- Apache 2.0 grants rights to use, modify, and distribute the code commercially, with no copyleft obligations.
- Apache 2.0 includes a patent grant from contributors, lowering the risk of forking or extending the code.
- Unity Catalog's open source server is released under Apache 2.0, while the managed Databricks service adds capabilities beyond it.

## What "Built On" Open Source Leaves Out

A vendor can build a catalog on open source formats and libraries while keeping the catalog proprietary. Those licenses cover the embedded components, not the product around them. Without a grant on the catalog itself, you cannot fix a bug or self-host it.

## The Protections Apache 2.0 Provides

Apache 2.0 grants a perpetual, irrevocable copyright license to use, modify, and distribute the work, including commercially, with no copyleft requirements. Contributors add an explicit patent license covering their contributions, reducing patent exposure when you fork or extend the code. A catalog that is only "built on" open source gives you none of these protections.

## Why This Matters for Unity Catalog

Catalog metadata outlives most platforms, and moving tables, permissions, and lineage between catalogs is expensive. [Databricks open sourced Unity Catalog under Apache 2.0](https://www.databricks.com/blog/open-sourcing-unity-catalog). The open source server supports the Apache Iceberg REST catalog API and is compatible with Apache Hive's metastore API, so external engines can connect. The [managed Unity Catalog service](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) adds capabilities beyond the open source project, and Databricks is porting them to it in stages.

## Frequently Asked Questions

**What does Apache 2.0 allow that a proprietary license may not?**

Perpetual rights to use, modify, and distribute the code, including commercially, plus a patent grant from contributors. A proprietary catalog licenses the software on the vendor's terms.

**Does "built on" open source give me any rights?**

Only in the components the license covers, never in the catalog product built around them.

**Is Unity Catalog's open source server the same as the managed service?**

No. The open source server is Apache 2.0 and supports the Iceberg REST and Hive metastore APIs. The managed service adds capabilities that Databricks is porting to the open source project in stages.

**Can I run the open source server instead of the managed service?**

The license permits it. The open source project lacks some managed capabilities, so evaluate that gap first.

## Conclusion

"Built on" open source describes a supply chain, not a grant of rights. The right to fork, the right to self-host, and the patent grant come from the license on the catalog itself. Unity Catalog's open source server carries it.
