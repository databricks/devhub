export type LabelItem = {
  /** Marker center, in canvas pixels. */
  x: number;
  y: number;
  /** Label box size, in canvas pixels. */
  width: number;
  height: number;
  /** Marker box size; no label may cover it. */
  marker: number;
  /** Higher-priority labels claim a spot first. */
  priority: number;
  /** Must stay visible even when no spot is free. */
  required: boolean;
  /** False for a point drawn without a label: its marker is still kept clear. */
  labeled?: boolean;
  /** This label's own gap from its marker, when it differs from the shared offset. */
  offset?: number;
  /**
   * Strict placement: only these sides, in this order, with no leader ring,
   * and only where the label is at least `clearOf` px nearer its own point
   * than any other point, labeled or not. No side passing means no label.
   */
  angles?: number[];
  clearOf?: number;
};

/**
 * Where a label sits: `angle` is the direction from the marker in degrees,
 * clockwise from the right (-90 is above), and `offset` the gap between the
 * marker and the label's nearest edge or corner. Both are what
 * chartjs-plugin-datalabels takes as `align` and `offset`. `leader` asks for a
 * line back to the marker; `hidden` means no spot was free.
 */
export type LabelPlacement = {
  angle: number;
  offset: number;
  leader: boolean;
  hidden: boolean;
  /** The space the label claims, for drawing its leader line. */
  box?: Box;
};

type Box = { left: number; top: number; right: number; bottom: number };

/** Sides first, then corners, so labels stay level with their marker when they can. */
const ANGLES = [-90, 0, 90, 180, -45, 45, 135, -135];
/**
 * Sides for a ringed new model's label: left, then above (also shifted either
 * way to clear a neighbour), then below-left. Each must be clearly its own.
 */
export const RINGED_LABEL_ANGLES = [180, -90, -100, -80, -110, -70, 135];
/** A ringed label sits at least this much nearer its own point than any other. */
export const RINGED_LABEL_CLEAR = 10;
/** Labels pushed out this many offsets get a leader line. */
const FAR_RING = 2.6;
/** Clear space kept around every marker. */
const MARKER_MARGIN = 2;
/**
 * A required label with no clear spot in the two rings tries these before it
 * settles for covering a marker: every 15 degrees, two rings further out, with
 * a leader. Each spot must cover no marker, sit nearer its own point than any
 * other, and keep its leader off every other marker.
 */
const WIDE_ANGLES = Array.from({ length: 24 }, (_, k) => -90 + k * 15);
const WIDE_RINGS = [FAR_RING * 1.5, FAR_RING * 2];

/** Mirrors chartjs-plugin-datalabels: the label's edge (or corner) sits `offset` from the marker. */
function labelBox(item: LabelItem, angle: number, offset: number): Box {
  const rad = (angle * Math.PI) / 180;
  const vx = Math.cos(rad);
  const vy = Math.sin(rad);
  const scale = 1 / Math.max(Math.abs(vx), Math.abs(vy));
  const cx = item.x + (item.width / 2) * vx * scale + offset * vx;
  const cy = item.y + (item.height / 2) * vy * scale + offset * vy;
  return {
    left: cx - item.width / 2,
    top: cy - item.height / 2,
    right: cx + item.width / 2,
    bottom: cy + item.height / 2,
  };
}

/** Distance from a point to the nearest edge of a box (0 inside it). */
const distanceToBox = (x: number, y: number, b: Box) =>
  Math.hypot(
    Math.max(b.left - x, 0, x - b.right),
    Math.max(b.top - y, 0, y - b.bottom),
  );

const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const overlapArea = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

const inside = (a: Box, area: Box) =>
  a.left >= area.left &&
  a.right <= area.right &&
  a.top >= area.top &&
  a.bottom <= area.bottom;

const HIDDEN: LabelPlacement = {
  angle: -90,
  offset: 0,
  leader: false,
  hidden: true,
};

