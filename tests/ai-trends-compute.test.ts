import { describe, expect, test } from "vitest";

import {
  getAtLeastLayers,
  getBestPerModel,
  getFamilies,
  getLabeledNames,
  getLegendGroups,
  getMetricLayers,
  getModelShades,
  getNewModels,
  getNiceMax,
  getParetoNames,
  getPricedModels,
  getProviderOrder,
  getQualityAxis,
  getScatterNote,
  getSeriesLayers,
  getSpendAxis,
  getStackLayers,
  getTopModelPanels,
  isNewThisWeek,
  LABEL_ALL_MAX,
  NEW_CALLOUT_OPTIONS,
  NEW_LABEL_MAX,
  newCalloutOrder,
} from "../src/lib/ai-trends/compute";
import { benchmarkData, industryData } from "../src/lib/ai-trends/data";
import {
  formatBenchmarkRun,
  formatDataThrough,
  weekEnd,
} from "../src/lib/ai-trends/format";
import {
  placeLabels,
  placeNewCallouts,
} from "../src/lib/ai-trends/label-placement";
import type { ShareGroup } from "../src/lib/ai-trends/schema";
import nov28Data from "./fixtures/ai-index/benchmark-2026-11-28.json";

const { models } = benchmarkData;
const nov28 = nov28Data as typeof benchmarkData;

const makeModel = (
  name: string,
  quality: number,
  cost: number,
  harness = "h",
  vendor = "X",
) => ({
  name,
  vendor,
  harness,
  color: "#000000" as const,
  quality,
  cost,
  avg_turns: null as number | null,
  avg_latency_min: null as number | null,
});

describe("getPricedModels", () => {
  test("excludes models with cost === 0", () => {
    const with0 = [...models, { ...models[0], name: "unpriced", cost: 0 }];
    const result = getPricedModels(with0);
    expect(result.every((m) => m.cost > 0)).toBe(true);
    expect(result.find((m) => m.name === "unpriced")).toBeUndefined();
  });

  test("returns only priced models from synthetic fixture", () => {
    const pool = [
      makeModel("A", 80, 1),
      makeModel("B", 85, 0),
      makeModel("C", 90, 2),
    ];
    const result = getPricedModels(pool);
    expect(result).toHaveLength(2);
    expect(result.map((m) => m.name)).toEqual(["A", "C"]);
  });
});

describe("getParetoNames", () => {
  test("every Pareto model is non-dominated", () => {
    const priced = getPricedModels(models);
    const paretoSet = new Set(getParetoNames(models));
    for (const m of priced) {
      if (!paretoSet.has(m.name)) continue;
      const dominated = priced.some(
        (o) =>
          o !== m &&
          o.cost <= m.cost &&
          o.quality >= m.quality &&
          (o.cost < m.cost || o.quality > m.quality),
      );
      expect(dominated, `${m.name} should not be dominated`).toBe(false);
    }
  });

  test("every non-Pareto priced model is dominated", () => {
    const priced = getPricedModels(models);
    const paretoSet = new Set(getParetoNames(models));
    for (const m of priced) {
      if (paretoSet.has(m.name)) continue;
      const dominated = priced.some(
        (o) =>
          o !== m &&
          o.cost <= m.cost &&
          o.quality >= m.quality &&
          (o.cost < m.cost || o.quality > m.quality),
      );
      expect(dominated, `${m.name} should be dominated`).toBe(true);
    }
  });

  test("excludes a dominated config (synthetic)", () => {
    const pool = [makeModel("A", 80, 2), makeModel("B", 85, 1)];
    expect(getParetoNames(pool)).toEqual(["B"]);
  });
});

describe("getFamilies", () => {
  test("dedupes vendors, keeps first color, sorts by name", () => {
    const pool = [
      { ...makeModel("A", 80, 1, "h", "Zed"), color: "#ff0000" as const },
      { ...makeModel("B", 85, 2, "h", "Alpha"), color: "#00ff00" as const },
      { ...makeModel("C", 90, 3, "h", "Zed"), color: "#0000ff" as const },
    ];
    expect(getFamilies(pool)).toEqual([
      { label: "Alpha", color: "#00ff00" },
      { label: "Zed", color: "#ff0000" },
    ]);
  });
});

describe("getQualityAxis", () => {
  test("min is a multiple of step and <= min quality; max is 100", () => {
    const qualities = models.map((m) => m.quality);
    const step = 5;
    const { min, max } = getQualityAxis(qualities, step);
    expect(min % step).toBeCloseTo(0, 10);
    expect(min).toBeLessThanOrEqual(Math.min(...qualities));
    expect(max).toBe(100);
  });

  test("rounds down to step boundary (synthetic)", () => {
    expect(getQualityAxis([84.6, 88, 92], 5).min).toBe(80);
  });

  // B3: empty values
  test("empty values returns {min: 0, max: 100}", () => {
    expect(getQualityAxis([], 5)).toEqual({ min: 0, max: 100 });
  });
});

describe("getNiceMax", () => {
  test("result >= max of input for real spend data", () => {
    const sp = industryData.spend;
    for (const series of [sp.p50, sp.p90, sp.p99]) {
      const maxVal = Math.max(...series);
      expect(getNiceMax(series)).toBeGreaterThanOrEqual(maxVal);
    }
  });

  test("single value rounds up to 1 significant digit with 5% headroom (synthetic)", () => {
    expect(getNiceMax([100])).toBe(200);
    expect(getNiceMax([950])).toBe(1000);
  });

  // B2: empty array
  test("empty array returns 1", () => {
    expect(getNiceMax([])).toBe(1);
  });

  // B2: max <= 0
  test("all-zero values returns 1", () => {
    expect(getNiceMax([0, 0])).toBe(1);
  });

  test("negative values returns 1", () => {
    expect(getNiceMax([-1, -2])).toBe(1);
  });
});

describe("getSpendAxis", () => {
  // The ticks Chart.js draws on the page's spend panels for these maxima.
  test.each([
    [[1.1, 2.49], { max: 3, step: 1 }],
    [[82.29, 95.96], { max: 200, step: 50 }],
    [[654.18, 781.48], { max: 1000, step: 200 }],
  ])("%j -> %j", (values, axis) => {
    expect(getSpendAxis(values)).toEqual(axis);
  });
});

