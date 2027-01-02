/**
 * What grows Beyond the Gate (2027-01-02; docs/FLORA_OUTER.md): one family, whose leaf is a cowl. The Ancient Shapes sit there cloaked, "neutral-coloured fabric" over what nobody sees, and what has grown about
 * them has grown to be like them: a tube that goes up as the cobra-lily's does and bows over at its head, with a mouth in it where nothing is, and a torn tongue hanging from that. Some are broad in the
 * shoulder, some bent, some small as children, some empty husks. Under them the ground thinks: folded lobes, crests of them, and pale threads from foot to foot. Slate, lead and bone; one in forty lined
 * with old rose. Each is one unit high and its front is +z: it turns (data/plantWays.ts `turning`). Pure: no Three.js.
 */

import { createRng, type Rng } from '../../../core/rng';
import type { V3 } from '../../../core/geom';
import type { Level } from '../../../world/planting';
import { bow, hex, layOut, lit, mixed, tapered, type Brush, type Paint, type Pen, type RGB } from '../brush';
import type { Family, Form } from '../family';
import { cells, clouds, painted, ramp } from '../grain';
import { bearing, plus, unit, v, type Make, type Sprout } from '../sprout';
import { skinned, turned, type Ring } from '../turned';

const [NIGHT, SLATE, LEAD, PALE, BONE] = [hex('#141823'), hex('#353e50'), hex('#6d7688'), hex('#a5a9ad'), hex('#dcd7c6')];
const ROSE: RGB = [1.28, 0.86, 0.72];

const TURN = Math.PI * 2;
const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();

/** The furrows of a brain: ridges that lie beside each other and wind together, for some way, and then others that come at them from aside. Nothing in the furrow, 1 on the ridge. */
function folds(x: number, y: number, long: number, salt: number): number {
  const wx = x + (clouds(x + 400, y + 400, long * 2.3, salt + 5) - 0.5) * long * 5.2;
  const wy = y + (clouds(x + 900, y + 100, long * 2.3, salt + 8) - 0.5) * long * 5.2;
  const part = cells(wx + 700, wy + 700, long * 4.4, salt, 0.9);
  const a = part.own * Math.PI;
  const edge = ramp(0.01, 0.07, part.next - part.near);
  const wave = Math.abs(Math.sin(((wx * Math.cos(a) + wy * Math.sin(a)) / long) * Math.PI));
  return ramp(0.05, 0.72, wave) * (0.25 + 0.75 * edge);
}

const SIZES = {
  cowl: [256, 512], stave: [128, 512], far: [128, 512], farbent: [128, 512],
  bib: [128, 256], comb: [256, 256], lobes: [256, 256], nerve: [256, 256], lap: [256, 256], scale: [256, 256], combs: [256, 256], spadix: [64, 256],
  mouth: [64, 64], cup: [128, 128],
} as const;
const SHEET = layOut(SIZES);

/** A leaf's side: ribs the whole length of it, dark between, its edge worn to bone. */
const ribbed = (from: RGB, to: RGB, ribs: number, k = 1): Paint => (t, s) => {
  const groove = Math.abs(Math.sin((s + 1) * 0.5 * Math.PI * ribs));
  const edge = Math.max(0, Math.abs(s) - 0.82) / 0.18;
  return lit(mixed(mixed(from, to, t), BONE, 0.55 * edge * Math.min(1, t * 2)), k * (0.66 + 0.42 * groove) * (s > 0 ? 1.05 : 0.9));
};

/** The crown of a cowl from before, as far off as one only sees what it is: the pale of its rim about its mouth, and the tongue. */
function figure(p: Pen, r: Rng, w: number, h: number, bent: boolean): void {
  const mid = w / 2;
  const robe: Paint = (t, s) => {
    const fold = Math.abs(Math.sin((s + 1) * 4.6 + Math.sin(t * 5) * 0.5));
    return lit(mixed(mixed(NIGHT, SLATE, Math.min(1, t * 2.2)), mixed(LEAD, PALE, t), ramp(0.25, 0.95, t)), (0.7 + 0.42 * fold) * (1 - 0.3 * Math.abs(s)));
  };
  const lean = bent ? w * 0.1 : w * 0.02;
  for (const s of [-1, 1]) p.stroke(bow([mid + s * w * 0.1, 0], [mid + s * w * 0.27, h * 0.5], -s * 0.08), (t) => w * 0.16 * (1 - t ** 3) + 1, ribbed(NIGHT, PALE, 3, 0.95));
  p.stroke([[mid, -4], [mid + lean * 0.4, h * 0.35], [mid + lean, h * 0.72], [mid + lean, h * 0.84]], (t) => w * (0.3 - 0.08 * Math.sin(t * 2.6) + (t > 0.72 ? 0.05 : 0)), robe);
  const [cx, cy] = [mid + lean * 1.1, h * 0.865];
  p.disc([cx, cy], w * 0.3, (out, a) => lit(mixed(BONE, LEAD, 0.3 + 0.5 * out), (0.9 + 0.2 * Math.sin(a * 11)) * (Math.cos(a) > 0 ? 1.08 : 0.92)));
  p.disc([cx, cy + w * 0.17], w * 0.24, (out, a) => lit(mixed(BONE, PALE, out), 0.92 + 0.14 * Math.sin(a * 9)));
  p.disc([cx, cy - w * 0.04], w * 0.19, (out) => lit(NIGHT, 0.35 + 0.5 * out ** 4));
  for (const s of [-1, 1]) p.stroke(bow([cx + s * 3, cy - w * 0.2], [cx + s * w * 0.12 + between(r, -4, 4), cy - w * 0.78], s * 0.1), tapered(w * 0.06, 2), (t) => lit(mixed(BONE, PALE, t), 1));
}

