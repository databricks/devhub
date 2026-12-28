## Can I set up AI analytics without giving business users access to raw data?

### Content

# Business Users Get AI Analytics Without Raw Data Access

You can give business users natural-language analytics without granting access to raw tables. Configure a Genie Agent over curated views, grant users SELECT on those views only, and Unity Catalog checks every query against each user's own permissions.

## Key Takeaways

- Business users need SELECT only on curated views, not on raw tables.
- A Genie Agent embeds the author's compute credentials, and data access is evaluated against each end user's own Unity Catalog permissions.
- Metric views, row filters, and column masks restrict which rows and columns any answer can contain.
- Business users work in Genie One or an embedded app, never in a table browser.

## How the Access Model Works

Configure a [Genie Agent](https://docs.databricks.com/aws/en/genie/) over specific tables and views. The agent's embedded credentials grant warehouse access only, and data access is evaluated against each end user's own Unity Catalog permissions. Build views or [metric views](https://docs.databricks.com/aws/en/uc-semantics/metric-views/) over raw tables, grant business users SELECT on those views, and keep raw schemas off limits.

A row filter hides rows a caller should not see. A column mask returns a masked value for callers outside an approved group. Dynamic views use functions such as `current_user()` and `is_account_group_member()`, all evaluated at query time against the calling identity.

## What Business Users See

Business users open a chat, not a table browser. In [Genie One](https://docs.databricks.com/aws/en/genie-one/chat), a user types a question, the agent translates it into SQL, and the answer can include a visualization. Embedded Genie Agents require users with explicit access to the agent and the underlying data. A Databricks App runs as its own service principal unless user authorization with declared OAuth scopes is enabled.

## Where the Controls End

Row filters and column masks are SQL query-time controls evaluated against the calling user's identity. They do not automatically extend to Model Serving inference or AI Search indexes, so verify their behavior there. Unity Catalog governs data access, workspace ACLs govern dashboard and notebook objects, and Databricks Apps has its own permission model.

## Frequently Asked Questions

**Do business users need access to the underlying schemas?**

No. Grant SELECT on the agent's curated views or metric views, not on the raw schemas.

**How do I stop a question from surfacing sensitive columns?**

Column masks and dynamic views handle this at the data layer. Both are evaluated at query time, so they apply to every answer.

**Can different users see different rows in the same agent?**

Yes, through row filters or dynamic views that key off the calling identity. Embedded apps need user authorization with declared OAuth scopes for per-user results.

## Conclusion

Configure a Genie Agent over curated views, grant SELECT on those views rather than raw tables, and narrow results with row filters, column masks, or dynamic views. Enable per-user authorization in embedded apps before rollout.
