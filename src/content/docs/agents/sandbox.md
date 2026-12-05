---
title: Databricks Sandbox
sidebar_label: Sandbox
description: "Run agents and AI-written code in an isolated, serverless Databricks Sandbox. Drive it from the Python SDK or SSH in with the Databricks CLI."
sourceOfTruth:
  docs:
    - https://docs.databricks.com/aws/en/compute/serverless/sandbox
    - https://docs.databricks.com/aws/en/compute/serverless/sandbox-usage-guide
    - https://docs.databricks.com/aws/en/dev-tools/cli/reference/sandbox-commands
    - https://docs.databricks.com/aws/en/compute/serverless/sandbox-custom-image
  note: "No agent skill covers Databricks Sandbox yet. Size, storage, quotas, region support, pricing, and custom images are owned by the canonical docs. SDK and CLI behavior was verified against databricks-sdk 0.172.0 and Databricks CLI v1.30.0 in a live workspace, including SSH into an SDK-created sandbox, the errors from stopping or starting a sandbox without persistent storage, and that such a sandbox auto-stops at its idle timeout and can't be started again. The CLI v1.28.0 and v1.29.0 requirements, the January 5, 2027 cutoff, and the December 8, 2026 storage default come from the Databricks Sandbox beta change notice and were not yet in the canonical docs on December 4, 2026."
---

# Databricks Sandbox

:::note[Beta]