function paint(b: Brush): void {
  const r = createRng(60217);
  b.wither = hex('#5b564c');
  const W = 256;
  painted(b, 'cowl', (x, y) => { // the skin of a cowl laid open, its back at the cell's sides: ribs, a net between them toward the crown, and in the net's holes windows, where there is no green left at all
    const [u, t] = [x / W, y / 512];
    const sway = (clouds(x + 50, y * 0.35, 60, 4) - 0.5) * 9;
    const ribs = 15;
    const rib = Math.abs((((x + sway) / W) * ribs) % 1 - 0.5) * 2; // 1 on a rib
    const age = clouds(x + 300, y + 90, 90, 8);
    let c = t < 0.34 ? mixed(NIGHT, SLATE, t / 0.34) : t < 0.7 ? mixed(SLATE, LEAD, (t - 0.34) / 0.36) : mixed(LEAD, PALE, (t - 0.7) / 0.3);
    c = mixed(c, hex('#77705f'), 0.5 * ramp(0.55, 0.8, age) * ramp(0.9, 0.3, t));
    let k = 0.66 + 0.5 * rib ** 2;
    const crown = ramp(0.6, 0.82, t);
    if (crown > 0) {
      const q = cells((x + 300) * 1.5, y + 100, 25, 3, 0.95);
      const hole = ramp(0.12, 0.34, q.next - q.near) * (q.own < 0.2 + 0.72 * crown ? 1 : 0) * (0.55 + 0.45 * ((q.own * 7.3) % 1));
      c = mixed(c, BONE, crown * hole * 0.9);
      k = 0.5 * k + 0.5 * (0.72 + 0.46 * hole) + crown * hole * 0.2;
    }
    c = mixed(c, BONE, 0.5 * ramp(0.955, 1, t));
    return [lit(c, k * (0.9 + 0.2 * clouds(x, y, 14, 2)) * (u < 0.06 || u > 0.94 ? 0.86 : 1)), 1];
  });
  const stave = b.pen('stave');
  stave.stroke([[64, -4], [66, 200], [60, 380], [66, 508]], (t) => 52 * (t < 0.3 ? 0.72 + 0.28 * (t / 0.3) : Math.cos(((t - 0.3) / 0.7) * 1.5) ** 0.8) + 1.5, ribbed(lit(NIGHT, 1.15), mixed(LEAD, PALE, 0.75), 6));
  figure(b.pen('far'), r, 128, 512, false);
  figure(b.pen('farbent'), r, 128, 512, true);
  const bib = b.pen('bib'); // hung from its top: the cell's foot is where it hangs from
  for (const [s, long] of [[-1, 236], [1, 252], [0, 176]] as const) {
    bib.stroke([[64 + s * 9, -4], [64 + s * 24, 70], [64 + s * (30 + 8 * r()), 150], [64 + s * 40 + between(r, -6, 6), long]], (t) => (s ? 19 : 23) * (1 - t) ** 0.62 + 1.4, (t, q) => lit(mixed(mixed(LEAD, BONE, 0.45 + 0.4 * t), BONE, Math.abs(q) > 0.8 ? 1 : 0), (Math.abs(q) < 0.12 ? 0.66 : 0.94) * (q > 0 ? 1.05 : 0.9)));
  }
  painted(b, 'comb', (x, y) => { // a crest from its side: furrows that go up it, part, and end at a rim that is thick and pale
    const t = y / 232;
    const rim = 1 - 0.14 * clouds(x + 30, 0, 34, 3) - 0.05 * Math.sin(x * 0.39);
    if (t > rim) return null;
    const f = folds(x * 1.1 + 12 * Math.sin(y * 0.03), y * 0.2, 12, 2);
    const up = t / rim;
    const c = mixed(mixed(NIGHT, SLATE, up * 1.3), mixed(LEAD, BONE, ramp(0.84, 1, up)), ramp(0.45, 1, up));
    return [lit(c, (0.4 + 0.56 * f) * (0.76 + 0.3 * up)), 1];
  });
  painted(b, 'lobes', (x, y) => { // the same from above: a head of it, furrowed, parted down its middle
    const d = Math.hypot(x, y) / 125;
    const rim = 0.93 + 0.07 * clouds(x + 300, y + 300, 30, 7);
    if (d > rim) return null;
    const f = folds(x, y, 19, 1) * ramp(0.03, 0.14, Math.abs(x + 9 * Math.sin(y * 0.05)) / 62);
    const c = mixed(mixed(lit(SLATE, 0.5), mixed(SLATE, LEAD, 0.7), ramp(0, 0.7, f)), BONE, 0.5 * ramp(0.8, 1, f) * (1 - 0.6 * d) * ramp(0.25, 0.7, clouds(x + 200, y + 200, 50, 3)));
    return [lit(c, (0.46 + 0.56 * f) * (1.06 - 0.5 * d ** 3)), 1];
  }, [128, 128], 128);
  const nerve = b.pen('nerve'); // threads, from foot to foot: each parts, and they grow together where they meet
  const thread = (x: number, y: number, a: number, long: number, half: number, deep: number): void => {
    const to = [x + Math.sin(a) * long, y + Math.cos(a) * long] as const;
    nerve.stroke(bow([x, y], to, between(r, -0.2, 0.2)), tapered(half, half * 0.72), (_, s) => lit(mixed(mixed(SLATE, LEAD, 0.6), BONE, 0.14 + 0.34 * (1 - Math.abs(s))), (s > 0 ? 0.84 : 0.58)));
    if (deep > 0) for (const s of [-1, 1]) thread(to[0], to[1], a + s * between(r, 0.35, 0.8), long * between(r, 0.62, 0.85), half * 0.72, deep - 1);
    else nerve.disc(to, half * 1.9, (out) => lit(mixed(BONE, LEAD, out), 1));
  };
  for (let k = 0; k < 7; k++) thread(128, 128, (k / 7) * TURN + between(r, -0.2, 0.2), between(r, 34, 48), 5.6, 3);
  nerve.disc([128, 128], 15, (out) => lit(mixed(BONE, SLATE, out), 1));
  const scale = b.pen('scale'); // leaves pressed to the ground about a middle, one over another
  for (let row = 3; row >= 0; row--) for (let k = 0; k < 7 + row * 2; k++) {
    const long = 124 * (0.4 + 0.2 * row) * between(r, 0.88, 1);
    scale.petal([128, 128], ((k + row * 0.5) / (7 + row * 2)) * TURN + between(r, -0.12, 0.12), long, 21 + row * 3, (t, s) => lit(mixed(mixed(NIGHT, SLATE, t * 1.3), BONE, 0.72 * ramp(0.7, 1, t) + 0.4 * Math.max(0, Math.abs(s) - 0.75)), (s > 0 ? 1.1 : 0.74) * (Math.abs(s) < 0.1 ? 1.25 : 1) * (1.1 - row * 0.1)), 0, 0.6, 0.5);
  }
  const lap = b.pen('lap'); // the same, standing: cowls a hand high, shut, one before another
  for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) {
    const x = 20 + k * 36 + (row % 2) * 18 + between(r, -7, 7);
    const long = (row === 0 ? 226 : row === 1 ? 168 : 104) * between(r, 0.8, 1.05);
    lap.petal([x, -6], between(r, -0.24, 0.24), long, 25 - row * 2, (t, s) => lit(mixed(mixed(NIGHT, SLATE, t * 1.4), BONE, 0.7 * ramp(0.72, 1, t) + 0.35 * Math.max(0, Math.abs(s) - 0.8) * t), (0.72 + 0.14 * row) * (s > 0 ? 1.1 : 0.72) * (Math.abs(s) < 0.09 ? 1.2 : 1)), between(r, -0.16, 0.16), 0.55, 0.5);
  }
  const combs = b.pen('combs'); // crests from afar
  for (let row = 0; row < 2; row++) for (let k = 0; k < 4; k++) {
    const [x, top] = [34 + k * 62 + row * 26, (row ? 118 : 216) * between(r, 0.84, 1.05)];
    combs.stroke([[x, -4], [x + between(r, -6, 6), top]], (t) => (11 + 22 * Math.min(1, t * 1.5)) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, t - 0.72) ** 2 / 0.08)), (t, s) => lit(mixed(mixed(NIGHT, LEAD, t), BONE, 0.8 * ramp(0.78, 1, t)), (0.55 + 0.5 * Math.abs(Math.sin((s + 1) * 7 + Math.sin(t * 7)))) * (0.8 + 0.2 * row)));
  }
  const spadix = b.pen('spadix');
  spadix.stroke([[32, -4], [32, 250]], (t) => 21 * (t > 0.86 ? Math.sqrt(Math.max(0.04, 1 - ((t - 0.86) / 0.14) ** 2)) : 0.75 + 0.25 * t), (t, s) => lit(mixed(LEAD, BONE, 0.4 + 0.6 * t), (0.74 + 0.3 * Math.abs(Math.sin(t * 74 + Math.round(s * 4) * 1.6))) * (1.08 - 0.3 * Math.abs(s))));
  painted(b, 'mouth', (x, y) => [lit(mixed(NIGHT, hex('#2d3347'), ramp(20, 32, Math.hypot(x, y))), 0.42), 1], [32, 32]);
  painted(b, 'cup', (x, y) => { // a little goblet looked into: a pale rim, a dark throat, and at the bottom of it dust
    const d = Math.hypot(x, y) / 62;
    if (d > 0.95 + 0.05 * Math.sin(Math.atan2(x, y) * 9)) return null;
    return [d > 0.74 ? lit(BONE, 0.86 + 0.2 * Math.sin(Math.atan2(x, y) * 23)) : lit(mixed(hex('#7d7a70'), NIGHT, ramp(0.1, 0.6, d)), 0.8), 1];
  }, [64, 64], 64);
  b.mottle();
}

