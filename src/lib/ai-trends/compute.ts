import type { BenchmarkModel, ShareGroup, StackSeries } from "./schema";

export type QualityAxis = { min: number; max: number };

export type StackLayer = {
  label: string;
  provider: string;
  color: string;
  token: number[];
  wallet: number[];
};

/** One stacked series as a chart draws it: a value per week. */
export type ChartLayer = {
  label: string;
  group: string;
  tooltip: string;
  color: string;
  values: number[];
};

export type LegendGroup = {
  provider: string;
  items: { label: string; color: string }[];
};

export type FamilyOption = { label: string; color: string };

export function getPricedModels(models: BenchmarkModel[]): BenchmarkModel[] {
  return models.filter((m) => m.cost > 0);
}

export function getParetoNames(models: BenchmarkModel[]): string[] {
  const pm = getPricedModels(models);
  return pm
    .filter(
      (m) =>
        !pm.some(
          (o) =>
            o !== m &&
            o.cost <= m.cost &&
            o.quality >= m.quality &&
            (o.cost < m.cost || o.quality > m.quality),
        ),
    )
    .map((m) => m.name);
}

/** Model name without its trailing harness tag, e.g. "GLM 5.3 (codex)" -> "GLM 5.3". */
function modelName(configName: string): string {
  return configName.replace(/\s+\([^)]*\)$/, "");
}

/**
 * Distance from a configuration to the frontier line as the chart draws it:
 * log10 cost on x and quality on y, each scaled to its spread so a decade of
 * cost and the quality range weigh the same.
 */
function frontierDistance(
  m: BenchmarkModel,
  frontier: BenchmarkModel[],
  span: { x: number; y: number },
): number {
  const point = (o: BenchmarkModel) => ({
    x: Math.log10(o.cost) / span.x,
    y: o.quality / span.y,
  });
  const p = point(m);
  if (frontier.length === 1) {
    const a = point(frontier[0]);
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  let best = Infinity;
  for (let i = 0; i + 1 < frontier.length; i++) {
    const [a, b] = [point(frontier[i]), point(frontier[i + 1])];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const t = Math.max(
      0,
      Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)),
    );
    best = Math.min(
      best,
      Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)),
    );
  }
  return best;
}

/**
 * One configuration per model: the harness whose point sits closest to the
 * Pareto frontier of all priced configurations. Ties go to higher quality,
 * then lower cost. Input order is preserved.
 */
export function getBestPerModel(models: BenchmarkModel[]): BenchmarkModel[] {
  const priced = getPricedModels(models);
  if (priced.length === 0) return [];
  const paretoSet = new Set(getParetoNames(priced));
  const frontier = priced
    .filter((m) => paretoSet.has(m.name))
    .sort((a, b) => a.cost - b.cost);
  const logCosts = priced.map((m) => Math.log10(m.cost));
  const qualities = priced.map((m) => m.quality);
  const span = {
    x: Math.max(Math.max(...logCosts) - Math.min(...logCosts), 1e-9),
    y: Math.max(Math.max(...qualities) - Math.min(...qualities), 1e-9),
  };
  const winners = new Map<
    string,
    { model: BenchmarkModel; distance: number }
  >();
  for (const model of priced) {
    const distance = frontierDistance(model, frontier, span);
    const key = modelName(model.name);
    const current = winners.get(key);
    const better =
      !current ||
      distance < current.distance - 1e-12 ||
      (Math.abs(distance - current.distance) <= 1e-12 &&
        (model.quality > current.model.quality ||
          (model.quality === current.model.quality &&
            model.cost < current.model.cost)));
    if (better) winners.set(key, { model, distance });
  }
  const kept = new Set([...winners.values()].map(({ model }) => model));
  return priced.filter((m) => kept.has(m));
}

export type MetricBar = {
  label: string;
  harness: string;
  vendor: string;
  color: string;
  value: number;
};

export type TopModelPanels = {
  quality: MetricBar[];
  time: MetricBar[];
  cost: MetricBar[];
  /** Models whose ranked run has no timing data, left out of `time`. */
  missingTime: string[];
};

/**
 * The run each model is ranked on: the one the cost-vs-quality chart shows
 * (`getBestPerModel`), so a list can't pick a different harness per metric.
 * A model with no priced run has no chart point; it keeps its first row, so it
 * still appears in the quality and time lists.
 */
function getChartRuns(models: BenchmarkModel[]): BenchmarkModel[] {
  const chart = getBestPerModel(models);
  const charted = new Set(chart.map((m) => modelName(m.name)));
  const unpriced = new Map<string, BenchmarkModel>();
  for (const m of models) {
    const key = modelName(m.name);
    if (!charted.has(key) && !unpriced.has(key)) unpriced.set(key, m);
  }
  return [...chart, ...unpriced.values()];
}

