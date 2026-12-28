import { describe, expect, test } from "vitest";

import {
  HIT_RADIUS,
  nearestPoint,
} from "../src/components/ai-trends/scatter-hit";

// Pairs measured at a 390px viewport on the Dec 19 benchmark (devhub#247
// review): the second point of each pair has the later, topmost hit button, so
// a tap on the first point's center reached the second.
const OVERLAPS = [
  { name: "Claude Opus 5.6 / GLM 5.4", apart: 3.0 },
  { name: "GPT 6.1 Terra / GPT 6.2 Sol", apart: 3.2 },
  { name: "Gemini 4 Hydrogen / Muse Wonder", apart: 8.5 },
];

describe("nearestPoint", () => {
  for (const { name, apart } of OVERLAPS) {
    test(`a tap on either center of ${name} (${apart}px apart) selects that point`, () => {
      const points = [
        { x: 200, y: 300, visible: true },
        { x: 200 + apart, y: 300, visible: true },
      ];
      expect(nearestPoint(points, 200, 300)).toBe(0);
      expect(nearestPoint(points, 200 + apart, 300)).toBe(1);
    });
  }

  test("a point hidden by the vendor filter is never selected", () => {
    const points = [
      { x: 100, y: 100, visible: false },
      { x: 104, y: 100, visible: true },
    ];
    expect(nearestPoint(points, 100, 100)).toBe(1);
  });

  test("no point within the hit radius, or none at all, is null", () => {
    const points = [{ x: 0, y: 0, visible: true }];
    expect(nearestPoint(points, HIT_RADIUS, 0)).toBe(0);
    expect(nearestPoint(points, HIT_RADIUS + 0.5, 0)).toBeNull();
    expect(nearestPoint([], 0, 0)).toBeNull();
    expect(nearestPoint([{ x: NaN, y: NaN, visible: true }], 0, 0)).toBeNull();
  });

  test("a tie goes to the earlier point", () => {
    const points = [
      { x: 0, y: 0, visible: true },
      { x: 0, y: 0, visible: true },
    ];
    expect(nearestPoint(points, 0, 0)).toBe(0);
  });
});
