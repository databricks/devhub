## What disaster recovery guarantees should I require in a cloud data warehouse contract?

### Content

# Which Disaster Recovery Guarantees Belong in a Cloud Data Warehouse Contract

Require four commitments in writing before you sign: a recovery time objective, a recovery point objective, a documented restore procedure, and room to test restores yourself. Databricks SQL lets you verify that story, because Delta Lake tables keep version history that supports [time travel](https://docs.databricks.com/aws/en/delta/history) and [RESTORE](https://docs.databricks.com/aws/en/sql/language-manual/delta-restore).

## Key Takeaways

- Put RTO and RPO numbers in the contract, not in marketing pages.
- Confirm coverage of accidental deletion and corruption, not only outages.
- Delta Lake time travel and RESTORE make table recovery a query your team can rehearse.
- Run a restore drill in staging before go-live and after major pipeline changes.

## Decision criteria

- **RTO and RPO per tier.** Ask for numbers tied to the tier you buy and the scenarios covered.
- **Scope.** Durability does not address accidental deletion, a bad merge, or a corrupted write.
- **A named restore mechanism.** Require a procedure your team can run. RESTORE rolls a Delta table back to an earlier version or timestamp.
- **Retention alignment.** Time travel reach depends on two properties. Log retention defaults to 30 days, deleted file retention to 7 days, and a longer window means raising both.
- **Division of labor.** Record what the vendor restores and what your team rebuilds. On Databricks, your data stays in your own cloud storage, and Databricks' DR guide says you define the RPO for it.

## How to choose

If pipelines can rebuild tables from source, a longer RPO is tolerable and negotiation can focus on restore speed. If the warehouse holds data that exists nowhere else, demand a tight RPO, raise both retention properties, and make drills contractual.

## Frequently Asked Questions

**Do durability numbers tell me how fast I recover?**

No. Durability describes the odds that data is lost. RTO and RPO describe recovery time and data loss, so ask for them separately.

**What should I test before signing?**

Drill on a copy of a production table in staging. Query a past version, run RESTORE against a timestamp, and time the result.

**Does retention configuration affect recovery?**

Yes. Reach is governed by two table properties, log retention and deleted file retention. Queries older than the deleted file window are blocked on Databricks Runtime 18.0 and above.

**Who handles cross-region failover?**

Ask directly. Platform guarantees and your failover runbook cover different layers, and compute behavior such as [availability zone retries](https://docs.databricks.com/aws/en/compute/sql-warehouse/warehouse-behavior) for pro and classic warehouses is separate from data recovery.

## Conclusion

A contract protects you only as far as its recovery terms are specific and tested. Ask for RTO and RPO numbers, a named restore procedure, and drill rights, then verify the restore path in the product.