function placeInOrder(
  items: LabelItem[],
  order: number[],
  area: Box,
  offset: number,
): { placements: LabelPlacement[]; unplaced: number[]; covering: number } {
  const markers = items.map(({ x, y, marker }) => {
    const r = marker / 2 + MARKER_MARGIN;
    return { left: x - r, top: y - r, right: x + r, bottom: y + r };
  });
  const candidatesFor = (o: number) =>
    [o, o * FAR_RING].flatMap((ring) =>
      ANGLES.map((angle) => ({ angle, offset: ring })),
    );
  const placed: Box[] = [];
  const placements = items.map(() => HIDDEN);
  const unplaced: number[] = [];
  /** Required labels left covering a marker: the worst outcome. */
  let covering = 0;
  for (const i of order) {
    if (items[i].labeled === false) continue;
    const near = items[i].offset ?? offset;
    const { angles, clearOf } = items[i];
    const candidates = angles
      ? angles.map((angle) => ({ angle, offset: near }))
      : candidatesFor(near);
    // Every other point, labeled or not, must sit clearly farther from the label.
    const ownsIt = (box: Box) => {
      if (clearOf === undefined) return true;
      const own = distanceToBox(items[i].x, items[i].y, box);
      return items.every(
        (other, j) =>
          j === i || distanceToBox(other.x, other.y, box) >= own + clearOf,
      );
    };
    const fits = (box: Box) =>
      inside(box, area) && !placed.some((p) => overlaps(box, p));
    const coversMarker = (box: Box) =>
      markers.some((m, j) => j !== i && overlaps(box, m));
    const spot = candidates.find(({ angle, offset: o }) => {
      const box = labelBox(items[i], angle, o);
      return fits(box) && !coversMarker(box) && ownsIt(box);
    });
    if (spot) {
      const box = labelBox(items[i], spot.angle, spot.offset);
      placements[i] = {
        ...spot,
        leader: spot.offset > near,
        hidden: false,
        box,
      };
      placed.push(box);
      continue;
    }
    unplaced.push(i);
    if (!items[i].required || angles) continue;
    // Next, a wider search: further out, clearly its own, leader clear of logos.
    const { x: px, y: py } = items[i];
    const leaderClear = (box: Box) => {
      const ex = Math.min(Math.max(px, box.left), box.right);
      const ey = Math.min(Math.max(py, box.top), box.bottom);
      const len2 = (ex - px) ** 2 + (ey - py) ** 2;
      return items.every((o, j) => {
        if (j === i) return true;
        const t =
          len2 === 0
            ? 0
            : Math.max(
                0,
                Math.min(
                  1,
                  ((o.x - px) * (ex - px) + (o.y - py) * (ey - py)) / len2,
                ),
              );
        const d = Math.hypot(
          px + t * (ex - px) - o.x,
          py + t * (ey - py) - o.y,
        );
        return d > o.marker / 2 + MARKER_MARGIN;
      });
    };
    const nearestIsOwn = (box: Box) => {
      const own = distanceToBox(px, py, box);
      return items.every(
        (o, j) => j === i || distanceToBox(o.x, o.y, box) > own,
      );
    };
    const wide = WIDE_RINGS.flatMap((ring) =>
      WIDE_ANGLES.map((angle) => ({ angle, offset: near * ring })),
    ).find(({ angle, offset: o }) => {
      const box = labelBox(items[i], angle, o);
      return (
        fits(box) && !coversMarker(box) && nearestIsOwn(box) && leaderClear(box)
      );
    });
    if (wide) {
      const box = labelBox(items[i], wide.angle, wide.offset);
      placements[i] = { ...wide, leader: true, hidden: false, box };
      placed.push(box);
      continue;
    }
    // Last resort: a required label covers as little marker area as it can.
    const fallback = candidates
      .map(({ angle, offset: o }) => {
        const box = labelBox(items[i], angle, o);
        const cover = markers.reduce(
          (sum, m, j) => (j === i ? sum : sum + overlapArea(box, m)),
          0,
        );
        return { angle, offset: o, box, cover, fits: fits(box) };
      })
      .filter((c) => c.fits)
      .sort((a, b) => a.cover - b.cover)[0];
    if (fallback) {
      placements[i] = {
        angle: fallback.angle,
        offset: fallback.offset,
        leader: fallback.offset > near,
        hidden: false,
        box: fallback.box,
      };
      placed.push(fallback.box);
      if (fallback.cover > 0) covering++;
    }
  }
  return { placements, unplaced, covering };
}

/**
 * Gives each label a spot that stays inside `area` and covers no other label
 * and no marker: the four sides first, then the four corners, then the same
 * eight a ring further out with a leader line. Labels are placed in priority
 * order; when one is left without a spot, it moves to the front of the order
 * and placement reruns, and the arrangement that leaves the fewest labels
 * without a spot wins (first, the fewest required labels left covering a
 * marker). Optional labels with no spot are hidden (the tooltip still names
 * the point); required ones search wider rings with a leader, and only then
 * take the spot covering the least marker area.
 */