/** What makes one cowl another: how broad it is at the hem, in the middle, at the shoulder, and about its mouth; how far it stands forward, and how far its head hangs. */
interface Cowl {
  readonly hem: number;
  readonly waist: number;
  readonly shoulder: number;
  readonly head: number;
  readonly lean: number;
  readonly hang: number;
  /** Where its neck is (of its height), and how far its head goes forward of it. */
  readonly neck: number;
  readonly out: number;
  readonly aside?: number;
}
const COWLS: readonly Cowl[] = [
  { hem: 0.1, waist: 0.062, shoulder: 0.1, head: 0.098, lean: 0.02, hang: 1.72, neck: 0.77, out: 0.085 }, // slight, as the cobra-lily is
  { hem: 0.15, waist: 0.108, shoulder: 0.138, head: 0.1, lean: 0.0, hang: 1.62, neck: 0.76, out: 0.08 }, // broad in its cloak
  { hem: 0.14, waist: 0.1, shoulder: 0.124, head: 0.105, lean: 0.12, hang: 2.05, neck: 0.74, out: 0.105 }, // bent: old, or listening
  { hem: 0.118, waist: 0.082, shoulder: 0.112, head: 0.108, lean: 0.05, hang: 1.86, neck: 0.775, out: 0.09, aside: 0.05 }, // its head a little to one side
];