describe("getModelShades", () => {
  test("single model keeps the base color", () => {
    expect(getModelShades("#336699", 1)).toEqual(["#336699"]);
  });

  test("older models are lighter than newer ones", () => {
    const luminance = (hex: string) =>
      [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0);
    const shades = getModelShades("#336699", 4);
    expect(shades).toHaveLength(4);
    for (let i = 1; i < shades.length; i++)
      expect(luminance(shades[i])).toBeLessThan(luminance(shades[i - 1]));
  });

  test("is deterministic", () => {
    expect(getModelShades("#d97706", 5)).toEqual(getModelShades("#d97706", 5));
  });

  test("Moonshot's #1c1c1c keeps its brand color as the newest and gets a visible middle shade", () => {
    expect(getModelShades("#1c1c1c", 3)).toEqual([
      "#3c3c3c",
      "#5a5a5a",
      "#1c1c1c",
    ]);
  });

  test("no models means no shades, near-black or not", () => {
    expect(getModelShades("#1c1c1c", 0)).toEqual([]);
    expect(getModelShades("#4285f4", 0)).toEqual([]);
  });

  test("near-black brands: brand newest, lightened 0.275 next, darker greys older (palette option B)", () => {
    expect(getModelShades("#1c1c1c", 2)).toEqual(["#5a5a5a", "#1c1c1c"]);
    expect(getModelShades("#1c1c1c", 4)).toEqual([
      "#494949",
      "#2e2e2e",
      "#5a5a5a",
      "#1c1c1c",
    ]);
    expect(getModelShades("#1c1c1c", 5)).toEqual([
      "#494949",
      "#3c3c3c",
      "#2e2e2e",
      "#5a5a5a",
      "#1c1c1c",
    ]);
  });

  test("the near-black cap leaves other brands' shades unchanged", () => {
    // Pinned from the rule before the cap: brands above the near-black
    // threshold, Reflection AI's dark green included, keep their shades.
    expect(getModelShades("#d97757", 4)).toEqual([
      "#e6a692",
      "#de896d",
      "#c76d50",
      "#98533d",
    ]);
    expect(getModelShades("#4285f4", 3)).toEqual([
      "#8fb6f8",
      "#4c8bf5",
      "#2e5dab",
    ]);
    expect(getModelShades("#6e56f7", 4)).toEqual([
      "#b7abfb",
      "#907ef9",
      "#6b53ef",
      "#4d3cad",
    ]);
    expect(getModelShades("#1e3207", 3)).toEqual([
      "#9aa38f",
      "#5c6a4b",
      "#1e3207",
    ]);
  });

  test("palette option B shades for this week's providers", () => {
    expect(getModelShades("#0a7c7c", 7)).toEqual([
      "#87bfbf",
      "#66adad",
      "#459c9c",
      "#248a8a",
      "#0a7878",
      "#086868",
      "#075757",
    ]);
    expect(getModelShades("#dfa6c1", 4)).toEqual([
      "#dfa6c1",
      "#c995ae",
      "#b2859a",
      "#9c7487",
    ]);
  });

  /** WCAG relative luminance, the measure the darkening floor uses. */
  const relativeLuminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  // The color-blind palette gives bases under luminance 0.02 (#1c1c1c,
  // #000000) their own order, checked below; darker brands above it keep
  // shades whose luminance falls with age.
  test.each(["#1e3207"])(
    "dark base %s: newest shade is the base, luminance strictly falls with age",
    (base) => {
      for (let count = 2; count <= 6; count++) {
        const shades = getModelShades(base, count);
        expect(shades.at(-1)).toBe(base);
        for (let i = 1; i < count; i++)
          expect(relativeLuminance(shades[i])).toBeLessThan(
            relativeLuminance(shades[i - 1]),
          );
      }
    },
  );

  test.each(["#1c1c1c", "#000000"])(
    "near-black base %s: newest shade is the base, next newest the lightest, every shade distinct",
    (base) => {
      for (let count = 2; count <= 6; count++) {
        const shades = getModelShades(base, count);
        expect(shades.at(-1)).toBe(base);
        for (let i = 0; i < count - 2; i++)
          expect(relativeLuminance(shades[i])).toBeLessThan(
            relativeLuminance(shades[count - 2]),
          );
        expect(new Set(shades).size).toBe(count);
      }
    },
  );

  test("a base above the floor keeps the full darkening toward black", () => {
    expect(getModelShades("#d97757", 3)).toEqual([
      "#e6a692",
      "#da7a5b",
      "#98533d",
    ]);
  });
});

describe("share stacking", () => {
  const series = (
    label: string,
    provider: string,
    older: boolean,
    token: number[],
    wallet: number[],
  ) => ({ label, provider, older, token, wallet });
  const group = {
    providers: [
      { name: "A", color: "#aa0000" },
      { name: "B", color: "#0000aa" },
    ],
    series: [
      series("Older A", "A", true, [10, 20], [5, 5]),
      series("B1", "B", false, [30, 30], [45, 45]),
      series("A1", "A", false, [60, 50], [50, 50]),
    ],
  };

  test("getProviderOrder ranks providers by descending latest-week token share", () => {
    // Latest week (index 1): A = 20 + 50 = 70, B = 30. A outranks B.
    expect(getProviderOrder(group)).toEqual(["A", "B"]);
  });

  test("getProviderOrder is data-driven, not the order providers are listed in", () => {
    const reordered = {
      providers: [
        { name: "B", color: "#0000aa" },
        { name: "A", color: "#aa0000" },
      ],
      series: group.series,
    };
    expect(getProviderOrder(reordered)).toEqual(["A", "B"]);
  });

  test("getProviderOrder on real industry data matches descending token share", () => {
    for (const group of Object.values(industryData.share.groups)) {
      const latest = (provider: string) =>
        group.series
          .filter((s) => s.provider === provider)
          .reduce((sum, s) => sum + (s.token.at(-1) ?? 0), 0);
      const order = getProviderOrder(group);
      expect(new Set(order)).toEqual(
        new Set(group.providers.map(({ name }) => name)),
      );
      const shares = order.map(latest);
      expect(shares).toEqual([...shares].sort((a, b) => b - a));
    }
  });

  test("stacks the last provider at the bottom, oldest model lowest", () => {
    expect(getStackLayers(group).map((l) => l.label)).toEqual([
      "B1",
      "Older A",
      "A1",
    ]);
  });

  test("colors depend only on the group, so token and wallet share them", () => {
    expect(getStackLayers(group)).toEqual(getStackLayers(group));
    const [older, newest] = getStackLayers(group).filter(
      (l) => l.provider === "A",
    );
    expect(older.color).not.toBe(newest.color);
  });

  test("brand colors override provider colors", () => {
    const [b] = getStackLayers(group, { B: "#00ff00" });
    expect(b.color).toBe("#00ff00");
  });

  test("legend lists providers top to bottom with newest models first", () => {
    const legend = getLegendGroups(
      getMetricLayers(getStackLayers(group), "token"),
    );
    expect(legend.map((g) => g.provider)).toEqual(["A", "B"]);
    expect(legend[0].items.map((i) => i.label)).toEqual(["A1", "Older A"]);
  });

  for (const key of ["proprietary", "open_source"] as const) {
    for (const metric of ["token", "wallet"] as const) {
      test(`${key} ${metric} legend reads the stack top to bottom`, () => {
        const layers = getMetricLayers(
          getStackLayers(industryData.share.groups[key]),
          metric,
        );
        const legendOrder = getLegendGroups(layers).flatMap((g) =>
          g.items.map((i) => i.label),
        );
        expect(legendOrder).toEqual(layers.map((l) => l.label).reverse());
      });

      test(`${key} ${metric} shares sum to ~100 each week`, () => {
        const layers = getStackLayers(industryData.share.groups[key]);
        industryData.share.weeks.forEach((_, i) => {
          const total = layers.reduce((sum, l) => sum + l[metric][i], 0);
          expect(total).toBeCloseTo(100, 0);
        });
      });
    }
  }
});

