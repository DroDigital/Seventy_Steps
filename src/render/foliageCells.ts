/**
 * Round 125, the cells of the leaf atlas (render/textureFoliage.ts), all painted anew 2026-12-23 at four times the texels and with as many again beside
 * them: a cluster of oak or elm leaves on its twig, a maple's spread hands, a birch's small leaves, bare twigs, a fir's flat spray, a spruce's bottle
 * brush, pine tufts, a cypress's scale-leaf fans, a fern's frond, a willow's strands, a beard of moss, thorny twigs, a clump of grass, reeds and a
 * cattail, the Black Wood's fleshy tendrils, one cell all covered; then a second spray of each tree a crown is made of (so no two of its cards need
 * be the same), a fine tussock and broad meadow blades, bracken, a leafy weed, a flower's face, a spike of bells, an umbel, one blade close to, four
 * fallen leaves and a toadstool's skins. A spray is laid back to front, its hinder leaves dark and its foremost pale, each shading what it lies on. Each is
 * light and warmth only: the vertex colour gives its hue (its realm's October, its needles, its growth). A spray is held at its cell's foot, a strand or
 * a beard from its head. Pure; drawn once, from a fixed seed.
 */

import { createRng, type Rng } from '../core/rng';
import { blot, canvas, leaf, path, polar, sheet, SPAN, stroke, type Canvas, type LeafKind, type Shade } from './foliageRaster';

export const CELL = 128; // texels a side
type Draw = (c: Canvas, rng: Rng) => void;

/** A stem's light: dark, a little paler along one flank (the light from above). */
const woody = (tone: number): Shade => (u) => tone * (1.02 - 0.26 * u);
/** A needle's or a blade's light, from its root (dark) to its tip (pale), creased down its middle. */
const tipped = (root: number, tip: number): Shade => (u, v) => (root + (tip - root) * v) * (Math.abs(u) < 0.22 ? 0.88 : 1 - 0.1 * u);
const span = (rng: Rng, a: number, b: number): number => a + (b - a) * rng();
const TAU = Math.PI * 2;

/** A twig from (x, y) along `angle` (from up, clockwise), `len` long: its end. */
function twig(c: Canvas, x: number, y: number, angle: number, len: number, w: number, tone = 0.4): [number, number] {
  const [ex, ey] = [x + Math.sin(angle) * len, y + Math.cos(angle) * len];
  c.hue = 0.5;
  stroke(c, x, y, ex, ey, w, w * 0.6, woody(tone));
  c.hue = 0;
  return [ex, ey];
}

/** The three depths a spray is laid in: how dark its leaves are, and how much smaller they look. */
const DEPTHS = [{ tone: 0.5, size: 0.92 }, { tone: 0.72, size: 1 }, { tone: 0.95, size: 1.04 }] as const;

/** A spray of leaves on a forked twig, back to front: `forks` its boughlets' bearings, `reach` their length, `n` leaves to each at each depth. */
function spray(c: Canvas, rng: Rng, o: { foot: number; forks: readonly number[]; reach: readonly [number, number]; n: number; kinds: readonly LeafKind[]; len: number; wid: number; splay: number; droop: number; brown: number }): void {
  const [bx, by] = twig(c, 16, 0, span(rng, -0.12, 0.12), o.foot, 1.1);
  const boughs = o.forks.map((a) => ({ a: a + span(rng, -0.12, 0.12), len: span(rng, o.reach[0], o.reach[1]) }));
  for (const [d, depth] of DEPTHS.entries()) {
    if (d === 1) for (const b of boughs) twig(c, bx, by, b.a, b.len * 0.94, 0.62, 0.4);
    for (const b of boughs) {
      for (let k = 0; k <= o.n; k++) {
        const t = (k + 0.7 + 0.3 * rng()) / (o.n + 0.6);
        const last = k === o.n;
        const [lx, ly] = [bx + Math.sin(b.a) * b.len * Math.min(1, t) + span(rng, -0.8, 0.8), by + Math.cos(b.a) * b.len * Math.min(1, t) + span(rng, -0.8, 0.8)];
        const side = (k + d) % 2 ? 1 : -1;
        const turn = last ? span(rng, -0.35, 0.35) : side * span(rng, o.splay * 0.6, o.splay * 1.35);
        const angle = b.a + turn + Math.sign(b.a + turn) * o.droop * rng();
        c.hue = span(rng, -0.28, 0.3);
        leaf(c, lx, ly, angle, o.len * depth.size * span(rng, 0.78, 1.15), o.wid * depth.size * span(rng, 0.8, 1.12), o.kinds[Math.floor(rng() * o.kinds.length)],
          { tone: depth.tone * span(rng, 0.86, 1.1), fold: span(rng, -0.2, 0.2), brown: rng() < 0.3 ? span(rng, 0.3, 0.9) * o.brown : 0, bend: span(rng, -0.14, 0.14) });
      }
    }
  }
  c.hue = 0;
}

/** Oak and elm: a twig forking into a fan, each fork in lobed or toothed leaves. */
const broad: Draw = (c, rng) => spray(c, rng, { foot: 5, forks: [-1.2, -0.72, -0.24, 0.26, 0.74, 1.2], reach: [13, 19], n: 4, kinds: ['oak', 'oak', 'elm'], len: 7.6, wid: 4.9, splay: 0.85, droop: 0.35, brown: 1 });
/** The same trees' other spray: longer, its leaves hanging. */
const broad2: Draw = (c, rng) => spray(c, rng, { foot: 7, forks: [-1.35, -0.9, -0.38, 0.08, 0.5, 1.0, 1.4], reach: [12, 21], n: 4, kinds: ['elm', 'elm', 'oak'], len: 7, wid: 4.2, splay: 1.05, droop: 0.7, brown: 1 });

