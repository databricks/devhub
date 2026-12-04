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

/**
 * Share card rules (the page keeps its own): `nearestOwn`, a required
 * label's first spot must read as its point's own, with no other point
 * nearer it; `inkOnly`, a last-resort label counts as covering only when it
 * sits on a logo itself, not on the clear space kept around one.
 */
export type PlaceLabelsOptions = {
  nearestOwn?: boolean;
  inkOnly?: boolean;
  /** Lines no label may sit on (the frontier), as [x1, y1, x2, y2] segments. */
  avoid?: Segment[];
};

/** A label keeps this much (px) off a line it avoids. */
const LINE_CLEAR = 2;

/** True when the box keeps LINE_CLEAR off every segment. */
function offLines(box: Box, lines: Segment[] | undefined): boolean {
  return !lines || lines.every((l) => segmentToBox(l, box) >= LINE_CLEAR);
}

function placeInOrder(
  items: LabelItem[],
  order: number[],
  area: Box,
  offset: number,
  opts: PlaceLabelsOptions,
): { placements: LabelPlacement[]; unplaced: number[]; covering: number } {
  const markers = items.map(({ x, y, marker }) => {
    const r = marker / 2 + MARKER_MARGIN;
    return { left: x - r, top: y - r, right: x + r, bottom: y + r };
  });
  const candidates = [offset, offset * FAR_RING].flatMap((ring) =>
    ANGLES.map((angle) => ({ angle, offset: ring })),
  );
  const placed: Box[] = [];
  const placements = items.map(() => HIDDEN);
  const unplaced: number[] = [];
  /** Required labels left covering a marker: the worst outcome. */
  let covering = 0;
  for (const i of order) {
    if (items[i].labeled === false) continue;
    const fits = (box: Box) =>
      inside(box, area) && !placed.some((p) => overlaps(box, p));
    const coversMarker = (box: Box) =>
      markers.some((m, j) => j !== i && overlaps(box, m));
    const { x: px, y: py } = items[i];
    const nearestIsOwn = (box: Box) => {
      const own = distanceToBox(px, py, box);
      return items.every(
        (o, j) => j === i || distanceToBox(o.x, o.y, box) > own,
      );
    };
    const spot = candidates.find(({ angle, offset: o }) => {
      const box = labelBox(items[i], angle, o);
      return (
        fits(box) &&
        !coversMarker(box) &&
        offLines(box, opts.avoid) &&
        (!opts.nearestOwn || !items[i].required || nearestIsOwn(box))
      );
    });
    if (spot) {
      const box = labelBox(items[i], spot.angle, spot.offset);
      placements[i] = {
        ...spot,
        leader: spot.offset > offset,
        hidden: false,
        box,
      };
      placed.push(box);
      continue;
    }
    unplaced.push(i);
    if (!items[i].required) continue;
    // Next, a wider search: further out, clearly its own, leader clear of logos.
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
    const wide = WIDE_RINGS.flatMap((ring) =>
      WIDE_ANGLES.map((angle) => ({ angle, offset: offset * ring })),
    ).find(({ angle, offset: o }) => {
      const box = labelBox(items[i], angle, o);
      return (
        fits(box) &&
        !coversMarker(box) &&
        offLines(box, opts.avoid) &&
        nearestIsOwn(box) &&
        leaderClear(box)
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
        const off = offLines(box, opts.avoid) ? 0 : 1;
        return { angle, offset: o, box, cover, off, fits: fits(box) };
      })
      .filter((c) => c.fits)
      // Least marker area first, then off the avoided lines when it can be.
      .sort((a, b) => a.cover - b.cover || a.off - b.off)[0];
    if (fallback) {
      placements[i] = {
        angle: fallback.angle,
        offset: fallback.offset,
        leader: fallback.offset > offset,
        hidden: false,
        box: fallback.box,
      };
      placed.push(fallback.box);
      const onLogo = items.some(
        (o, j) =>
          j !== i &&
          overlaps(fallback.box, {
            left: o.x - o.marker / 2,
            top: o.y - o.marker / 2,
            right: o.x + o.marker / 2,
            bottom: o.y + o.marker / 2,
          }),
      );
      if (opts.inkOnly ? onLogo : fallback.cover > 0) covering++;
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
  opts: PlaceLabelsOptions = {},
): LabelPlacement[] {
  let order = items
    .map((_, i) => i)
    .sort((a, b) => items[b].priority - items[a].priority);
  let current = placeInOrder(items, order, area, offset, opts);
  let best = current;
  for (
    let attempt = 0;
    attempt < items.length * 2 && current.unplaced.length > 0;
    attempt++
  ) {
    const stuck = current.unplaced[0];
    order = [stuck, ...order.filter((i) => i !== stuck)];
    current = placeInOrder(items, order, area, offset, opts);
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
/** Phones: longer leaders (in half-logo sizes), tried only when the short ones don't fit. */
const FAR_LENGTHS = [5, 7, 9];
/** A longer leader's "New" keeps at least this much (px) from every other logo's edge. */
const FAR_TEXT_CLEAR = 8;
/**
 * Directions for the longer leaders: every 15° (0° is straight down), the
 * most vertical first, then down before up and right before left.
 */
const FAR_DIRS = Array.from({ length: 24 }, (_, k) => {
  const a = (k * 15 * Math.PI) / 180;
  return {
    x: Math.round(Math.sin(a) * 1e9) / 1e9,
    y: Math.round(Math.cos(a) * 1e9) / 1e9,
  };
}).sort((a, b) => Math.abs(b.y) - Math.abs(a.y) || b.y - a.y || b.x - a.x);

/** Distance from point (px, py) to segment a-b. */
function pointToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t =
    len2 === 0
      ? 0
      : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export type Segment = [number, number, number, number];

/** Distance between two segments (0 when they cross). */
function segmentToSegment(p: Segment, q: Segment): number {
  const side = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    cx: number,
    cy: number,
  ) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const [ax, ay, bx, by] = p;
  const [cx, cy, dx, dy] = q;
  if (
    side(cx, cy, dx, dy, ax, ay) * side(cx, cy, dx, dy, bx, by) < 0 &&
    side(ax, ay, bx, by, cx, cy) * side(ax, ay, bx, by, dx, dy) < 0
  )
    return 0;
  return Math.min(
    pointToSegment(ax, ay, ...q),
    pointToSegment(bx, by, ...q),
    pointToSegment(cx, cy, ...p),
    pointToSegment(dx, dy, ...p),
  );
}

/** Distance from a segment to a box (0 when it touches or enters it). */
function segmentToBox(sg: Segment, b: Box): number {
  const [ax, ay, bx, by] = sg;
  const inBox = (x: number, y: number) =>
    x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
  if (inBox(ax, ay) || inBox(bx, by)) return 0;
  const edges: Segment[] = [
    [b.left, b.top, b.right, b.top],
    [b.right, b.top, b.right, b.bottom],
    [b.right, b.bottom, b.left, b.bottom],
    [b.left, b.bottom, b.left, b.top],
  ];
  return Math.min(...edges.map((e) => segmentToSegment(sg, e)));
}

/** Gap between two boxes (0 when they touch or overlap). */
function boxToBox(a: Box, b: Box): number {
  return Math.hypot(
    Math.max(a.left - b.right, 0, b.left - a.right),
    Math.max(a.top - b.bottom, 0, b.top - a.bottom),
  );
}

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
    /**
     * After every short callout is placed, a new point left without one
     * tries longer leaders (FAR_LENGTHS, in FAR_DIRS) and takes
     * the shortest that passes the same tests, with its text kept
     * FAR_TEXT_CLEAR from other logos and callouts and its leader clear of
     * theirs. Short callouts never move for it.
     */
    far?: boolean;
    /** Lines no callout text may sit on (the frontier). */
    avoid?: Segment[];
  },
): CalloutPlacement[] {
  const markers = items.map(({ x, y, marker }) => {
    const r = marker / 2 + MARKER_MARGIN;
    return { left: x - r, top: y - r, right: x + r, bottom: y + r };
  });
  const placed: Box[] = [...labels];
  // Placed callouts' boxes and leader segments, for the longer leaders.
  const calloutBoxes: Box[] = [];
  const leaders: Segment[] = [];
  const out: CalloutPlacement[] = items.map(() => ({ kind: "none" }));
  let named = 0;
  // Short callouts first; then longer leaders for points left out.
  const passes = opts.far ? ["short", "far"] : ["short"];
  for (const pass of passes)
    for (const i of order) {
      const it = items[i];
      if (!it.isNew) continue;
      if (pass === "far" && out[i].kind !== "none") continue;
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
        (a, b) =>
          b.x * near.dx + b.y * near.dy - (a.x * near.dx + a.y * near.dy),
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
        far?: boolean;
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
        return {
          x0,
          y0: it.y,
          x1,
          y1: it.y - len * Math.tan(rise),
          x2: x1,
          sx,
        };
      };
      // A longer leader n half-logos out, then the same level tick; a vertical
      // one tries its tick to the right, then to the left.
      const longer = (d: { x: number; y: number }, n: number): Geo[] =>
        (d.x === 0 ? [1, -1] : [Math.sign(d.x)]).map((sx) => {
          const x1 = it.x + n * r * d.x;
          return {
            x0: it.x + (0.8 * r + 2.5) * d.x,
            y0: it.y + (0.8 * r + 2.5) * d.y,
            x1,
            y1: it.y + n * r * d.y,
            x2: x1 + sx * 4,
            sx,
            far: true,
          };
        });
      const geos: Geo[] =
        pass === "far"
          ? FAR_LENGTHS.flatMap((n) => FAR_DIRS.flatMap((d) => longer(d, n)))
          : [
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
          // A longer leader's text sits well clear of other logos, its own
          // logo and other callouts, and its leader keeps off theirs.
          const segs: Segment[] = [
            [x0, y0, x1, y1],
            [x1, y1, x2, y1],
          ];
          const farClear =
            !g.far ||
            (!overlaps(box, markers[i]) &&
              items.every(
                (o, j) => j === i || edgeToBox(o, box) >= FAR_TEXT_CLEAR,
              ) &&
              calloutBoxes.every((c) => boxToBox(box, c) >= FAR_TEXT_CLEAR) &&
              leaders.every((l) => segmentToBox(l, box) >= LEADER_CLEAR) &&
              segs.every(
                (sg) =>
                  leaders.every(
                    (l) => segmentToSegment(sg, l) >= LEADER_CLEAR,
                  ) &&
                  calloutBoxes.every(
                    (c) => segmentToBox(sg, c) >= LEADER_CLEAR,
                  ),
              ));
          const clear =
            farClear &&
            offLines(box, opts.avoid) &&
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
      const keep = (c: NonNullable<typeof full>) => {
        placed.push(c.box);
        calloutBoxes.push(c.box);
        const { x0, y0, x1, y1, x2 } = c.leader;
        leaders.push([x0, y0, x1, y1], [x1, y1, x2, y1]);
      };
      if (full) {
        named++;
        out[i] = { kind: "callout", ...full };
        keep(full);
        continue;
      }
      const short = tryWidth(size.newWidth);
      if (short) {
        out[i] = { kind: "new-only", ...short };
        keep(short);
      }
    }
  return out;
}