describe("long-term stacks", () => {
  for (const key of ["open_weight_share", "providers_used"] as const) {
    test(`${key} sums to ~100 each week`, () => {
      const { weeks, [key]: series } = industryData.long_term;
      weeks.forEach((_, i) => {
        const total = series.reduce((sum, s) => sum + s.values[i], 0);
        expect(total).toBeCloseTo(100, 0);
      });
    });
  }

  test("at-least layers add up the buckets and leave out single-provider", () => {
    const series = [
      { label: "4+ providers", color: "#000001", values: [10, 20] },
      { label: "3 providers", color: "#000002", values: [15, 15] },
      { label: "2 providers", color: "#000003", values: [25, 25] },
      { label: "1 provider", color: "#000004", values: [50, 40] },
    ];
    const layers = getAtLeastLayers(series, "Companies using");
    expect(layers.map((l) => l.label)).toEqual([
      "4+ providers",
      "3+ providers",
      "2+ providers",
    ]);
    expect(layers.map((l) => l.values)).toEqual([
      [10, 20],
      [25, 35],
      [50, 60],
    ]);
    // The widest layer comes from the single-provider bucket, not the sum.
    const rounded = getAtLeastLayers(
      series.map((s, i) =>
        i < 3 ? { ...s, values: s.values.map((v) => v - 0.04) } : s,
      ),
      "x",
    );
    expect(rounded.at(-1)!.values).toEqual([50, 60]);
  });

  test("2+ providers is everyone not on a single provider", () => {
    const { providers_used: buckets } = industryData.long_term;
    const twoPlus = getAtLeastLayers(buckets, "x").at(-1)!;
    const single = buckets.at(-1)!;
    twoPlus.values.forEach((v, i) =>
      expect(v + single.values[i]).toBeCloseTo(100, 0),
    );
  });

  test("legend lists the top of the stack first under one heading", () => {
    const legend = getLegendGroups(
      getSeriesLayers(industryData.long_term.providers_used, "Providers used"),
    );
    expect(legend).toHaveLength(1);
    expect(legend[0].provider).toBe("Providers used");
    expect(legend[0].items.map((i) => i.label)).toEqual([
      "1 provider",
      "2 providers",
      "3 providers",
      "4+ providers",
    ]);
  });
});

describe("industry data", () => {
  test("wallet data is not flagged as placeholder", () => {
    expect(industryData.share.wallet_placeholder).not.toBe(true);
  });

  /**
   * Machado-Oliveira-Fernandes (2009) severity-1.0 color-vision-deficiency
   * simulation, then Euclidean distance in OKLab x100 - the same metric the
   * dataviz palette validator uses. RGB distance cannot replace this: red and
   * green sit far apart in RGB yet collapse onto each other for deuteranopes.
   */
  const CVD_MATRICES = {
    protan: [
      [0.152286, 1.052583, -0.204868],
      [0.114503, 0.786281, 0.099216],
      [-0.003882, -0.048116, 1.051998],
    ],
    deutan: [
      [0.367322, 0.860646, -0.227968],
      [0.280085, 0.672501, 0.047413],
      [-0.01182, 0.04294, 0.968881],
    ],
  };
  const toLinear = (hex: string) =>
    [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const toOklab = ([r, g, b]: number[]) => {
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  };
  const deltaE = (a: string, b: string, kind?: keyof typeof CVD_MATRICES) => {
    const project = (hex: string) => {
      const rgb = toLinear(hex);
      if (!kind) return toOklab(rgb);
      return toOklab(
        CVD_MATRICES[kind].map((row) =>
          Math.max(
            0,
            Math.min(
              1,
              row.reduce((sum, w, i) => sum + w * rgb[i], 0),
            ),
          ),
        ),
      );
    };
    const [x, y] = [project(a), project(b)];
    return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
  };

  const effectiveProviderColors = (group: ShareGroup) => {
    const brandColors = Object.fromEntries(
      getFamilies(models).map(({ label, color }) => [label, color]),
    );
    return getProviderOrder(group).map((name) => {
      const provider = group.providers.find((p) => p.name === name);
      return { name, color: brandColors[name] ?? provider?.color ?? "" };
    });
  };

  /**
   * Compares the shades actually drawn, not the base hues. Two families can
   * clear the gate on their base hue yet still collide once each is spread
   * into a light-to-dark ramp - light orange and light teal, for instance,
   * converge even though #eb6834 and #1baf7a do not.
   */
  const familyShades = (group: ShareGroup, provider: string, color: string) =>
    getModelShades(
      color,
      group.series.filter((s) => s.provider === provider).length,
    );

  const closestShadePair = (a: string[], b: string[]) => {
    let normal = Infinity;
    let cvd = Infinity;
    for (const x of a)
      for (const y of b) {
        normal = Math.min(normal, deltaE(x, y));
        cvd = Math.min(cvd, deltaE(x, y, "protan"), deltaE(x, y, "deutan"));
      }
    return { normal, cvd };
  };

  /**
   * Stack order is data-driven (descending token share), so any two families
   * can end up adjacent after a refresh - the 2026-10-05 data moved DeepSeek
   * next to GPT-OSS, two warm hues that sit at 8.6. There is therefore no
   * adjacency-specific bar to hold: the only stable invariant is the
   * all-pairs floor asserted below, which adjacency is a subset of. This test
   * pins the measured adjacency so a palette or shade-ramp change that makes
   * neighbours worse fails loudly instead of sliding.
   */
  test("neighbouring families in the stack stay distinct once shaded", () => {
    for (const group of Object.values(industryData.share.groups)) {
      const stack = effectiveProviderColors(group).map(({ name, color }) => ({
        name,
        shades: familyShades(group, name, color),
      }));
      for (let i = 0; i + 1 < stack.length; i++) {
        const [a, b] = [stack[i], stack[i + 1]];
        const { normal } = closestShadePair(a.shades, b.shades);
        expect(
          normal,
          `${a.name} vs ${b.name} (normal vision)`,
        ).toBeGreaterThanOrEqual(8);
      }
    }
  });

  /**
   * 8.4 is the measured ceiling, not a preference: with nine families each
   * spread into a 3-6 step ramp, no assignment of the eight brand hues gets
   * every pair further apart (solid one-colour-per-provider bands reach 15.6).
   * Colorblind separation is unreachable at this family count for the same
   * reason, so the stack leans on its labelled legend and hover values.
   */
  test("every provider pair in a group is distinct for normal vision", () => {
    for (const group of Object.values(industryData.share.groups)) {
      const colors = effectiveProviderColors(group);
      colors.forEach((a, i) =>
        colors.slice(i + 1).forEach((b) => {
          expect(
            deltaE(a.color, b.color),
            `${a.name} vs ${b.name} (${a.color} vs ${b.color})`,
          ).toBeGreaterThanOrEqual(8);
        }),
      );
    }
  });

  test("long-term stack neighbours stay distinct, including for colorblind readers", () => {
    for (const series of [
      industryData.long_term.open_weight_share,
      industryData.long_term.providers_used,
    ])
      for (let i = 0; i + 1 < series.length; i++) {
        const [a, b] = [series[i].color, series[i + 1].color];
        const pair = `${series[i].label} vs ${series[i + 1].label}`;
        expect(deltaE(a, b), pair).toBeGreaterThanOrEqual(8);
        expect(
          Math.min(deltaE(a, b, "protan"), deltaE(a, b, "deutan")),
          `${pair} (colorblind)`,
        ).toBeGreaterThanOrEqual(8);
      }
  });

  test("palest shade of every provider still reads against a white card", () => {
    const luminance = (hex: string) => {
      const [r, g, b] = toLinear(hex);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const group of Object.values(industryData.share.groups)) {
      for (const { name, color } of effectiveProviderColors(group)) {
        const modelCount = group.series.filter(
          (s) => s.provider === name,
        ).length;
        const palest = getModelShades(color, modelCount)[0];
        const contrast = 1.05 / (luminance(palest) + 0.05);
        expect(
          contrast,
          `${name} palest shade ${palest}`,
        ).toBeGreaterThanOrEqual(2);
      }
    }
  });

  test("Kimi K3 and Kimi K3.1 Pro read as different shades", () => {
    const moonshot = industryData.share.groups.open_source.series.filter(
      ({ provider }) => provider === "Moonshot",
    );
    const brand = getFamilies(models).find(
      ({ label }) => label === "Moonshot",
    )?.color;
    if (!brand) throw new Error("No Moonshot family in the benchmark data");
    const shades = getModelShades(brand, moonshot.length);
    const shadeOf = (label: string) =>
      shades[moonshot.findIndex((s) => s.label === label)];
    expect(
      deltaE(shadeOf("Kimi K3"), shadeOf("Kimi K3.1 Pro")),
    ).toBeGreaterThanOrEqual(20);
  });
});

describe("getBestPerModel", () => {
  test("keeps the harness closest to the frontier for each model", () => {
    const pool = [
      makeModel("Cheap (codex)", 80, 0.1),
      makeModel("Top (codex)", 95, 10),
      // On the frontier vs well below it: the frontier harness wins.
      makeModel("Mid (claude code)", 90, 1),
      makeModel("Mid (codex)", 82, 1),
      // Neither is on the frontier; the one nearer the line wins.
      makeModel("Off (claude code)", 70, 5),
      makeModel("Off (codex)", 85, 5),
    ];
    expect(getBestPerModel(pool).map((m) => m.name)).toEqual([
      "Cheap (codex)",
      "Top (codex)",
      "Mid (claude code)",
      "Off (codex)",
    ]);
  });

  test("returns one configuration per model on the real benchmark", () => {
    const best = getBestPerModel(models);
    const names = best.map((m) => m.name.replace(/\s+\([^)]*\)$/, ""));
    expect(new Set(names).size).toBe(names.length);
    const all = new Set(
      getPricedModels(models).map((m) => m.name.replace(/\s+\([^)]*\)$/, "")),
    );
    expect(new Set(names)).toEqual(all);
  });
});

