import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Geist at the weights the share cards use (400, 600, 700), vendored from
 * the `geist` package with its OFL licence (fonts/OFL.txt). Without these,
 * next/og has only the regular weight, so every bold run on a card drew
 * regular.
 */
const WEIGHTS = [
  { file: "Geist-Regular.ttf", weight: 400 },
  { file: "Geist-SemiBold.ttf", weight: 600 },
  { file: "Geist-Bold.ttf", weight: 700 },
] as const;

export type OgFont = {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 600 | 700;
  style: "normal";
};

export async function loadOgFonts(): Promise<OgFont[]> {
  const dir = join(process.cwd(), "src/lib/ai-trends/og/fonts");
  return Promise.all(
    WEIGHTS.map(async ({ file, weight }) => {
      const buf = await readFile(join(dir, file));
      return {
        name: "Geist",
        data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
        weight,
        style: "normal" as const,
      };
    }),
  );
}
