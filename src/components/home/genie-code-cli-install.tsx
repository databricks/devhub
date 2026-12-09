"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";
import { Check, SquareTerminal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs } from "@/components/content/tabs";
import { Icons } from "@/components/icons";

const GENIE_CODE_CLI_DOCS_URL =
  "https://docs.databricks.com/aws/en/genie-code/genie-code-cli";

// Same commands as GENIE_CODE_CLI_DOCS_URL
const GENIE_CODE_CLI_INSTALL_COMMANDS = {
  "mac-linux":
    "curl -fsSL https://github.com/databricks/genie-code-cli/releases/latest/download/install.sh | bash",
  windows:
    'powershell -ExecutionPolicy Bypass -c "irm https://github.com/databricks/genie-code-cli/releases/latest/download/install.ps1 | iex"',
} as const;

type InstallSource = "hero" | "cta";
type InstallOs = keyof typeof GENIE_CODE_CLI_INSTALL_COMMANDS;

function InstallCommand({
  os,
  source,
}: {
  os: InstallOs;
  source: InstallSource;
}) {
  const command = GENIE_CODE_CLI_INSTALL_COMMANDS[os];
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(command);
    setCopied(true);
    track("copy_genie_code_cli_install", { source, os });
  }

  return (
    <div className="border-grey-20 flex items-start gap-x-3 border bg-black p-3">
      <pre className="m-0 grow bg-transparent p-0 font-mono text-sm/snug break-all whitespace-pre-wrap text-white">
        <code>{command}</code>
      </pre>
      <button
        aria-label={copied ? "Copied install command" : "Copy install command"}
        className="text-grey-70 mt-0.5 size-4 shrink-0 hover:text-white"
        onClick={handleCopy}
        title={copied ? "Copied" : "Copy"}
        type="button"
      >
        {copied ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Icons.copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

// Rendered only while the popover is open, so reading navigator is safe.
function InstallPanel({ source }: { source: InstallSource }) {
  const isWindows = /Windows/i.test(navigator.userAgent);

  return (
    <div className="flex flex-col">
      <p className="text-base/tight font-medium text-white">
        Install Genie Code CLI
      </p>
      <p className="text-grey-80 mt-1.5 text-sm/snug">
        Databricks&apos; coding agent specialized for data and AI work. To get
        started, paste the following command into your terminal:
      </p>
      {/* The tab bar is taller than its labels, so a small top margin
          keeps the gap above the tabs even with the gap below the command. */}
      <div className="[&>.markdown-tabs]:mt-1 [&>.markdown-tabs]:mb-4">
        <Tabs
          defaultValue={isWindows ? "windows" : "mac-linux"}
          groupId="os"
          tabs={[
            {
              label: "macOS / Linux",
              value: "mac-linux",
              content: <InstallCommand os="mac-linux" source={source} />,
            },
            {
              label: "Windows",
              value: "windows",
              content: <InstallCommand os="windows" source={source} />,
            },
          ]}
        />
      </div>
      <p className="text-grey-80 text-sm/snug">
        Then run <code className="font-mono text-white">genie</code> in your
        project folder.
      </p>
      <a
        className="mt-2 self-start text-sm/snug text-white underline underline-offset-2"
        href={GENIE_CODE_CLI_DOCS_URL}
        rel="noopener noreferrer"
        target="_blank"
      >
        Learn more
      </a>
    </div>
  );
}

export function GenieCodeCliInstallButton({
  source,
}: {
  source: InstallSource;
}) {
  return (
    <Popover
      onOpenChange={(open) => {
        if (open) track("open_genie_code_cli_install", { source });
      }}
    >
      <PopoverTrigger asChild>
        <Button
          className="h-10 gap-x-4.5 border border-white bg-transparent font-mono text-base leading-none font-medium tracking-tight text-white uppercase shadow-none hover:bg-white/10 lg:h-11"
          size="xl"
          type="button"
        >
          Install Genie Code CLI
          <SquareTerminal className="size-4" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="border-grey-20 w-[min(34rem,calc(100vw-2.5rem))] rounded-none bg-black p-5 text-white"
      >
        <InstallPanel source={source} />
      </PopoverContent>
    </Popover>
  );
}