describe("getTopModelPanels", () => {
  const pool = [
    { ...makeModel("A (codex)", 95, 3, "Codex"), avg_latency_min: 20 },
    // Worse and dearer than A's Codex run, so the chart shows Codex, but faster.
    {
      ...makeModel("A (claude code)", 70, 5, "Claude Code"),
      avg_latency_min: 4,
    },
    { ...makeModel("B (codex)", 92, 2, "Codex"), avg_latency_min: 5 },
    { ...makeModel("C (codex)", 85, 0.5, "Codex"), avg_latency_min: null },
    { ...makeModel("D (codex)", 80, 0, "Codex"), avg_latency_min: 1 },
  ];

  test("ranks each metric on its own, one bar per model", () => {
    const panels = getTopModelPanels(pool, 3);
    expect(panels.quality.map((b) => b.label)).toEqual(["A", "B", "C"]);
    expect(panels.time.map((b) => b.label)).toEqual(["D", "B", "A"]);
    expect(panels.cost.map((b) => b.label)).toEqual(["C", "B", "A"]);
    expect(panels.missingTime).toEqual(["C"]);
  });

  test("ranks the run the chart shows, not the best value per metric", () => {
    const chartRun = getBestPerModel(pool).find((m) => m.name.startsWith("A "));
    expect(chartRun?.harness).toBe("Codex");
    const panels = getTopModelPanels(pool, 3);
    const a = (bars: { label: string }[]) => bars.find((b) => b.label === "A");
    expect(a(panels.quality)).toMatchObject({ harness: "Codex", value: 95 });
    expect(a(panels.time)).toMatchObject({ harness: "Codex", value: 20 });
    expect(a(panels.cost)).toMatchObject({ harness: "Codex", value: 3 });
  });

  test("an unpriced model keeps its row in quality and time only", () => {
    const panels = getTopModelPanels(pool, 5);
    expect(panels.quality.map((b) => b.label)).toContain("D");
    expect(panels.time[0]).toMatchObject({ label: "D", value: 1 });
    expect(panels.cost.map((b) => b.label)).not.toContain("D");
  });

  test("every model tied at the cutoff is shown, ordered by name", () => {
    const tied = [
      makeModel("Zed (codex)", 90, 1),
      makeModel("Amy (codex)", 90, 2),
      makeModel("Top (codex)", 99, 3),
      makeModel("Low (codex)", 80, 0.5),
    ];
    const panels = getTopModelPanels(tied, 2);
    expect(panels.quality.map((b) => b.label)).toEqual(["Top", "Amy", "Zed"]);
  });

  test("a third harness, Antigravity, is ranked like the other two", () => {
    const three = [
      { ...makeModel("G (codex)", 80, 2, "Codex"), avg_latency_min: 9 },
      {
        ...makeModel("G (claude code)", 78, 2.5, "Claude Code"),
        avg_latency_min: 8,
      },
      // Better and cheaper than both: the chart shows it, with no timing data.
      makeModel("G (antigravity)", 95, 1, "Antigravity"),
      { ...makeModel("M (codex)", 85, 3, "Codex"), avg_latency_min: 5 },
    ];
    expect(getBestPerModel(three).map((m) => m.name)).toContain(
      "G (antigravity)",
    );
    const panels = getTopModelPanels(three, 10);
    expect(panels.quality[0]).toMatchObject({
      label: "G",
      harness: "Antigravity",
      value: 95,
    });
    expect(panels.time.map((b) => b.label)).toEqual(["M"]);
    expect(panels.missingTime).toEqual(["G"]);
  });

  // The Nov 28, 2026 page, pinned: these name its exact rows, so they read a
  // frozen copy (public main fcef2d2), not the live data a run updates.
  describe("on the Nov 28, 2026 benchmark (pinned)", () => {
    const models = nov28.models;
    const panels = getTopModelPanels(models, 10);

    test("quality has 10 rows: Hydrogen 3rd in Antigravity, no tie at 10th", () => {
      expect(panels.quality).toHaveLength(10);
      expect(panels.quality[2]).toMatchObject({
        label: "Gemini 4 Hydrogen",
        harness: "Antigravity",
        value: 94.3,
      });
      expect(panels.quality.map((b) => b.label)).not.toContain(
        "Claude Opus 5.5",
      );
    });

    test("time and cost have no tie at the cutoff: 10 rows each", () => {
      expect(panels.time).toHaveLength(10);
      expect(panels.cost).toHaveLength(10);
    });

    test("the Antigravity runs have no timing, so they're named, not ranked", () => {
      expect(
        [...panels.missingTime].sort((a, b) => a.localeCompare(b)),
      ).toEqual([
        "Gemini 4 carbon",
        "Gemini 4 Hydrogen",
        "Gemini 4 Neon",
        "Muse Ember 1.0",
      ]);
      expect(panels.time.map((b) => b.label)).not.toContain(
        "Gemini 4 Hydrogen",
      );
    });

    test("ties within the list are ordered by name", () => {
      const at = (v: number) =>
        panels.quality.filter((b) => b.value === v).map((b) => b.label);
      expect(at(93.1)).toEqual(["DeepSeek V4.1 Flash 1017", "GLM 5.3"]);
      expect(at(92.6)).toEqual(["Claude Fable 5.2", "Claude Sonnet 5.5"]);
      expect(at(91.4)).toEqual(["Kimi K3.1 Pro", "Muse Ember 1.0"]);
    });

    test("every row is the run the chart shows", () => {
      const chart = new Map(
        getBestPerModel(models).map((m) => [
          m.name.replace(/\s+\([^)]*\)$/, ""),
          m.harness,
        ]),
      );
      for (const bars of [panels.quality, panels.time, panels.cost])
        for (const b of bars) expect(b.harness).toBe(chart.get(b.label));
    });
  });
});

