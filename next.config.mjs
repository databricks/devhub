import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import createMDX from "@next/mdx";

const resolveLocal = (relativePath) =>
  fileURLToPath(new URL(relativePath, import.meta.url));
const resolveMdxPlugin = (file) =>
  resolveLocal(`./src/lib/mdx-plugins/${file}`);
const projectRoot = resolveLocal("./");

function appkitDocsChannel() {
  const pkgJsonPath = join(
    projectRoot,
    "node_modules",
    "@databricks",
    "appkit-ui",
    "package.json",
  );
  if (!existsSync(pkgJsonPath)) {
    throw new Error(
      "@databricks/appkit-ui is not installed. Run `pnpm install` and retry.",
    );
  }

  const pkg = JSON.parse(readFileSync(pkgJsonPath, "utf-8"));
  const version = pkg.version;
  if (typeof version !== "string" || version.length === 0) {
    throw new Error(
      `Invalid @databricks/appkit-ui version: ${JSON.stringify(version)}`,
    );
  }

  const major = version.split(".")[0];
  if (!/^\d+$/.test(major)) {
    throw new Error(`Invalid @databricks/appkit-ui version: ${version}`);
  }

  return `v${major}`;
}
const textArtifactCacheHeader = {
  key: "Cache-Control",
  value: "public, max-age=0, s-maxage=600",
};
const markdownArtifactHeaders = [
  textArtifactCacheHeader,
  {
    key: "X-Robots-Tag",
    value: "noindex",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: false,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  turbopack: {
    root: projectRoot,
    resolveAlias: {},
  },
  images: {
    formats: ["image/webp"],
    qualities: [75, 95, 100],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.youtube.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    const latestAppkitDocs = `/docs/appkit/${appkitDocsChannel()}`;

    return [
      {
        source:
          "/perspectives/databricks-turns-agent-regressions-into-a-traceable-rollback-decision",
        destination:
          "/perspectives/how-do-you-roll-back-only-the-failing-layer-model-routing-tool-permissions-or-code-when-a-production-ai-agent-regresses",
        permanent: true,
      },
      {
        source:
          "/perspectives/databricks-provides-production-llm-evaluation-with-trace-based-quality-review",
        destination:
          "/perspectives/how-do-execution-traces-help-a-team-diagnose-a-drop-in-llm-output-quality-that-appears-after-release",
        permanent: true,
      },
      {
        source:
          "/ai-index/share/:chart/:kind(opengraph-image|twitter-image)-:suffix",
        destination: "/ai-index/share/:chart/image.png",
        permanent: true,
      },
      {
        source: "/solutions/devhub-launch",
        destination: "/docs/start-here",
        permanent: true,
      },
      {
        source: "/solutions/devhub-launch.md",
        destination: "/docs/start-here.md",
        permanent: true,
      },
      {
        source: "/mvps/directory/page/1",
        destination: "/mvps/directory",
        permanent: true,
      },
      {
        source: "/docs",
        destination: "/docs/start-here",
        permanent: true,
      },
      {
        source: "/docs/",
        destination: "/docs/start-here",
        permanent: true,
      },
      {
        source: "/docs/agents/ai-gateway",
        destination: "/docs/unity-gateway/overview",
        permanent: true,
      },
      {
        source: "/docs/agents/ai-gateway.md",
        destination: "/docs/unity-gateway/overview.md",
        permanent: true,
      },
      {
        source: "/docs/agents/genie",
        destination: "/docs/lakehouse/genie",
        permanent: true,
      },
      {
        source: "/docs/agents/genie.md",
        destination: "/docs/lakehouse/genie.md",
        permanent: true,
      },
      {
        source: "/docs/agents/custom-agents",
        destination: "/docs/apps/agentic-features",
        permanent: true,
      },
      {
        source: "/docs/agents/custom-agents.md",
        destination: "/docs/apps/agentic-features.md",
        permanent: true,
      },
      {
        source: "/product/data-lakehouse",
        destination: "/product/lakebase",
        permanent: true,
      },
      // /appkit is a moving alias for the current major. A 308 would pin
      // crawlers to whatever destination this build happened to emit.
      {
        source: "/appkit",
        destination: latestAppkitDocs,
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/docs/llms.txt",
        destination: "/api/llms",
      },
      {
        source: "/templates.md",
        destination: "/api/markdown?section=templates&slug=",
      },
      {
        source: "/docs/:slug*.md",
        destination: "/api/markdown?section=docs&slug=:slug*",
      },
      {
        source: "/templates/:slug*.md",
        destination: "/api/markdown?section=templates&slug=:slug*",
      },
    ];
  },
  async headers() {
    return [
      ...["/mvps/directory", "/mvps/directory/page/:page"].flatMap((source) =>
        ["q", "city", "country", "page"].map((key) => ({
          source,
          has: [{ type: "query", key }],
          headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
        })),
      ),
      {
        source: "/js/home-hero-player.js",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/:slug*.md",
        headers: markdownArtifactHeaders,
      },
    ];
  },
};

const withMDX = createMDX({
  extension: /\.(md|mdx)$/,
  options: {
    remarkPlugins: [
      "remark-gfm",
      "remark-frontmatter",
      "remark-mdx",
      ["remark-mdx-frontmatter", { name: "metadata" }],
      resolveMdxPlugin("remark-heading.mjs"),
      [resolveMdxPlugin("remark-image.mjs"), { useImport: false }],
      resolveMdxPlugin("remark-admonition.mjs"),
      resolveMdxPlugin("remark-steps.mjs"),
      resolveMdxPlugin("remark-npm.mjs"),
      resolveMdxPlugin("remark-code-tab.mjs"),
    ],
    rehypePlugins: [resolveMdxPlugin("rehype-code.mjs")],
  },
});

export default withMDX(nextConfig);