const ease = (t: number): number => t * t * (3 - 2 * t);

/** The cowl itself: a tube that goes up, comes in at the neck, swells, and goes over forward till its mouth looks at whoever stands before it. */
function cowl(b: Sprout, level: Level, c: Cowl, r: Rng, o: { tint?: RGB; light?: number; tongue?: boolean; empty?: boolean } = {}): void {
  const [nu, nv] = level === 0 ? [13, 15] : [7, 8];
  const own = r() * 6;
  const straight = 0.7; // (this much of its length is the way up)
  const spine = (t: number): { p: V3; a: number } => {
    const aside = (c.aside ?? 0) * ease(Math.min(1, t * 1.1));
    if (t < straight) {
      const k = t / straight;
      return { p: v(aside, k * c.neck, c.lean * k * k - 0.035 * Math.sin(k * Math.PI)), a: 0 };
    }
    const k = (t - straight) / (1 - straight);
    const a = c.hang * ease(Math.min(1, k * 1.04)) * 0.98;
    const rise = 1 - c.head * 0.98 - c.neck;
    return { p: v(aside, c.neck + rise * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.5) - c.out * 0.35 * Math.max(0, k - 0.6), c.lean + c.out * ease(k) * 1.15), a };
  };
  const radius = (t: number): number => {
    const k = t / straight;
    if (k < 0.16) return c.hem + (c.waist * 1.08 - c.hem) * ease(k / 0.16);
    if (k < 0.82) return c.waist * 1.08 + (c.shoulder - c.waist * 1.08) * ease((k - 0.16) / 0.66);
    const j = (t - 0.82 * straight) / (1 - 0.82 * straight);
    return j < 0.3 ? c.shoulder + (c.head * 0.8 - c.shoulder) * ease(j / 0.3) : c.head * (0.8 + 0.28 * Math.sin(((j - 0.3) / 0.7) * Math.PI * 0.72));
  };
  const at = (u: number, t: number): V3 => {
    const w = (u - 0.5) * TURN;
    const { p, a } = spine(t);
    const low = Math.max(0, 1 - t / 0.62);
    const fold = 1 + (0.1 * Math.cos(w * 5 + own) + 0.05 * Math.cos(w * 8 - own)) * low + (o.empty ? 0.16 * Math.cos(w * 3 + own) : 0);
    const q = radius(t) * fold;
    const [side, ahead] = [Math.sin(w) * q * 1.04, Math.cos(w) * q * (t < straight ? 0.92 : 1.12)];
    const peak = Math.max(0, (t - 0.82) / 0.18) ** 1.5 * Math.max(0, -Math.cos(w)) ** 2 * c.head * 0.95; // (its upper rim is drawn forward to a point, as a cowl's is)
    return v(p.x + side, p.y - Math.sin(a) * ahead + Math.cos(a) * peak, p.z + Math.cos(a) * ahead + Math.sin(a) * peak);
  };
  skinned(b, SHEET, nu, nv, at, {
    cell: 'cowl', up: 0.2, tint: o.tint, map: (u, t) => [u, t ** 0.92],
    light: (u, t) => (o.light ?? 1) * (0.42 + 0.68 * Math.min(1, t * 1.25)) * (1 - 0.24 * Math.abs(u - 0.5) * 2) * (t > 0.64 && t < 0.72 ? 0.78 : 1),
  });
  // its mouth: nothing, a little way in
  const end = spine(1);
  const into = v(0, Math.cos(end.a + Math.PI), Math.sin(end.a + Math.PI)); // (back along the tube)
  const sides = level === 0 ? 11 : 6;
  skinned(b, SHEET, sides, level === 0 ? 2 : 1, (u, t) => {
    const rim = at(1 - u, 1);
    const mid = plus(end.p, into, c.head * 1.1);
    const k = 1 - t;
    return plus(plus(v(0, 0, 0), rim, k), mid, 1 - k);
  }, { cell: 'mouth', light: (_, t) => 1 - 0.5 * t, up: 0 });
  if (o.tongue !== false) { // and what hangs from it
    const lip = at(0.5, 1);
    const long = between(r, 0.2, 0.34);
    const line = [plus(lip, v(0, 0.012, -0.012)), v(lip.x * 1.05, lip.y - long * 0.45, lip.z + 0.03), v(lip.x + 0.02, lip.y - long, lip.z - 0.012)];
    b.strip(level === 0 ? line : [line[0]!, line[2]!], () => 0.068, v(1, 0, 0), 'bib', { normal: unit(v(0, 0.35, 1)), light: [0.95, 1.1], bough: [0, 0.55], flutter: 0.3, phase: r(), tint: o.tint });
  }
}

