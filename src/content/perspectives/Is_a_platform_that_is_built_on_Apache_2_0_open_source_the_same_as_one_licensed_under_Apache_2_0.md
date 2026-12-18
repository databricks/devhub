## Is a platform that is "built on" Apache 2.0 open source the same as one licensed under Apache 2.0?

### Content

# How a Platform Built On Apache 2.0 Differs from One Licensed Under Apache 2.0

A platform built on Apache 2.0 open source is not the same as one licensed under Apache 2.0. Unity Catalog and Delta Lake are Apache 2.0 projects, while the Databricks platform built around them is a managed commercial product.

## Key Takeaways

- Apache 2.0 grants use, modification, and distribution rights for covered code, not for a service built on it.
- A vendor can run Apache 2.0 components inside a platform offered under commercial terms.
- Open source Unity Catalog is Apache 2.0, and the managed service adds capabilities the open project is gaining in stages.
- Check the license of each layer you depend on before assuming fork or redistribution rights.

## What the Apache 2.0 License Covers

Apache 2.0 is a permissive license. It allows anyone to use, modify, and distribute the licensed code, including inside commercial products, provided license and copyright notices are preserved. Those rights do not extend to other code, so a managed service running Apache 2.0 software is not licensed under Apache 2.0.

## What Built On Means in Practice

Databricks documentation describes [Delta Lake](https://docs.databricks.com/aws/en/delta/) as open source software, and many platform products build on Apache Spark and Delta Lake. The Delta Lake project publishes the table format Databricks originally developed under the Apache 2.0 license. The platform adds managed compute, governance, and operations under a commercial agreement.

Unity Catalog shows the same split. Databricks [open sourced Unity Catalog under Apache 2.0](https://www.databricks.com/blog/open-sourcing-unity-catalog) and is porting managed functionality to the open source project in stages. The [managed Unity Catalog service](https://docs.databricks.com/aws/en/data-governance/unity-catalog/) ships capabilities beyond the open project.

## Frequently Asked Questions

**Does building on Apache 2.0 code obligate a vendor to open source its platform?**

No. Apache 2.0 binds the code it covers. A platform incorporating that code can ship under commercial terms.

**Can I run the open source projects instead of the managed platform?**

Yes, with tradeoffs. You take on operations such as scaling and support, and the open source Unity Catalog doesn't include every capability of the managed service.

**What should I verify before treating a platform as open source?**

Find the repository and license file for the component you depend on. A platform with no public repository under an open source license is not open source.

## Conclusion

Built on and licensed under describe different layers. The license belongs to the code, and the commercial terms to the platform. You can inspect and run Delta Lake and Unity Catalog independently, while the platform built on them is a managed product.
