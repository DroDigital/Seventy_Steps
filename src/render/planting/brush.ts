/**
 * What a planted realm's leaves and blossoms are painted with (2027-01-01; docs/FLORA.md, "Planting a realm"): a sheet of cells, each a picture of one leaf, one frond, one blossom, one clump, laid on in
 * strokes that have a width and a colour at each point along and across them, finely and in their own colours (the game's last pass makes the picture it shows of them). Its smaller copies keep as much
 * of every cell as the whole one shows, so a far drift does not wear away to nothing, and its bare places take the colour beside them, so no edge is rimmed dark. Pure: no Three.js (it is made on a
 * thread of its own: render/madeWorker.ts).
 */

import { createRng, hash2, type Rng } from '../../core/rng';

export type RGB = readonly [number, number, number];

/** A cell of the sheet, in its texels. */
export interface Cell {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
export interface Sheet {
  readonly w: number;
  readonly h: number;
  readonly cells: Readonly<Record<string, Cell>>;
}
export interface Copy {
  readonly data: Uint8Array;
  readonly w: number;
  readonly h: number;
}

/** Lays cells of these sizes (powers of two) on a sheet `wide` texels across: the highest first, in rows. */
export function layOut(sizes: Readonly<Record<string, readonly [w: number, h: number]>>, wide = 1024): Sheet {
  const order = Object.entries(sizes).sort(([, a], [, b]) => b[1] - a[1] || b[0] - a[0]);
  const cells: Record<string, Cell> = {};
  let [x, y, row] = [0, 0, 0];
  for (const [name, [w, h]] of order) {
    if (x + w > wide) [x, y, row] = [0, y + row, 0];
    cells[name] = { x, y, w, h };
    x += w;
    row = Math.max(row, h);
  }
  return { w: wide, h: Math.ceil((y + row) / 128) * 128, cells };
}

export const mixed = (a: RGB, b: RGB, t: number): RGB => {
  const k = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
export const lit = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
export const hex = (s: string): RGB => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16) / 255) as unknown as RGB;

export type Point = readonly [x: number, y: number];
/** A colour at `t` (0 its foot, 1 its tip) and `s` across (-1 its left edge, 1 its right). */
export type Paint = (t: number, s: number) => RGB;

/** The points of a curve from `a` to `b` that bows `bend` of its length to its left. */
export function bow(a: Point, b: Point, bend: number, n = 12): Point[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const c: Point = [(a[0] + b[0]) / 2 - dy * bend, (a[1] + b[1]) / 2 + dx * bend];
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    const [p, q, r] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
    return [a[0] * p + c[0] * q + b[0] * r, a[1] * p + c[1] * q + b[1] * r] as const;
  });
}

/** Width along a pointed thing: fullest at `at`, a point at its tip. */
export const pointed = (wide: number, full = 0.35, foot = 0.35) => (t: number): number => (t < full ? wide * (foot + (1 - foot) * Math.sin((Math.PI / 2) * (t / full))) : wide * Math.cos((Math.PI / 2) * ((t - full) / (1 - full))) ** 0.85);
export const tapered = (foot: number, tip: number) => (t: number): number => foot + (tip - foot) * t;

/**
 * What makes a drawn leaf one that grew (2027-01-01: the sheet read as drawn with a ruler beside the photographed ground): of all leaves and petals the share that something has eaten of, that are browned at
 * the tip or along one rim, and that are folded on their rib, the pale of their underside showing. And how uneven the colour of every one is.
 */
export interface Hand {
  readonly bitten: number;
  readonly browned: number;
  readonly folded: number;
  readonly mottled: number;
}
export const HAND: Hand = { bitten: 0.16, browned: 0.2, folded: 0.12, mottled: 0.14 };
/** A leaf smaller than this (texels long) is whole: nobody would see. */
const WHOLE = 15;

/** What a stroke is without: rounds eaten out of it, and how much of the width of each of its halves there is. */
interface Worn {
  readonly bites?: readonly (readonly [x: number, y: number, r: number])[];
  readonly left?: number;
  readonly right?: number;
}

/** A pen that draws in one cell: x from its left, y up from its foot, in texels. */
export class Pen {
  private best: Float32Array;
  private along: Float32Array;
  private side: Float32Array;
  constructor(private readonly of: Brush, readonly cell: Cell) {
    const n = cell.w * cell.h;
    this.best = new Float32Array(n).fill(-1e9);
    this.along = new Float32Array(n);
    this.side = new Float32Array(n);
  }

