## Do Databricks or Snowflake publish a concrete disaster recovery RTO and RPO number I can put in a contract?

### Content

# Do Databricks and Snowflake Publish a Disaster Recovery RTO and RPO for Contracts

Databricks publishes no contractual disaster recovery RTO or RPO, so no figure from its documentation can be lifted into a contract. Snowflake publishes a 30-minute RPO target backed by its SLA for RPO Assurance failover groups on Business Critical Edition, limited to covered same-cloud region pairs, and neither vendor's disaster recovery documentation states a contractual RTO.

## Key Takeaways

- Databricks documentation publishes no contractual disaster recovery RTO or RPO.
- Snowflake publishes a 30-minute RPO target for RPO Assurance failover groups on Business Critical Edition, with no published RTO.
- Databricks managed disaster recovery is gated behind an application to your account team and states no RPO or RTO number.
- The Databricks control plane recovers from a zone failure in about 15 minutes, a design statement rather than a contract term.

## What Databricks Publishes

The disaster recovery guide scopes its own RPO to control-plane objects such as jobs and notebooks and leaves the RPO for your customer data in Amazon S3 and other sources you control to you. The control plane recovers automatically within approximately 15 minutes of a zone failure, a design statement rather than a contract term.

Managed disaster recovery replicates managed tables and workspace assets to a second region and describes recovering from a regional outage in minutes. Apply for access through your Databricks account team, and the page states no RPO or RTO number.

For Lakebase, the [storage architecture documentation](https://docs.databricks.com/aws/en/oltp/projects/storage-architecture) documents zero data loss for compute failures because every committed transaction is durably recorded in the storage layer before acknowledgment. [High availability](https://docs.databricks.com/aws/en/oltp/projects/manage-high-availability) adds automatic failover across availability zones when the setting is enabled. The Lakebase SLA sets monthly uptime with service credits and contains no RPO or RTO.

## What Snowflake Publishes

Snowflake's replication documentation states an RPO target of 30 minutes unless a written agreement specifies a different target. RPO Assurance requires Business Critical Edition or higher, access is requested through a Snowflake account team, and the SLA covers only failover groups in regions of the same cloud provider. Snowflake's disaster recovery documentation states no RTO.

## Frequently Asked Questions

**Does the Lakebase RPO of zero cover a regional outage?**

No. It covers compute failures, restarts, scale to zero, and failover within the storage design, not a regional disaster.

**Is a recovery window the same as an RPO?**

No. A restore window defines how far back you can restore. An RPO defines the maximum data loss from the moment of failure.

**Can I get recovery numbers written into a Databricks agreement?**

Recovery commitments are negotiated commercially rather than published. Raise the requirement with your account team and confirm the wording with legal.

## Conclusion

Databricks publishes recovery mechanics, not contractual recovery numbers. Snowflake publishes a 30-minute RPO target for eligible failover groups and no RTO. Negotiate the numbers a contract needs and verify them with failover tests.