/** A maple's hand, spread from the end of its stalk: five pointed lobes, toothed, a pale vein down each. */
function hand(c: Canvas, rng: Rng, x: number, y: number, r: number, angle: number, tone: number, brown: number): void {
  const lobes: readonly [number, number][] = [[0, 1], [-0.82, 0.88], [0.82, 0.88], [-1.75, 0.56], [1.75, 0.56]];
  const reach = (t: number): number => {
    let most = Math.abs(t) > 2.5 ? 0.16 : 0.34;
    for (const [at, l] of lobes) {
      const d = Math.abs(t - at);
      if (d < 0.5) most = Math.max(most, l * Math.pow(1 - d / 0.5, 0.72) * (0.9 + 0.1 * Math.cos(d * 30)));
    }
    return most;
  };
  const near = (t: number): number => Math.min(...lobes.map(([at]) => Math.abs(t - at)));
  const fold = span(rng, -0.12, 0.12);
  const hue = span(rng, -0.25, 0.3);
  polar(c, x, y, r, angle, reach, (d, t) => tone * (near(t) * d * r < 0.2 ? 1.2 : 1) * (1 + (t > 0 ? fold : -fold)) * (0.9 + 0.12 * d - 0.18 * d ** 6) * (1 - 0.3 * brown * d ** 4), (d) => hue + brown * d ** 3);
}
function hands(c: Canvas, rng: Rng, at: readonly (readonly [number, number, number])[]): void {
  const [bx, by] = twig(c, 16, 0, 0, 5, 1.1);
  for (const [d, depth] of DEPTHS.entries()) {
    for (const [a, reach, r] of at) {
      const angle = a + span(rng, -0.2, 0.2) + (d - 1) * 0.16;
      const out = reach * (d === 0 ? 1.04 : d === 1 ? 0.84 : 0.62);
      const [hx, hy] = [bx + Math.sin(angle) * out, by + Math.cos(angle) * out];
      c.hue = 0.6;
      stroke(c, bx, by, hx, hy, 0.5, 0.32, woody(0.44));
      hand(c, rng, hx, hy, r * depth.size * span(rng, 0.85, 1.1), angle + span(rng, -0.5, 0.5), depth.tone * span(rng, 0.88, 1.1), rng() < 0.35 ? span(rng, 0.4, 1) : 0);
    }
  }
  c.hue = 0;
}
const maple: Draw = (c, rng) => hands(c, rng, [[-1.35, 15, 4.9], [-0.95, 19, 5], [-0.58, 21.5, 5.2], [-0.2, 23, 5.4], [0.18, 23.5, 5.3], [0.55, 21.5, 5.1], [0.92, 19, 5], [1.35, 15, 4.8], [-1.1, 10, 5], [-0.5, 13, 5.3], [0.05, 14.5, 5.5], [0.6, 13, 5.2], [1.15, 10, 4.9], [-0.7, 6, 4.8], [0.3, 7, 5]]);
const maple2: Draw = (c, rng) => hands(c, rng, [[-1.5, 13, 4.8], [-1.12, 17, 4.9], [-0.76, 20.5, 4.7], [-0.36, 21, 5.3], [0, 24, 5.1], [0.38, 20, 5.3], [0.72, 22, 4.8], [1.08, 16.5, 5.1], [1.5, 12, 4.6], [-0.95, 9, 5.2], [-0.3, 13.5, 5.3], [0.25, 12, 5.2], [0.8, 11, 5.1], [-0.1, 6, 4.9]]);

/** A birch's or an aspen's small leaves, many, hanging from fine twigs. */
function fineLeaves(c: Canvas, rng: Rng, forks: readonly number[], hang: number): void {
  const [bx, by] = twig(c, 16, 0, 0, 4.5, 0.9);
  const boughs = forks.map((a) => ({ a: a + span(rng, -0.1, 0.1), len: span(rng, 17, 27), sag: span(rng, 0.1, 0.5) * hang }));
  const at = (b: { a: number; len: number; sag: number }, t: number): [number, number] => {
    const a = b.a + Math.sign(b.a) * b.sag * t;
    return [bx + Math.sin(a) * b.len * t, by + Math.cos(a) * b.len * t];
  };
  for (const [d, depth] of DEPTHS.entries()) {
    if (d === 1) for (const b of boughs) (c.hue = 0.5), path(c, [0, 0.25, 0.5, 0.75, 1].map((t) => at(b, t)), 0.55, 0.28, woody(0.38));
    for (const b of boughs) {
      for (let k = 0; k < 9; k++) {
        const [lx, ly] = at(b, (k + 0.6 + 0.6 * rng()) / 9);
        const angle = b.a * 0.4 + ((k + d) % 2 ? 1 : -1) * span(rng, 0.7, 2.4);
        c.hue = span(rng, -0.25, 0.35);
        leaf(c, lx, ly, angle, span(rng, 2.7, 4.1), span(rng, 2.1, 3), 'birch', { tone: depth.tone * span(rng, 0.88, 1.12), fold: span(rng, -0.18, 0.18), brown: rng() < 0.2 ? 0.8 : 0 });
      }
    }
  }
  c.hue = 0;
}
const small: Draw = (c, rng) => fineLeaves(c, rng, [-1.25, -0.88, -0.55, -0.22, 0.12, 0.42, 0.72, 1.05, 1.35], 0.35);
const small2: Draw = (c, rng) => fineLeaves(c, rng, [-1.4, -1.05, -0.68, -0.36, -0.06, 0.26, 0.58, 0.95, 1.35], 0.8);

/** Where the bare twigs' ends are put as they are drawn, if somebody asks (`bareEnds`). */
let ends: [number, number][] | null = null;

/** Bare twigs: forks of forks, fine at their ends, a dry leaf left here and there. */
const bare: Draw = (c, rng) => {
  const grow = (x: number, y: number, a: number, len: number, w: number, depth: number): void => {
    const mid = twig(c, x, y, a + span(rng, -0.12, 0.12), len * 0.55, w, span(rng, 0.34, 0.5));
    const [ex, ey] = twig(c, mid[0], mid[1], a + span(rng, -0.25, 0.25), len * 0.5, w * 0.8, span(rng, 0.34, 0.5));
    blot(c, mid[0], mid[1], w * 0.6, (_u, v) => 0.36 + 0.14 * v); // the knot where it bent
    if (depth === 0) {
      ends?.push([ex / SPAN, ey / SPAN]);
      if (rng() < 0.16) leaf(c, ex, ey, a + span(rng, -0.8, 0.8), 3, 1.9, 'elm', { tone: 0.62, brown: 1 });
      return;
    }
    const n = rng() < 0.45 ? 3 : 2;
    for (let k = 0; k < n; k++) grow(ex, ey, a + (k - (n - 1) / 2) * span(rng, 0.5, 0.8), len * span(rng, 0.66, 0.84), Math.max(0.42, w * 0.7), depth - 1);
  };
  grow(16, 0, span(rng, -0.08, 0.08), 7.5, 1.9, 3);
  for (const a of [-0.95, 0.95]) grow(16, 3, a + span(rng, -0.15, 0.15), 6.5, 1.3, 3); // the low forks, so the fan fills its cell
};