/**
 * The `count` best models on one metric, one bar per model, each in the run
 * the chart shows. Equal values sort by model name, and every model tied
 * with the last one kept is shown too, so a list can run past `count`.
 */
function getTopByMetric(
  runs: BenchmarkModel[],
  count: number,
  value: (m: BenchmarkModel) => number | null,
  direction: "highest" | "lowest",
): MetricBar[] {
  const ranked = runs
    .flatMap((m) => {
      const v = value(m);
      return v === null
        ? []
        : [{ label: modelName(m.name), model: m, value: v }];
    })
    .sort(
      (a, b) =>
        (direction === "highest" ? b.value - a.value : a.value - b.value) ||
        a.label.localeCompare(b.label),
    );
  const cutoff = ranked[count - 1]?.value;
  return ranked
    .filter((r, i) => i < count || r.value === cutoff)
    .map(({ label, model, value: v }) => ({
      label,
      harness: model.harness,
      vendor: model.vendor,
      color: model.color,
      value: v,
    }));
}

export function getTopModelPanels(
  models: BenchmarkModel[],
  count: number,
): TopModelPanels {
  const runs = getChartRuns(models);
  return {
    quality: getTopByMetric(runs, count, (m) => m.quality, "highest"),
    time: getTopByMetric(runs, count, (m) => m.avg_latency_min, "lowest"),
    cost: getTopByMetric(getPricedModels(runs), count, (m) => m.cost, "lowest"),
    missingTime: runs
      .filter((m) => m.avg_latency_min === null)
      .map((m) => modelName(m.name)),
  };
}

export function getQualityAxis(values: number[], step: number): QualityAxis {
  if (values.length === 0) return { min: 0, max: 100 };
  const min = Math.min(...values);
  return { min: Math.floor(min / step) * step, max: 100 };
}

export function getNiceMax(values: number[]): number {
  if (values.length === 0) return 1;
  const rawMax = Math.max(...values);
  if (rawMax <= 0) return 1;
  const v = rawMax * 1.05;
  const magnitude = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / magnitude) * magnitude;
}

/** Chart.js `maxTicksLimit` on the page's spend panels. */
export const SPEND_MAX_TICKS = 6;

/** Chart.js `niceNum`: rounds a tick spacing up to 1, 2, 5 or 10 times a power of ten. */
function niceNum(range: number): number {
  const magnitude = Math.pow(10, Math.floor(Math.log10(range)));
  const fraction = range / magnitude;
  const epsilon = 1e-9;
  const nice =
    fraction <= 1 + epsilon
      ? 1
      : fraction <= 2 + epsilon
        ? 2
        : fraction <= 5 + epsilon
          ? 5
          : 10;
  return nice * magnitude;
}

/**
 * The y axis Chart.js draws for a page spend panel (min 0, `suggestedMax`
 * from getNiceMax, SPEND_MAX_TICKS), so the share card's ticks match the page.
 */
export function getSpendAxis(values: number[]): { max: number; step: number } {
  const suggested = getNiceMax(values);
  const step = niceNum(suggested / (SPEND_MAX_TICKS - 1));
  return { max: Math.ceil(suggested / step - 1e-9) * step, step };
}

/** With this many points or fewer on screen, every point gets a label. */
export const LABEL_ALL_MAX = 10;

/** At most this many new models get a named callout; the note names the rest. */
export const NEW_LABEL_MAX = 3;

/**
 * The "New" callout options for every chart that names new models (the page
 * on desktop, the share card, and anything drawn to match them): up to
 * NEW_LABEL_MAX named callouts, and a longer leader for a boxed-in point.
 * Pass with newCalloutOrder's order so all of them mark the same points.
 */
export const NEW_CALLOUT_OPTIONS: {
  names: boolean;
  max: number;
  far: boolean;
} = { names: true, max: NEW_LABEL_MAX, far: true };

/**
 * A row is new on the page only in the update that first publishes it: its
 * `published_through` (written by the factory) equals the page's current
 * "Data through" date. The next weekly update moves that date, so it's gone.
 */
export function isNewThisWeek(
  row: Pick<BenchmarkModel, "published_through">,
  dataThroughIso: string,
): boolean {
  return row.published_through === dataThroughIso;
}