export function placeLabels(
  items: LabelItem[],
  area: Box,
  offset: number,
): LabelPlacement[] {
  let order = items
    .map((_, i) => i)
    .sort((a, b) => items[b].priority - items[a].priority);
  let current = placeInOrder(items, order, area, offset);
  let best = current;
  for (
    let attempt = 0;
    attempt < items.length * 2 && current.unplaced.length > 0;
    attempt++
  ) {
    const stuck = current.unplaced[0];
    order = [stuck, ...order.filter((i) => i !== stuck)];
    current = placeInOrder(items, order, area, offset);
    // Fewest labels covering a marker first, then fewest without a clear spot.
    if (
      current.covering < best.covering ||
      (current.covering === best.covering &&
        current.unplaced.length < best.unplaced.length)
    )
      best = current;
  }
  return best.placements;
}

/** The "New" accent: the page's red, darkened for 4.9:1 on white. */
export const CALLOUT_COLOR = "#D92B12";
/** A callout's leader must start at least this much (px) nearer its own point's edge. */
const OWN_MARGIN = 3;
/** No other logo's edge may come this close to a leader point or the label. */
const LEADER_CLEAR = 3;
/** Leader direction: a shallow diagonal, mirrored to point away from neighbours. */
const CALLOUT_DIR = { x: 0.64, y: 0.768 };

export type CalloutItem = {
  /** Marker center and logo size, in canvas pixels. */
  x: number;
  y: number;
  marker: number;
  /** A new model this week. */
  isNew: boolean;
  /** The point already has a placed label (frontier, or a filter shows all), so it gets a "New" prefix. */
  labeled: boolean;
};

export type CalloutPlacement =
  | { kind: "none" }
  | { kind: "prefix" }
  | {
      /** "callout" draws "New" and the name; "new-only" draws just "New". */
      kind: "callout" | "new-only";
      /** From the point's flank out, then a short level tick toward the text. */
      leader: {
        x0: number;
        y0: number;
        x1: number;
        y1: number;
        x2: number;
        y2: number;
      };
      /** Text start (align left) or end (align right), vertically centred on `y`. */
      text: { x: number; y: number; align: "left" | "right" };
      box: Box;
    };

/**
 * Places the "New" callout for each new point: a leader from the point's
 * flank away from its nearest neighbour, then "New" and the name. A point
 * with its own label gets a prefix instead. Callouts never cover a logo, a
 * label or each other, stay inside `area`, and at most `max` carry a name;
 * the rest fall back to "New" only, or nothing if there's no room at all.
 * `order` lists item indexes highest priority first. The page and the share
 * card both call this, so they agree.
 */
