import { describe, expect, test } from "vitest";

import { drawOrder } from "../src/components/ai-trends/scatter-scale-utils";
import { getParetoNames } from "../src/lib/ai-trends/compute";
import type { BenchmarkModel } from "../src/lib/ai-trends/schema";
import { getVendorLogo } from "../src/lib/ai-trends/vendor-logos";

describe("drawOrder", () => {
  test("vendors with a frontier point draw after other logos, and dots after every logo", () => {
    expect(drawOrder(true, [{ frontier: false }, { frontier: false }])).toBe(0);
    expect(drawOrder(true, [{ frontier: false }, { frontier: true }])).toBe(-1);
    expect(drawOrder(false, [{ frontier: false }])).toBe(-2);
    expect(drawOrder(false, [{ frontier: true }])).toBe(-2);
  });

  test("DeepSeek's frontier mark draws over Amazon's, as in the Dec 3 benchmark", () => {
    // Pinned from the Dec 3 page: the two marks sit 10px apart on desktop.
    const model = (
      name: string,
      vendor: string,
      quality: number,
      cost: number,
    ): BenchmarkModel => ({
      name,
      vendor,
      harness: "Codex",
      color: "#000000",
      quality,
      cost,
      avg_turns: null,
      avg_latency_min: null,
    });
    const models = [
      model("Ergo", "Amazon", 93.1, 1.088),
      model("Flash", "DeepSeek", 93.1, 1.021),
      model("Hydrogen", "Google", 94.3, 1.19),
    ];
    const frontier = new Set(getParetoNames(models));
    const order = (vendor: string) =>
      drawOrder(
        !!getVendorLogo(vendor),
        models
          .filter((m) => m.vendor === vendor)
          .map((m) => ({ frontier: frontier.has(m.name) })),
      );
    expect(frontier.has("Ergo")).toBe(false);
    expect(order("DeepSeek")).toBe(-1);
    expect(order("Amazon")).toBe(0);
  });
});