/** Needles along a stem from (x0, y0) to (x1, y1), at `splay` to it on both sides (and all about, for a brush), each its own length. */
function needled(c: Canvas, rng: Rng, x0: number, y0: number, x1: number, y1: number, len: number, splay: number, step: number, brush: boolean, tone: number): void {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const l = Math.hypot(dx, dy);
  const a = Math.atan2(dx, dy);
  const row = (sides: readonly number[], t0: number, w: number): void => {
    for (let s = 0; s < l; s += step) {
      const [px, py] = [x0 + (dx * s) / l, y0 + (dy * s) / l];
      const short = len * (1 - 0.5 * (s / l)) * span(rng, 0.8, 1.15);
      for (const side of sides) {
        const na = a + side * splay * span(rng, 0.8, 1.2);
        c.hue = span(rng, -0.2, 0.12);
        stroke(c, px, py, px + Math.sin(na) * short, py + Math.cos(na) * short, w, w * 0.45, tipped(t0 * 0.72, t0 * span(rng, 0.98, 1.24)));
      }
    }
  };
  if (brush) row([-1.15, 1.15, -0.7, 0.7], tone * 0.66, 0.42); // those behind the stem
  c.hue = 0.6;
  stroke(c, x0, y0, x1, y1, 0.62, 0.36, woody(0.36));
  row(brush ? [-1, -0.45, 0.45, 1] : [-1, 1], tone, 0.42);
  c.hue = -0.3;
  blot(c, x1, y1, 0.5, (_u, v) => tone * (0.95 + 0.35 * v)); // the bud at its end
  c.hue = 0;
}

/** A fir's flat spray: a drooping stem, side shoots alternate and forked, short needles in two ranks. */
function flat(c: Canvas, rng: Rng, lean: number, shoots: number): void {
  const at = (t: number): [number, number] => [16 + lean * t * t, t * 30];
  for (let k = 0; k < shoots; k++) {
    const t = 0.04 + (k * 0.8) / shoots;
    const [px, py] = at(t);
    const side = k % 2 ? 1 : -1;
    const len = 14.5 * (1 - t * 0.78) * span(rng, 0.85, 1.05);
    const [ex, ey] = [px + side * len * 0.86, py + len * 0.52];
    const tone = span(rng, 0.56, 0.84);
    for (const [s, f] of [[0.35, 0.42], [0.62, 0.34]] as const) { // the shoots off the shoot
      const [qx, qy] = [px + (ex - px) * s, py + (ey - py) * s];
      needled(c, rng, qx, qy, qx + side * len * f * 0.35, qy + len * f, 1.7, 1.05, 0.5, false, tone * 0.86);
    }
    needled(c, rng, px, py, ex, ey, 2, 1.05, 0.46, false, tone);
  }
  for (let k = 0; k < 5; k++) needled(c, rng, ...at(k / 5), ...at((k + 1) / 5), 2.3, 1.1, 0.46, false, 0.78);
}
const fir: Draw = (c, rng) => flat(c, rng, 2.4, 11);
const fir2: Draw = (c, rng) => flat(c, rng, -3.2, 9);

/** A spruce's bottle brush: stiff shoots, needles all about them, dense and dark. */
function brush(c: Canvas, rng: Rng, lean: number, shoots: number): void {
  for (let k = 0; k < shoots; k++) {
    const t = 0.05 + (k * 0.8) / shoots;
    const side = k % 2 ? 1 : -1;
    const len = 13.5 * (1 - t * 0.66) * span(rng, 0.85, 1.05);
    needled(c, rng, 16 + lean * t, t * 30, 16 + lean * t + side * len, t * 30 + len * 0.36, 2.6, 0.85, 0.42, true, span(rng, 0.46, 0.68));
  }
  needled(c, rng, 16, 0, 16 + lean, 30, 3, 0.85, 0.42, true, 0.62);
}
const spruce: Draw = (c, rng) => brush(c, rng, 0.6, 9);
const spruce2: Draw = (c, rng) => brush(c, rng, -2, 7);

/** Pine tufts: long needles fanned from the ends of short shoots, a cone or two among them. */
function tufts(c: Canvas, rng: Rng, at: readonly (readonly [number, number, number])[], cones: number): void {
  for (const pass of [0, 1]) {
    for (const [i, [tx, ty, a]] of at.entries()) {
      if (!pass) twig(c, 16, 0, Math.atan2(tx - 16, ty), Math.hypot(tx - 16, ty), 0.95, 0.38);
      for (let k = 0; k < 34; k++) { // a brush of long needles fanned up and out from the shoot's end
        const na = a + span(rng, -1.15, 1.15);
        const len = span(rng, 6.5, 12);
        const [mx, my] = [tx + Math.sin(na) * len * 0.5, ty + Math.cos(na) * len * 0.5];
        const nb = na + span(rng, 0.02, 0.2) * Math.sign(na || 1); // drooping out
        const [root, tip] = pass ? [0.5, span(rng, 0.78, 1.04)] : [0.34, span(rng, 0.5, 0.66)];
        c.hue = span(rng, -0.25, 0.15);
        stroke(c, tx, ty, mx, my, 0.44, 0.36, tipped(root, (root + tip) / 2));
        stroke(c, mx, my, mx + Math.sin(nb) * len * 0.5, my + Math.cos(nb) * len * 0.5, 0.36, 0.18, tipped((root + tip) / 2, tip));
      }
      if (pass && i < cones) {
        c.hue = 1;
        for (let s = 0; s < 5; s++) for (const o of [-0.55, 0, 0.55]) blot(c, tx + o * (1.5 - s * 0.2), ty - 0.4 - s * 0.62, 0.52, (d, v) => (0.4 + 0.2 * v) * (1 - 0.3 * d));
      }
    }
  }
  c.hue = 0;
}
const pine: Draw = (c, rng) => tufts(c, rng, [[8, 9, -0.85], [24, 9.5, 0.85], [11.5, 17, -0.35], [20.5, 17, 0.35], [16, 13, 0]], 1);
const pine2: Draw = (c, rng) => tufts(c, rng, [[6.5, 12, -0.9], [25, 8, 1], [17.5, 18, 0.15], [11, 7, -0.5], [22, 14.5, 0.5]], 2);

