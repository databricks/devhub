import { describe, expect, test } from "vitest";

import {
  getBestPerModel,
  getParetoNames,
  getQualityAxis,
} from "../src/lib/ai-trends/compute";
import { benchmarkData } from "../src/lib/ai-trends/data";
import { getPageNewModels } from "../src/lib/ai-trends/new-models";
import { layoutOgScatter } from "../src/lib/ai-trends/og/scatter";

type Box = { left: number; top: number; right: number; bottom: number };

const distanceToBox = (x: number, y: number, b: Box) =>
  Math.hypot(
    Math.max(b.left - x, 0, x - b.right),
    Math.max(b.top - y, 0, y - b.bottom),
  );

/** Distance from (x, y) to the segment a-b. */
const distanceToSegment = (
  x: number,
  y: number,
  a: { x: number; y: number },
  b: { x: number; y: number },
) => {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t =
    len2 === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / len2,
          ),
        );
  return Math.hypot(a.x + t * (b.x - a.x) - x, a.y + t * (b.y - a.y) - y);
};

describe("share card scatter on the live benchmark", () => {
  const models = getBestPerModel(benchmarkData.models);
  const layout = layoutOgScatter({
    models,
    axis: getQualityAxis(
      models.map((m) => m.quality),
      5,
    ),
    paretoNames: getParetoNames(models),
    newNames: getPageNewModels().names,
  });
  const points = models.map((m) => ({
    name: m.name,
    x: layout.x(m.cost),
    y: layout.y(m.quality),
    r: layout.markerSize(m) / 2,
  }));
  const others = (name: string) => points.filter((p) => p.name !== name);

  test("every frontier label is drawn", () => {
    expect(layout.labelBoxes.map(({ m }) => m.name).sort()).toEqual(
      getParetoNames(models).sort(),
    );
  });

  test("no label covers another model's logo", () => {
    for (const { m, box } of layout.labelBoxes)
      for (const p of others(m.name))
        expect(
          distanceToBox(p.x, p.y, box),
          `${m.name} label over ${p.name}`,
        ).toBeGreaterThan(p.r);
  });

  test("each label sits nearer its own point than any other", () => {
    for (const { m, box } of layout.labelBoxes) {
      const own = points.find((p) => p.name === m.name)!;
      const mine = distanceToBox(own.x, own.y, box);
      for (const p of others(m.name))
        expect(
          distanceToBox(p.x, p.y, box),
          `${m.name} label nearer ${p.name}`,
        ).toBeGreaterThan(mine);
    }
  });

  test("label leaders pass no other logo", () => {
    for (const { m, box, leader } of layout.labelBoxes) {
      if (!leader) continue;
      const own = points.find((p) => p.name === m.name)!;
      const end = {
        x: Math.min(Math.max(own.x, box.left), box.right),
        y: Math.min(Math.max(own.y, box.top), box.bottom),
      };
      for (const p of others(m.name))
        expect(
          distanceToSegment(p.x, p.y, own, end),
          `${m.name} leader through ${p.name}`,
        ).toBeGreaterThan(p.r);
    }
  });

  test("the Nov 28 Antigravity points are marked New, clear of the labels", () => {
    const marked = models.filter((m, i) => {
      const c = layout.callouts[i];
      return (
        c.kind === "callout" || c.kind === "new-only" || c.kind === "prefix"
      );
    });
    expect(marked.map((m) => m.name).sort()).toEqual([
      "Gemini 4 Hydrogen (antigravity)",
      "Gemini 4 Neon (antigravity)",
      "Gemini 4 carbon (antigravity)",
    ]);
    models.forEach((m, i) => {
      const c = layout.callouts[i];
      if (c.kind !== "callout" && c.kind !== "new-only") return;
      for (const { box } of layout.labelBoxes)
        expect(
          c.box.right <= box.left ||
            box.right <= c.box.left ||
            c.box.bottom <= box.top ||
            box.bottom <= c.box.top,
          `${m.name} callout over a label`,
        ).toBe(true);
    });
  });
});