  get w(): number { return this.cell.w; }
  get h(): number { return this.cell.h; }

  /** A stroke along `pts`, `half` texels wide to each side at each point of it. */
  stroke(pts: readonly Point[], half: (t: number) => number, paint: Paint, alpha = 1, worn: Worn = {}): this {
    const [onLeft, onRight] = [worn.left ?? 1, worn.right ?? 1];
    const { w, h } = this.cell;
    let [bx0, by0, bx1, by1] = [w, h, 0, 0];
    const last = pts.length - 1;
    for (let k = 0; k < last; k++) {
      const [ax, ay] = pts[k]!;
      const [cx, cy] = pts[k + 1]!;
      const [wa, wb] = [half(k / last), half((k + 1) / last)];
      const r = Math.max(wa, wb) + 1;
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(ax, cx) - r)), Math.min(w - 1, Math.ceil(Math.max(ax, cx) + r))];
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(ay, cy) - r)), Math.min(h - 1, Math.ceil(Math.max(ay, cy) + r))];
      [bx0, by0, bx1, by1] = [Math.min(bx0, x0), Math.min(by0, y0), Math.max(bx1, x1), Math.max(by1, y1)];
      const [dx, dy] = [cx - ax, cy - ay];
      const len = dx * dx + dy * dy || 1;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const [px, py] = [x + 0.5 - ax, y + 0.5 - ay];
        const u = Math.min(1, Math.max(0, (px * dx + py * dy) / len));
        const [qx, qy] = [px - dx * u, py - dy * u];
        const wide = wa + (wb - wa) * u;
        const d = Math.hypot(qx, qy);
        const left = dx * py - dy * px > 0;
        const in_ = wide * (left ? onLeft : onRight) - d;
        const i = y * w + x;
        if (in_ <= this.best[i]!) continue;
        this.best[i] = in_;
        this.along[i] = (k + u) / last;
        this.side[i] = Math.min(1, d / Math.max(wide, 0.3)) * (left ? -1 : 1);
      }
    }
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
      const i = y * w + x;
      let cover = Math.min(1, Math.max(0, this.best[i]! + 0.5)) * alpha;
      if (worn.bites && cover > 0) for (const [ox, oy, r] of worn.bites) cover *= Math.min(1, Math.max(0, Math.hypot(x + 0.5 - ox, y + 0.5 - oy) - r + 0.5));
      if (cover > 0) this.of.over(this.cell.x + x, this.cell.y + y, paint(this.along[i]!, this.side[i]!), cover);
      this.best[i] = -1e9;
    }
    return this;
  }

  /** A pointed petal or leaf from `at`, `turn` radians from straight up (to the right), bowing a little; now and then eaten of, browned or folded (`HAND`). */
  petal(at: Point, turn: number, long: number, wide: number, paint: Paint, bend = 0, full = 0.42, foot = 0.3): this {
    const line = bow(at, [at[0] + Math.sin(turn) * long, at[1] + Math.cos(turn) * long], bend, long > 60 ? 10 : 5);
    const half = pointed(wide, full, foot);
    const { hand, life: r, wither } = this.of;
    if (long < WHOLE) return this.stroke(line, half, paint);
    const worn: { bites?: [number, number, number][]; left?: number; right?: number } = {};
    let wears = paint;
    if (r() < hand.bitten) { // from its rim inward, one bite or two beside each other
      const [t, s] = [0.3 + 0.55 * r(), r() < 0.5 ? -1 : 1];
      const k = Math.min(line.length - 2, Math.floor(t * (line.length - 1)));
      const [a, b] = [line[k]!, line[k + 1]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
      const w = half(t);
      const first = wide * (0.42 + 0.3 * r());
      worn.bites = [[a[0] + nx * s * w, a[1] + ny * s * w, first]];
      if (r() < 0.45) worn.bites.push([a[0] + nx * s * w * 0.92 + ((b[0] - a[0]) / len) * first * 1.25, a[1] + ny * s * w * 0.92 + ((b[1] - a[1]) / len) * first * 1.25, first * 0.72]);
    }
    if (r() < hand.folded) { // one half turned over onto the other: narrower there, and pale
      const s = r() < 0.5 ? -1 : 1;
      if (s < 0) worn.left = 0.42;
      else worn.right = 0.42;
      const was = wears;
      wears = (t, q) => (q * s > 0 ? lit(mixed(was(t, q), was(1, 0), 0.5), 1.1) : lit(was(t, q), 0.94));
    }
    if (r() < hand.browned) {
      const [tip, s, from] = [r() < 0.6, r() < 0.5 ? -1 : 1, 0.58 + 0.25 * r()];
      const was = wears;
      wears = (t, q) => mixed(was(t, q), wither, 0.85 * (tip ? smooth((t - from) / 0.2) : smooth((q * s - 0.3) / 0.5) * smooth((t - 0.2) / 0.2) * smooth((from + 0.1 - t) / 0.15)));
    }
    return this.stroke(line, half, wears, 1, worn);
  }

  /** A little blossom of pointed petals seen from the front: none quite as long as the next, and one of them bent. */
  blossom(c: Point, n: number, long: number, wide: number, turn: number, paint: Paint): this {
    const r = this.of.life;
    const bent = Math.floor(r() * n);
    for (let q = 0; q < n; q++) {
      const own = turn + ((q + (r() - 0.5) * 0.26) / n) * Math.PI * 2;
      this.petal(c, own, long * (q === bent ? 0.7 : 0.86 + 0.24 * r()), wide * (0.86 + 0.28 * r()), paint, q === bent ? (r() < 0.5 ? -0.42 : 0.42) : (r() - 0.5) * 0.16);
    }
    return this;
  }

  disc(at: Point, r: number, paint: (out: number, turn: number) => RGB, flat = 1): this {
    const { w, h } = this.cell;
    for (let y = Math.max(0, Math.floor(at[1] - r * flat - 1)); y <= Math.min(h - 1, at[1] + r * flat + 1); y++) for (let x = Math.max(0, Math.floor(at[0] - r - 1)); x <= Math.min(w - 1, at[0] + r + 1); x++) {
      const [dx, dy] = [x + 0.5 - at[0], (y + 0.5 - at[1]) / flat];
      const d = Math.hypot(dx, dy);
      const cover = Math.min(1, Math.max(0, r - d + 0.5));
      if (cover > 0) this.of.over(this.cell.x + x, this.cell.y + y, paint(Math.min(1, d / r), Math.atan2(dx, dy)), cover);
    }
    return this;
  }
}

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