describe("getTopModelPanels on the live benchmark", () => {
  const panels = getTopModelPanels(models, 10);

  test("each list is in order: best value first, ties by name", () => {
    const sorted = (bars: { label: string; value: number }[], best: 1 | -1) =>
      bars.every((b, i) => {
        if (i === 0) return true;
        const a = bars[i - 1];
        return (
          best * (a.value - b.value) > 0 ||
          (a.value === b.value && a.label.localeCompare(b.label) <= 0)
        );
      });
    expect(panels.quality.length).toBeGreaterThan(0);
    expect(sorted(panels.quality, 1)).toBe(true);
    expect(sorted(panels.time, -1)).toBe(true);
    expect(sorted(panels.cost, -1)).toBe(true);
  });
});

describe("getLabeledNames", () => {
  const priced = getBestPerModel(models);
  const pareto = getParetoNames(priced);

  test("with no filter, only frontier points are labeled", () => {
    const { names, all } = getLabeledNames(priced, pareto, []);
    expect(all).toBe(false);
    expect([...names].sort()).toEqual([...pareto].sort());
  });

  test("a filter leaving few points labels every visible point", () => {
    const pool = [
      makeModel("A1", 90, 1, "h", "A"),
      makeModel("A2", 80, 2, "h", "A"),
      makeModel("B1", 95, 0.5, "h", "B"),
    ];
    const { names, all } = getLabeledNames(pool, ["B1"], ["A"]);
    expect(all).toBe(true);
    expect([...names].sort()).toEqual(["A1", "A2"]);
  });

  test("a filter leaving more than the cap labels only its frontier points", () => {
    const pool = Array.from({ length: LABEL_ALL_MAX + 1 }, (_, i) =>
      makeModel(`A${i}`, 80 + i, 1 + i, "h", "A"),
    );
    const { names, all } = getLabeledNames(pool, ["A0", "A3"], ["A"]);
    expect(all).toBe(false);
    expect([...names].sort()).toEqual(["A0", "A3"]);
  });

  test("the frontier stays global: a family's best point isn't labeled as frontier", () => {
    const pool = [
      ...Array.from({ length: LABEL_ALL_MAX + 1 }, (_, i) =>
        makeModel(`A${i}`, 80 + i * 0.1, 5 + i, "h", "A"),
      ),
      makeModel("B1", 99, 0.5, "h", "B"),
    ];
    const { names } = getLabeledNames(pool, ["B1"], ["A"]);
    expect(names.size).toBe(0);
  });
});

describe("isNewThisWeek and getNewModels", () => {
  const row = (
    name: string,
    quality: number,
    cost: number,
    published_through?: string,
    added?: string,
  ) => ({
    ...makeModel(name, quality, cost),
    ...(published_through ? { published_through } : {}),
    ...(added ? { added } : {}),
  });

  test("a row is new only in the update that first publishes it", () => {
    const neon = row("Neon (codex)", 91, 4, "2026-11-22", "2026-11-19");
    expect(isNewThisWeek(neon, "2026-11-22")).toBe(true);
    expect(isNewThisWeek(neon, "2026-11-29")).toBe(false);
    expect(isNewThisWeek(row("Old (codex)", 90, 1), "2026-11-22")).toBe(false);
  });

  test("new shown points, highest quality first, with their run date", () => {
    const pool = [
      row("Old (codex)", 90, 1),
      row("NewA (codex)", 85, 3, "2026-11-22", "2026-11-19"),
      row("NewB (codex)", 92, 4, "2026-11-22", "2026-11-19"),
      row("LastWeek (codex)", 93, 2, "2026-11-15", "2026-11-12"),
    ];
    expect(getNewModels(pool, pool, "2026-11-22")).toEqual({
      names: ["NewB (codex)", "NewA (codex)"],
      added: "2026-11-19",
      addedBy: { "NewB (codex)": "2026-11-19", "NewA (codex)": "2026-11-19" },
    });
    expect(getNewModels(pool, pool, "2026-11-29")).toEqual({
      names: [],
      added: null,
      addedBy: {},
    });
  });

  test("a week with two runs: latest run first, each name with its own date", () => {
    // Last run's rows are still new in the data week when this run's arrive.
    const pool = [
      row("Earlier A (codex)", 88.4, 2.6, "2026-10-25", "2026-10-21"),
      row("Earlier B (codex)", 86.7, 3.1, "2026-10-25", "2026-10-21"),
      row("Later A (claude code)", 87.9, 1.7, "2026-10-25", "2026-10-24"),
      row("Later B (claude code)", 87.2, 2.3, "2026-10-25", "2026-10-24"),
    ];
    const got = getNewModels(pool, pool, "2026-10-25");
    expect(got.names).toEqual([
      "Later A (claude code)",
      "Later B (claude code)",
      "Earlier A (codex)",
      "Earlier B (codex)",
    ]);
    expect(got.added).toBe("2026-10-24");
    expect(got.addedBy["Earlier A (codex)"]).toBe("2026-10-21");
    expect(got.addedBy["Later A (claude code)"]).toBe("2026-10-24");
  });

  test("the shown point counts when another harness row is the new one", () => {
    const pool = [
      row("New (claude code)", 88, 5, "2026-11-22", "2026-11-19"),
      row("New (codex)", 91, 2),
    ];
    expect(getNewModels(pool, [pool[1]], "2026-11-22").names).toEqual([
      "New (codex)",
    ]);
  });
});

describe("getScatterNote", () => {
  const copy = {
    note: "Base.",
    note_filtered: "Filtered.",
    note_new: "Points marked New were added in the {date} benchmark run.",
    note_new_unlabeled: "New in the {date} benchmark run: {names}.",
  };
  const note = (all: boolean, newNames: string[], unlabeled: string[] | null) =>
    getScatterNote(copy, {
      all,
      newNames,
      unlabeled,
      addedLabel: newNames.length ? "Nov 19, 2026" : null,
    });

  test("no new point, no sentence", () => {
    expect(note(false, [], [])).toBe("Base.");
  });

  test("every new point named on the chart: the 'Points marked New' line", () => {
    expect(note(false, ["A"], [])).toBe(
      "Base. Points marked New were added in the Nov 19, 2026 benchmark run.",
    );
    expect(note(true, ["A"], [])).toBe(
      "Filtered. Points marked New were added in the Nov 19, 2026 benchmark run.",
    );
  });

  test("any new point without a name (or not placed yet): name them all", () => {
    expect(
      note(false, ["Gemini 4 Neon (codex)"], ["Gemini 4 Neon (codex)"]),
    ).toBe(
      "Base. New in the Nov 19, 2026 benchmark run: Gemini 4 Neon (codex).",
    );
    expect(note(false, ["A", "B", "C"], ["C"])).toBe(
      "Base. New in the Nov 19, 2026 benchmark run: A, B, and C.",
    );
    expect(note(false, ["A", "B", "C", "D", "E"], ["E"])).toBe(
      "Base. New in the Nov 19, 2026 benchmark run: A, B, C, and 2 more.",
    );
    expect(note(false, ["A", "B"], null)).toBe(
      "Base. New in the Nov 19, 2026 benchmark run: A and B.",
    );
  });
});