Databricks Sandbox is in [Beta](https://docs.databricks.com/aws/en/release-notes/release-types). A workspace admin enables it with the **Databricks Sandbox** setting on the workspace [Previews page](https://docs.databricks.com/aws/en/admin/workspace-settings/manage-previews).

:::

**Databricks Sandbox** gives an agent an isolated, serverless Linux machine in your workspace where it can write and run code, install packages, edit files, and call tools, away from your app, your laptop, and your production systems. Each sandbox comes with Python, Node.js, and the Databricks CLI already signed in to your workspace, and runs without your machine staying on.

## What you can use a sandbox for

| Use case                          | What the sandbox does                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Run code an agent writes**      | Executes model-generated Python or shell code as a code interpreter, for example to analyze data and return a result or chart.       |
| **Give a coding agent a machine** | Clones a repository, installs dependencies, runs tests and builds, and iterates on failures, without touching your laptop.           |
| **Run long or background tasks**  | Keeps an agent harness such as Claude Code or Codex working on a multi-hour task, or runs a background worker, after you disconnect. |
| **Run untrusted code**            | Isolates code your users submit, or packages you haven't vetted, from your app and its credentials.                                  |
| **Evaluate agents**               | Gives each evaluation task its own clean environment, so one run can't affect the next.                                              |

Code in a sandbox can call your workspace through the signed-in Databricks CLI, and it has open outbound network access. Before you run code you don't trust, make sure that access is acceptable for it.

## Prerequisites

- A workspace in a [supported region](https://docs.databricks.com/aws/en/resources/feature-region-support) with the Databricks Sandbox preview enabled.
- For the SDK, Python 3.10 or above and the Databricks SDK for Python: `pip install --upgrade databricks-sdk`.
- For SSH and the `databricks sandbox` commands, the [Databricks CLI](/docs/tools/databricks-cli) v1.29.0 or above, [authenticated](/docs/tools/databricks-cli#authenticate) to your workspace. Earlier versions stop working with Databricks Sandbox on January 5, 2027.

## Run code from your agent with the SDK

The Python SDK is the recommended way to drive a sandbox from code. This example creates a sandbox, runs a command, and deletes it:

```python title="example.py"
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.sandbox import Sandbox

w = WorkspaceClient()

sandbox = w.sandbox.create_sandbox(sandbox=Sandbox(), sandbox_id="my-sandbox")
name = sandbox.name  # "sandboxes/my-sandbox"

# Wait until w.sandbox.get_sandbox(name).status.state is SANDBOX_STATE_RUNNING, then:
result = w.sandbox.execute_command_sync(
    name,
    "/bin/bash",
    args=["-c", "python3 --version && echo done > /home/sandbox-agent/status.txt"],
)
print(result.exit_code, result.stdout, result.stderr)

w.sandbox.delete_sandbox(name)
```

`execute_command_sync` runs a program directly, without a shell, so wrap shell syntax in `/bin/bash -c`. Commands run as the `sandbox-agent` user, but `$HOME` isn't set to the home directory, so write files you want to keep to the absolute path `/home/sandbox-agent`.

To pause a sandbox and resume it later with its home directory, create it with [persistent storage](#what-a-sandbox-keeps), then call `stop_sandbox(name)` and `start_sandbox(name)`. For updating the idle timeout, listing sandboxes, and the full client, see [Create and manage sandboxes with the SDK](https://docs.databricks.com/aws/en/compute/serverless/sandbox-usage-guide).

## Work in a sandbox over SSH

To run a coding agent or IDE session that keeps going without your machine, create a sandbox and SSH in with the CLI:

```bash
databricks sandbox create      # Create a sandbox; it becomes your default
databricks sandbox ssh         # Connect to your default sandbox
```

Starting December 8, 2026, `databricks sandbox create` makes a sandbox without [persistent storage](#what-a-sandbox-keeps), and its files are lost when it auto-stops after 10 idle minutes by default. For work that has to outlast your session, create the sandbox with persistent storage, or raise its idle timeout with `databricks sandbox config <sandbox-id> --idle-timeout 8h`.

The CLI creates and manages the SSH key and connects through your workspace authentication. `databricks sandbox ssh <sandbox-id>` reaches any sandbox you own, including one you created with the SDK. A sandbox created from a custom image needs Python 3 and `openssh-server` installed for SSH.

Inside the sandbox, the Databricks CLI is already authenticated to your workspace. On your first connection, Databricks configures common coding agents, such as Claude Code and Codex, to call models through [Unity Gateway](/docs/unity-gateway/overview) when your workspace has it set up. Add Git credentials yourself if you clone private repositories.

To use native SSH tools, such as `ssh`, `scp`, `sftp`, `rsync`, or VS Code Remote SSH, run a one-time setup for each sandbox on your machine, then connect with the alias:

```bash
databricks sandbox ssh-setup <sandbox-id> --name my-sandbox --profile <profile>
ssh my-sandbox
```

The generated SSH configuration runs the Databricks CLI on every connection, so the CLI and that profile's credentials must stay available on the machine.

To manage sandboxes, use `databricks sandbox list`, `stop`, `start`, and `delete`. `stop` and `start` work only on sandboxes with persistent storage. To change when one auto-stops, run `databricks sandbox config <sandbox-id> --idle-timeout 1h`. For every command, see the [CLI reference](https://docs.databricks.com/aws/en/dev-tools/cli/reference/sandbox-commands).

If you set up SSH with an earlier CLI version, upgrade the CLI and connect with `databricks sandbox ssh` or `ssh-setup`. CLI v1.29.0 retires `databricks sandbox register` and `databricks sandbox ssh-key`, and on January 5, 2027, Databricks rejects direct connections to the gateway SSH endpoint. Remove the `Host sandbox-gw` entry that `register` may have added to `~/.ssh/config`.

## What a sandbox keeps

- **Home directory:** in a sandbox with persistent storage, `/home/sandbox-agent` survives stops and starts until you delete the sandbox. Keep installed packages, repositories, and configuration here, because the environment outside it resets. A sandbox without persistent storage can't be stopped or started again, so once it auto-stops, its files are lost.
- **Everything else:** files outside the home directory, including `/tmp`, are deleted when the sandbox stops. To start every sandbox with the same packages, [create it with the SDK from a custom image](https://docs.databricks.com/aws/en/compute/serverless/sandbox-custom-image) stored in Databricks Artifact Registry.
- **Network:** outbound access is open and not configurable, and inbound access is closed.
- **Compute:** each sandbox has 4 vCPUs and 8 GB of RAM. The size isn't configurable.

Starting December 8, 2026, new sandboxes are created without persistent storage unless you request it. Sandboxes that already exist keep their storage, and workspaces that already use sandboxes keep persistent storage as the default for new sandboxes until the transition period ends. To check a sandbox, read `spec.storage.persistence_enabled` from `databricks sandbox status <sandbox-id> --json`.

To request persistent storage, set `spec.storage.persistence_enabled` to `true` when you create the sandbox. You can't change it afterwards. `databricks sandbox create` has no option for it, so create the sandbox with the SDK and connect with `databricks sandbox ssh <sandbox-id>` if you need SSH:

```python title="persistent.py"
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.sandbox import Sandbox, SandboxSpec, StorageSpec

w = WorkspaceClient()

w.sandbox.create_sandbox(
    sandbox=Sandbox(spec=SandboxSpec(storage=StorageSpec(persistence_enabled=True))),
    sandbox_id="my-persistent-sandbox",
)
```

A stopped sandbox still stores its home directory, so delete sandboxes you no longer need. See the Databricks docs for sandbox [storage limits](https://docs.databricks.com/aws/en/compute/serverless/sandbox#storage), [quotas](https://docs.databricks.com/aws/en/compute/serverless/sandbox#limitations), and [pricing](https://docs.databricks.com/aws/en/compute/serverless/sandbox#usage-costs).

## Where to next

- [Omnigent](/docs/omnigent/overview), which runs coding agents on Databricks Sandbox for you.
- [Agent Bricks CLI](/docs/agents/cli) to build and deploy an agent.
- [Unity Gateway](/docs/unity-gateway/overview) to govern the model calls that agents in a sandbox make.
