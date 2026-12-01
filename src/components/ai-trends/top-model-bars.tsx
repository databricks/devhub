"use client";

import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import type { Chart, ChartConfiguration, Plugin } from "chart.js";
import { toFont } from "chart.js/helpers";

import {
  axisTitle,
  CHART_GRID,
  CHART_MUTED,
  ChartDataLabels,
} from "@/lib/ai-trends/chart-setup";
import type { MetricBar } from "@/lib/ai-trends/compute";
import { fitLabel, wrapLabel } from "@/lib/ai-trends/label-wrap";
import { useChart } from "@/lib/ai-trends/use-chart";
import { getVendorLogo } from "@/lib/ai-trends/vendor-logos";

const LOGO_SIZE = 18;
/** Room on the right for the value labels. */
const VALUE_PAD = 52;
/** Space between a name and its bar, where the logo is drawn. */
const TICK_PAD = LOGO_SIZE + 8;
/** Chart.js reserves its default 8 px tick-mark length even with the grid hidden. */
const TICK_MARK = 8;
/** An upper bound on one character's width in the 11 px model-name font. */
const MAX_CHAR_PX = 8;
/** The model-name font; `toFont` fills in the chart's default family. */
const LABEL_FONT = { size: 11 };
/** On narrow screens the tick mark shrinks to this, leaving about 8 px between a name and its logo. */
const NARROW_TICK = 4;
/** Space between a name's right end and the axis line on narrow screens. */
const NAME_OFFSET = TICK_PAD + NARROW_TICK + 2;
/** Height of the value axis below the bars (ticks and title). */
const X_AXIS_HEIGHT = 56;
/** On narrow screens the name column may take up to this share of the plot. */
const NAME_MAX_SHARE = 0.65;
/** Line height of the model-name font (Chart.js default 1.2 × 11 px). */
const LINE_HEIGHT = 13.2;
/** Minimum space between wrapped rows' labels. */
const ROW_GAP = 6;
/** The chart's usual height (the h-[360px] box). */
const BASE_HEIGHT = 360;
/** Extra width for the name column, for sub-pixel differences in text measuring. */
const MEASURE_SLACK = 2;

type Unit = "percent" | "minutes" | "usd";

export type BarPanel = {
  canvasId: string;
  title: string;
  caption: string;
  axis: string;
  unit: Unit;
  bars: MetricBar[];
  missing: string[];
};

function formatValue(unit: Unit, value: number): string {
  if (unit === "percent") return `${value.toFixed(1)}%`;
  if (unit === "minutes") return `${value.toFixed(1)} min`;
  return `$${value.toFixed(2)}`;
}

/** Draws each bar's provider logo just left of the model-name axis. */
function logoAxisPlugin(bars: MetricBar[]): Plugin<"bar"> {
  const logos = bars.map(({ vendor }) => {
    const src = getVendorLogo(vendor);
    if (!src) return null;
    const img = new Image(LOGO_SIZE, LOGO_SIZE);
    img.src = src;
    return img;
  });
  return {
    id: "logoAxis",
    afterDraw(chart: Chart<"bar">) {
      const y = chart.scales.y;
      logos.forEach((img, i) => {
        if (!img) return;
        if (!img.complete) {
          img.onload = () => chart.draw();
          return;
        }
        chart.ctx.drawImage(
          img,
          y.right - LOGO_SIZE - 4,
          y.getPixelForTick(i) - LOGO_SIZE / 2,
          LOGO_SIZE,
          LOGO_SIZE,
        );
      });
    },
  };
}

/**
 * Writes chart labels only when their text changes: Chart.js keeps its own
 * copy, and any write resets its label caches and shifts the axis a little.
 */
function setLabels(chart: Chart<"bar">, next: (string | string[])[]) {
  if (JSON.stringify(chart.data.labels) !== JSON.stringify(next))
    chart.data.labels = next;
}

/** Narrow-screen layout state, shared by the plugin and the y axis's `afterFit`. */
type FitState = {
  width: number | null;
  applied: boolean;
  /** The latest layout measured the names (they might not fit). */
  measured: boolean;
  /** A re-layout is already waiting on the name font. */
  waitingForFont: boolean;
};

