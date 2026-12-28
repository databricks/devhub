"use client";

import { useEffect, useRef, useState } from "react";
import { Chart, type ChartConfiguration } from "chart.js";

import {
  applyChartDefaults,
  ChartDataLabels,
} from "@/lib/ai-trends/chart-setup";
import {
  NEW_CALLOUT_OPTIONS,
  newCalloutOrder,
  type FamilyOption,
  type QualityAxis,
} from "@/lib/ai-trends/compute";
import {
  CALLOUT_COLOR,
  placeLabels,
  placeNewCallouts,
  type CalloutPlacement,
  type LabelPlacement,
  type Segment,
} from "@/lib/ai-trends/label-placement";
import type { BenchmarkModel } from "@/lib/ai-trends/schema";
import { useChart } from "@/lib/ai-trends/use-chart";
import { useIsNarrow } from "@/lib/ai-trends/use-narrow";
import { getVendorLogo } from "@/lib/ai-trends/vendor-logos";

import { FamilyFilter } from "./family-filter";
import { nearestPoint } from "./scatter-hit";
import {
  computeCostRange,
  costXScale,
  drawOrder,
  qualityYScale,
  SCATTER_POINT_STYLES,
  type DatalabelsCtx,
} from "./scatter-scale-utils";

/** Logo markers are drawn at this size; hit testing uses half of it as radius. */
const LOGO_SIZE = 24;
const NARROW_LOGO_SIZE = 18;
const LABEL_FONT_SIZE = 9.5;
const LABEL_OFFSET = 10;
const LABEL_PADDING = 2;
// Extra room around each label so near-touching labels aren't hidden as overlaps.
const LABEL_GAP = 6;
const LABEL_INK = "#444";
const LEADER_COLOR = "rgba(68,68,68,0.45)";

type ScatterPoint = {
  x: number;
  y: number;
  label: string;
  frontier: boolean;
  isNew: boolean;
  harness: string;
  place?: LabelPlacement;
  callout?: CalloutPlacement;
};

/** Hidden frontier points are drawn at this opacity while a filter is on. */
const HIDDEN_FRONTIER_ALPHA = 0.25;

/** Frontier points in families the filter hides; none when nothing is hidden. */
function hiddenFrontier(chart: Chart) {
  return chart.data.datasets.flatMap((ds, di) =>
    ds.label === "Pareto frontier" || chart.isDatasetVisible(di)
      ? []
      : (ds.data as ScatterPoint[])
          .filter((pt) => pt.frontier)
          .map((pt) => ({ pt, ds })),
  );
}

type HoveredModel = {
  name: string;
  harness: string;
  cost: number;
  quality: number;
  frontier: boolean;
  isNew: boolean;
  canvasX: number;
  canvasY: number;
};

type OverlayItem = {
  el: HTMLButtonElement;
  di: number;
  pi: number;
  model: string;
  /** Shows this point's tooltip and dims the other models' points. */
  show: () => void;
};