export function placeNewCallouts(
  items: CalloutItem[],
  order: number[],
  labels: Box[],
  area: Box,
  size: {
    /** Width of "New" plus the name, and of "New" alone, in pixels. */
    fullWidth: (i: number) => number;
    newWidth: number;
    height: number;
  },
  opts: {
    names: boolean;
    max: number;
    /** Phones: try a level leader from the point's side tip first. */
    level?: boolean;
  },
): CalloutPlacement[] {
  const markers = items.map(({ x, y, marker }) => {
    const r = marker / 2 + MARKER_MARGIN;
    return { left: x - r, top: y - r, right: x + r, bottom: y + r };
  });
  const placed: Box[] = [...labels];
  const out: CalloutPlacement[] = items.map(() => ({ kind: "none" }));
  let named = 0;
  for (const i of order) {
    const it = items[i];
    if (!it.isNew) continue;
    if (it.labeled) {
      out[i] = { kind: "prefix" };
      continue;
    }
    // Lean away from the nearest other marker first.
    let near = { dx: 0, dy: -1, d: Infinity };
    items.forEach((o, j) => {
      if (j === i) return;
      const d = Math.hypot(o.x - it.x, o.y - it.y);
      if (d < near.d) near = { dx: it.x - o.x, dy: it.y - o.y, d };
    });
    const dirs = [
      { x: CALLOUT_DIR.x, y: CALLOUT_DIR.y },
      { x: -CALLOUT_DIR.x, y: CALLOUT_DIR.y },
      { x: CALLOUT_DIR.x, y: -CALLOUT_DIR.y },
      { x: -CALLOUT_DIR.x, y: -CALLOUT_DIR.y },
    ].sort(
      (a, b) => b.x * near.dx + b.y * near.dy - (a.x * near.dx + a.y * near.dy),
    );
    const r = it.marker / 2;
    // Each candidate: leader start, elbow and tick end.
    type Geo = {
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      x2: number;
      sx: number;
    };
    const diagonal = (d: { x: number; y: number }): Geo => {
      const x1 = it.x + 3.1 * r * d.x;
      return {
        x0: it.x + (0.8 * r + 2.5) * d.x,
        y0: it.y + (0.8 * r + 2.5) * d.y,
        x1,
        y1: it.y + 3.1 * r * d.y,
        x2: x1 + Math.sign(d.x) * 4,
        sx: Math.sign(d.x),
      };
    };
    // Level (or rising at most 15°) from the point's own side tip, on its own row.
    const level = (sx: number, rise: number): Geo => {
      const len = 1.6 * r;
      const x0 = it.x + sx * (r + 1.5);
      const x1 = x0 + sx * len;
      return { x0, y0: it.y, x1, y1: it.y - len * Math.tan(rise), x2: x1, sx };
    };
    const geos: Geo[] = [
      ...(opts.level
        ? [
            level(1, 0),
            level(1, Math.PI / 12),
            level(-1, 0),
            level(-1, Math.PI / 12),
          ]
        : []),
      ...dirs.map(diagonal),
    ];
    // The callout must read as this point's: its leader starts clearly
    // nearer this point's edge than any other logo's (by OWN_MARGIN), and no
    // other logo sits right against the leader or the label.
    const edge = (
      o: { x: number; y: number; marker: number },
      px: number,
      py: number,
    ) => Math.hypot(px - o.x, py - o.y) - o.marker / 2;
    const edgeToBox = (o: { x: number; y: number; marker: number }, b: Box) =>
      Math.hypot(
        Math.max(b.left - o.x, 0, o.x - b.right),
        Math.max(b.top - o.y, 0, o.y - b.bottom),
      ) -
      o.marker / 2;
    // Exact distance from a logo's edge to a leader segment, not samples.
    const edgeToSegment = (
      o: { x: number; y: number; marker: number },
      ax: number,
      ay: number,
      bx: number,
      by: number,
    ) => {
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy;
      const t =
        len2 === 0
          ? 0
          : Math.max(
              0,
              Math.min(1, ((o.x - ax) * dx + (o.y - ay) * dy) / len2),
            );
      return edge(o, ax + t * dx, ay + t * dy);
    };
    const ownedBy = (g: Geo, b: Box) => {
      const own = edge(it, g.x0, g.y0);
      return items.every(
        (o, j) =>
          j === i ||
          (edge(o, g.x0, g.y0) >= own + OWN_MARGIN &&
            edgeToSegment(o, g.x0, g.y0, g.x1, g.y1) >= LEADER_CLEAR &&
            edgeToSegment(o, g.x1, g.y1, g.x2, g.y1) >= LEADER_CLEAR &&
            edgeToBox(o, b) >= LEADER_CLEAR + 1),
      );
    };
    const tryWidth = (width: number) => {
      for (const g of geos) {
        const { x0, y0, x1, y1, x2 } = g;
        const align: "left" | "right" = g.sx > 0 ? "left" : "right";
        const tx = x2 + g.sx * 2;
        const box: Box = {
          left: align === "left" ? tx : tx - width,
          right: align === "left" ? tx + width : tx,
          top: y1 - size.height / 2,
          bottom: y1 + size.height / 2,
        };
        // The leader's elbow and midpoint must also stay off other logos.
        const elbow: Box = {
          left: x1 - 1,
          right: x1 + 1,
          top: y1 - 1,
          bottom: y1 + 1,
        };
        const mid: Box = {
          left: (x0 + x1) / 2 - 1,
          right: (x0 + x1) / 2 + 1,
          top: (y0 + y1) / 2 - 1,
          bottom: (y0 + y1) / 2 + 1,
        };
        const clear =
          ownedBy(g, box) &&
          inside(box, area) &&
          !placed.some((p) => overlaps(box, p)) &&
          !markers.some(
            (m, j) =>
              j !== i &&
              (overlaps(box, m) || overlaps(elbow, m) || overlaps(mid, m)),
          );
        if (clear)
          return {
            leader: { x0, y0, x1, y1, x2, y2: y1 },
            text: { x: tx, y: y1, align },
            box,
          };
      }
      return null;
    };
    const full =
      opts.names && named < opts.max ? tryWidth(size.fullWidth(i)) : null;
    if (full) {
      named++;
      out[i] = { kind: "callout", ...full };
      placed.push(full.box);
      continue;
    }
    const short = tryWidth(size.newWidth);
    if (short) {
      out[i] = { kind: "new-only", ...short };
      placed.push(short.box);
    }
  }
  return out;
}