/** A cypress's or a juniper's scale-leaf sprays: flattened fans of rounded scales, lace at their edge. */
const scale: Draw = (c, rng) => {
  const shoot = (x: number, y: number, a: number, len: number, w: number, depth: number, tone: number): void => {
    const curl = Math.sign(a || 1) * -0.18;
    const at = (t: number): [number, number] => [x + Math.sin(a + curl * t) * len * t, y + Math.cos(a + curl * t) * len * t];
    if (depth > 0) {
      const n = depth === 2 ? 13 : 8;
      for (let k = 1; k <= n; k++) { // shoots off alternate sides, each shorter toward the tip: a flat fan
        const t = 0.02 + (k * 0.92) / n;
        const side = k % 2 ? 1 : -1;
        shoot(...at(t), a + side * span(rng, 0.7, 0.95), len * (depth === 2 ? 0.62 - 0.5 * t : 0.46 - 0.3 * t), w * 0.82, depth - 1, (depth === 2 ? span(rng, 0.52, 0.94) : tone * span(rng, 0.92, 1.1)));
      }
    }
    c.hue = span(rng, -0.2, 0.2);
    const n = Math.max(3, Math.round(len / (w * 0.9)));
    for (let s = 0; s <= n; s++) {
      const [px, py] = at(s / n);
      blot(c, px + (s % 2 ? 0.28 : -0.28) * w, py, w * (1 - (0.35 * s) / n), (d, v) => tone * (0.84 + 0.3 * v) * (1.04 - 0.24 * d * d)); // a chain of scales
    }
  };
  shoot(16, 0, span(rng, -0.05, 0.05), 30, 0.72, 2, 0.78);
  c.hue = 0;
};

/** A fern's frond: its stalk curving up, leaflets in pairs, longest a third of the way up, each toothed and ribbed. */
const frond: Draw = (c, rng) => {
  const at = (v: number): [number, number] => [16 + 3 * v * v, v * 31.4];
  const pairs = 24;
  for (let k = pairs - 1; k >= 1; k--) {
    const v = k / pairs;
    const [x, y] = at(v);
    const len = 13.5 * Math.sin(Math.PI * Math.pow(v, 0.62)) * (0.94 + 0.12 * rng()) + 1;
    for (const side of [-1, 1]) {
      const angle = side * (1.38 - 0.62 * v) + span(rng, -0.05, 0.05);
      const tone = span(rng, 0.66, 0.94) * (side < 0 ? 0.92 : 1.04);
      c.hue = span(rng, -0.15, 0.2);
      const teeth = Math.max(3, Math.round(len / 1.15));
      for (let i = 0; i < teeth; i++) { // its own small lobes, both sides of its rib
        const t = (i + 0.5) / teeth;
        const [px, py] = [x + Math.sin(angle) * len * t, y + Math.cos(angle) * len * t];
        const size = (1.5 - 0.5 * v) * (1 - 0.72 * t) + 0.25;
        for (const s of [-1, 1]) leaf(c, px, py, angle + s * 0.95, size, size * 0.72, 'willow', { tone: tone * (0.9 + 0.2 * t), fold: 0 });
      }
      stroke(c, x, y, x + Math.sin(angle) * len, y + Math.cos(angle) * len, 0.34, 0.16, () => tone * 1.12);
    }
  }
  c.hue = 0.4;
  path(c, Array.from({ length: 9 }, (_, k) => at(k / 8)), 0.95, 0.3, woody(0.56));
  c.hue = 0;
};

/** Bracken: a stout stalk, side fronds in pairs wide apart, each a small fern of its own, the top one still uncurling. */
const frond2: Draw = (c, rng) => {
  const at = (v: number): [number, number] => [16 - 2.4 * v * v, v * 30];
  for (let k = 7; k >= 0; k--) {
    const v = 0.2 + k * 0.1;
    const [x, y] = at(v);
    const len = 14.5 * (1 - (v - 0.2) * 0.98) * span(rng, 0.9, 1.05);
    for (const side of [-1, 1]) {
      const a0 = side * (1.15 - 0.45 * v);
      const n = Math.max(4, Math.round(len / 1.05));
      const tone = span(rng, 0.62, 0.95);
      const run = (t: number): [number, number] => [x + Math.sin(a0 + side * 0.25 * t) * len * t, y + Math.cos(a0 + side * 0.25 * t) * len * t];
      for (let i = 0; i < n; i++) {
        const t = (i + 0.6) / n;
        const [px, py] = run(t);
        const l = 3.5 * (1 - t) ** 0.8 * (1 - 0.35 * v) + 0.6;
        c.hue = span(rng, -0.15, 0.35);
        for (const s of [-1, 1]) leaf(c, px, py, a0 + s * 1.15, l, l * 0.42, 'elm', { tone: tone * (s < 0 ? 0.88 : 1.06), fold: 0.08, brown: rng() < 0.12 ? 1 : 0 });
      }
      path(c, [0, 0.33, 0.66, 1].map(run), 0.42, 0.16, () => tone * 0.7);
    }
  }
  c.hue = 0.5;
  path(c, Array.from({ length: 7 }, (_, k) => at(k / 6)), 1.05, 0.4, woody(0.5));
  const [tx, ty] = at(1);
  path(c, Array.from({ length: 9 }, (_, k): [number, number] => [tx - 0.6 + Math.cos(k * 0.75) * (1.1 - k * 0.1), ty - 0.4 + Math.sin(k * 0.75) * (1.1 - k * 0.1)]), 0.5, 0.3, () => 0.8);
  c.hue = 0;
};

/** The tresses a willow's strands hang in: where each hangs, how far it sways by its end, and its whips (how far aside of it, and where each ends). */
const TRESSES = [
  { x: 9, sway: -1.6, whips: [[-3.4, 9], [3.2, 5.5], [-1.5, 1], [1.2, 3]] },
  { x: 24, sway: 1.8, whips: [[3.6, 19.5], [-3.2, 13.5], [0.4, 8.5]] },
] as const;

/** A willow's strands: whips let down from a twig at the cell's head in two tresses, narrow leaves along them, every whip of its own length. Air stands between the tresses and none within one, and no side of the cell is straight: an even row of whips read as a cut sheet, and its thin ones as dotted threads. */
const strand: Draw = (c, rng) => {
  for (const { x, sway, whips } of TRESSES) {
    const spread = (y: number): number => 1 - 0.78 * Math.max(0, 1 - (32 - y) / 7) ** 2; // (they part below the twig: level at the head, a card's top was a cut edge over the bough)
    const ways = whips.map(([aside, end], k) => ({
      end,
      at: (y: number): number => 16 + (x - 16 + aside * (0.9 + 0.25 * Math.sin(y * 0.24 + k * 2.1))) * spread(y) + sway * ((32 - y) / 32) ** 1.6,
    }));
    c.hue = 0;
    for (const { end, at } of ways) path(c, Array.from({ length: 13 }, (_, i): [number, number] => [at(31.4 - ((28.9 - end) * i) / 12), 31.4 - ((28.9 - end) * i) / 12]), 3.4, 1.5, () => 0.4); // the shade within it: nothing is seen through a tress
    for (const pass of [0, 1, 2]) {
      for (const { end, at } of ways) {
        for (let y = 31.8 - pass * 0.4; y > end + 3.4; y -= 1.7) {
          const side = rng() < 0.5 ? -1 : 1;
          const out = pass === 0 ? span(rng, 0.45, 0.95) : pass === 1 ? span(rng, 0.25, 0.7) : span(rng, 0, 0.35);
          c.hue = span(rng, -0.2, 0.25);
          leaf(c, at(y) + side * span(rng, 0, 0.5), y, Math.PI + side * out, span(rng, 3.4, 5.2), span(rng, 1.15, 1.6), 'willow', { tone: [0.54, 0.76, 0.98][pass] * span(rng, 0.82, 1.12), bend: -side * span(rng, 0, 0.14), brown: rng() < 0.15 ? 0.8 : 0 });
        }
      }
    }
  }
  c.hue = 0;
};

