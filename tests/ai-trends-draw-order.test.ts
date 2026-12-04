import { describe, expect, test } from "vitest";

import { drawsLate } from "../src/components/ai-trends/scatter-scale-utils";
import { getParetoNames } from "../src/lib/ai-trends/compute";
import { getVendorLogo } from "../src/lib/ai-trends/vendor-logos";

describe("drawsLate", () => {
  test("dots and vendors with a frontier point draw after the others", () => {
    expect(drawsLate(false, [{ frontier: false }])).toBe(true);
    expect(drawsLate(true, [{ frontier: false }, { frontier: true }])).toBe(
      true,
    );
    expect(drawsLate(true, [{ frontier: false }, { frontier: false }])).toBe(
      false,
    );
  });

  test("a mark keeps its order when its New mark expires", () => {
    const point = { frontier: false };
    expect(drawsLate(true, [{ ...point, isNew: true }])).toBe(
      drawsLate(true, [{ ...point, isNew: false }]),
    );
  });

  test("DeepSeek's frontier mark draws over Amazon's, as in the Dec 3 benchmark", () => {
    // Pinned from the Dec 3 page: the two marks sit 10px apart on desktop.
    const models = [
      { name: "Ergo", vendor: "Amazon", quality: 93.1, cost: 1.088 },
      { name: "Flash", vendor: "DeepSeek", quality: 93.1, cost: 1.021 },
      { name: "Hydrogen", vendor: "Google", quality: 94.3, cost: 1.19 },
    ];
    const frontier = new Set(getParetoNames(models as never));
    const late = (vendor: string) =>
      drawsLate(
        !!getVendorLogo(vendor),
        models
          .filter((m) => m.vendor === vendor)
          .map((m) => ({ frontier: frontier.has(m.name) })),
      );
    expect(frontier.has("Ergo")).toBe(false);
    expect(late("DeepSeek")).toBe(true);
    expect(late("Amazon")).toBe(false);
  });
});
