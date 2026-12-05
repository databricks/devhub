import type { ReactNode } from "react";

import {
  NEW_CALLOUT_OPTIONS,
  newCalloutOrder,
  type QualityAxis,
} from "@/lib/ai-trends/compute";
import {
  CALLOUT_COLOR,
  placeLabels,
  placeNewCallouts,
  type Segment,
} from "@/lib/ai-trends/label-placement";
import type { BenchmarkModel } from "@/lib/ai-trends/schema";

import {
  CHART_HEIGHT,
  CHART_WIDTH,
  GRID,
  INK,
  MUTED,
  OgLabel,
  PAPER,
} from "./frame";
import { formatUsd, linear, logScale, logTicks, shortName } from "./scale";

const PLOT = { left: 56, right: 12, top: 8, bottom: 30 };
const Y_STEP = 5;
const LOGO_SIZE = 26;
const FRONTIER_LOGO_SIZE = 32;
/** A logo's opaque paper backing reaches this far (px) past its box. */
export const LOGO_BACKING = 1;
/** A vendor with no logo is a dot this size (px), ringed in paper. */
export const DOT_RADIUS = { frontier: 9, other: 7 };
export const DOT_RING = 1.5;
const LABEL_SIZE = 14;
const LABEL_OFFSET = 6;
/** Satori has no text metrics; this over-estimates Inter at LABEL_SIZE a little. */
const labelWidth = (text: string) =>
  Math.ceil(text.length * LABEL_SIZE * 0.56) + 6;
const LABEL_HEIGHT = Math.ceil(LABEL_SIZE * 1.2) + 4;
/** "New " in bold, as Satori sets it; over-estimated like `labelWidth`. */
const NEW_PREFIX_WIDTH = Math.ceil(4 * LABEL_SIZE * 0.62);

/**
 * The share card's scatter geometry: scales, frontier labels and "New"
 * callouts, as `OgScatter` draws them. Pure, so tests can check the layout.
 */
export function layoutOgScatter({
  models,
  axis,
  paretoNames,
  newNames = [],
}: {
  models: BenchmarkModel[];
  axis: QualityAxis;
  paretoNames: string[];
  newNames?: string[];
}) {
  const costs = models.map((m) => m.cost);
  const xMin = Math.min(...costs) * 0.55;
  const xMax = Math.max(...costs) * 1.25;
  const left = PLOT.left;
  const right = CHART_WIDTH - PLOT.right;
  const top = PLOT.top;
  const bottom = CHART_HEIGHT - PLOT.bottom;
  const x = logScale(xMin, xMax, left, right);
  const y = linear(axis.min, axis.max, bottom, top);
  const paretoSet = new Set(paretoNames);
  const newSet = new Set(newNames);
  const labeledSet = new Set(paretoNames);
  const pareto = models
    .filter((m) => paretoSet.has(m.name))
    .sort((a, b) => a.cost - b.cost);
  // The frontier line, as drawn: labels and callouts keep off it.
  const avoid: Segment[] = pareto
    .slice(1)
    .map((b, k) => [
      x(pareto[k].cost),
      y(pareto[k].quality),
      x(b.cost),
      y(b.quality),
    ]);
  const yTicks: number[] = [];
  for (let v = axis.min; v <= axis.max; v += Y_STEP) yTicks.push(v);
  const xTicks = logTicks(xMin, xMax);
  const markerSize = (m: BenchmarkModel) =>
    paretoSet.has(m.name) ? FRONTIER_LOGO_SIZE : LOGO_SIZE;
  // Same collision-aware placement as the page chart: frontier labels avoid
  // every logo and each other; new models then get callouts in the space left.
  const placements = placeLabels(
    models.map((m) => {
      const named = labeledSet.has(m.name);
      return {
        x: x(m.cost),
        y: y(m.quality),
        width: named
          ? labelWidth(shortName(m.name)) +
            (newSet.has(m.name) ? NEW_PREFIX_WIDTH : 0)
          : 0,
        height: named ? LABEL_HEIGHT : 0,
        marker: markerSize(m),
        priority: named ? 1000 + m.quality : 0,
        required: named,
      };
    }),
    { left, top, right, bottom },
    LABEL_OFFSET,
    // Card labels are larger than the page's, so crowded spots need the
    // stricter rules: each label nearest its own point, and only a logo
    // itself counts as covered.
    { nearestOwn: true, inkOnly: true, avoid },
  );
  const callouts = placeNewCallouts(
    models.map((m, i) => ({
      x: x(m.cost),
      y: y(m.quality),
      marker: markerSize(m),
      isNew: newSet.has(m.name),
      labeled: labeledSet.has(m.name) && !!placements[i].box,
    })),
    newCalloutOrder(
      models.map((m) => ({ name: m.name, quality: m.quality })),
      newNames,
    ),
    models.flatMap((m, i) =>
      labeledSet.has(m.name) && placements[i].box ? [placements[i].box!] : [],
    ),
    { left, top, right, bottom },
    {
      fullWidth: (i) =>
        NEW_PREFIX_WIDTH + labelWidth(shortName(models[i].name)),
      newWidth: NEW_PREFIX_WIDTH,
      height: LABEL_HEIGHT,
    },
    { ...NEW_CALLOUT_OPTIONS, avoid },
  );
  const labelBoxes = models.flatMap((m, i) => {
    const box = placements[i].box;
    return labeledSet.has(m.name) && box
      ? [{ m, box, leader: placements[i].leader }]
      : [];
  });
  return {
    x,
    y,
    left,
    right,
    top,
    bottom,
    paretoSet,
    newSet,
    pareto,
    yTicks,
    xTicks,
    markerSize,
    callouts,
    labelBoxes,
  };
}