export class Brush {
  readonly rgb: Float32Array; // (its colour times its cover)
  readonly cover: Float32Array;
  /** How worn the leaves are, what a browned one turns to, and the chances of it (apart from those a realm's own drawing takes). */
  hand = HAND;
  wither: RGB = hex('#6a5a4a');
  readonly life: Rng = createRng(40961);
  constructor(readonly sheet: Sheet) {
    this.rgb = new Float32Array(sheet.w * sheet.h * 3);
    this.cover = new Float32Array(sheet.w * sheet.h);
  }

  pen(name: string): Pen {
    const cell = this.sheet.cells[name];
    if (!cell) throw new Error(`no cell ${name}`);
    return new Pen(this, cell);
  }

  over(x: number, y: number, c: RGB, a: number): void {
    const i = y * this.sheet.w + x;
    for (let k = 0; k < 3; k++) this.rgb[i * 3 + k] = c[k]! * a + this.rgb[i * 3 + k]! * (1 - a);
    this.cover[i] = a + this.cover[i]! * (1 - a);
  }

  /** Lays an unevenness over all that is painted, in its own colours: clouds of it the breadth of a leaf, and a grain as fine as a vein. To be called once, when all is drawn. */
  mottle(k = this.hand.mottled): void {
    const { w, h } = this.sheet;
    const wave = (x: number, y: number, size: number, salt: number): number => {
      const [fx, fy] = [x / size, y / size];
      const [i, j] = [Math.floor(fx), Math.floor(fy)];
      const [u, v] = [smooth(fx - i), smooth(fy - j)];
      const [a, b, c, d] = [hash2(i, j, salt), hash2(i + 1, j, salt), hash2(i, j + 1, salt), hash2(i + 1, j + 1, salt)];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (this.cover[i]! < 0.02) continue;
      const m = 1 + k * (1.1 * (wave(x, y, 13, 71) - 0.5) + 0.9 * (wave(x, y, 4, 73) - 0.5) + 0.5 * (hash2(x, y, 79) - 0.5)) * 2;
      const [red, green, blue] = [this.rgb[i * 3]!, this.rgb[i * 3 + 1]!, this.rgb[i * 3 + 2]!];
      const leafy = smooth((green - Math.max(red, blue * 0.94)) / (0.06 * this.cover[i]!)); // (what would be life in a leaf is dirt on a petal: it has a third of it)
      const own = 1 + (m - 1) * (0.32 + 0.68 * leafy);
      [this.rgb[i * 3], this.rgb[i * 3 + 1], this.rgb[i * 3 + 2]] = [red * own, green * own, blue * own];
    }
  }

