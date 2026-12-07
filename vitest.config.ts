import { resolve } from "path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    exclude: ["tests/docs-verify/**"],
    // appkit-ui imports "echarts-for-react/esm/core" without a file
    // extension, which plain Node ESM can't resolve. Let Vite resolve it, as
    // Next.js does in the real build.
    server: { deps: { inline: ["@databricks/appkit-ui"] } },
  },
});