describe("getScatterNote across two runs", () => {
  const copy = {
    note: "Base.",
    note_new: "Points marked New were added in the {date} benchmark run.",
    note_new_unlabeled: "New in the {date} benchmark run: {names}.",
  };
  const addedLabels = {
    "Later A": "Oct 24, 2026",
    "Later B": "Oct 24, 2026",
    "Earlier A": "Oct 21, 2026",
    "Earlier B": "Oct 21, 2026",
    "Earlier C": "Oct 21, 2026",
  };
  const newNames = [
    "Later A",
    "Later B",
    "Earlier A",
    "Earlier B",
    "Earlier C",
  ];

  test("names each run's models under that run's own date, latest first", () => {
    for (const unlabeled of [[], ["Earlier B", "Earlier C"], null])
      expect(
        getScatterNote(copy, {
          all: false,
          newNames,
          unlabeled,
          addedLabel: "Oct 24, 2026",
          addedLabels,
        }),
      ).toBe(
        "Base. New in the Oct 24, 2026 benchmark run: Later A and Later B. " +
          "New in the Oct 21, 2026 benchmark run: Earlier A, Earlier B, and Earlier C.",
      );
  });

  test("one run among the visible points: the usual sentence", () => {
    expect(
      getScatterNote(copy, {
        all: false,
        newNames: ["Earlier A"],
        unlabeled: [],
        addedLabel: "Oct 24, 2026",
        addedLabels,
      }),
    ).toBe(
      "Base. Points marked New were added in the Oct 21, 2026 benchmark run.",
    );
  });
});

describe("NEW_CALLOUT_OPTIONS", () => {
  test("names up to NEW_LABEL_MAX and gives a boxed-in point a longer leader", () => {
    // The page, the share card and the factory's email card all pass these.
    expect(NEW_CALLOUT_OPTIONS).toEqual({
      names: true,
      max: NEW_LABEL_MAX,
      far: true,
    });
  });
});

describe("newCalloutOrder", () => {
  test("new points in newNames order first, then the rest by quality", () => {
    const points = [
      { name: "Earlier A", quality: 88.4 },
      { name: "Old", quality: 96 },
      { name: "Later A", quality: 87.9 },
      { name: "Later B", quality: 87.2 },
      { name: "Older", quality: 80 },
    ];
    expect(
      newCalloutOrder(points, ["Later A", "Later B", "Earlier A"]),
    ).toEqual([2, 3, 0, 1, 4]);
    // With no new points, it's the old highest-quality-first order.
    expect(newCalloutOrder(points, [])).toEqual([1, 0, 2, 3, 4]);
  });
});

describe("getScatterNote on phones", () => {
  const copy = {
    note: "Base. Labeled points are on the frontier.",
    note_filtered: "Filtered. Labels show every model.",
    note_new: "Points marked New were added in the {date} benchmark run.",
    note_new_unlabeled: "New in the {date} benchmark run: {names}.",
    note_phone: "Base. Points on the dashed line are on the frontier.",
    note_filtered_phone: "Filtered. The dashed line is still the frontier.",
  };
  const phone = (all: boolean, newNames: string[]) =>
    getScatterNote(copy, {
      all,
      phone: true,
      newNames,
      unlabeled: newNames,
      addedLabel: newNames.length ? "Nov 19, 2026" : null,
    });

  test("never mentions labels, and names every new model", () => {
    expect(phone(false, [])).toBe(
      "Base. Points on the dashed line are on the frontier.",
    );
    expect(phone(false, ["Gemini 4 Neon (codex)"])).toBe(
      "Base. Points on the dashed line are on the frontier. New in the Nov 19, 2026 benchmark run: Gemini 4 Neon (codex).",
    );
  });

  test("with a family filter on, it still names the new models", () => {
    expect(phone(true, ["Gemini 4 Neon (codex)"])).toBe(
      "Filtered. The dashed line is still the frontier. New in the Nov 19, 2026 benchmark run: Gemini 4 Neon (codex).",
    );
  });
});

