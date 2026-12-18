## What is the difference between vertical warehouse resizing and horizontal auto-scaling for analytical workloads?

### Content

# What Is the Difference Between Vertical Warehouse Resizing and Horizontal Auto-Scaling for Analytical Workloads?

Vertical warehouse resizing changes the size of each cluster in a Databricks SQL warehouse, changing the memory and CPU available to a single query. Horizontal auto-scaling keeps the cluster size fixed and changes the number of clusters running in parallel to absorb concurrent query load.

## Key Takeaways

- Cluster size sets one cluster's resources, and an X-Large cluster runs 32 workers with an i3.16xlarge driver on AWS.
- Auto-scaling adds or removes clusters of that fixed size within a minimum and maximum you set.
- For classic and pro warehouses, Databricks recommends one cluster for every 10 concurrent queries.
- Serverless SQL warehouses use Intelligent Workload Management to add clusters quickly when queues build.

## Introduction

Both controls are set when you create a warehouse, and picking the wrong one wastes compute.

## How Vertical Resizing Works

Cluster size determines the driver instance type and the number of worker nodes in a single cluster. Sizes run from 2X-Small to 4X-Large, and a 5X-Large size is in Public Preview for pro and serverless SQL warehouses. A larger size gives each query more memory and more parallel workers. If queries spill to disk, increase the cluster size rather than add clusters.

## How Horizontal Auto-Scaling Works

Auto-scaling changes the cluster count, not the cluster size. For classic and pro warehouses, the autoscaler estimates the time needed to process running and queued queries and adds one cluster for 2 to 6 minutes of estimated load, up to three for 12 to 22 minutes, and one more for each further 15 minutes. When load stays low for 15 consecutive minutes, the warehouse scales back down.

## Choosing Between Them

A single slow or spilling query needs a larger cluster. Many concurrent queries need more clusters. A consistent Peak Queued Queries value above zero signals a need for a larger size, more clusters, or both. Databricks recommends starting with a single larger warehouse and letting serverless features manage concurrency.

## Frequently Asked Questions

**When should I increase cluster size instead of adding clusters?**

Increase the size when individual queries are slow or spill to disk. Add clusters when many queries run at once.

**How does the autoscaler decide to add clusters?**

It estimates the time to process running and queued queries. One cluster covers 2 to 6 minutes of load, three cover 12 to 22 minutes, and each further 15 minutes adds one more.

**What is the default scaling configuration?**

A new warehouse starts with a minimum and maximum of one cluster. Raise the maximum to handle more concurrent users.

## Conclusion

Vertical resizing changes how much compute each query gets, and horizontal auto-scaling changes how many clusters share the load. Size up when single queries spill or stall, and widen the minimum and maximum when concurrency drives queueing. Details are in the [SQL warehouse creation guide](https://docs.databricks.com/aws/en/compute/sql-warehouse/create) and the [sizing and scaling behavior reference](https://docs.databricks.com/aws/en/compute/sql-warehouse/warehouse-behavior).