/** A beard of moss: grey threads hanging tangled from the head, thickest there. */
const moss: Draw = (c, rng) => {
  for (let k = 0; k < 74; k++) {
    let [x, y] = [span(rng, 2, 30), 32];
    const back = k < 34;
    const len = span(rng, 9, 31) * (back ? 1 : 0.86);
    const pts: [number, number][] = [[x, y]];
    let drift = span(rng, -0.5, 0.5);
    for (let s = 0; s < 9; s++) {
      drift += span(rng, -0.7, 0.7);
      x += drift * 0.7;
      y -= len / 9;
      pts.push([x, y]);
    }
    c.hue = span(rng, -0.2, 0.25);
    const tone = back ? span(rng, 0.42, 0.6) : span(rng, 0.7, 0.98);
    path(c, pts, span(rng, 0.7, 1.15), 0.24, tipped(tone * 0.9, tone * 1.06));
    for (let s = 2; s < 9; s += 2) if (rng() < 0.7) stroke(c, pts[s][0], pts[s][1], pts[s][0] + span(rng, -1.6, 1.6), pts[s][1] - span(rng, 0.8, 2), 0.36, 0.16, () => tone); // its side hairs
  }
  c.hue = 0;
};

/** Thorny twigs: crooked canes, hooked thorns at their joints, small dark leaves in threes and a few berries. */
const thorn: Draw = (c, rng) => {
  for (const [i, a] of [-1.0, 0.95, -0.55, 0.5, -0.12, 0.2].entries()) {
    let [x, y, ang] = [16 + a * 3, 0, a * 0.85];
    const front = i > 1;
    for (let s = 0; s < 8; s++) {
      ang += span(rng, -0.45, 0.45) - ang * 0.12 + Math.sign(a) * 0.07; // crooked, but it keeps within its cell
      const [ex, ey] = twig(c, x, y, ang, span(rng, 3.2, 4.6), 1.05 - s * 0.09, front ? 0.44 : 0.3);
      for (const side of [-1, 1]) {
        if (rng() > 0.8) continue;
        c.hue = 0.9;
        const [mx, my] = [(x + ex) / 2, (y + ey) / 2];
        stroke(c, mx, my, mx + Math.sin(ang + side * 1.5) * 1.3, my + Math.cos(ang + side * 1.5) * 1.3 - 0.3, 0.6, 0.12, woody(0.6));
      }
      if (rng() < 0.62) {
        const out = ang + (rng() < 0.5 ? -1.1 : 1.1);
        const tone = (front ? 0.82 : 0.52) * span(rng, 0.8, 1.12);
        const l = span(rng, 3.4, 4.8);
        for (const f of [-1.05, 1.05, 0]) (c.hue = span(rng, -0.5, 0.1)), leaf(c, ex + Math.sin(out) * (f ? 0.5 : 1), ey + Math.cos(out) * (f ? 0.5 : 1), out + f, l * (f ? 0.8 : 1), l * 0.5, 'elm', { tone: tone * (f ? 0.92 : 1.05), brown: rng() < 0.3 ? 0.8 : 0 });
      }
      if (front && rng() < 0.22) for (let b = 0; b < 4; b++) (c.hue = 0.8), blot(c, ex + span(rng, -1, 1), ey + span(rng, -1.2, 0.4), 0.62, (d, v) => (0.34 + 0.4 * v * v) * (1.1 - 0.4 * d));
      [x, y] = [ex, ey];
    }
  }
  c.hue = 0;
};

/** One blade curving over from its foot: `lean` units aside at its tip, sagging there by `sag`. */
function blade(c: Canvas, x: number, h: number, lean: number, sag: number, w: number, root: number, tip: number, cast = 0.22): [number, number] {
  const at = (t: number): [number, number] => [x + lean * t ** 1.8, h * (t - sag * t ** 3)];
  path(c, Array.from({ length: 9 }, (_, i) => at(i / 8)), w, 0.14, tipped(root, tip), cast);
  return at(1);
}

/** A clump of grass: blades from a tuft at the foot, each curving over to its side, the hinder ones dark, some heads gone to seed. */
const grass: Draw = (c, rng) => {
  for (let k = 0; k < 62; k++) {
    const front = k / 62;
    const x = 16 + span(rng, -8.5, 8.5);
    const lean = (x - 16) * 0.7 + span(rng, -5.5, 5.5);
    c.hue = span(rng, -0.25, 0.3) + (rng() < 0.12 ? 1.1 : 0); // one in eight gone to straw
    const [ex, ey] = blade(c, x, span(rng, 14, 31) * (1 - 0.3 * front), lean, span(rng, 0, 0.22), span(rng, 0.7, 1.15), 0.26 + 0.2 * front, span(rng, 0.62, 0.8) + 0.3 * front);
    if (k % 11 === 0) {
      c.hue = 1;
      for (let s = 0; s < 7; s++) blot(c, ex + (s % 2 ? 0.35 : -0.35), ey - 0.4 - s * 0.62, 0.42, (d, v) => 0.92 * (0.85 + 0.2 * v) * (1 - 0.2 * d));
    }
  }
  c.hue = 0;
};
/** A fine tussock: hair-thin leaves in a fountain, and feathered heads nodding over them. */
const grass2: Draw = (c, rng) => {
  for (let k = 0; k < 96; k++) {
    const front = k / 96;
    const a = span(rng, -1, 1);
    c.hue = span(rng, -0.2, 0.5);
    blade(c, 16 + a * 3.5, span(rng, 13, 28) * (1 - 0.32 * front) * (1 - 0.25 * a * a), a * span(rng, 7, 13), span(rng, 0.05, 0.42), span(rng, 0.38, 0.62), 0.24 + 0.2 * front, span(rng, 0.58, 0.8) + 0.3 * front, 0.12);
  }
  for (let k = 0; k < 7; k++) { // its heads
    c.hue = 1;
    const a = span(rng, -1, 1);
    const [x, h, lean] = [16 + a * 3, span(rng, 24, 31), a * 8];
    const at = (t: number): [number, number] => [x + lean * t ** 1.8, h * (t - 0.1 * t ** 3)];
    path(c, Array.from({ length: 9 }, (_, i) => at(i / 8)), 0.36, 0.2, woody(0.66));
    for (let s = 0; s < 11; s++) {
      const [px, py] = at(0.72 + s * 0.027);
      for (const side of [-1, 1]) stroke(c, px, py, px + side * (1.5 - s * 0.1), py + 0.7, 0.42, 0.16, () => span(rng, 0.8, 1.02));
    }
  }
  c.hue = 0;
};
/** Broad meadow blades: few, wide, folded down their middles, arching over at a third of their length. */
const grass3: Draw = (c, rng) => {
  for (let k = 0; k < 34; k++) {
    const front = k / 34;
    const a = span(rng, -1, 1);
    c.hue = span(rng, -0.35, 0.2) + (rng() < 0.08 ? 1 : 0);
    blade(c, 16 + a * 7.5, span(rng, 15, 32) * (1 - 0.35 * front), a * span(rng, 5, 11) + span(rng, -3, 3), span(rng, 0.08, 0.4), span(rng, 1.3, 2.2), 0.26 + 0.2 * front, span(rng, 0.6, 0.78) + 0.3 * front, 0.3);
  }
  c.hue = 0;
};