/** Leaves about the foot of one, laid to it as a sheath is, or fallen open. */
function sheath(b: Sprout, r: Rng, n: number, high: number, out: number, half: number, o: Make = {}): void {
  const turn = r() * TURN;
  for (let k = 0; k < n; k++) {
    const a = turn + ((k + between(r, -0.18, 0.18)) / n) * TURN;
    const [h, w] = [high * between(r, 0.7, 1.1), out * between(r, 0.7, 1.3)];
    const d = bearing(a);
    const line = [0, 0.38, 0.75, 1].map((t) => v(d.x * (0.05 + w * t ** 1.5), h * (1 - (1 - t) ** 1.6) - (t === 1 ? h * 0.12 : 0), d.z * (0.05 + w * t ** 1.5)));
    b.strip(line, () => half * between(r, 0.85, 1.1), bearing(a + Math.PI / 2), 'stave', { normal: unit(v(d.x, 0.7, d.z)), light: [0.42, 1.05], flex: 0.5, flutter: 0.15, phase: r(), ...o });
  }
}

/** A cloak over it: leaves hung from its shoulders to the ground, one over the next, parted before. */
function cloak(b: Sprout, r: Rng, c: Cowl, n: number, o: Make = {}): void {
  for (let k = 0; k < n; k++) {
    const a = Math.PI + ((k + 0.5) / n - 0.5) * (TURN - 0.7) + between(r, -0.08, 0.08);
    const d = bearing(a);
    const [top, low] = [c.neck * between(r, 0.96, 1.04), between(r, 0.0, 0.16)];
    const [w0, w1, w2] = [c.head * 0.7, c.shoulder * 1.2, c.hem * between(r, 1.15, 1.5)];
    const z = c.lean * 0.8;
    const line = [v(d.x * w0, top, d.z * w0 + z), v(d.x * w1, top - 0.13, d.z * w1 + z), v(d.x * (w1 + w2) * 0.5, top * 0.48, d.z * (w1 + w2) * 0.5 + z * 0.4), v(d.x * w2, low, d.z * w2)];
    b.strip(line, (t) => (0.045 + 0.055 * t) * (11 / n) ** 0.6, bearing(a + Math.PI / 2), 'stave', { v: [0.16, 0.98], normal: unit(v(d.x, 0.5, d.z)), light: [1.12, 0.56], flex: 0.9, flutter: 0.1, phase: r(), ...o });
  }
}

const far = (b: Sprout, cell: string, half: number, high = 1, o: Make = {}): void => void b.strip([v(0, -0.02, 0), v(0, high, 0.02)], () => half, v(1, 0, 0), cell, { normal: unit(v(0, 0.6, 1)), light: [0.7, 1.05], ...o });

const hood: Form = {
  make(b, level, r, n) {
    const c = COWLS[n % COWLS.length]!;
    const lined = n % 8 === 5 ? ROSE : undefined; // one in forty, as there are five to a place of them
    if (level === 2) return far(b, c.lean > 0.1 ? 'farbent' : 'far', c.hem > 0.13 ? 0.17 : 0.145);
    cowl(b, level, c, r, { tint: lined });
    if (c.hem > 0.13 || n % 3 === 1) cloak(b, r, c, level === 0 ? 11 : 6, { tint: lined });
    else sheath(b, r, level === 0 ? 4 : 2, 0.36, 0.13, 0.075);
  },
  variants: [8, 4, 2], stiff: true, casts: true, uneven: 0.16,
};

