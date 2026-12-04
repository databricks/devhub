import { getBestPerModel, getNewModels } from "./compute";
import { benchmarkData, industryData } from "./data";
import { formatDate, weekEnd } from "./format";

/**
 * The page's new models: shown points whose model joined in the newest
 * benchmark run, counted against the page's "Data through" date. Shared by
 * the chart, the share card and the Markdown page so all three agree.
 */
export function getPageNewModels(): {
  names: string[];
  addedLabel: string | null;
  /** Each new point's run date as the page writes it. */
  addedLabels: Record<string, string>;
} {
  const { names, added, addedBy } = getNewModels(
    benchmarkData.models,
    getBestPerModel(benchmarkData.models),
    weekEnd(industryData.share.as_of),
  );
  return {
    names,
    addedLabel: added ? formatDate(added) : null,
    addedLabels: Object.fromEntries(
      Object.entries(addedBy).map(([name, iso]) => [name, formatDate(iso)]),
    ),
  };
}