/**
 * Shown points whose model is new this week (any of its rows), and the
 * benchmark run each was added in. Latest run first, then highest quality,
 * so when more models are new than get a named callout, the newest run's
 * models are named first. `added` is the latest run date; `addedBy` gives
 * each shown name its own (a week can carry more than one run).
 */
export function getNewModels(
  models: BenchmarkModel[],
  shown: BenchmarkModel[],
  dataThroughIso: string,
): {
  names: string[];
  added: string | null;
  addedBy: Record<string, string>;
} {
  const fresh = models.filter((m) => isNewThisWeek(m, dataThroughIso));
  const modelAdded = new Map<string, string>();
  const newModels = new Set<string>();
  for (const m of fresh) {
    const model = modelName(m.name);
    newModels.add(model);
    const prev = modelAdded.get(model);
    if (m.added && (!prev || m.added > prev)) modelAdded.set(model, m.added);
  }
  const addedOf = (m: BenchmarkModel) =>
    modelAdded.get(modelName(m.name)) ?? "";
  const picked = shown
    .filter((m) => newModels.has(modelName(m.name)))
    .sort(
      (a, b) => addedOf(b).localeCompare(addedOf(a)) || b.quality - a.quality,
    );
  const names = picked.map((m) => m.name);
  const addedBy = Object.fromEntries(
    picked.flatMap((m) => (addedOf(m) ? [[m.name, addedOf(m)]] : [])),
  );
  const dates = fresh.flatMap((m) => (m.added ? [m.added] : []));
  const added =
    names.length > 0 && dates.length > 0
      ? dates.reduce((x, y) => (y > x ? y : x))
      : null;
  return { names, added, addedBy };
}

/**
 * The order points get "New" callouts in: new points in `newNames` order
 * (latest run first, then highest quality), then every other point by
 * quality. Only new points get a callout; the rest only keep their place.
 */
export function newCalloutOrder(
  points: { name: string; quality: number }[],
  newNames: string[],
): number[] {
  const rank = new Map(newNames.map((n, i) => [n, i]));
  const at = (i: number) => rank.get(points[i].name) ?? Infinity;
  return points
    .map((_, i) => i)
    .sort(
      (a, b) =>
        at(a) - at(b) ||
        (at(a) === Infinity ? points[b].quality - points[a].quality : 0),
    );
}

/**
 * Which scatter points carry a label: only the frontier, unless a family
 * filter leaves LABEL_ALL_MAX points or fewer, when every visible point does.
 * The frontier itself stays the one computed over all models.
 */
export function getLabeledNames(
  models: BenchmarkModel[],
  paretoNames: string[],
  selectedFamilies: string[],
): { names: Set<string>; all: boolean } {
  const visible =
    selectedFamilies.length === 0
      ? models
      : models.filter((m) => selectedFamilies.includes(m.vendor));
  const all = selectedFamilies.length > 0 && visible.length <= LABEL_ALL_MAX;
  const pareto = new Set(paretoNames);
  return {
    names: new Set(
      visible.filter((m) => all || pareto.has(m.name)).map((m) => m.name),
    ),
    all,
  };
}

export function getFamilies(models: BenchmarkModel[]): FamilyOption[] {
  const seen = new Map<string, string>();
  for (const m of models) {
    if (!seen.has(m.vendor)) seen.set(m.vendor, m.color);
  }
  return [...seen.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, color]) => ({ label, color }));
}

const MAX_LIGHTEN = 0.55;
const NEWEST_DARKEN = 0.3;
/** Palest shade must still read as a filled band on a white card. */
const MIN_SHADE_CONTRAST = 2.05;
/**
 * The newest shade may darken toward black, but not below this relative
 * luminance (about L* 20). A near-black brand (Moonshot's #1c1c1c) would
 * otherwise darken into a shade no one can tell from its neighbour.
 */
const MIN_NEWEST_LUMINANCE = 0.03;
/**
 * A near-black brand (relative luminance below this; Moonshot's #1c1c1c is
 * about 0.012) gets its own shade rule (the color-blind palette):
 * the newest model is the brand, the next newest is the brand lightened
 * NEAR_BLACK_NEXT toward white, and older models sit between them in darker
 * greys, from NEAR_BLACK_OLDEST down to NEAR_BLACK_OLDER_MIN. That keeps the
 * two newest models far apart and every shade dark enough to read apart
 * from light brands such as Zhipu's pink under red-green color blindness.
 */
const NEAR_BLACK_LUMINANCE = 0.02;
const NEAR_BLACK_NEXT = 0.275;
const NEAR_BLACK_OLDEST = 0.2;
const NEAR_BLACK_OLDER_MIN = 0.08;