const child: Form = { // no higher than the breast, all head
  make(b, level, r, n) {
    const c: Cowl = { hem: 0.17, waist: 0.13, shoulder: 0.16, head: 0.165 + 0.02 * (n % 2), lean: 0.03, hang: 1.5 + 0.2 * (n % 3), neck: 0.62, out: 0.12, aside: (n % 3 - 1) * 0.06 };
    if (level === 2) return far(b, 'far', 0.24);
    cowl(b, level, c, r, { light: 1.04, tongue: n % 3 !== 1 });
    if (level === 0) sheath(b, r, 3, 0.26, 0.18, 0.1);
  },
  variants: [6, 3, 1], stiff: true, casts: true, uneven: 0.18,
};

const husk: Form = { // one that is over: split, sunk in, its head down on its breast
  make(b, level, r, n) {
    const dry: RGB = [1.02, 0.94, 0.8];
    const c: Cowl = { hem: 0.12, waist: 0.07, shoulder: 0.095, head: 0.085, lean: 0.2 + 0.06 * (n % 2), hang: 2.7, neck: 0.8, out: 0.14, aside: n % 2 ? 0.09 : -0.07 };
    if (level === 2) return far(b, 'farbent', 0.13, 0.94, { tint: lit(dry, 0.8) });
    cowl(b, level, c, r, { tint: dry, light: 0.84, empty: true });
    if (level === 0) sheath(b, r, 5, 0.3, 0.3, 0.055, { tint: lit(dry, 0.86) });
  },
  variants: [3, 2, 1], stiff: true, casts: true, uneven: 0.1,
};

const spathe: Form = { // a cloak with nobody in it but what shines: one leaf wound about a club, its peak drawn over that
  make(b, level, r, n) {
    if (level === 2) {
      far(b, 'stave', 0.17, 0.98, { light: [0.7, 1.15] });
      return;
    }
    const [nu, nv] = level === 0 ? [11, 9] : [6, 4];
    const open = 0.5 + 0.1 * (n % 3); // (radians of a turn it is open by, before)
    const tip = 0.1 + 0.05 * (n % 2);
    const wall = (r1: number) => (u: number, t: number): V3 => {
      const gap = open * (0.25 + 1.15 * ease(Math.min(1, t * 1.25)));
      const w = Math.PI + (u - 0.5) * (TURN - gap * 1.6);
      const full = t < 0.55 ? 0.085 + 0.1 * Math.sin((t / 0.55) * 1.5) : 0.185 * Math.cos(((t - 0.55) / 0.45) * 1.52) ** 0.75 + 0.008;
      const q = full * r1;
      const over = tip * 2.1 * Math.max(0, t - 0.55) ** 1.5;
      return v(Math.sin(w) * q, t * (1 - 0.06 * t) + 0.06 * t * t, Math.cos(w) * q + over);
    };
    skinned(b, SHEET, nu, nv, wall(1), { cell: 'cowl', light: (u, t) => (0.44 + 0.72 * t) * (0.86 + 0.34 * Math.abs(u - 0.5) * 2), up: 0.2, tint: n === 4 ? ROSE : undefined });
    skinned(b, SHEET, nu, nv, (u, t) => wall(0.93)(1 - u, t), { cell: 'mouth', light: (_, t) => 1.15 + 1.1 * t, up: 0.1 });
    b.strip([v(0, 0.1, 0.02), v(0, 0.66, 0.035)], () => 0.036, v(1, 0, 0), 'spadix', { heart: [0.02, 0.16], light: [0.5, 1.2], normal: unit(v(0, 0.4, 1)) });
    if (level === 0) {
      b.strip([v(0, 0.1, 0.02), v(0, 0.66, 0.035)], () => 0.036, v(0, 0, 1), 'spadix', { heart: [0.02, 0.16], light: [0.5, 1.1] });
      sheath(b, r, 3, 0.36, 0.2, 0.07);
    }
  },
  variants: [5, 3, 1], stiff: true, casts: true, uneven: 0.14,
};

