/**
 * Line-wrapping for the model names beside the top-10 bars. On narrow
 * screens the name column gets only the room it needs; a name is wrapped only
 * when it still doesn't fit, at spaces, never at hyphens, keeping a version
 * number with the word before it, and onto at most two lines.
 */

/** Today's rule: a name over 18 characters splits at its last space within them. */
export function wrapLabel(label: string): string | string[] {
  if (label.length <= 18) return label;
  const cut = label.lastIndexOf(" ", 18);
  return cut > 0 ? [label.slice(0, cut), label.slice(cut + 1)] : label;
}

/** A version-like word ("5.5", "4", "V4.1", "1017") stays with the word before it. */
const isVersion = (word: string) => /^v?\d/i.test(word);

/** The name's words, with each version number joined to the word before it. */
function units(label: string): string[] {
  const out: string[] = [];
  for (const word of label.split(" ")) {
    if (out.length > 0 && isVersion(word)) out[out.length - 1] += ` ${word}`;
    else out.push(word);
  }
  return out;
}

/** Shortens `text` with an ellipsis until it fits; the tooltip keeps the full name. */
function ellipsize(
  text: string,
  maxWidth: number,
  measure: (t: string) => number,
): string {
  if (measure(text) <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && measure(`${t}…`) > maxWidth) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/**
 * The lines to draw for `label` when each may be at most `maxWidth` wide, as
 * `measure` reports: one line if it fits, else today's wrapping if that fits,
 * else the most balanced two-line split at a space. A line that still doesn't
 * fit is shortened with an ellipsis.
 */
export function fitLabel(
  label: string,
  maxWidth: number,
  measure: (text: string) => number,
): string | string[] {
  if (measure(label) <= maxWidth) return label;
  const today = wrapLabel(label);
  if (Array.isArray(today) && today.every((l) => measure(l) <= maxWidth))
    return today;

  const parts = units(label);
  if (parts.length < 2) return ellipsize(label, maxWidth, measure);
  let best: [string, string] | null = null;
  let bestWidth = Infinity;
  for (let i = 1; i < parts.length; i++) {
    const pair: [string, string] = [
      parts.slice(0, i).join(" "),
      parts.slice(i).join(" "),
    ];
    const width = Math.max(measure(pair[0]), measure(pair[1]));
    if (width < bestWidth) {
      best = pair;
      bestWidth = width;
    }
  }
  const [a, b] = best as [string, string];
  return [ellipsize(a, maxWidth, measure), ellipsize(b, maxWidth, measure)];
}