describe("placeNewCallouts", () => {
  const area = { left: 0, top: 0, right: 400, bottom: 300 };
  const pt = (x: number, y: number, isNew = false, labeled = false) => ({
    x,
    y,
    marker: 24,
    isNew,
    labeled,
  });
  const size = { fullWidth: () => 120, newWidth: 30, height: 16 };
  const overlaps = (
    a: { left: number; top: number; right: number; bottom: number },
    b: { left: number; top: number; right: number; bottom: number },
  ) =>
    a.left < b.right &&
    b.left < a.right &&
    a.top < b.bottom &&
    b.top < a.bottom;

  test("leads away from the nearest neighbour and names the model", () => {
    // Neighbour below-left, like Gemini 4 carbon under Neon.
    const [c] = placeNewCallouts(
      [pt(200, 100, true), pt(191, 116)],
      [0, 1],
      [],
      area,
      size,
      { names: true, max: 3 },
    );
    expect(c.kind).toBe("callout");
    if (c.kind !== "callout") return;
    expect(c.leader.x1).toBeGreaterThan(200);
    expect(c.text.align).toBe("left");
    expect(
      overlaps(c.box, { left: 177, top: 102, right: 205, bottom: 130 }),
    ).toBe(false);
  });

  test("a new point with its own label gets a prefix, not a leader", () => {
    const [c] = placeNewCallouts(
      [pt(200, 100, true, true)],
      [0],
      [],
      area,
      size,
      {
        names: true,
        max: 3,
      },
    );
    expect(c.kind).toBe("prefix");
  });

  test("past the cap, or on phones, it falls back to 'New' only", () => {
    const items = [pt(100, 60, true), pt(300, 200, true)];
    const capped = placeNewCallouts(items, [0, 1], [], area, size, {
      names: true,
      max: 1,
    });
    expect(capped.map((c) => c.kind)).toEqual(["callout", "new-only"]);
    const phone = placeNewCallouts(items, [0, 1], [], area, size, {
      names: false,
      max: 0,
    });
    expect(phone.map((c) => c.kind)).toEqual(["new-only", "new-only"]);
  });

  // Neon over carbon with Fable 5.2 above-right, as on the Nov 19 page.
  const neonPair = (scale: number, marker: number) => {
    const at = (x: number, y: number, isNew = false) => ({
      x: x * scale,
      y: y * scale,
      marker,
      isNew,
      labeled: false,
    });
    return [at(983, 137, true), at(974, 152), at(1045, 119), at(893, 112)];
  };
  const own = (
    items: ReturnType<typeof neonPair>,
    c: ReturnType<typeof placeNewCallouts>[number],
  ) => {
    if (c.kind !== "callout" && c.kind !== "new-only") return false;
    const edgeBox = (o: (typeof items)[number]) =>
      Math.hypot(
        Math.max(c.box.left - o.x, 0, o.x - c.box.right),
        Math.max(c.box.top - o.y, 0, o.y - c.box.bottom),
      ) -
      o.marker / 2;
    const edgeStart = (o: (typeof items)[number]) =>
      Math.hypot(c.leader.x0 - o.x, c.leader.y0 - o.y) - o.marker / 2;
    // The leader starts clearly nearer Neon (3 px), and the label sits clear of other logos.
    return items
      .slice(1)
      .every((o) => edgeStart(o) >= edgeStart(items[0]) + 3 && edgeBox(o) >= 4);
  };
  const wide = { left: 0, top: 0, right: 1400, bottom: 400 };

  test("desktop: Neon's callout is clearly Neon's, not carbon's", () => {
    const items = neonPair(1, 24);
    const [c] = placeNewCallouts(items, [0, 1, 2, 3], [], wide, size, {
      names: true,
      max: 3,
    });
    expect(c.kind).toBe("callout");
    expect(own(items, c)).toBe(true);
  });

  test("phone: Neon gets a level leader from its own tip, never one that reads as carbon's", () => {
    // Phone (390): logos 18 px.
    const at = (x: number, y: number, isNew = false) => ({
      x,
      y,
      marker: 18,
      isNew,
      labeled: false,
    });
    const items = [
      at(259, 417, true),
      at(257, 433),
      at(271, 400),
      at(242, 394),
    ];
    const area = { left: 0, top: 300, right: 340, bottom: 520 };
    const phone = { ...size, newWidth: 26 };
    const [c] = placeNewCallouts(items, [0, 1, 2, 3], [], area, phone, {
      names: false,
      max: 0,
      level: true,
    });
    expect(c.kind).toBe("new-only");
    if (c.kind !== "new-only") return;
    expect(c.leader.y0).toBeCloseTo(items[0].y);
    expect(c.leader.x0).toBeGreaterThan(items[0].x + items[0].marker / 2);
    expect(c.leader.y1).toBeLessThanOrEqual(items[0].y);
    expect(own(items, c)).toBe(true);
    // The old diagonal from the lower-right flank is refused by the guard.
    const [diag] = placeNewCallouts(items, [0, 1, 2, 3], [], area, phone, {
      names: false,
      max: 0,
    });
    expect(diag.kind === "none" || own(items, diag)).toBe(true);
  });

  test("no part of a leader passes within 3 px of another logo, between its ends too", () => {
    // Sampled points along this leader pass, but its interior comes
    // 2.396 px from the second neighbour's edge.
    const items = [pt(100, 100, true), pt(92, 84), pt(100.7008, 123.328)];
    const placed = placeNewCallouts(items, [0, 1, 2], [], area, size, {
      names: true,
      max: 3,
    });
    const c = placed[0];
    // The down-right spot is refused; the callout moves up-right instead.
    expect(c.kind).toBe("callout");
    if (c.kind !== "callout") return;
    expect(c.leader.y1).toBeLessThan(c.leader.y0);
    const segEdge = (
      o: (typeof items)[number],
      ax: number,
      ay: number,
      bx: number,
      by: number,
    ) => {
      const dx = bx - ax;
      const dy = by - ay;
      const t = Math.max(
        0,
        Math.min(
          1,
          ((o.x - ax) * dx + (o.y - ay) * dy) / (dx * dx + dy * dy || 1),
        ),
      );
      return (
        Math.hypot(o.x - (ax + t * dx), o.y - (ay + t * dy)) - o.marker / 2
      );
    };
    const { x0, y0, x1, y1, x2, y2 } = c.leader;
    for (const o of items.slice(1)) {
      expect(segEdge(o, x0, y0, x1, y1)).toBeGreaterThanOrEqual(3);
      expect(segEdge(o, x1, y1, x2, y2)).toBeGreaterThanOrEqual(3);
    }
  });

  // The cost-vs-quality chart on phones, as the Nov 28, 2026 benchmark run
  // draws it (logo centres from the built page at 390 and 360; [x, y, new]).
  // Index 12 is Gemini 4 carbon, 13 Hydrogen, 15 Neon, all new that week.
  const phoneCharts: Record<
    string,
    {
      area: { left: number; top: number; right: number; bottom: number };
      points: number[][];
    }
  > = {
    // 390: chart area left 64.2, top 10.5, right 305.5, bottom 354.9
    390: {
      area: { left: 64.2, top: 10.5, right: 305.5, bottom: 354.9 },
      points: [
        [84.4, 129.0],
        [165.9, 277.7],
        [209.4, 80.8],
        [194.1, 129.0],
        [212.8, 254.3],
        [95.7, 160.7],
        [123.3, 160.7],
        [165.4, 191.0],
        [126.5, 160.7],
        [224.5, 105.6],
        [136.6, 160.7],
        [278.8, 246.1],
        [247.1, 135.9, 1],
        [200.8, 89.0, 1],
        [271.7, 207.5],
        [215.7, 120.7, 1],
        [195.6, 105.6],
        [262.9, 65.6],
        [253.7, 112.4],
        [132.6, 215.8],
        [193.5, 135.9],
        [168.0, 112.4],
        [165.5, 317.7],
      ],
    },
    // 360: chart area left 64.2, top 10.5, right 275.5, bottom 353.2
    360: {
      area: { left: 64.2, top: 10.5, right: 275.5, bottom: 353.2 },
      points: [
        [81.9, 128.4],
        [153.3, 276.4],
        [191.3, 80.4],
        [177.9, 128.4],
        [194.4, 253.1],
        [91.7, 159.9],
        [115.9, 159.9],
        [152.8, 190.1],
        [118.8, 159.9],
        [204.6, 105.1],
        [127.6, 159.9],
        [252.2, 244.9],
        [224.3, 135.2, 1],
        [183.8, 88.6, 1],
        [245.9, 206.5],
        [196.9, 120.2, 1],
        [179.3, 105.1],
        [238.2, 65.3],
        [230.2, 111.9],
        [124.1, 214.7],
        [177.4, 135.2],
        [155.1, 111.9],
        [152.9, 316.2],
      ],
    },
  };
  const phoneSize = { fullWidth: () => 0, newWidth: 25, height: 15.4 };
  const phoneCallouts = (width: string, far: boolean) => {
    const { area, points } = phoneCharts[width];
    const items = points.map(([x, y, isNew]) => ({
      x,
      y,
      marker: 18,
      isNew: isNew === 1,
      labeled: false,
    }));
    const order = items
      .map((_, i) => i)
      .sort((a, b) => items[a].y - items[b].y);
    return {
      items,
      out: placeNewCallouts(items, order, [], area, phoneSize, {
        names: false,
        max: 0,
        level: true,
        far,
      }),
    };
  };

  test("phone 390: boxed-in Neon gets a longer leader that starts at Neon", () => {
    const { items, out } = phoneCallouts("390", true);
    const neon = out[15];
    expect(neon.kind).toBe("new-only");
    if (neon.kind !== "new-only") return;
    const edge = (o: (typeof items)[number], x: number, y: number) =>
      Math.hypot(x - o.x, y - o.y) - o.marker / 2;
    const own = edge(items[15], neon.leader.x0, neon.leader.y0);
    const gap = (
      a: { left: number; top: number; right: number; bottom: number },
      x: number,
      y: number,
    ) =>
      Math.hypot(
        Math.max(a.left - x, 0, x - a.right),
        Math.max(a.top - y, 0, y - a.bottom),
      );
    items.forEach((o, j) => {
      if (j === 15) return;
      // Nearer Neon's edge by 3 px, and "New" 8 px clear of every other logo.
      expect(edge(o, neon.leader.x0, neon.leader.y0)).toBeGreaterThanOrEqual(
        own + 3,
      );
      expect(gap(neon.box, o.x, o.y) - o.marker / 2).toBeGreaterThanOrEqual(8);
    });
    // Clear of Hydrogen's and carbon's callouts: their text, and their leaders.
    for (const k of [12, 13]) {
      const c = out[k];
      if (c.kind !== "new-only") throw new Error(`no callout for ${k}`);
      expect(
        Math.hypot(
          Math.max(neon.box.left - c.box.right, 0, c.box.left - neon.box.right),
          Math.max(neon.box.top - c.box.bottom, 0, c.box.top - neon.box.bottom),
        ),
      ).toBeGreaterThanOrEqual(8);
      // Neon's leader is vertical: no point of it is inside or within 3 px of their text.
      for (let y = neon.leader.y0; y <= neon.leader.y1; y += 0.5)
        expect(gap(c.box, neon.leader.x0, y)).toBeGreaterThanOrEqual(3);
    }
    // The shortest longer leader: 5 half-logos, straight down.
    expect(neon.leader.x1).toBeCloseTo(items[15].x);
    expect(neon.leader.y1).toBeCloseTo(items[15].y + 5 * 9);
  });

  test("phone 360: Neon gets nothing, because carbon's callout fills the room below it", () => {
    // At 360 carbon's own "New" leads down-left into the space under Neon.
    // Every longer leader for Neon would cross that leader or run through
    // that "New", so nothing is drawn and the note names Neon.
    const { out } = phoneCallouts("360", true);
    expect(out[15].kind).toBe("none");
  });

  for (const width of ["390", "360"]) {
    test(`phone ${width}: Hydrogen and carbon keep their short leaders`, () => {
      const before = phoneCallouts(width, false).out;
      const after = phoneCallouts(width, true).out;
      // Without the longer leaders Neon gets nothing, as before this change.
      expect(before[15].kind).toBe("none");
      expect(after[12]).toEqual(before[12]);
      expect(after[13]).toEqual(before[13]);
      expect(before[12].kind).toBe("new-only");
      expect(before[13].kind).toBe("new-only");
      after.forEach((c, i) => {
        if (i !== 15) expect(c).toEqual(before[i]);
      });
    });
  }

  test("phone: a fully boxed-in new point still gets nothing", () => {
    // Logos every 20 px in every direction, out past the longest leader.
    const items = [{ x: 200, y: 200, marker: 18, isNew: true, labeled: false }];
    for (let gx = -6; gx <= 6; gx++)
      for (let gy = -6; gy <= 6; gy++)
        if (gx || gy)
          items.push({
            x: 200 + gx * 20,
            y: 200 + gy * 20,
            marker: 18,
            isNew: false,
            labeled: false,
          });
    const [c] = placeNewCallouts(
      items,
      items.map((_, i) => i),
      [],
      { left: 0, top: 0, right: 400, bottom: 400 },
      phoneSize,
      { names: false, max: 0, level: true, far: true },
    );
    expect(c.kind).toBe("none");
  });

  test("with no room at all, nothing is drawn (the note names it)", () => {
    const [c] = placeNewCallouts(
      [pt(15, 15, true)],
      [0],
      [{ left: 0, top: 0, right: 400, bottom: 300 }],
      area,
      size,
      { names: true, max: 3 },
    );
    expect(c.kind).toBe("none");
  });
});

