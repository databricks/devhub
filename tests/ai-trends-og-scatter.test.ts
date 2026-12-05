import { describe, expect, test } from "vitest";

import {
  getBestPerModel,
  getParetoNames,
  getQualityAxis,
} from "../src/lib/ai-trends/compute";
import { benchmarkData } from "../src/lib/ai-trends/data";
import { getPageNewModels } from "../src/lib/ai-trends/new-models";
import {
  DOT_RADIUS,
  DOT_RING,
  layoutOgScatter,
  LOGO_BACKING,
} from "../src/lib/ai-trends/og/scatter";
import { getVendorLogo } from "../src/lib/ai-trends/vendor-logos";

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

type Pt = { x: number; y: number };

/** Distance from segment a-b to a box (0 when it touches or enters it). */
const segmentToBox = (a: Pt, b: Pt, box: Box) => {
  const inBox = (p: Pt) =>
    p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
  if (inBox(a) || inBox(b)) return 0;
  const corners: Pt[] = [
    { x: box.left, y: box.top },
    { x: box.right, y: box.top },
    { x: box.right, y: box.bottom },
    { x: box.left, y: box.bottom },
  ];
  const side = (p: Pt, q: Pt, r: Pt) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const crosses = (c: Pt, d: Pt) =>
    side(c, d, a) * side(c, d, b) < 0 && side(a, b, c) * side(a, b, d) < 0;
  if (corners.some((c, k) => crosses(c, corners[(k + 1) % 4]))) return 0;
  return Math.min(
    ...corners.map((c) => distanceToSegment(c.x, c.y, a, b)),
    distanceToBox(a.x, a.y, box),
    distanceToBox(b.x, b.y, box),
  );
};

/**
 * The part of a leader the card shows: it is drawn from the point's centre
 * beneath its own mark (a logo's opaque backing, or a dot), so it shows from
 * where it leaves that mark. Null when the whole leader is hidden.
 */
const visibleLeader = (own: Pt, end: Pt, hidden: number) => {
  const len = Math.hypot(end.x - own.x, end.y - own.y);
  if (len <= hidden) return null;
  const t = hidden / len;
  return {
    start: { x: own.x + t * (end.x - own.x), y: own.y + t * (end.y - own.y) },
    end,
  };
};

/** Distances from each other mark's centre to a leader's visible part. */
const leaderClearances = (
  own: Pt,
  end: Pt,
  hidden: number,
  others: (Pt & { reach: number })[],
) => {
  const seg = visibleLeader(own, end, hidden);
  return seg
    ? others.map((p) => ({
        p,
        d: distanceToSegment(p.x, p.y, seg.start, seg.end),
      }))
    : [];
};

describe("visible leader clearance", () => {
  const own = { x: 0, y: 0 };
  test("a leader that ends under its own mark shows nothing to check", () => {
    expect(visibleLeader(own, { x: 10, y: 10 }, 17)).toBeNull();
  });
  test("a mark near the hidden start doesn't count against the leader", () => {
    const near = { x: 8, y: 6, reach: 7.75 };
    // Measured from the centre the leader would pass 6px from it ...
    expect(distanceToSegment(near.x, near.y, own, { x: 40, y: 0 })).toBe(6);
    // ... but its visible part starts 17px out, clear of it.
    const [{ d }] = leaderClearances(own, { x: 40, y: 0 }, 17, [near]);
    expect(d).toBeGreaterThan(near.reach);
  });
  test("a visible crossing still counts", () => {
    const crossed = { x: 30, y: 3, reach: 7.75 };
    const [{ d }] = leaderClearances(own, { x: 40, y: 0 }, 17, [crossed]);
    expect(d).toBeLessThan(crossed.reach);
  });
});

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
  // Each mark as drawn: a logo (its box, plus an opaque backing that hides
  // leaders beneath it) or a dot with its paper ring.
  const drawn = models.map((m) => {
    const dot = getVendorLogo(m.vendor)
      ? null
      : (layout.paretoSet.has(m.name)
          ? DOT_RADIUS.frontier
          : DOT_RADIUS.other) +
        DOT_RING / 2;
    const half = layout.markerSize(m) / 2;
    return {
      name: m.name,
      x: layout.x(m.cost),
      y: layout.y(m.quality),
      reach: dot ?? half,
      hides: dot ?? half + LOGO_BACKING,
    };
  });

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
      const own = drawn.find((p) => p.name === m.name)!;
      const end = {
        x: Math.min(Math.max(own.x, box.left), box.right),
        y: Math.min(Math.max(own.y, box.top), box.bottom),
      };
      const rest = drawn.filter((p) => p.name !== m.name);
      for (const { p, d } of leaderClearances(own, end, own.hides, rest))
        expect(d, `${m.name} leader through ${p.name}`).toBeGreaterThan(
          p.reach,
        );
    }
  });

  test("no label or New callout sits on the frontier line", () => {
    const line = layout.pareto.map((m) => ({
      x: layout.x(m.cost),
      y: layout.y(m.quality),
    }));
    const boxes = [
      ...layout.labelBoxes.map(({ m, box }) => ({ name: m.name, box })),
      ...models.flatMap((m, i) => {
        const c = layout.callouts[i];
        return c.kind === "callout" || c.kind === "new-only"
          ? [{ name: `New ${m.name}`, box: c.box }]
          : [];
      }),
    ];
    for (const { name, box } of boxes)
      for (let k = 1; k < line.length; k++)
        expect(
          segmentToBox(line[k - 1], line[k], box),
          `${name} on the frontier`,
        ).toBeGreaterThanOrEqual(2);
  });

  test("the page's new models are marked New, clear of the labels", () => {
    const marked = models.filter((m, i) => {
      const c = layout.callouts[i];
      return (
        c.kind === "callout" || c.kind === "new-only" || c.kind === "prefix"
      );
    });
    expect(marked.map((m) => m.name).sort()).toEqual(
      [...getPageNewModels().names].sort(),
    );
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
