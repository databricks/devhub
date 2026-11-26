import { getFamilies } from "./compute";
import { benchmarkData, contentData, industryData } from "./data";
import { formatBenchmarkRun, formatDataThrough } from "./format";
import { getPageNewModels } from "./new-models";
import { getVendorLogoEntries } from "./vendor-logos";

export type ShareSlug =
  | "scatter"
  | "token-share"
  | "wallet-share"
  | "open-source-token-share"
  | "open-source-wallet-share"
  | "open-weight-share"
  | "providers-used"
  | "spend";

export type ShareCard = {
  slug: ShareSlug;
  title: string;
  description: string;
  dateLabel: string;
  placeholder?: boolean;
};

const { charts } = contentData;
const shareDateLabel = formatDataThrough(industryData.share.as_of);
const longTermDateLabel = formatDataThrough(industryData.long_term.as_of);
const walletPlaceholder = industryData.share.wallet_placeholder === true;

const CARDS: ShareCard[] = [
  {
    slug: "scatter",
    title: charts.scatter.title,
    description: charts.scatter.description,
    dateLabel: formatBenchmarkRun(benchmarkData.run_date),
  },
  {
    slug: "token-share",
    title: charts.token_share.title,
    description: charts.token_share.description,
    dateLabel: shareDateLabel,
  },
  {
    slug: "wallet-share",
    title: charts.wallet_share.title,
    description: charts.wallet_share.description,
    dateLabel: shareDateLabel,
    placeholder: walletPlaceholder,
  },
  {
    slug: "open-source-token-share",
    title: charts.open_source_token_share.title,
    description: charts.open_source_token_share.description,
    dateLabel: shareDateLabel,
  },
  {
    slug: "open-source-wallet-share",
    title: charts.open_source_wallet_share.title,
    description: charts.open_source_wallet_share.description,
    dateLabel: shareDateLabel,
    placeholder: walletPlaceholder,
  },
  {
    slug: "providers-used",
    title: charts.providers_used.title,
    description: charts.providers_used.description,
    dateLabel: longTermDateLabel,
  },
  {
    slug: "open-weight-share",
    title: charts.open_weight_share.title,
    description: charts.open_weight_share.description,
    dateLabel: longTermDateLabel,
  },
  {
    slug: "spend",
    title: charts.spend.title,
    description: charts.spend.description,
    dateLabel: formatDataThrough(industryData.spend.as_of),
  },
];

export function getShareSlugs(): string[] {
  return CARDS.map(({ slug }) => slug);
}

export function getShareCard(slug: string): ShareCard | undefined {
  return CARDS.find((card) => card.slug === slug);
}

export function getShareTitle(slug: string): string {
  const card = getShareCard(slug);
  if (!card) throw new Error(`No AI Index share card for "${slug}"`);
  return card.title;
}

export function getSharePath(slug: string): string {
  return `/ai-index/share/${slug}`;
}

function getShareGroupData(
  group: keyof typeof industryData.share.groups,
  metric: "token" | "wallet",
) {
  const { weeks, groups } = industryData.share;
  const { providers, series } = groups[group];
  const brandColors = Object.fromEntries(
    getFamilies(benchmarkData.models).map(({ label, color }) => [label, color]),
  );
  return {
    weeks,
    providers: providers.map((p) => ({ ...p, brand: brandColors[p.name] })),
    series: series.map(({ token, wallet, ...rest }) => ({
      ...rest,
      values: { token, wallet }[metric],
    })),
  };
}

/** The data each card's chart reads, so editing one chart leaves the others' versions alone. */
function getChartData(slug: ShareSlug): unknown {
  const { long_term: longTerm, spend } = industryData;
  switch (slug) {
    case "scatter":
      return {
        models: benchmarkData.models,
        logos: getVendorLogoEntries(),
        newModels: getPageNewModels(),
      };
    case "token-share":
      return getShareGroupData("proprietary", "token");
    case "wallet-share":
      return getShareGroupData("proprietary", "wallet");
    case "open-source-token-share":
      return getShareGroupData("open_source", "token");
    case "open-source-wallet-share":
      return getShareGroupData("open_source", "wallet");
    case "open-weight-share":
      return {
        weeks: longTerm.weeks,
        series: longTerm.open_weight_share,
        legend: charts.open_weight_share.legend,
      };
    case "providers-used":
      return {
        weeks: longTerm.weeks,
        series: longTerm.providers_used,
        legend: charts.providers_used.legend,
      };
    case "spend":
      return { spend, labels: charts.spend.panel_labels };
  }
}

/** 32-bit FNV-1a, in base 36. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/**
 * Changes whenever the card's copy, date, or chart data changes. X caches
 * link cards and their images by URL, so share links carry it as `?v=` to
 * get a fresh preview after a data update.
 */
/**
 * Bump when the cards' look changes without their data changing, so the
 * versioned image URLs change and LinkedIn and X fetch the new images.
 * 2: the cards load Geist's bold weights, so 600/700 text renders bold.
 */
const CARD_RENDER_VERSION = 2;

export function getShareVersion(slug: string): string {
  const card = getShareCard(slug);
  if (!card) throw new Error(`No AI Index share card for "${slug}"`);
  return hash(
    JSON.stringify([card, getChartData(card.slug), CARD_RENDER_VERSION]),
  );
}