/** Reeds: tall straight blades, a cattail's brown head on its stem, a plume gone to seed. */
const reeds: Draw = (c, rng) => {
  for (let k = 0; k < 20; k++) {
    const front = k / 20;
    const x = 16 + span(rng, -9, 9);
    c.hue = span(rng, -0.1, 0.5);
    blade(c, x, span(rng, 21, 31.5) * (1 - 0.2 * front), span(rng, -4.5, 4.5), span(rng, 0, 0.12), span(rng, 0.8, 1.35), 0.26 + 0.18 * front, span(rng, 0.6, 0.78) + 0.24 * front);
  }
  for (const [x, top] of [[10.5, 30], [20.5, 27.5], [15.5, 24]] as const) {
    c.hue = 0.4;
    stroke(c, x, 0, x + 0.6, top, 0.62, 0.36, woody(0.56));
    c.hue = 1.3;
    stroke(c, x + 0.42, top - 8.5, x + 0.55, top - 3, 1.9, 1.75, (u, v) => (0.42 - 0.12 * u) * (0.9 + 0.2 * Math.sin(v * 60) ** 2), 0.3); // the cattail's head
  }
  for (const [x, dir] of [[6, -1], [25, 1]] as const) { // a plume
    c.hue = 0.9;
    path(c, Array.from({ length: 6 }, (_, i): [number, number] => [x + dir * 1.6 * (i / 5) ** 3, 29 * (i / 5)]), 0.5, 0.3, woody(0.58));
    for (let s = 0; s < 26; s++) stroke(c, x + dir * 1.4, 21 + s * 0.32, x + dir * (1.6 + span(rng, 0.4, 2.8)), 22 + s * 0.32 - span(rng, 0, 1.4), 0.4, 0.14, () => span(rng, 0.74, 0.98));
  }
  c.hue = 0;
};

/** The Black Wood's growth: tendrils curling from the foot, swollen at their nodes, ringed and veined. */
const growth: Draw = (c, rng) => {
  for (let k = 0; k < 7; k++) {
    let [x, y, a] = [16 + (k - 3) * 2.8, 0, (k - 3) * 0.17];
    const turn = span(rng, 0.09, 0.19) * (k < 3 ? 1 : -1); // curling in toward the cell's middle, never out of it
    const pts: [number, number][] = [[x, y]];
    const long = span(rng, 0.8, 1.05);
    for (let s = 0; s < 13; s++) {
      a += turn * (s > 6 ? 1.9 : 0.8);
      x += Math.sin(a) * 2.3 * long;
      y += Math.cos(a) * 2.3 * long;
      pts.push([Math.min(30, Math.max(2, x)), Math.min(31, y)]);
    }
    const tone = k % 2 ? 0.58 : 0.86;
    c.hue = span(rng, -0.2, 0.4);
    path(c, pts, 2.2, 0.35, (u, v) => tone * (0.62 + 0.4 * v) * (1.02 - 0.34 * u * u - 0.12 * u) * (0.86 + 0.14 * Math.sin(v * 80)) * (Math.abs(u) < 0.14 ? 1.18 : 1), 0.35);
    for (const s of [3, 6, 9]) blot(c, pts[s][0], pts[s][1], 1.55 - s * 0.1, (d, v) => tone * (0.72 + 0.4 * v) * (1.1 - 0.35 * d));
  }
  c.hue = 0;
};

/** All covered: leaves laid edge to edge over a dark ground (for what is solid: a blob's face, a lump). */
const solid: Draw = (c, rng) => {
  sheet(c, 0, 0, 32, 32, () => 0.34);
  for (let k = 0; k < 340; k++) {
    const late = k / 340;
    c.hue = span(rng, -0.25, 0.3);
    leaf(c, span(rng, -2, 34), span(rng, -4, 32), span(rng, 0, TAU), span(rng, 4.4, 7), span(rng, 2.8, 4.2), rng() < 0.5 ? 'elm' : 'oak', { tone: (0.5 + 0.42 * late) * span(rng, 0.88, 1.1), fold: span(rng, -0.18, 0.18), brown: rng() < 0.2 ? 0.7 : 0 });
  }
  c.hue = 0;
};

/** A leafy weed of the meadow's edge: upright stems, leaves in pairs shrinking up them, a few buds. */
const herb: Draw = (c, rng) => {
  for (const [i, [x, h, lean]] of ([[11, 22, -4], [21.5, 24, 4.5], [16, 30, 0.8]] as const).entries()) {
    const at = (t: number): [number, number] => [x + lean * t * t, h * t];
    c.hue = 0.3;
    path(c, [0, 0.25, 0.5, 0.75, 1].map(at), 0.75, 0.4, woody(0.5));
    const pairs = 6;
    for (let k = 0; k < pairs; k++) {
      const t = 0.1 + (0.86 * k) / pairs;
      const [px, py] = at(t);
      const l = (8.6 - 5.6 * t) * span(rng, 0.88, 1.08);
      for (const side of [-1, 1]) (c.hue = span(rng, -0.35, 0.1)), leaf(c, px, py, side * span(rng, 0.85, 1.3), l, l * 0.46, 'elm', { tone: (0.56 + 0.16 * i + 0.16 * t) * span(rng, 0.9, 1.1), fold: side * 0.14, bend: side * span(rng, 0, 0.14), brown: rng() < 0.18 ? 0.9 : 0 });
    }
    const [tx, ty] = at(1);
    for (let b = 0; b < 7; b++) (c.hue = 0.2), blot(c, tx + span(rng, -0.9, 0.9), ty + span(rng, -1, 1.2), 0.55, (d, v) => (0.7 + 0.3 * v) * (1.05 - 0.3 * d));
  }
  c.hue = 0;
};