/**
 * Puts back today's layout after a narrow one. It touches the chart only if a
 * narrow layout was applied: even reading these options can shift the desktop
 * layout a few pixels.
 */
function undoNarrow(
  chart: Chart<"bar">,
  labels: (string | string[])[],
  state: FitState,
) {
  state.width = null;
  if (!state.applied) return;
  state.applied = false;
  setLabels(chart, labels);
  const yOpts = chart.options.scales?.y;
  if (yOpts) {
    delete yOpts.afterFit;
    if (yOpts.grid) delete yOpts.grid.tickLength;
  }
  const box = chart.canvas.parentElement;
  if (box) box.style.height = "";
}

/**
 * Chart.js caps the model-name axis at half the plot's width and reserves more
 * room than it draws in, so on a phone a long name runs past the card's left
 * edge. When a name doesn't fit today's room, size the name column to what
 * the names need (up to NAME_MAX_SHARE of the plot), and wrap a name only if
 * it still doesn't fit. If any name wraps, the card grows so wrapped rows keep
 * ROW_GAP between them; bars keep their thickness. When every name fits, as
 * on desktop, nothing is changed, so wide screens look exactly as before.
 */
function labelFitPlugin(
  bars: MetricBar[],
  labels: (string | string[])[],
  state: FitState,
): Plugin<"bar"> {
  return {
    id: "labelFit",
    beforeLayout(chart: Chart<"bar">) {
      const today = (chart.width - VALUE_PAD) / 2 - TICK_PAD - TICK_MARK - 2;
      const longest = Math.max(
        ...labels.flatMap((l) =>
          (Array.isArray(l) ? l : [l]).map((t) => t.length),
        ),
      );
      // A safe bound (MAX_CHAR_PX per character) shows every name fits.
      if (longest * MAX_CHAR_PX <= today) {
        state.measured = false;
        undoNarrow(chart, labels, state);
        return;
      }
      state.measured = true;
      const { ctx } = chart;
      const font = toFont(LABEL_FONT).string;
      // Measured before the name font has loaded, the names are sized in
      // the fallback font and a longer one can run past the card's edge.
      // Lay out again once that exact font is ready.
      if (
        typeof document !== "undefined" &&
        document.fonts &&
        !document.fonts.check(font) &&
        !state.waitingForFont
      ) {
        state.waitingForFont = true;
        void document.fonts.load(font).then(() => {
          state.waitingForFont = false;
          // Chart.js nulls `canvas` on destroy, as when the page is left before the font loads.
          if (chart.canvas) chart.update("none");
        });
      }
      ctx.save();
      ctx.font = font;
      const measure = (t: string) => ctx.measureText(t).width;
      // Every name fits today's layout (as in Chart.js's first, narrower
      // pass on desktop): change nothing.
      const fitsToday = labels.every((l) =>
        (Array.isArray(l) ? l : [l]).every((t) => measure(t) <= today),
      );
      if (fitsToday) {
        ctx.restore();
        undoNarrow(chart, labels, state);
        return;
      }
      const room = (chart.width - VALUE_PAD) * NAME_MAX_SHARE - NAME_OFFSET;
      const fitted = bars.map(({ label }) => fitLabel(label, room, measure));
      const widest = Math.max(
        ...fitted.flatMap((l) => (Array.isArray(l) ? l : [l]).map(measure)),
      );
      ctx.restore();

      state.applied = true;
      state.width = Math.ceil(widest + NAME_OFFSET + MEASURE_SLACK);
      setLabels(chart, fitted);
      // Size the name column to what the names need, and shrink the unused
      // tick mark Chart.js reserves beside them. Set here, not in the config:
      // these options there shift the desktop layout too.
      const yOpts = chart.options.scales?.y;
      if (yOpts) {
        yOpts.afterFit = (scale) => {
          if (state.width !== null) scale.width = state.width;
        };
        if (yOpts.grid) yOpts.grid.tickLength = NARROW_TICK;
      }

      // Wrapped rows need two lines plus ROW_GAP; grow the card if the rows
      // are tighter. Fixed inputs only, so a resize can't feed back into it.
      const box = chart.canvas.parentElement;
      if (box) {
        const wraps = fitted.some((l) => Array.isArray(l));
        const need = wraps
          ? Math.ceil(bars.length * (2 * LINE_HEIGHT + ROW_GAP) + X_AXIS_HEIGHT)
          : 0;
        const next = need > BASE_HEIGHT ? `${need}px` : "";
        if (box.style.height !== next) box.style.height = next;
      }
    },
  };
}