function mixHex(hex: string, target: number, amount: number): string {
  const channels = [1, 3, 5].map((start) =>
    parseInt(hex.slice(start, start + 2), 16),
  );
  return (
    "#" +
    channels
      .map((c) =>
        Math.round(c + (target - c) * amount)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map(
    (start) => parseInt(hex.slice(start, start + 2), 16) / 255,
  );
  const [r, g, b] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Lightest tint of `baseColor` that still clears MIN_SHADE_CONTRAST on white.
 * Light hues (yellow, aqua) reach that limit sooner than dark ones, so the
 * headroom is measured per hue rather than fixed.
 */
function lightenHeadroom(baseColor: string): number {
  let lo = 0;
  let hi = MAX_LIGHTEN;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    const contrast = 1.05 / (luminance(mixHex(baseColor, 255, mid)) + 0.05);
    if (contrast >= MIN_SHADE_CONTRAST) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * How far the newest shade may darken toward black. Returns NEWEST_DARKEN
 * exactly when full darkening clears MIN_NEWEST_LUMINANCE, so brands that
 * were never too dark keep the shades they already had.
 */
function darkenHeadroom(baseColor: string): number {
  if (luminance(mixHex(baseColor, 0, NEWEST_DARKEN)) >= MIN_NEWEST_LUMINANCE)
    return NEWEST_DARKEN;
  if (luminance(baseColor) < MIN_NEWEST_LUMINANCE) return 0;
  let lo = 0;
  let hi = NEWEST_DARKEN;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (luminance(mixHex(baseColor, 0, mid)) >= MIN_NEWEST_LUMINANCE) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Shades for a near-black brand, oldest first; see NEAR_BLACK_LUMINANCE. */
function nearBlackShades(baseColor: string, count: number): string[] {
  const older = count - 2;
  const amounts = Array.from({ length: older }, (_, i) =>
    older === 1
      ? (NEAR_BLACK_OLDEST + NEAR_BLACK_OLDER_MIN) / 2
      : NEAR_BLACK_OLDEST -
        (NEAR_BLACK_OLDEST - NEAR_BLACK_OLDER_MIN) * (i / (older - 1)),
  );
  return [...amounts, NEAR_BLACK_NEXT, 0].map((amount) =>
    mixHex(baseColor, 255, amount),
  );
}

export function getModelShades(baseColor: string, count: number): string[] {
  if (count <= 0) return [];
  if (count === 1) return [baseColor];
  if (luminance(baseColor) < NEAR_BLACK_LUMINANCE)
    return nearBlackShades(baseColor, count);
  const lighten = lightenHeadroom(baseColor);
  const darken = darkenHeadroom(baseColor);
  return Array.from({ length: count }, (_, i) => {
    const amount = lighten - (lighten + darken) * (i / (count - 1));
    return amount >= 0
      ? mixHex(baseColor, 255, amount)
      : mixHex(baseColor, 0, -amount);
  });
}

/**
 * Provider names ordered by descending token share in the latest week, so
 * the reading order (legend, stacking) reflects current data rather than a
 * fixed list. Ties keep their relative order from `group.providers`.
 */
export function getProviderOrder(group: ShareGroup): string[] {
  const latestTokenShare = new Map<string, number>();
  for (const { provider, token } of group.series) {
    const latest = token[token.length - 1] ?? 0;
    latestTokenShare.set(
      provider,
      (latestTokenShare.get(provider) ?? 0) + latest,
    );
  }
  return group.providers
    .map(({ name }) => name)
    .sort(
      (a, b) => (latestTokenShare.get(b) ?? 0) - (latestTokenShare.get(a) ?? 0),
    );
}

/**
 * Layers in stacking order, bottom to top. Providers are ordered top to
 * bottom by `getProviderOrder`, so the last provider sits at the bottom;
 * within a provider the oldest model is lowest and the newest highest.
 * Colors depend only on the group, so the token and wallet charts share them.
 */
export function getStackLayers(
  group: ShareGroup,
  brandColors: Record<string, string> = {},
): StackLayer[] {
  const providersByName = new Map(group.providers.map((p) => [p.name, p]));
  return [...getProviderOrder(group)].reverse().flatMap((name) => {
    const provider = providersByName.get(name);
    if (!provider) return [];
    const models = group.series.filter((s) => s.provider === provider.name);
    const shades = getModelShades(
      brandColors[provider.name] ?? provider.color,
      models.length,
    );
    return models.map(({ label, token, wallet }, i) => ({
      label,
      provider: provider.name,
      color: shades[i],
      token,
      wallet,
    }));
  });
}

/** Legend entries top to bottom, matching the visual stacking order. */
export function getMetricLayers(
  layers: StackLayer[],
  metric: "token" | "wallet",
): ChartLayer[] {
  return layers.map(({ label, provider, color, ...values }) => ({
    label,
    group: provider,
    tooltip: `${label} · ${provider}`,
    color,
    values: values[metric],
  }));
}

/** Layers for a stack with no provider grouping; `group` titles the legend. */
export function getSeriesLayers(
  series: StackSeries[],
  group: string,
): ChartLayer[] {
  return series.map(({ label, color, values }) => ({
    label,
    group,
    tooltip: label,
    color,
    values,
  }));
}

/**
 * Turns "exactly N providers" buckets (bottom of the stack first, ending with
 * the single-provider bucket) into "at least N" layers: 4+, then 3+ (4+ plus
 * 3), then 2+. Smallest first, which is the order nested areas draw in. The
 * widest layer is everyone outside the single-provider bucket, so rounding in
 * the buckets doesn't move the headline number.
 */
export function getAtLeastLayers(
  series: StackSeries[],
  group: string,
): ChartLayer[] {
  const round = (v: number) => Math.round(v * 10) / 10;
  const single = series.at(-1)?.values ?? [];
  const kept = series.slice(0, -1);
  let running = single.map(() => 0);
  return kept.map(({ label, color, values }, k) => {
    running =
      k === kept.length - 1
        ? single.map((v) => round(100 - v))
        : running.map((sum, i) => round(sum + values[i]));
    const atLeast = `${parseInt(label, 10)}+ providers`;
    return { label: atLeast, group, tooltip: atLeast, color, values: running };
  });
}

export function getLegendGroups(layers: ChartLayer[]): LegendGroup[] {
  const groups: LegendGroup[] = [];
  for (const layer of [...layers].reverse()) {
    const item = { label: layer.label, color: layer.color };
    const last = groups[groups.length - 1];
    if (last?.provider === layer.group) last.items.push(item);
    else groups.push({ provider: layer.group, items: [item] });
  }
  return groups;
}

/** "A", "A and B", "A, B, and C", "A, B, C, and 2 more" (serial comma). */
function listNames(names: string[]): string {
  const shown = names.slice(0, NEW_LABEL_MAX);
  const more = names.length - shown.length;
  const items = more > 0 ? [...shown, `${more} more`] : shown;
  if (items.length <= 2) return items.join(" and ");
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/** The scatter's note, with the sentence about new models when any show. */
export function getScatterNote(
  copy: {
    note?: string;
    note_filtered?: string;
    note_new?: string;
    note_new_unlabeled?: string;
    note_phone?: string;
    note_filtered_phone?: string;
  },
  state: {
    all: boolean;
    /** Phones draw no point labels and have no hover, so they get their own wording. */
    phone?: boolean;
    /** Visible new points, latest run first, then highest quality. */
    newNames: string[];
    /** New points the chart reports without a named callout; null until it reports. */
    unlabeled: string[] | null;
    addedLabel: string | null;
    /** Each new point's run date as the page writes it, when the week has more than one. */
    addedLabels?: Record<string, string>;
  },
): string | undefined {
  const desktop =
    state.all && copy.note_filtered ? copy.note_filtered : copy.note;
  const phone = state.all ? copy.note_filtered_phone : copy.note_phone;
  const base = state.phone ? (phone ?? desktop) : desktop;
  if (!base || state.newNames.length === 0 || !state.addedLabel) return base;
  // "Points marked New …" only when every new point is named on the chart;
  // otherwise (phones, no room, past the cap, or not placed yet) name them all.
  // New points from more than one run: name them under each run's own date,
  // latest run first, so no point is dated by another run.
  const groups = new Map<string, string[]>();
  for (const name of state.newNames) {
    const label = state.addedLabels?.[name] ?? state.addedLabel;
    groups.set(label, [...(groups.get(label) ?? []), name]);
  }
  if (groups.size > 1 && copy.note_new_unlabeled) {
    const each = [...groups].map(([label, names]) =>
      copy
        .note_new_unlabeled!.replace("{date}", label)
        .replace("{names}", listNames(names)),
    );
    return `${base} ${each.join(" ")}`;
  }
  const allNamed = state.unlabeled !== null && state.unlabeled.length === 0;
  const sentence = (allNamed ? copy.note_new : copy.note_new_unlabeled)
    ?.replace("{date}", [...groups.keys()][0])
    .replace("{names}", listNames(state.newNames));
  return sentence ? `${base} ${sentence}` : base;
}