describe("placeLabels", () => {
  const area = { left: 0, top: 0, right: 400, bottom: 300 };
  const item = (x: number, y: number, priority: number, required = false) => ({
    x,
    y,
    width: 100,
    height: 14,
    marker: 24,
    priority,
    required,
  });
  const angles = (placements: ReturnType<typeof placeLabels>) =>
    placements.map((p) => (p.hidden ? "hidden" : p.angle));
  const markerBox = ({ x, y, marker }: ReturnType<typeof item>) => ({
    left: x - marker / 2,
    top: y - marker / 2,
    right: x + marker / 2,
    bottom: y + marker / 2,
  });
  const overlaps = (
    a: { left: number; top: number; right: number; bottom: number },
    b: { left: number; top: number; right: number; bottom: number },
  ) =>
    a.left < b.right &&
    b.left < a.right &&
    a.top < b.bottom &&
    b.top < a.bottom;

  test("puts labels on top when there is room", () => {
    expect(
      angles(placeLabels([item(100, 100, 1), item(300, 200, 0)], area, 10)),
    ).toEqual([-90, -90]);
  });

  test("moves a lower-priority label off a spot another label took", () => {
    expect(
      angles(placeLabels([item(100, 100, 1), item(150, 105, 0)], area, 10)),
    ).toEqual([-90, 0]);
  });

  test("keeps labels inside the chart area", () => {
    expect(angles(placeLabels([item(100, 10, 0)], area, 10))).toEqual([0]);
  });

  test("never covers another logo; a crowded label moves out with a leader", () => {
    const crowded = [
      item(100, 100, 3),
      item(150, 104, 2),
      item(100, 130, 1),
      item(40, 112, 0),
      item(160, 140, 0),
    ];
    const placements = placeLabels(crowded, area, 10);
    placements.forEach((p, i) => {
      if (p.hidden || !p.box) return;
      crowded.forEach((other, j) => {
        if (j !== i)
          expect(overlaps(p.box!, markerBox(other)), `${i} covers ${j}`).toBe(
            false,
          );
      });
    });
    expect(placements.some((p) => p.leader && !p.hidden)).toBe(true);
  });

  test("an unlabeled point gets no label but keeps its logo clear", () => {
    const placements = placeLabels(
      [item(100, 100, 1), { ...item(100, 70, 2), labeled: false }],
      area,
      10,
    );
    expect(placements[1].hidden).toBe(true);
    // The labeled point can't go on top: the unlabeled logo sits there.
    expect(placements[0].hidden).toBe(false);
    expect(placements[0].angle).not.toBe(-90);
  });

  test("hides an optional label with no clear spot but keeps a required one", () => {
    const boxedIn = (required: boolean) =>
      placeLabels(
        [
          item(200, 150, 0, required),
          ...[-60, -30, 0, 30, 60].flatMap((dx) =>
            [-60, -30, 0, 30, 60]
              .filter((dy) => dx !== 0 || dy !== 0)
              .map((dy) => ({ ...item(200 + dx * 3, 150 + dy, 0), width: 1 })),
          ),
        ],
        area,
        10,
      )[0];
    expect(boxedIn(false).hidden).toBe(true);
    expect(boxedIn(true).hidden).toBe(false);
  });
});

describe("weekly date labels", () => {
  test("a Monday week start ends on the Sunday six days later", () => {
    expect(weekEnd("2026-11-09")).toBe("2026-11-15");
    expect(weekEnd("2026-12-28")).toBe("2027-01-03");
    expect(formatDataThrough("2026-11-09")).toBe("Data through Nov 15, 2026");
  });

  test("benchmark runs keep their own run date", () => {
    expect(formatBenchmarkRun("2026-11-08")).toBe("Benchmark run Nov 8, 2026");
  });
});
