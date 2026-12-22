"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { Check, SquareTerminal } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs } from "@/components/content/tabs";
import { Icons } from "@/components/icons";

// Same commands as https://docs.databricks.com/aws/en/genie-code/genie-code-cli
const GENIE_CODE_CLI_INSTALL_COMMANDS = {
  macos: "brew install databricks/tap/genie",
  linux:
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
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const copied = copyState === "copied";
  const resetTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(resetTimerRef.current), []);

  async function handleCopy() {
    clearTimeout(resetTimerRef.current);
    // If the clipboard is unavailable or the write is blocked, say so inline
    // (like the docs "Copy as" menu) so the visitor can copy it by hand.
    try {
      if (!navigator.clipboard?.writeText) throw new Error("No clipboard");
      await navigator.clipboard.writeText(command);
      setCopyState("copied");
      resetTimerRef.current = setTimeout(() => setCopyState("idle"), 2500);
      track("copy_genie_code_cli_install", { source, os });
    } catch {
      setCopyState("error");
    }
  }

  return (
    <div className="flex flex-col">
      <div className="border-grey-20 flex items-start gap-x-3 border bg-black p-3">
        <pre className="m-0 grow bg-transparent p-0 font-mono text-sm/snug break-all whitespace-pre-wrap text-white">
          <code>{command}</code>
        </pre>
        <button
          aria-label={
            copied ? "Copied install command" : "Copy install command"
          }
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
      {/* Always rendered (never display: none) so screen readers keep watching
          the live region; the top margin applies only while it has a message.
          A div, not a p, so docs prose margins don't add space when empty. */}
      <div
        aria-live="polite"
        className={cn(
          "text-orange text-sm/snug",
          copyState === "error" && "mt-2",
        )}
      >
        {copyState === "error"
          ? "Couldn't copy. Select the command and copy it manually."
          : null}
      </div>
    </div>
  );
}

// Rendered only while the popover is open, so reading navigator is safe.
function InstallPanel({ source }: { source: InstallSource }) {
  const defaultOs: InstallOs = /Windows/i.test(navigator.userAgent)
    ? "windows"
    : /Macintosh/i.test(navigator.userAgent)
      ? "macos"
      : "linux";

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
          defaultValue={defaultOs}
          groupId="os"
          tabs={[
            {
              label: "macOS",
              value: "macos",
              content: <InstallCommand os="macos" source={source} />,
            },
            {
              label: "Linux",
              value: "linux",
              content: <InstallCommand os="linux" source={source} />,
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
        Then open a new terminal and run{" "}
        <code className="font-mono text-white">genie</code> in your project
        folder.
      </p>
      <Link
        className="mt-2 self-start text-sm/snug text-white underline underline-offset-2"
        href="/docs/tools/genie-code-cli"
      >
        Learn more
      </Link>
    </div>
  );
}

// The orange copy-prompt button sits next to the install button: after it in
// the hero, before it in the closing CTA.
const COPY_PROMPT_SIBLING: Record<InstallSource, "next" | "previous"> = {
  hero: "next",
  cta: "previous",
};

// Measures how wide the popover should be. When the copy-prompt button is on
// the same row, the popover spans both buttons. Otherwise (stacked or wrapped
// layouts) it matches the install button. Returns null when the buttons share
// no row, so the popover falls back to the trigger width.
function usePairedButtonSpan(
  triggerRef: RefObject<HTMLButtonElement | null>,
  source: InstallSource,
  open: boolean,
) {
  const [span, setSpan] = useState<number | null>(null);

  // Layout effect: measure before paint so the popover never flashes at the
  // wrong width.
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const sibling =
        COPY_PROMPT_SIBLING[source] === "next"
          ? trigger.nextElementSibling
          : trigger.previousElementSibling;
      const a = trigger.getBoundingClientRect();
      const b = sibling?.getBoundingClientRect();
      setSpan(
        b && Math.abs(a.top - b.top) < 1
          ? Math.max(a.right, b.right) - Math.min(a.left, b.left)
          : null,
      );
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open, source, triggerRef]);

  return span;
}

export function GenieCodeCliInstallButton({
  source,
}: {
  source: InstallSource;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const span = usePairedButtonSpan(triggerRef, source, open);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) track("open_genie_code_cli_install", { source });
      }}
    >
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          className="h-10 gap-x-4.5 border border-white bg-transparent font-mono text-base leading-none font-medium tracking-tight text-white uppercase shadow-none hover:bg-white/10 lg:h-11"
          size="xl"
          type="button"
        >
          Install Genie Code CLI
          <SquareTerminal className="size-4" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      {/* Align the popover with the outer edge of the button pair: the install
          button's left edge in the hero, its right edge in the closing CTA. */}
      <PopoverContent
        align={span !== null && source === "cta" ? "end" : "start"}
        sideOffset={12}
        style={{
          width: span ?? "var(--radix-popover-trigger-width)",
        }}
        className="border-grey-20 rounded-none bg-black p-5 text-white"
      >
        <InstallPanel source={source} />
      </PopoverContent>
    </Popover>
  );
}