/** A flower's face, seen from above: a ring of petals over another, each ribbed and notched, its heart gold and grained. */
const daisy: Draw = (c, rng) => {
  for (const [ring, n, r, w, tone] of [[0, 9, 14.6, 5.6, 0.72], [1, 9, 13.6, 5.4, 0.96]] as const) {
    for (let k = 0; k < n; k++) {
      const a = ((k + ring * 0.5) / n) * TAU + span(rng, -0.07, 0.07);
      c.hue = -0.1;
      leaf(c, 16 + Math.sin(a) * 2, 16 + Math.cos(a) * 2, a, r * span(rng, 0.92, 1.02) - 1.6, w * span(rng, 0.92, 1.06), 'petal', { tone: tone * span(rng, 0.94, 1.05), fold: span(rng, -0.05, 0.05) });
    }
  }
  c.hue = 2.1;
  blot(c, 16, 16, 4.1, (d, v) => (0.78 + 0.18 * v) * (1 - 0.35 * d * d));
  for (let k = 0; k < 90; k++) {
    const [a, d] = [k * 2.4, 3.7 * Math.sqrt(k / 90)];
    blot(c, 16 + Math.cos(a) * d, 16 + Math.sin(a) * d, 0.26, () => span(rng, 0.62, 1.05));
  }
  c.hue = 0;
};

/** A spike of bells: a stalk, leaves at its foot, bells hung down one side and the other, open below and still shut at the top. */
const bell: Draw = (c, rng) => {
  const at = (t: number): [number, number] => [16 + 2.2 * t * t, 31 * t];
  for (const a of [-1.15, 1.1, -0.7, 0.65]) leaf(c, 16, 0.5, a, 10.5, 3.6, 'elm', { tone: span(rng, 0.55, 0.85), bend: Math.sign(a) * 0.16 });
  c.hue = 0.2;
  path(c, Array.from({ length: 7 }, (_, k) => at(k / 6)), 0.72, 0.3, woody(0.56));
  for (let k = 0; k < 15; k++) {
    const t = 0.36 + (k / 15) * 0.63;
    const [x, y] = at(t);
    const side = k % 2 ? 1 : -1;
    const s = 1.15 - 0.85 * ((t - 0.36) / 0.63);
    const [hx, hy] = [x + side * 1.9 * s, y - 0.5 * s];
    c.hue = 0.2;
    stroke(c, x, y, hx, hy, 0.34, 0.3, woody(0.56));
    const tone = span(rng, 0.78, 1);
    c.hue = -0.15;
    const [len, w] = [4.4 * s, 3.1 * s];
    polar(c, hx + side * 0.5 * s, hy, len + 0.4, Math.PI - side * 0.28, (q) => (Math.abs(q) < 0.36 ? 1 - 0.05 * Math.cos(q * 26) : Math.abs(q) < 1.6 ? Math.max(0.16, (0.36 / Math.abs(q)) * (w / len)) : 0.16),
      (d, q) => tone * (0.72 + 0.34 * d) * (1 - 0.34 * Math.min(1, Math.abs(q) * 1.4)) * (d > 0.9 ? 0.62 : 1)); // its mouth dark
  }
  c.hue = 0;
};

/** An umbel: a tall ribbed stem forking near its head into rays, each with its cushion of tiny flowers, lace all together. */
const umbel: Draw = (c, rng) => {
  for (const a of [-1.2, 1.15, -0.55]) {
    for (let k = 0; k < 5; k++) {
      const t = 0.25 + k * 0.17;
      const [x, y] = [16 + Math.sin(a) * 10 * t, 1 + Math.cos(a) * 10 * t + 1.5 * t];
      for (const s of [-1, 1]) leaf(c, x, y, a + s * 0.8, 3.6 * (1.1 - t * 0.6), 1.2, 'elm', { tone: span(rng, 0.5, 0.75) });
    }
    c.hue = 0.2;
    stroke(c, 16, 0.5, 16 + Math.sin(a) * 10, 2.5 + Math.cos(a) * 10, 0.45, 0.2, woody(0.5));
  }
  for (const [x0, h, lean, w] of [[16, 21, 3.4, 8.2], [15, 15, -5.2, 5.4]] as const) {
    const [ex, ey] = [x0 + lean, h];
    c.hue = 0.3;
    path(c, [0, 0.34, 0.67, 1].map((t): [number, number] => [x0 + lean * t ** 1.6, h * t]), 0.72, 0.46, woody(0.54));
    const heads: [number, number, number][] = [];
    for (let k = 0; k < 11; k++) {
      const f = (k / 10) * 2 - 1;
      heads.push([ex + f * w, ey + w * 0.86 * Math.sqrt(1 - 0.72 * f * f) + span(rng, -0.4, 0.4), 1.5 - 0.35 * Math.abs(f)]);
    }
    for (const [hx, hy] of heads) stroke(c, ex, ey, hx, hy, 0.34, 0.24, woody(0.56));
    c.hue = 0;
    for (const [hx, hy, r] of heads) {
      for (let k = 0; k < 24; k++) {
        const [a, d] = [k * 2.4, r * Math.sqrt(k / 24)];
        blot(c, hx + Math.cos(a) * d * 1.15, hy + Math.sin(a) * d * 0.72 + 0.4, 0.36, (q, v) => span(rng, 0.76, 1.04) * (0.8 + 0.24 * v) * (1 - 0.2 * q));
      }
    }
  }
};

/** One blade close to, all covered: fibres running its length, its fold down the middle, one flank in shade, a blemish or two. */
const one: Draw = (c, rng) => {
  const lines = Array.from({ length: 24 }, () => span(rng, 0.88, 1.12));
  sheet(c, 0, 0, 32, 32, (u, v) => {
    const mid = Math.abs(u - 0.5);
    return (u < 0.5 ? 0.84 : 1) * lines[Math.min(23, Math.floor(u * 24))] * (mid < 0.045 ? 0.66 : mid > 0.44 ? 0.8 : 1) * (0.74 + 0.22 * v) * (0.97 + 0.05 * Math.sin(v * 70 + u * 9));
  }, (_u, v) => Math.max(0, v - 0.8) * 3);
  for (let k = 0; k < 5; k++) (c.hue = 1.2), blot(c, span(rng, 3, 29), span(rng, 10, 31), span(rng, 0.6, 1.5), (d) => 0.62 + 0.16 * d);
  c.hue = 0;
};