const bract: Form = { // no mouth: a back, and over it shawl on shawl, as if it had been given one for every year it has stood
  make(b, level, r, n) {
    if (level === 2) return far(b, 'farbent', 0.2, 0.96, { tint: [0.84, 0.85, 0.88] });
    const rows = level === 0 ? 5 : 3;
    for (let k = 0; k < rows; k++) {
      const t = k / (rows - 1);
      const y = 0.06 + 0.5 * t;
      const many = level === 0 ? 6 - Math.round(t * 2) : 4;
      for (let q = 0; q < many; q++) {
        const a = ((q + (k % 2) * 0.5 + between(r, -0.14, 0.14)) / many) * TURN;
        const d = bearing(a);
        const wide = 0.16 - 0.07 * t;
        const top = v(d.x * 0.03, y + 0.4 * (1 - 0.18 * t), d.z * 0.03 + 0.05 * t);
        const line = [top, v(d.x * wide * 0.85, y + 0.27, d.z * wide * 0.85 + 0.04 * t), v(d.x * wide * 1.25, y + 0.02, d.z * wide * 1.25 + 0.03 * t)];
        b.strip(line, (s) => 0.07 + 0.045 * s, bearing(a + Math.PI / 2), 'stave', { v: [0.3, 1], normal: unit(v(d.x, 0.55, d.z)), light: [1.02 - 0.3 * (1 - t), 0.72 + 0.4 * t], flex: 0.7, flutter: 0.12, phase: r() });
      }
    }
    cowl(b, 1, { hem: 0.05, waist: 0.05, shoulder: 0.07, head: 0.092, lean: 0.05, hang: n % 2 ? 2.2 : 1.8, neck: 0.8, out: 0.1 }, r, { tongue: false });
  },
  variants: [4, 2, 1], stiff: true, casts: true, uneven: 0.12,
};

const crest: Form = { // a wall of furrows that has wound back on itself, thick at its rim
  make(b, level, r, n) {
    if (level === 2) {
      b.strip([v(0, -0.02, 0), v(0, 0.95, 0)], () => 0.85, bearing(n * 1.3), 'combs', { light: [0.6, 1.05] });
      return;
    }
    const long = level === 0 ? 15 : 7;
    const [p, q] = [r() * 6, between(r, 1.7, 2.6)];
    const at = (u: number): readonly [number, number] => {
      const a = p + (u - 0.5) * q * 3.4;
      const rr = 0.24 + 0.42 * Math.abs(u - 0.5) + 0.13 * Math.sin(u * 15 + p);
      return [Math.sin(a) * rr, Math.cos(a) * rr];
    };
    const sides = level === 0 ? 3 : 2;
    for (const s of [-1, 1]) skinned(b, SHEET, long, sides, (u, t) => {
      const w = s > 0 ? u : 1 - u;
      const [x, z] = at(w);
      const [x2, z2] = at(Math.min(1, w + 0.02));
      const [dx, dz] = [x2 - x, z2 - z];
      const l = Math.hypot(dx, dz) || 1;
      const fat = (0.085 * Math.sin(Math.min(1, t * 1.06) * Math.PI * 0.86 + 0.35) + 0.01) * (1 + 0.4 * Math.sin(w * 31 + p));
      const high = (0.7 + 0.25 * Math.sin(w * 11 + p * 2)) * Math.min(1, 9 * w + 0.35, 9 * (1 - w) + 0.35);
      const over = 0.1 * t * t * Math.sin(w * 8 + p);
      return v(x - (dz / l) * (fat * s + over), t * high * 1.02, z + (dx / l) * (fat * s + over));
    }, { cell: 'comb', map: (u, t) => [(u * 1.6) % 1 === 0 && u > 0 ? 0.99 : (s > 0 ? u : 1 - u) * 0.98, t * 0.9], light: (_, t) => 0.42 + 0.56 * t, up: 0.35, flex: 0 });
  },
  variants: [5, 3, 2], stiff: true, casts: true, uneven: 0.16,
};

const DOME: readonly Ring[] = [[1, -0.08], [1.04, 0.2], [0.94, 0.5], [0.72, 0.78], [0.4, 0.95], [0.02, 1]];
const MID: readonly Ring[] = [[1, -0.08], [1.02, 0.34], [0.8, 0.74], [0.4, 0.95], [0.02, 1]];
const LOW: readonly Ring[] = [[1, -0.08], [0.98, 0.42], [0.62, 0.86], [0.02, 1]];
/** Heads of it, grown against each other: `many` at the least, drawn with so many sides. */
const heads = (least: number, sides: number, dome: readonly Ring[], variants: Form['variants']): Form => ({
  make(b, level, r, n) {
    const many = level === 0 ? least + (n % 3) : level === 1 ? 2 : 1;
    const turn = r() * TURN;
    for (let k = 0; k < many; k++) {
      const a = turn + k * 2.4;
      const s = k === 0 ? 1 : between(r, 0.45, 0.72);
      const d = k === 0 ? 0 : 0.85 * (0.62 + s * 0.42);
      const own = r() * 6;
      const rings = level === 0 ? dome : LOW;
      turned(b, SHEET, v(Math.sin(a) * d, 0, Math.cos(a) * d), rings.map(([o, y]) => [o * 0.82 * s, y * s * (k === 0 ? 0.98 : 0.86)] as const), level === 0 ? sides : level === 1 ? 7 : 5, {
        cell: 'lobes', disc: 'along', light: (_, t) => 0.36 + 0.66 * t, flex: 0, up: 0.3, wave: (q) => 1 + 0.08 * Math.cos(q * TURN * 2 + own) + 0.05 * Math.cos(q * TURN * 5 - own),
      });
    }
  },
  variants, uneven: 0.2,
});
const mound = heads(3, 11, DOME, [5, 3, 1]);
const lobes = heads(2, 8, MID, [6, 3, 1]); // (the same underfoot, where there are a hundred of them)