export function OgScatter({
  models,
  axis,
  paretoNames,
  newNames = [],
  logos,
}: {
  models: BenchmarkModel[];
  axis: QualityAxis;
  paretoNames: string[];
  /** Models new this week, highest quality first: each gets the "New" callout, as on the page. */
  newNames?: string[];
  /** Vendor name to logo image source; vendors without one get a dot. */
  logos: Record<string, string>;
}): ReactNode {
  const {
    x,
    y,
    left,
    right,
    top,
    bottom,
    paretoSet,
    newSet,
    pareto,
    yTicks,
    xTicks,
    markerSize,
    callouts,
    labelBoxes,
  } = layoutOgScatter({ models, axis, paretoNames, newNames });

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: CHART_WIDTH,
        height: CHART_HEIGHT,
      }}
    >
      <svg
        width={CHART_WIDTH}
        height={CHART_HEIGHT}
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      >
        {yTicks.map((v) => (
          <line
            key={v}
            x1={left}
            x2={right}
            y1={y(v)}
            y2={y(v)}
            stroke={GRID}
            strokeWidth={1}
          />
        ))}
        {xTicks.map((v) => (
          <line
            key={v}
            x1={x(v)}
            x2={x(v)}
            y1={top}
            y2={bottom}
            stroke={GRID}
            strokeWidth={1}
          />
        ))}
        <polyline
          points={pareto.map((m) => `${x(m.cost)},${y(m.quality)}`).join(" ")}
          fill="none"
          stroke={INK}
          strokeWidth={2}
          strokeDasharray="7 6"
        />
        {labelBoxes
          .filter(({ leader }) => leader)
          .map(({ m, box }) => (
            <line
              key={`leader-${m.name}`}
              x1={x(m.cost)}
              y1={y(m.quality)}
              x2={Math.min(Math.max(x(m.cost), box.left), box.right)}
              y2={Math.min(Math.max(y(m.quality), box.top), box.bottom)}
              stroke={MUTED}
              strokeWidth={1}
            />
          ))}
        {models.map((m) =>
          logos[m.vendor] ? (
            // Paper disc so the frontier line passes beneath the logo.
            <circle
              key={m.name}
              cx={x(m.cost)}
              cy={y(m.quality)}
              r={markerSize(m) / 2 + LOGO_BACKING}
              fill={PAPER}
            />
          ) : null,
        )}
        {models.map((m, i) => {
          const c = callouts[i];
          if (c.kind !== "callout" && c.kind !== "new-only") return null;
          const l = c.leader;
          return (
            <polyline
              key={`callout-${m.name}`}
              points={`${l.x0},${l.y0} ${l.x1},${l.y1} ${l.x2},${l.y2}`}
              fill="none"
              stroke={CALLOUT_COLOR}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      {/* Frontier models' logos last, so where logos nearly coincide the
          frontier's own mark stays whole. The page orders by vendor instead:
          every point of a vendor with a frontier point draws late. */}
      {[
        ...models.filter((m) => !paretoSet.has(m.name)),
        ...models.filter((m) => paretoSet.has(m.name)),
      ].map((m) => {
        const src = logos[m.vendor];
        if (!src) return null;
        const size = markerSize(m);
        return (
          <img
            key={m.name}
            src={src}
            alt=""
            width={size}
            height={size}
            style={{
              position: "absolute",
              left: x(m.cost) - size / 2,
              top: y(m.quality) - size / 2,
            }}
          />
        );
      })}
      {/* A vendor with no logo is a dot, drawn after the logos so a logo at
          nearly the same point can't hide it (as on the page chart). */}
      <svg
        width={CHART_WIDTH}
        height={CHART_HEIGHT}
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        style={{ position: "absolute", left: 0, top: 0 }}
      >
        {models.map((m) =>
          logos[m.vendor] ? null : (
            <circle
              key={m.name}
              cx={x(m.cost)}
              cy={y(m.quality)}
              r={paretoSet.has(m.name) ? DOT_RADIUS.frontier : DOT_RADIUS.other}
              fill={m.color}
              stroke={PAPER}
              strokeWidth={DOT_RING}
            />
          ),
        )}
      </svg>
      {yTicks.map((v) => (
        <OgLabel
          key={v}
          x={left - 10}
          y={y(v)}
          align="right"
          width={40}
          size={15}
        >
          {v}
        </OgLabel>
      ))}
      {xTicks.map((v) => (
        <OgLabel
          key={v}
          x={x(v)}
          y={bottom + 16}
          align="center"
          width={80}
          size={15}
        >
          {formatUsd(v)}
        </OgLabel>
      ))}
      {labelBoxes.map(({ m, box }) => (
        <OgLabel
          key={m.name}
          x={(box.left + box.right) / 2}
          y={(box.top + box.bottom) / 2}
          align="center"
          width={box.right - box.left}
          size={LABEL_SIZE}
          color={INK}
        >
          {newSet.has(m.name) ? (
            <>
              <span style={{ color: CALLOUT_COLOR, fontWeight: 700 }}>New</span>
              <span>&nbsp;{shortName(m.name)}</span>
            </>
          ) : (
            shortName(m.name)
          )}
        </OgLabel>
      ))}
      {models.map((m, i) => {
        const c = callouts[i];
        if (c.kind !== "callout" && c.kind !== "new-only") return null;
        return (
          <OgLabel
            key={`callout-text-${m.name}`}
            x={c.text.x}
            y={c.text.y}
            align={c.text.align}
            width={c.box.right - c.box.left}
            size={LABEL_SIZE}
            color={INK}
          >
            <span style={{ color: CALLOUT_COLOR, fontWeight: 700 }}>New</span>
            {c.kind === "callout" ? (
              <span>&nbsp;{shortName(m.name)}</span>
            ) : null}
          </OgLabel>
        );
      })}
      <OgLabel
        x={right}
        y={bottom - 10}
        align="right"
        width={300}
        size={13}
        color={MUTED}
      >
        Cost per task (log scale) →
      </OgLabel>
      <OgLabel x={left + 8} y={top + 10} width={300} size={13} color={MUTED}>
        ↑ Quality (pass rate %)
      </OgLabel>
    </div>
  );
}