export function ScatterChart({
  models,
  paretoNames,
  axis,
  families,
  selectedFamilies,
  onSelectedFamiliesChange,
  labeledNames,
  newNames,
  newTooltips,
}: {
  models: BenchmarkModel[];
  paretoNames: string[];
  axis: QualityAxis;
  families: FamilyOption[];
  selectedFamilies: string[];
  onSelectedFamiliesChange: (selected: string[]) => void;
  /** Points that carry a label; the rest show their name on hover or tap. */
  labeledNames: Set<string>;
  /** Points of models new this week, latest run first; they get a New callout in that order. */
  newNames: string[];
  /** Tooltip line per new point, e.g. "Added in the Nov 19, 2026 benchmark run". */
  newTooltips?: Record<string, string>;
}) {
  const [hovered, setHovered] = useState<HoveredModel | null>(null);
  const narrow = useIsNarrow();
  const logoSize = narrow ? NARROW_LOGO_SIZE : LOGO_SIZE;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const announceRef = useRef<HTMLDivElement>(null);
  const circlesRef = useRef<OverlayItem[]>([]);
  // Read by the chart's label callbacks, so a filter change only needs an update.
  const labeledRef = useRef(labeledNames);
  labeledRef.current = labeledNames;

  const { xMin, xMax } = computeCostRange(models);

  const { canvasRef, chartRef } = useChart<"scatter">(() => {
    applyChartDefaults();

    if (overlayRef.current) overlayRef.current.innerHTML = "";
    circlesRef.current = [];

    const paretoSet = new Set(paretoNames);
    const newSet = new Set(newNames);

    const vendorMap = new Map<string, { color: string; pts: ScatterPoint[] }>();
    models.forEach((m) => {
      if (!vendorMap.has(m.vendor)) {
        vendorMap.set(m.vendor, { color: m.color, pts: [] });
      }
      vendorMap.get(m.vendor)!.pts.push({
        x: m.cost,
        y: m.quality,
        label: m.name,
        frontier: paretoSet.has(m.name),
        isNew: newSet.has(m.name),
        harness: m.harness,
      });
    });

    const datasets: object[] = [];
    vendorMap.forEach(({ color, pts }, vendor) => {
      const logoSrc = getVendorLogo(vendor);
      let logo: HTMLImageElement | undefined;
      if (logoSrc) {
        logo = new Image(logoSize, logoSize);
        // Redraw once the logo has loaded; until then the point is invisible.
        logo.onload = () => chartRef.current?.draw();
        logo.src = logoSrc;
      }
      datasets.push({
        label: vendor,
        type: "scatter",
        order: drawOrder(!!logo, pts),
        backgroundColor: (ctx: { raw: unknown }) => {
          const pt = ctx.raw as ScatterPoint;
          return pt.frontier ? color : `${color}BB`;
        },
        ...SCATTER_POINT_STYLES,
        ...(logo
          ? {
              pointStyle: logo,
              pointRadius: logoSize / 2,
              pointHoverRadius: logoSize / 2,
            }
          : {}),
        data: pts,
        datalabels: {
          display: (ctx: DatalabelsCtx) => {
            const pt = ctx.dataset.data[ctx.dataIndex] as ScatterPoint;
            if (narrow || pt.place?.hidden) return false;
            // A new point's prefixed label is drawn by the callout plugin.
            if (pt.callout?.kind === "prefix") return false;
            return labeledRef.current.has(pt.label);
          },
          color: LABEL_INK,
          font: { size: LABEL_FONT_SIZE, weight: "500" },
          formatter: (v: unknown) => (v as ScatterPoint).label,
          align: (ctx: DatalabelsCtx) =>
            (ctx.dataset.data[ctx.dataIndex] as ScatterPoint).place?.angle ??
            -90,
          offset: (ctx: DatalabelsCtx) =>
            (ctx.dataset.data[ctx.dataIndex] as ScatterPoint).place?.offset ??
            LABEL_OFFSET,
          clamp: true,
          padding: LABEL_PADDING,
          backgroundColor: "rgba(255,255,255,0.88)",
          borderRadius: 3,
        },
      });
    });

    const frontierPts = models
      .filter((m) => paretoSet.has(m.name))
      .sort((a, b) => a.cost - b.cost)
      .map((m) => ({ x: m.cost, y: m.quality }));

    datasets.push({
      label: "Pareto frontier",
      type: "line",
      // Highest order draws first, so the line sits beneath every logo.
      order: 1,
      data: frontierPts,
      borderColor: "#171715",
      borderDash: [9, 5],
      borderWidth: 2.5,
      pointRadius: 0,
      backgroundColor: "transparent",
      showLine: true,
      datalabels: { display: false },
    });

    // Before labels are laid out, give each one a side where it fits.
    const labelPlacementPlugin = {
      id: "labelPlacement",
      afterLayout(chart: Chart) {
        const { ctx, chartArea, scales } = chart;
        const points = chart.data.datasets.flatMap((ds, di) =>
          ds.label === "Pareto frontier" || !chart.isDatasetVisible(di)
            ? []
            : (ds.data as ScatterPoint[]),
        );
        const family = Chart.defaults.font.family;
        const measure = (text: string, weight: string) => {
          ctx.font = `${weight} ${LABEL_FONT_SIZE}px ${family}`;
          return ctx.measureText(text).width;
        };
        // The frontier line, as drawn: labels and callouts keep off it.
        const avoid: Segment[] = frontierPts.slice(1).map((b, k) => {
          const a = frontierPts[k];
          return [
            scales.x.getPixelForValue(a.x),
            scales.y.getPixelForValue(a.y),
            scales.x.getPixelForValue(b.x),
            scales.y.getPixelForValue(b.y),
          ];
        });
        ctx.save();
        const newWidth = measure("New", "700");
        const prefixWidth = newWidth + measure(" ", "500");
        // Phones draw no labels: new points get a leader and "New" only.
        if (narrow) {
          const callouts = placeNewCallouts(
            points.map((pt) => ({
              x: scales.x.getPixelForValue(pt.x),
              y: scales.y.getPixelForValue(pt.y),
              marker: logoSize,
              isNew: pt.isNew,
              labeled: false,
            })),
            newCalloutOrder(
              points.map((pt) => ({ name: pt.label, quality: pt.y })),
              newNames,
            ),
            [],
            chartArea,
            {
              fullWidth: () => 0,
              newWidth: newWidth + LABEL_PADDING * 2,
              height: LABEL_FONT_SIZE * 1.2 + LABEL_PADDING * 2,
            },
            { names: false, max: 0, level: true, far: true, avoid },
          );
          ctx.restore();
          points.forEach((pt, i) => {
            pt.place = undefined;
            pt.callout = callouts[i];
          });
          return;
        }
        // Hidden frontier points, drawn faintly with a filter on: labels keep
        // off them, but they get no label, and a "New" callout ignores them
        // (one can sit almost under a new point's own mark).
        const ghosts = hiddenFrontier(chart).map(({ pt }) => ({
          x: scales.x.getPixelForValue(pt.x),
          y: scales.y.getPixelForValue(pt.y),
        }));
        ctx.font = `500 ${LABEL_FONT_SIZE}px ${family}`;
        const placements = placeLabels(
          points
            .map((pt) => ({
              x: scales.x.getPixelForValue(pt.x),
              y: scales.y.getPixelForValue(pt.y),
              // A new point's own label gains a "New" prefix, so it needs the room.
              width:
                measure(pt.label, "500") +
                (pt.isNew ? prefixWidth : 0) +
                LABEL_PADDING * 2 +
                LABEL_GAP,
              height: LABEL_FONT_SIZE * 1.2 + LABEL_PADDING * 2 + LABEL_GAP,
              marker: logoSize,
              priority: (pt.frontier ? 1000 : 0) + pt.y,
              required: labeledRef.current.has(pt.label),
              labeled: labeledRef.current.has(pt.label),
            }))
            .concat(
              ghosts.map((g) => ({
                ...g,
                width: 0,
                height: 0,
                marker: logoSize,
                priority: 0,
                required: false,
                labeled: false,
              })),
            ),
          chartArea,
          LABEL_OFFSET,
          { avoid },
          // The faint hidden points only shape the spots; keep the visible ones.
        ).slice(0, points.length);
        const xy = points.map((pt) => ({
          x: scales.x.getPixelForValue(pt.x),
          y: scales.y.getPixelForValue(pt.y),
        }));
        const hasLabel = (i: number) =>
          labeledRef.current.has(points[i].label) && !placements[i].hidden;
        const callouts = placeNewCallouts(
          points.map((pt, i) => ({
            ...xy[i],
            marker: logoSize,
            isNew: pt.isNew,
            labeled: hasLabel(i),
          })),
          newCalloutOrder(
            points.map((pt) => ({ name: pt.label, quality: pt.y })),
            newNames,
          ),
          placements.flatMap((p, i) => (hasLabel(i) && p.box ? [p.box] : [])),
          chartArea,
          {
            fullWidth: (i) =>
              prefixWidth + measure(points[i].label, "500") + LABEL_PADDING * 2,
            newWidth: newWidth + LABEL_PADDING * 2,
            height: LABEL_FONT_SIZE * 1.2 + LABEL_PADDING * 2,
          },
          { ...NEW_CALLOUT_OPTIONS, avoid },
        );
        ctx.restore();
        points.forEach((pt, i) => {
          pt.place = placements[i];
          pt.callout = callouts[i];
        });
      },
    };

    // With a filter on, a frontier point of a hidden family is drawn faintly
    // where the line bends, so the bend reads as its point and not a visible
    // neighbour's. Like frontier logos, these draw after the visible logos
    // that aren't on the frontier, and before the ones that are.
    const drawHiddenFrontier = (chart: Chart) => {
      const { ctx, scales } = chart;
      ctx.save();
      ctx.globalAlpha = HIDDEN_FRONTIER_ALPHA;
      hiddenFrontier(chart).forEach(({ pt, ds }) => {
        const x = scales.x.getPixelForValue(pt.x);
        const y = scales.y.getPixelForValue(pt.y);
        const style = (ds as { pointStyle?: unknown }).pointStyle;
        if (style instanceof Image) {
          ctx.drawImage(
            style,
            x - logoSize / 2,
            y - logoSize / 2,
            logoSize,
            logoSize,
          );
          return;
        }
        const color = vendorMap.get(String(ds.label))?.color;
        if (!color) throw new Error(`No vendor color for "${ds.label}"`);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, SCATTER_POINT_STYLES.pointRadius, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    };
    let hiddenFrontierDrawn = false;

    const logoBackdropPlugin = {
      id: "logoBackdrop",
      beforeDatasetsDraw() {
        hiddenFrontierDrawn = false;
      },
      beforeDatasetDraw(chart: Chart, args: { index: number }) {
        const ds = chart.data.datasets[args.index];
        if (
          hiddenFrontierDrawn ||
          ds?.label === "Pareto frontier" ||
          !(ds?.data as ScatterPoint[]).some((pt) => pt.frontier)
        )
          return;
        drawHiddenFrontier(chart);
        hiddenFrontierDrawn = true;
      },
      afterDatasetsDraw(chart: Chart) {
        // No visible family is on the frontier: the faint marks go on top.
        if (!hiddenFrontierDrawn) drawHiddenFrontier(chart);
        hiddenFrontierDrawn = true;
      },
      afterDatasetDraw(chart: Chart, args: { index: number }) {
        if (chart.data.datasets[args.index]?.label !== "Pareto frontier")
          return;
        const { ctx } = chart;
        ctx.save();
        // Leader lines run from a pushed-out label to its logo, under the logos.
        ctx.strokeStyle = LEADER_COLOR;
        ctx.lineWidth = 1;
        chart.data.datasets.forEach((ds, di) => {
          if (ds.label === "Pareto frontier" || !chart.isDatasetVisible(di))
            return;
          chart.getDatasetMeta(di).data.forEach((el, pi) => {
            const { place } = ds.data[pi] as ScatterPoint;
            if (narrow || !place?.leader || place.hidden || !place.box) return;
            const { left, right, top, bottom } = place.box;
            ctx.beginPath();
            ctx.moveTo(el.x, el.y);
            ctx.lineTo(
              Math.min(Math.max(el.x, left), right),
              Math.min(Math.max(el.y, top), bottom),
            );
            ctx.stroke();
          });
        });
        // Logos are line art with transparent gaps; a white disc behind each
        // one keeps the frontier line from showing through, so every logo
        // reads as sitting on top of the line. A dot gets a dot-sized disc, so
        // the line runs right up to it (and not through a see-through dot)
        // instead of stopping short.
        ctx.fillStyle = "#ffffff";
        chart.data.datasets.forEach((ds, di) => {
          if (ds.label === "Pareto frontier" || !chart.isDatasetVisible(di))
            return;
          const r =
            (ds as { pointStyle?: unknown }).pointStyle instanceof Image
              ? logoSize / 2 + 1
              : SCATTER_POINT_STYLES.pointRadius +
                SCATTER_POINT_STYLES.borderWidth / 2;
          chart.getDatasetMeta(di).data.forEach((pt) => {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
            ctx.fill();
          });
        });
        ctx.restore();
      },
    };

    // New models: a red leader and "New" + name, or a "New" prefix on an
    // existing label. Geometry comes from placeNewCallouts, shared with the
    // share card.
    const newCalloutPlugin = {
      id: "newModelCallout",
      afterDatasetsDraw(chart: Chart) {
        const { ctx } = chart;
        const family = Chart.defaults.font.family;
        const bold = `700 ${LABEL_FONT_SIZE}px ${family}`;
        const regular = `500 ${LABEL_FONT_SIZE}px ${family}`;
        const drawText = (
          x: number,
          y: number,
          align: "left" | "right",
          name: string | null,
        ) => {
          ctx.font = bold;
          const wNew = ctx.measureText("New").width;
          ctx.font = regular;
          const wName = name ? ctx.measureText(` ${name}`).width : 0;
          const left =
            align === "left" ? x : x - wNew - wName - LABEL_PADDING * 2;
          const h = LABEL_FONT_SIZE * 1.2 + LABEL_PADDING * 2;
          ctx.fillStyle = "rgba(255,255,255,0.88)";
          ctx.beginPath();
          ctx.roundRect(
            left,
            y - h / 2,
            wNew + wName + LABEL_PADDING * 2,
            h,
            3,
          );
          ctx.fill();
          ctx.textBaseline = "middle";
          ctx.textAlign = "left";
          ctx.font = bold;
          ctx.fillStyle = CALLOUT_COLOR;
          ctx.fillText("New", left + LABEL_PADDING, y);
          if (name) {
            ctx.font = regular;
            ctx.fillStyle = LABEL_INK;
            ctx.fillText(` ${name}`, left + LABEL_PADDING + wNew, y);
          }
        };
        ctx.save();
        chart.data.datasets.forEach((ds, di) => {
          if (ds.label === "Pareto frontier" || !chart.isDatasetVisible(di))
            return;
          (ds.data as ScatterPoint[]).forEach((pt) => {
            const c = pt.callout;
            if (!c || c.kind === "none") return;
            if (c.kind === "prefix") {
              const box = pt.place?.box;
              if (!box || pt.place?.hidden) return;
              // The placed box includes the spacing gap; centre the text in it.
              ctx.font = bold;
              const wNew = ctx.measureText("New").width;
              ctx.font = regular;
              const w =
                wNew +
                ctx.measureText(` ${pt.label}`).width +
                LABEL_PADDING * 2;
              drawText(
                (box.left + box.right) / 2 - w / 2,
                (box.top + box.bottom) / 2,
                "left",
                pt.label,
              );
              return;
            }
            const { x0, y0, x1, y1, x2, y2 } = c.leader;
            ctx.strokeStyle = CALLOUT_COLOR;
            ctx.lineWidth = narrow ? 1.5 : 1;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            drawText(
              c.text.x,
              c.text.y,
              c.text.align,
              c.kind === "callout" ? pt.label : null,
            );
          });
        });
        ctx.restore();
      },
    };

    const overlayPlugin = {
      id: "scatterOverlay",
      afterRender(chart: Chart) {
        const overlay = overlayRef.current;

        if (overlay && circlesRef.current.length === 0) {
          // The point a tap or pointer at (clientX, clientY) is on: the nearest
          // visible center, since the topmost hit button can be a neighbor's
          // where points overlap; the button's own point when none is near.
          let shown: OverlayItem | null = null;
          const pointAt = (
            clientX: number,
            clientY: number,
            own: OverlayItem,
          ): OverlayItem => {
            const items = circlesRef.current;
            const rect = overlay.getBoundingClientRect();
            const idx = nearestPoint(
              items.map(({ el, di, pi }) => {
                const p = chart.getDatasetMeta(di).data[pi];
                return {
                  x: p ? p.x : NaN,
                  y: p ? p.y : NaN,
                  visible: !!p && el.style.display !== "none",
                };
              }),
              clientX - rect.left,
              clientY - rect.top,
            );
            return idx === null ? own : items[idx];
          };
          chart.data.datasets.forEach((ds, di) => {
            if (ds.label === "Pareto frontier") return;
            (ds.data as ScatterPoint[]).forEach((pt, pi) => {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.style.cssText =
                "position:absolute;width:18px;height:18px;border-radius:50%;" +
                "cursor:pointer;transform:translate(-50%,-50%);" +
                "background:transparent;border:none;padding:0;pointer-events:auto;";
              btn.setAttribute(
                "aria-label",
                `${ds.label}: ${pt.isNew ? "New: " : ""}${pt.label}, cost $${pt.x.toFixed(2)}, quality ${pt.y}%` +
                  (pt.isNew && newTooltips?.[pt.label]
                    ? `, ${newTooltips[pt.label]}`
                    : ""),
              );
              const baseName = pt.label.split(" (")[0];

              const showTip = () => {
                const meta = chart.getDatasetMeta(di);
                const el = meta.data[pi];
                if (!el) return;
                shown = item;
                setHovered({
                  name: pt.label,
                  harness: pt.harness,
                  cost: pt.x,
                  quality: pt.y,
                  frontier: pt.frontier,
                  isNew: pt.isNew,
                  canvasX: el.x,
                  canvasY: el.y,
                });
                if (announceRef.current) {
                  announceRef.current.textContent = `${pt.label}, $${pt.x.toFixed(2)}, ${pt.y}%`;
                }
                circlesRef.current.forEach((item) => {
                  item.el.style.opacity =
                    item.model === baseName ? "1" : "0.15";
                });
              };

              const hideTip = () => {
                shown = null;
                setHovered(null);
                circlesRef.current.forEach((item) => {
                  item.el.style.opacity = "";
                });
              };

              const item: OverlayItem = {
                el: btn,
                di,
                pi,
                model: baseName,
                show: showTip,
              };
              const hover = (e: MouseEvent) => {
                const target = pointAt(e.clientX, e.clientY, item);
                if (target !== shown) target.show();
              };

              btn.addEventListener("mouseenter", hover);
              btn.addEventListener("mousemove", hover);
              btn.addEventListener("mouseleave", hideTip);
              btn.addEventListener("focus", showTip);
              btn.addEventListener("click", (e) => {
                // A keyboard click (Enter or Space) has no position: its own point.
                const target =
                  e.detail === 0 ? item : pointAt(e.clientX, e.clientY, item);
                if (target !== item) target.el.focus({ preventScroll: true });
                target.show();
              });
              btn.addEventListener("blur", hideTip);
              btn.addEventListener("keydown", (e) => {
                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                e.preventDefault();
                const dir = e.key === "ArrowRight" ? 1 : -1;
                const circles = circlesRef.current;
                const idx = circles.findIndex((x) => x.el === btn);
                let nextIdx = (idx + dir + circles.length) % circles.length;
                for (let i = 0; i < circles.length; i++) {
                  if (circles[nextIdx].el.style.display !== "none") break;
                  nextIdx = (nextIdx + dir + circles.length) % circles.length;
                }
                circles[nextIdx].el.focus();
              });

              overlay.appendChild(btn);
              circlesRef.current.push(item);
            });
          });
        }

        circlesRef.current.forEach(({ el, di, pi }) => {
          const visible = chart.isDatasetVisible(di);
          if (!visible) {
            el.style.display = "none";
            return;
          }
          const meta = chart.getDatasetMeta(di);
          const point = meta.data[pi];
          if (!point) {
            el.style.display = "none";
            return;
          }
          el.style.display = "";
          el.style.left = `${point.x}px`;
          el.style.top = `${point.y}px`;
        });
      },
    };

    return {
      type: "scatter" as const,
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
          datalabels: { display: false },
        },
        scales: {
          x: costXScale(xMin, xMax),
          y: qualityYScale(axis, "Quality"),
        },
      },
      plugins: [
        labelPlacementPlugin,
        ChartDataLabels,
        logoBackdropPlugin,
        newCalloutPlugin,
        overlayPlugin,
      ],
    } as unknown as ChartConfiguration<"scatter">;
  }, [models, paretoNames, newNames, newTooltips, axis, narrow, logoSize]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.data.datasets.forEach((ds, i) => {
      if (ds.label === "Pareto frontier") return;
      chart.setDatasetVisibility(
        i,
        selectedFamilies.length === 0 ||
          selectedFamilies.includes(String(ds.label)),
      );
    });
    chart.update();
  }, [selectedFamilies, labeledNames, chartRef, narrow]);

  let tooltipLeft = 0;
  let tooltipTop = 0;
  if (hovered && wrapperRef.current) {
    const tooltipWidth = 200;
    tooltipLeft = Math.min(
      Math.max(hovered.canvasX - tooltipWidth / 2, 4),
      wrapperRef.current.offsetWidth - tooltipWidth - 4,
    );
    tooltipTop =
      hovered.canvasY - 112 >= 4 ? hovered.canvasY - 112 : hovered.canvasY + 12;
  }

  return (
    <div className="flex flex-col gap-3">
      <FamilyFilter
        families={families}
        selected={selectedFamilies}
        onChange={onSelectedFamiliesChange}
        label="Model family"
      />
      <div
        ref={wrapperRef}
        className="relative h-[420px]"
        onClick={(e) => {
          if (e.target instanceof HTMLButtonElement) return;
          setHovered(null);
          circlesRef.current.forEach((item) => {
            item.el.style.opacity = "";
          });
        }}
      >
        <canvas
          id="scatterChart"
          ref={canvasRef}
          className="block h-full w-full"
        />
        <div
          ref={overlayRef}
          className="pointer-events-none absolute inset-0"
        />
        {hovered && (
          <div
            role="tooltip"
            style={{ left: tooltipLeft, top: tooltipTop, width: 200 }}
            className="pointer-events-none absolute z-10 rounded-lg bg-neutral-900 px-3 py-2 text-xs text-white shadow-lg"
          >
            <div className="font-semibold">{hovered.name}</div>
            <div>Harness: {hovered.harness}</div>
            <div>Cost/task: ${hovered.cost.toFixed(2)}</div>
            <div>Quality: {hovered.quality}%</div>
            {hovered.frontier && <div>&#9733; Pareto frontier</div>}
            {hovered.isNew && newTooltips?.[hovered.name] && (
              <div>{newTooltips[hovered.name]}</div>
            )}
          </div>
        )}
        <div
          ref={announceRef}
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        />
      </div>
    </div>
  );
}