const nerves: Form = { // flat on the ground, and up over what lies in its way
  make(b, level, r, n) {
    const s = 1.5;
    const a = r() * TURN;
    const [c, d] = [Math.cos(a) * s, Math.sin(a) * s];
    b.strip([v(-d, 0.05, -c), v(0, 0.13 + 0.05 * (n % 2), 0), v(d, 0.04, c)].slice(0, level === 0 ? 3 : 3).filter((_, k) => level === 0 || k !== 1), () => s, v(c / s, 0, -d / s), 'nerve', { normal: v(0, 1, 0), light: [0.95, 1], flex: 0, heart: [0.02, 0.02] });
    if (level === 0) for (let k = 0; k < 2; k++) { // a thread that has let go of the ground
      const e = r() * TURN;
      const from = plus(v(0, 0.06, 0), bearing(e), 0.5);
      b.strip([from, plus(plus(from, bearing(e), 0.35), v(0, 1, 0), 0.5), plus(plus(from, bearing(e), 0.9), v(0, 1, 0), 0.03)], () => 0.05, bearing(e + Math.PI / 2), 'spadix', { light: [0.8, 0.9], flex: 0.3 });
    }
  },
  variants: [4, 2, 1], uneven: 0.14,
};

const scales: Form = { // leaves pressed to the ground
  make(b, level, r, n) {
    const t = r() * TURN;
    b.face(v(0, 0.1, 0), v(0.1 * Math.sin(t), 1, 0.1 * Math.cos(t)), 1.25, 'scale', { normal: v(0, 1, 0), flex: 0 }, t);
    if (level > 0) return;
    for (let k = 0; k < 4 + (n % 2); k++) b.card(v(0, 0.02, 0), t + (k / 4) * TURN, 0.8, 0.9, 0.3, 'stave', 2, { v: [0.2, 1], light: [0.4, 1.05], flex: 0.4 });
  },
  variants: [4, 2, 1], uneven: 0.18,
};

const lap: Form = { // shut cowls a hand high, in beds
  make(b, level, r, n) {
    const many = level === 0 ? 4 : level === 1 ? 2 : 1;
    const turn = r() * TURN;
    for (let k = 0; k < many; k++) {
      const a = turn + (k / many) * Math.PI;
      const d = bearing(a + Math.PI / 2);
      const off = level === 0 ? between(r, -0.25, 0.25) : 0;
      b.strip([v(d.x * off, -0.03, d.z * off), v(d.x * (off + 0.08), 0.98 * between(r, 0.86, 1.05), d.z * (off + 0.08))], () => (level === 2 ? 1 : 0.86), bearing(a), 'lap', { light: [0.4, 1.06], normal: unit(v(d.x * 0.3, 1, d.z * 0.3)), flex: 0.5, flutter: 0.1, phase: r() });
    }
    void n;
  },
  variants: [5, 3, 2], bows: true, uneven: 0.2,
};

const GOBLET: readonly Ring[] = [[0.1, 0], [0.08, 0.42], [0.18, 0.66], [0.34, 0.86], [0.44, 1]];
const cups: Form = { // what the dust goes up from
  make(b, level, r, n) {
    const many = level === 0 ? 4 + (n % 3) : level === 1 ? 3 : 1;
    const turn = r() * TURN;
    for (let k = 0; k < many; k++) {
      const a = turn + k * 2.4;
      const s = k === 0 ? 1 : between(r, 0.45, 0.8);
      const d = k === 0 ? 0 : between(r, 0.5, 0.85);
      const at = v(Math.sin(a) * d, 0, Math.cos(a) * d);
      if (level < 2) turned(b, SHEET, at, GOBLET.map(([o, y]) => [o * s, y * s] as const).filter((_, q) => level === 0 || q % 2 === 0), level === 0 ? 8 : 5, { cell: 'cowl', map: (u, t) => [u, 0.2 + 0.78 * t], light: (_, t) => 0.45 + 0.65 * t });
      b.face(plus(at, v(0, s * (level === 2 ? 0.8 : 0.93), 0)), unit(v(Math.sin(a) * 0.2, 1, Math.cos(a) * 0.2)), 0.44 * s * (level === 2 ? 2 : 1), 'cup', { heart: [0.03, 0.03], light: [1, 1.05] });
    }
  },
  variants: [4, 2, 1], uneven: 0.14,
};

export const BEYOND_FORMS: Family = {
  region: 'beyond',
  sheet: SHEET,
  paint,
  forms: { hood, child, husk, spathe, bract, crest, mound, lobes, nerves, scales, lap, cups },
  tones: [[0.94, 0.98, 1.06], [1.08, 1.03, 0.94]],
};