/** Four fallen leaves, each in its own quarter of the cell: an oak's, a maple's, an elm's, a birch's, browned and holed. */
const litter: Draw = (c, rng) => {
  leaf(c, 8, 1.6, 0.05, 13.6, 9.6, 'oak', { tone: 0.92, fold: 0.13, brown: 0.8, bend: 0.03 });
  hand(c, rng, 24, 5, 10.4, 0, 0.94, 0.8);
  leaf(c, 8, 17.6, -0.04, 13.4, 8.6, 'elm', { tone: 0.9, fold: -0.14, brown: 0.7, bend: -0.03 });
  leaf(c, 24, 17.8, 0.03, 12.6, 11, 'birch', { tone: 0.96, fold: 0.11, brown: 0.9 });
  c.hue = 0.9;
  for (const [x, y] of [[8, 0.2], [24, 0.6], [8, 16.2], [24, 16.2]]) stroke(c, x + 0.4, y, x, y + (x > 16 && y < 8 ? 5 : 1.8), 0.6, 0.5, woody(0.5));
  c.hue = 0;
};
/** The quarter of the `litter` cell each fallen leaf has, and of `skin` each of a toadstool's surfaces: (u, v) of its lower corner. */
export const QUARTER = { oak: [0, 0], maple: [0.5, 0], elm: [0, 0.5], birch: [0.5, 0.5], cap: [0, 0], warty: [0.5, 0], gills: [0, 0.5], stem: [0.5, 0.5] } as const;

/** A toadstool's skins, a quarter each, all covered: a cap from above with its fibres and pale rim, one with warts, the gills from below, a stem. */
const skin: Draw = (c, rng) => {
  const ray = Array.from({ length: 72 }, () => span(rng, 0.86, 1.1));
  const at = (u: number, v: number): [number, number] => [Math.hypot(u - 0.5, v - 0.5) * 2, Math.floor(((Math.atan2(v - 0.5, u - 0.5) / TAU + 1) % 1) * 72)];
  sheet(c, 0, 0, 16, 16, (u, v) => {
    const [d, a] = at(u, v);
    return (0.98 - 0.3 * d) * (1 + (ray[a] - 1) * Math.min(1, d * 1.5)) * (d > 0.86 ? 1.3 : 1);
  }, (u, v) => 0.7 - 0.9 * at(u, v)[0]);
  sheet(c, 16, 0, 32, 16, (u, v) => {
    const [d, a] = at(u, v);
    return (0.82 - 0.24 * d) * (1 + (ray[a] - 1) * 0.6) * (d > 0.9 ? 0.8 : 1);
  }, () => 0.4);
  for (let k = 0; k < 30; k++) { // its warts, thick at the crown
    const [a, d] = [k * 2.4, 7.4 * Math.sqrt((k + 0.4) / 30)];
    c.hue = -0.4;
    blot(c, 24 + Math.cos(a) * d, 8 + Math.sin(a) * d, span(rng, 0.42, 0.95), (q, v) => (1.1 + 0.16 * v) * (1 - 0.14 * q));
  }
  sheet(c, 0, 16, 16, 32, (u, v) => {
    const [d] = at(u, v);
    const g = ((Math.atan2(v - 0.5, u - 0.5) / TAU + 1) % 1) * 44;
    return d < 0.2 ? 0.5 : (g - Math.floor(g) < 0.42 ? 0.5 : 0.84) * (0.72 + 0.32 * d);
  }, () => 0.5);
  sheet(c, 16, 16, 32, 32, (u, v) => (0.78 + 0.3 * v) * ray[Math.floor(u * 40)] * (v > 0.7 && v < 0.76 ? 0.66 : v >= 0.76 && v < 0.82 ? 1.22 : 1) * (v < 0.14 ? 0.7 : 1), (_u, v) => 0.7 * (1 - v));
  c.hue = 0;
};

/** The sixteen the library's cards name by number (tools/flora/cards.py), in their old places, then those of 2026-12-23. */
export const FOLIAGE_CELLS = ['broad', 'maple', 'small', 'bare', 'fir', 'spruce', 'pine', 'scale', 'frond', 'strand', 'moss', 'thorn', 'grass', 'reeds', 'growth', 'solid',
  'broad2', 'maple2', 'small2', 'fir2', 'spruce2', 'pine2', 'grass2', 'grass3', 'frond2', 'herb', 'daisy', 'bell', 'umbel', 'blade', 'litter', 'skin'] as const;
export type FoliageCell = (typeof FOLIAGE_CELLS)[number];
const DRAW: Record<FoliageCell, Draw> = { broad, maple, small, bare, fir, spruce, pine, scale, frond, strand, moss, thorn, grass, reeds, growth, solid, broad2, maple2, small2, fir2, spruce2, pine2, grass2, grass3, frond2, herb, daisy, bell, umbel, blade: one, litter, skin };
/** Those with no cut in them. */
export const WHOLE: ReadonlySet<FoliageCell> = new Set<FoliageCell>(['solid', 'blade', 'skin']);

/** Draws cell `name` into a fresh canvas, from its own fixed seed. */
export function drawCell(name: FoliageCell, c: Canvas): void {
  DRAW[name](c, createRng(9127 + FOLIAGE_CELLS.indexOf(name) * 131));
}

let outermost: readonly (readonly [number, number])[] | null = null;
/** 2026-12-31: where the twigs of the `bare` cell end, in its own u and v (0..1, its foot at the bottom): the outermost of them, no two near each other (what burns at a twig's tip sits there: render/wonders/elmo.ts). */
export function bareEnds(): readonly (readonly [number, number])[] {
  if (outermost) return outermost;
  ends = [];
  drawCell('bare', canvas(8, 1));
  const out = ([u, v]: readonly [number, number]): number => Math.hypot((u - 0.5) * 1.3, v);
  const kept: [number, number][] = [];
  for (const e of ends.filter(([u, v]) => u > 0.02 && u < 0.98 && v > 0.25 && v < 0.99).sort((a, b) => out(b) - out(a))) if (kept.length < 9 && kept.every((k) => Math.hypot(k[0] - e[0], k[1] - e[1]) > 0.17)) kept.push(e);
  ends = null;
  return (outermost = kept);
}
