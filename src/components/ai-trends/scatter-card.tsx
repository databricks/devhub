"use client";

import { useMemo, useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { getLabeledNames, getScatterNote } from "@/lib/ai-trends/compute";
import { renderCanvasImage } from "@/lib/ai-trends/share-image";
import { useIsNarrow } from "@/lib/ai-trends/use-narrow";

import { ChartCard } from "./chart-card";
import { ScatterChart } from "./scatter-chart";

const CANVAS_ID = "scatterChart";

type ScatterCardProps = Omit<
  ComponentProps<typeof ScatterChart>,
  "selectedFamilies" | "onSelectedFamiliesChange" | "labeledNames"
> & {
  title: string;
  dateLabel: string;
  /** The chart's note copy: default, filtered and new-model sentences. */
  notes: Parameters<typeof getScatterNote>[0];
  /** The run new models were added in, as the page writes dates; null when none are new. */
  addedLabel: string | null;
  /** Each new point's run date, as the page writes dates. */
  addedLabels?: Record<string, string>;
  shareVersion: string;
};

/**
 * The scatter card owns the family filter so "Copy image" can copy the
 * filtered chart; the server-rendered share card always shows every family.
 */
export function ScatterCard({
  title,
  dateLabel,
  notes,
  addedLabel,
  addedLabels,
  shareVersion,
  ...chart
}: ScatterCardProps): ReactNode {
  const [selectedFamilies, setSelectedFamilies] = useState<string[]>([]);
  // The chart draws no labels on narrow screens, so the filtered note would be wrong there.
  const narrow = useIsNarrow();
  const labeled = useMemo(
    () => getLabeledNames(chart.models, chart.paretoNames, selectedFamilies),
    [chart.models, chart.paretoNames, selectedFamilies],
  );
  const visibleFamilies = new Map(chart.models.map((m) => [m.name, m.vendor]));
  const visibleNew = chart.newNames.filter(
    (n) =>
      selectedFamilies.length === 0 ||
      selectedFamilies.includes(visibleFamilies.get(n) ?? ""),
  );
  const [unlabeled, setUnlabeled] = useState<string[] | null>(null);
  const note = getScatterNote(notes, {
    // Narrow screens draw no labels: they get the phone wording, never the
    // desktop filtered note, but still know a filter is on.
    all: labeled.all,
    phone: narrow,
    newNames: visibleNew,
    unlabeled,
    addedLabel,
    addedLabels,
  });
  const selectedLabels = chart.families
    .map(({ label }) => label)
    .filter((label) => selectedFamilies.includes(label));

  function getFilteredImage(): Promise<Blob> {
    const canvas = document.getElementById(CANVAS_ID);
    if (!(canvas instanceof HTMLCanvasElement)) {
      return Promise.reject(new Error(`No #${CANVAS_ID} canvas`));
    }
    return renderCanvasImage(canvas, `${title}: ${selectedLabels.join(", ")}`);
  }

  return (
    <ChartCard
      title={title}
      dateLabel={dateLabel}
      note={note}
      shareSlug="scatter"
      shareVersion={shareVersion}
      getShareImage={selectedLabels.length > 0 ? getFilteredImage : undefined}
    >
      <ScatterChart
        {...chart}
        selectedFamilies={selectedFamilies}
        onSelectedFamiliesChange={setSelectedFamilies}
        labeledNames={labeled.names}
        onNewUnlabeled={(names) =>
          setUnlabeled((prev) =>
            prev && prev.join("\n") === names.join("\n") ? prev : names,
          )
        }
      />
    </ChartCard>
  );
}