  /** The sheet and its smaller copies, each half the last, down to where a cell is four texels. */
  copies(): Copy[] {
    const levels: { w: number; h: number; rgb: Float32Array; a: Float32Array }[] = [{ w: this.sheet.w, h: this.sheet.h, rgb: this.rgb, a: this.cover }];
    for (let n = 1; n <= 7; n++) {
      const up = levels[n - 1]!;
      const [w, h] = [up.w >> 1, up.h >> 1];
      const [rgb, a] = [new Float32Array(w * h * 3), new Float32Array(w * h)];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const o = y * w + x;
        for (const i of [2 * y * up.w + 2 * x, 2 * y * up.w + 2 * x + 1, (2 * y + 1) * up.w + 2 * x, (2 * y + 1) * up.w + 2 * x + 1]) {
          a[o] = a[o]! + up.a[i]! / 4;
          for (let k = 0; k < 3; k++) rgb[o * 3 + k] = rgb[o * 3 + k]! + up.rgb[i * 3 + k]! / 4;
        }
      }
      levels.push({ w, h, rgb, a });
    }
    // The colour of a bare texel is its neighbours', from the coarsest copy up.
    const filled: Float32Array[] = [];
    for (let n = levels.length - 1; n >= 0; n--) {
      const l = levels[n]!;
      const out = new Float32Array(l.w * l.h * 3);
      const below = levels[n + 1];
      const under = filled[n + 1];
      for (let y = 0; y < l.h; y++) for (let x = 0; x < l.w; x++) {
        const i = y * l.w + x;
        const a = l.a[i]!;
        const b = below && under ? (Math.min(below.h - 1, y >> 1) * below.w + Math.min(below.w - 1, x >> 1)) * 3 : -1;
        const share = Math.min(1, a * 8);
        for (let k = 0; k < 3; k++) {
          const own = a > 0.001 ? l.rgb[i * 3 + k]! / a : 0;
          out[i * 3 + k] = b >= 0 ? own * share + under![b + k]! * (1 - share) : own;
        }
      }
      filled[n] = out;
    }
    const cells = Object.values(this.sheet.cells);
    const shares = cells.map((c) => shareOver(this.cover, this.sheet.w, c));
    return levels.map((l, n) => {
      const data = new Uint8Array(l.w * l.h * 4);
      const gain = new Float32Array(l.w * l.h).fill(1);
      if (n > 0) cells.forEach((c, k) => {
        const q = { x: c.x >> n, y: c.y >> n, w: Math.max(1, c.w >> n), h: Math.max(1, c.h >> n) };
        const g = gainFor(l.a, l.w, q, shares[k]!);
        for (let y = q.y; y < q.y + q.h; y++) gain.fill(g, y * l.w + q.x, y * l.w + q.x + q.w);
      });
      for (let i = 0; i < l.w * l.h; i++) {
        for (let k = 0; k < 3; k++) data[i * 4 + k] = Math.round(255 * Math.min(1, Math.max(0, filled[n]![i * 3 + k]!)));
        data[i * 4 + 3] = Math.round(255 * Math.min(1, l.a[i]! * gain[i]!));
      }
      return { data, w: l.w, h: l.h };
    });
  }
}

/** How much of a cell is more there than not. */
function shareOver(a: Float32Array, wide: number, c: Cell): number {
  let n = 0;
  for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) if (a[y * wide + x]! > 0.5) n++;
  return n / (c.w * c.h);
}

/** What a smaller copy's cover has to be multiplied by, that as much of the cell is there as in the whole one. */
function gainFor(a: Float32Array, wide: number, c: Cell, share: number): number {
  const all: number[] = [];
  for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) all.push(a[y * wide + x]!);
  all.sort((p, q) => q - p);
  const at = all[Math.min(all.length - 1, Math.max(0, Math.round(share * all.length) - 1))]!;
  return at > 0 ? Math.min(3.5, Math.max(1, 0.5 / at)) : 1;
}