function BarChartPanel({ panel }: { panel: BarPanel }): ReactNode {
  const { canvasId, title, caption, axis, unit, bars, missing } = panel;
  const labels = bars.map(({ label }) => wrapLabel(label));
  // One state per chart, shared by its config and the font-load effect.
  const fit = useMemo<FitState>(
    () => ({
      width: null,
      applied: false,
      measured: false,
      waitingForFont: false,
    }),
    [bars],
  );
  const { canvasRef, chartRef } = useChart<"bar">(
    (): ChartConfiguration<"bar"> => ({
      type: "bar",
      plugins: [
        ChartDataLabels,
        logoAxisPlugin(bars),
        labelFitPlugin(bars, labels, fit),
      ],
      data: {
        labels,
        datasets: [
          {
            data: bars.map(({ value }) => value),
            backgroundColor: bars.map(({ color }) => color),
            borderRadius: 3,
            maxBarThickness: 18,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { right: VALUE_PAD } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const bar = bars[items[0]?.dataIndex ?? 0];
                return bar ? `${bar.label} (${bar.harness})` : "";
              },
              label: (c) => formatValue(unit, Number(c.raw)),
            },
          },
          datalabels: {
            anchor: "end",
            align: "right",
            offset: 4,
            clamp: false,
            clip: false,
            color: "rgb(0, 0, 0)",
            font: { size: 10, weight: 600 },
            formatter: (v: number) => formatValue(unit, v),
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: CHART_GRID },
            title: axisTitle(axis),
            ticks: { font: { size: 10 }, color: CHART_MUTED, maxTicksLimit: 5 },
          },
          y: {
            grid: { display: false },
            ticks: {
              padding: TICK_PAD,
              autoSkip: false,
              font: LABEL_FONT,
              color: CHART_MUTED,
            },
          },
        },
      },
    }),
    [bars, unit, axis],
  );

  // If the names were measured before the web font arrived, they were sized
  // in the fallback font and a longer name can run past the card's edge.
  // Lay the chart out again once fonts load; desktop, which never measures,
  // is left alone.
  useEffect(() => {
    let live = true;
    const relayout = () => {
      if (live && fit.measured) chartRef.current?.update("none");
    };
    const fonts = typeof document === "undefined" ? undefined : document.fonts;
    void fonts?.ready.then(relayout);
    fonts?.addEventListener("loadingdone", relayout);
    return () => {
      live = false;
      fonts?.removeEventListener("loadingdone", relayout);
    };
  }, [chartRef, fit]);

  return (
    <div className="flex min-w-0 flex-col gap-1 pt-5 first:pt-0 lg:pt-0 lg:pr-8 lg:last:pr-0">
      <p className="font-heading text-lg font-medium tracking-[-0.01em] text-black">
        {title}
      </p>
      <p className="text-foreground/65 text-xs">{caption}</p>
      <div className="relative mt-3 h-[360px]">
        <canvas id={canvasId} ref={canvasRef} />
      </div>
      {missing.length > 0 ? (
        <p className="text-xs text-black/60">
          Not ranked, no timing data: {missing.join(", ")}.
        </p>
      ) : null}
    </div>
  );
}

export function TopModelBars({ panels }: { panels: BarPanel[] }): ReactNode {
  return (
    <div className="divide-foreground/10 grid grid-cols-1 gap-8 divide-y lg:grid-cols-3 lg:divide-x lg:divide-y-0">
      {panels.map((panel) => (
        <BarChartPanel key={panel.canvasId} panel={panel} />
      ))}
    </div>
  );
}
