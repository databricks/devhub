import { describe, expect, test } from "vitest";

import { fitLabel, wrapLabel } from "@/lib/ai-trends/label-wrap";

// 6 px per character, so widths are easy to reason about.
const measure = (t: string) => t.length * 6;
const lines = (l: string | string[]) => (Array.isArray(l) ? l : [l]);

describe("wrapLabel (today's rule)", () => {
  test("names up to 18 characters stay on one line", () => {
    expect(wrapLabel("Gemini 4 Hydrogen")).toBe("Gemini 4 Hydrogen");
  });
  test("longer names split at the last space within 18", () => {
    expect(wrapLabel("DeepSeek V4.1 Flash 1017")).toEqual([
      "DeepSeek V4.1",
      "Flash 1017",
    ]);
  });
});

describe("fitLabel", () => {
  test("a name that fits stays on one line", () => {
    expect(fitLabel("Gemini 4 Hydrogen", 150, measure)).toBe(
      "Gemini 4 Hydrogen",
    );
  });

  test("keeps today's wrapping when that fits", () => {
    expect(fitLabel("DeepSeek V4.1 Flash 1017", 90, measure)).toEqual([
      "DeepSeek V4.1",
      "Flash 1017",
    ]);
  });

  test("a version number stays with the word before it", () => {
    expect(fitLabel("Claude Sonnet 5.5", 70, measure)).toEqual([
      "Claude",
      "Sonnet 5.5",
    ]);
    expect(fitLabel("Gemini 4 Hydrogen", 60, measure)).toEqual([
      "Gemini 4",
      "Hydrogen",
    ]);
    expect(fitLabel("Muse Ember 1.0", 60, measure)).toEqual([
      "Muse",
      "Ember 1.0",
    ]);
  });

  test("never breaks at a hyphen: a one-word name is shortened instead", () => {
    expect(fitLabel("Beam-501B-A23B", 90, measure)).toBe("Beam-501B-A23B");
    expect(fitLabel("Beam-501B-A23B", 60, measure)).toBe("Beam-501B…");
  });

  test("at most two lines, each within the room", () => {
    const names = [
      "Claude Fable 5.1",
      "DeepSeek V4.1 Flash 1017",
      "Gemini 4 Hydrogen",
      "Claude Sonnet 5.5",
      "Beam-501B-A23B",
      "Muse Spark Open",
      "Claude Haiku 5.5",
      "GPT 6.2 Astra",
    ];
    for (const room of [60, 80, 104])
      for (const name of names) {
        const out = lines(fitLabel(name, room, measure));
        expect(out.length).toBeLessThanOrEqual(2);
        for (const line of out) {
          expect(measure(line)).toBeLessThanOrEqual(room);
          expect(line.endsWith("-")).toBe(false);
          expect(/^v?\d/i.test(line)).toBe(false);
        }
      }
  });
});
