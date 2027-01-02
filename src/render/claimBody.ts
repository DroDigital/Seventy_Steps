/**
 * The body of what is seen in the night sky (docs/OUTSIDENESS.md 4): lines that leave a knot about one point among the stars, fork and fork again, and end each
 * in a curl so fine that from here it is a star. Every line is a curve that carries its children; what moves it is its curvature alone, so nothing of it ever
 * bends like a stick: a curl opens from its root to its tip, each line a little after the one that carries it, and one slow wave runs out through all of them.
 *
 * Every node knows how far it lies from the point along all that carries it. By that measure a front of light can run over the whole body at once: inward from
 * every star to the point, so that lines meet at each fork in the same moment, or out of the point into every star (shaders/claimLines.ts).
 *
 * Pure numbers, without Three.js. Its axes: z toward the point, y up, x to the right of whoever looks at it, who stands at 0. `pose` lays every node for a moment
 * and hands the lines over from the farthest to the nearest (`drawn`), as they have to be drawn; between two nodes the picture draws a cubic (shaders/claimLines.ts).
 */

/** How far off the point lies, in the body's own measure: what comes nearer comes nearer by a share of this. */
export const POINT_AT = 100;

interface Line {
  parent: number; // the line that carries it (-1: it leaves the knot itself)
  at: number; // ...and at which of that one's nodes
  level: number;
  first: number;
  count: number;
  length: number;
  from: number; // how far its root is from the point, along those that carry it: what a wave needs to reach it
  side: number; // 1: on the outer side of its parent's bend, and bending the other way; -1: on the inner side
  lean: number; // the angle at which it leaves, in radians (of a limb: away from the way to him)
  roll: number; // how far it is turned out of its parent's plane (of a limb: about the way to him, clockwise from straight up)
  falls: number; // how heavily it hangs when it has come down
  great: number; // how many times thicker it is then
  stem: number; // the stem it begins in (-1: none), and the share of its length within which it has left it
  parts: number;
  stray: number; // how far it strays from a clean curve, as roots and veins do...
  ways: number; // ...and how often along its length
  bend: number; // radians it turns along its first half...
  sweep: number; // ...along its second...
  curl: number; // ...and at its end when it lies open
  shut: number; // and how many more when it is rolled up
  twist: number; // radians it winds about itself
  radius: number;
  seed: number;
  late: number; // 0..1: when it stirs
}

/**
 * What leaves the point: three stems of them, not one of which lies opposite another. Every limb runs out with its stem (`stem`), and leaves it within `parts` of its length: then in
 * which direction it goes (degrees from straight up, clockwise), how steeply away from the way to him, how long it is, how it bends (to the right of the way it goes, as
 * he sees it, is more than 0), and how heavily it hangs when it has come down. Written by hand: this is the composition. No two are alike: one goes right round the
 * sky, some over his head, some down behind the land, and to the left over him a great space stays nearly empty.
 */
const STEMS: readonly { az: number; tilt: number }[] = [{ az: -66, tilt: 76 }, { az: 50, tilt: 70 }, { az: 168, tilt: 62 }];
interface Limb { great?: number; stem: number; parts: number; az: number; tilt: number; length: number; bend: number; sweep: number; curl: number; twist: number; radius: number; late: number; kin: number; falls: number }
const LIMBS: readonly Limb[] = [
  { stem: 0, parts: 0.2, az: -118, tilt: 76, length: 205, bend: 1.5, sweep: 0.9, curl: 2.0, twist: 0.9, radius: 1.1, late: 0.04, kin: 13, falls: 0, great: 2.3 }, // the long one: out to the left, and up and round over the whole of the sky
  { stem: 1, parts: 0.17, az: 34, tilt: 60, length: 165, bend: 1.1, sweep: 1.0, curl: 2.6, twist: -0.8, radius: 1.0, late: 0.14, kin: 11, falls: 1.5, great: 1.7 }, // up to the right, and down behind the land there
  { stem: 0, parts: 0.12, az: -24, tilt: 50, length: 150, bend: -1.3, sweep: -0.3, curl: -2.4, twist: 0.6, radius: 0.95, late: 0.1, kin: 10, falls: 0 }, // over one's head
  { stem: 2, parts: 0.16, az: -126, tilt: 80, length: 150, bend: -0.5, sweep: 1.2, curl: 3.0, twist: -0.7, radius: 0.72, late: 0.24, kin: 10, falls: 1.0 }, // low to the left, and down there
  { stem: 1, parts: 0.24, az: 88, tilt: 80, length: 170, bend: -0.9, sweep: -0.5, curl: -2.6, twist: 1.0, radius: 0.85, late: 0.18, kin: 11, falls: 0.5 }, // the far one on the right
  { stem: 2, parts: 0.2, az: 138, tilt: 68, length: 110, bend: 0.8, sweep: -1.1, curl: 2.4, twist: -1.1, radius: 0.6, late: 0.3, kin: 8, falls: 1.0 },
  { stem: 2, parts: 0.1, az: -168, tilt: 40, length: 112, bend: -0.5, sweep: 0.7, curl: -2.0, twist: 0.5, radius: 0.5, late: 0.4, kin: 7, falls: 0.5 }, // the one that comes down for him
  { stem: 0, parts: 0.3, az: -58, tilt: 88, length: 130, bend: 1.3, sweep: -0.9, curl: -3.2, twist: -0.6, radius: 0.5, late: 0.42, kin: 8, falls: 0 },
  { stem: 1, parts: 0.3, az: 12, tilt: 84, length: 100, bend: -1.4, sweep: 1.0, curl: 3.4, twist: 0.8, radius: 0.42, late: 0.46, kin: 6, falls: 0 },
];

const NODES = [30, 16, 11, 9] as const; // along a line of each level
const KIN = [0, 6, 3, 0] as const; // how many a line of a level carries (the limbs' own number stands above)
const DENSER = 1.4; // how much closer together a line's nodes lie toward its end, where it curls

/** Floats to a node, as it is handed over: where (3), how thick; which way it runs there (3), when its line stirs; how far along its line (0..1), its level, a number of its line's own, how far from the point along all that carry it. */
export const NODE = 12;

/** Floats to a tip: where (3), how far it is from the point along all that carry it; a number of its own, its level, how thick its line is, when it stirs. */
export const TIP = 8;

function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ClaimBody {
  lines: readonly Line[];
  nodes: number;
  /** Every node, line after line, the farthest line first: NODE floats each, and one node more than there are, so that the last line ends. */
  drawn: Float32Array;
  /** Every line's tip, in the same order: TIP floats each. */
  tips: Float32Array;
}

interface Made extends ClaimBody {
  place: Float32Array; // of each node where it lies...
  way: Float32Array; // ...the way the line runs there...
  side: Float32Array; // ...and the side toward which it bends
  us: Float32Array[]; // where the nodes of a line of each level lie along it
  order: Uint16Array;
  far: Float32Array;
  steps: Float64Array; // of each node, what never changes of the step that leads to it (STEP numbers, below), so that a moment costs no more than it must
  own: Float64Array; // and of each line (OWN numbers, below)
}

/**
 * A step's numbers: how far it turns by its line's own bend (1), and by a curl of one (2); by the slow wave, as what multiplies the cosine and the sine of the wave's time
 * (3, 4); by what it strays (5); the cosine and sine of how far it winds about itself (6, 7); how long it is (8). Of the node it leads to: how thick it is, as a share of
 * its line's radius (9), how long its piece is, for the cubic between two nodes (10), and how far it lies from the point (11). And of a limb, the share of the drag (12).
 */
const STEP = 12;

/** A line's numbers: the cosine and sine of its roll; then, each as sine and cosine of where it begins, how its root sways and how its curl breathes. */
const OWN = 6;

const WAVE = { reach: 1.1, per: 0.055, speed: 0.5, later: 0.8 } as const; // the slow wave that runs out through all of them: radians a length, how many to a length, radians a second, and how much later it comes to one than to another
const SWAYS = { by: 0.06, speed: 0.31, later: 6.3 } as const; // the roots'
const BREATHES = { by: 0.3, speed: 0.42, per: 0.02, later: 2.1 } as const; // the curls'

export function claimBody(seed = 7): ClaimBody {
  const r = random(seed);
  const spread = (a: number, b: number): number => a + (b - a) * r();
  const lines: Line[] = [];
  let nodes = 0;
  const add = (l: Omit<Line, 'first' | 'count'>): number => {
    const count = NODES[l.level]!;
    lines.push({ ...l, first: nodes, count });
    nodes += count;
    return lines.length - 1;
  };
  const us = NODES.map((n, level) => Float32Array.from({ length: n }, (_, i) => (level ? 1 - (1 - i / (n - 1)) ** DENSER : i / (n - 1) - 0.1 * Math.sin((2 * Math.PI * i) / (n - 1))))); // (a limb's lie close at its root too)
  const nearest = (level: number, u: number): number => us[level]!.findIndex((x, i, all) => i === all.length - 1 || Math.abs(x - u) <= Math.abs(all[i + 1]! - u));
  const grow = (parent: number, kin: number): void => {
    const p = lines[parent]!;
    if (p.level >= NODES.length - 1) return;
    const start = p.level === 0 ? 0.15 : 0.12;
    for (let k = 0; k < kin; k++) {
      const u = start + ((0.94 - start) * (k + spread(0.15, 0.85))) / kin;
      const at = Math.min(p.count - 2, Math.max(1, nearest(p.level, u)));
      const level = p.level + 1;
      const child = add({
        parent, at, level, falls: 0, great: 1 + 0.5 * (p.great - 1), stem: -1, parts: 0, stray: spread(0.7, 2.2), ways: spread(1.1, 2.6),
        side: k % 2 === 0 ? 1 : -1,
        length: p.length * (level === 1 ? spread(0.36, 0.72) : spread(0.34, 0.62)) * (1.12 - 0.55 * u),
        from: p.from + p.length * us[p.level]![at]!,
        lean: spread(0.32, 0.72),
        roll: spread(-0.9, 0.9),
        bend: spread(0.5, 1.5),
        sweep: spread(0.5, 1.6),
        curl: spread(0.6, 2.2) + 4.4 * spread(0, 1) ** 2,
        shut: spread(6, 11),
        twist: spread(-1, 1),
        radius: p.radius * spread(0.46, 0.66) * (1 - 0.4 * u),
        seed: r(),
        late: Math.min(1, p.late + 0.1 + 0.2 * u + spread(0, 0.1)),
      });
      grow(child, KIN[level]!);
    }
  };
  for (const l of LIMBS) {
    const limb = add({
      parent: -1, at: 0, level: 0, side: 1, from: 0, length: l.length, lean: (l.tilt * Math.PI) / 180, roll: (l.az * Math.PI) / 180,
      falls: l.falls, great: l.great ?? 1, stem: l.stem, parts: l.parts, stray: 0.9, ways: 2.6, bend: l.bend, sweep: l.sweep, curl: l.curl, shut: 5, twist: l.twist, radius: l.radius, seed: r(), late: l.late,
    });
    grow(limb, l.kin);
  }
  const steps = new Float64Array(nodes * STEP);
  const own = new Float64Array(lines.length * OWN);
  lines.forEach((l, k) => {
    const u = us[l.level]!;
    const limb = l.parent < 0;
    for (let i = 0; i < l.count; i++) {
      const s = (l.first + i) * STEP;
      if (i) {
        const du = u[i]! - u[i - 1]!;
        const m = u[i - 1]! + du / 2;
        const wave = WAVE.reach * (limb ? 0.5 + m : 1) * du;
        const where = (l.from + m * l.length) * WAVE.per + l.seed * WAVE.later;
        steps[s] = (l.bend * 2 * (1 - m) + l.sweep * 2 * m) * du;
        steps[s + 1] = 5 * m ** 4 * du;
        steps[s + 2] = wave * Math.sin(where);
        steps[s + 3] = wave * Math.cos(where);
        steps[s + 4] = l.stray * Math.sin(6.28 * (m * l.ways + l.seed * 7)) * du;
        steps[s + 5] = Math.cos(l.twist * du);
        steps[s + 6] = Math.sin(l.twist * du);
        steps[s + 7] = l.length * du;
        steps[s + 11] = limb ? du : 0;
      }
      steps[s + 8] = (0.16 + 0.84 * (1 - u[i]!) ** 0.75) * (limb ? 0.3 + 0.7 * smooth(u[i]! / 0.3) : 1); // (out of a point that has no breadth)
      steps[s + 9] = l.length * (i + 1 < l.count ? u[i + 1]! - u[i]! : u[i]! - u[i - 1]!); // as long as the piece it begins
      steps[s + 10] = l.from + u[i]! * l.length;
    }
    const sways = l.seed * SWAYS.later;
    const breathes = l.seed * BREATHES.later - l.from * BREATHES.per;
    own.set([Math.cos(l.roll), Math.sin(l.roll), Math.sin(sways), Math.cos(sways), Math.sin(breathes), Math.cos(breathes)], k * OWN);
  });
  const made: Made = {
    steps, own, lines, nodes, drawn: new Float32Array((nodes + 1) * NODE), tips: new Float32Array(lines.length * TIP),
    place: new Float32Array(nodes * 3), way: new Float32Array(nodes * 3), side: new Float32Array(nodes * 3),
    us, order: Uint16Array.from(lines, (_, i) => i), far: new Float32Array(lines.length),
  };
  return made;
}

export interface ClaimPose {
  time: number; // seconds: what moves it
  open: number; // 0: every curl shut; 1: all open
  near: number; // 0..1 of the way between the point and whoever looks
  close: number; // 0: its limbs lie spread over the sky; 1: they have bent toward him, and lie round him
  swell: number; // how thick its lines are, × their own
  taut: number; // 0: they lie and curl as they like; 1: drawn straight, every curl out of them, as hair stands on end
  drag: number; // radians its limbs are bent to the right of the way they go (to the left, below 0), because what carries them turns and they come after
  finest?: number; // the finest level of its lines that is laid and handed over (0: its limbs alone; 3, and when it is left out: every hair)
}

const fract = (x: number): number => x - Math.floor(x);
const smooth = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const ease = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));

/** Lays every node for a moment, and says how many nodes and how many tips of it are handed over. Parents come before their children in `lines`, so one walk is enough. (20,000 nodes to a picture: so no array is made here, and no sine taken of what can be had from two.) */
export function pose(of: ClaimBody, now: ClaimPose): { nodes: number; tips: number } {
  const { lines, place, way, side, us, steps, own } = of as Made;
  const t = now.time;
  const finest = now.finest ?? NODES.length - 1;
  const loose = 1 - now.taut;
  const waveCos = Math.cos(t * WAVE.speed);
  const waveSin = Math.sin(t * WAVE.speed);
  const swayCos = Math.cos(t * SWAYS.speed);
  const swaySin = Math.sin(t * SWAYS.speed);
  const breathCos = Math.cos(t * BREATHES.speed);
  const breathSin = Math.sin(t * BREATHES.speed);
  for (let k = 0; k < lines.length; k++) {
    const l = lines[k]!;
    if (l.level > finest) continue;
    const o = k * OWN;
    const limb = l.parent < 0;
    const u = us[l.level]!;
    let px = 0;
    let py = 0;
    let pz = POINT_AT;
    let tx: number;
    let ty: number;
    let tz: number;
    let nx: number;
    let ny: number;
    let nz: number;
    let kx = 0;
    let ky = 0;
    let kz = 0;
    let about = 0;
    if (limb) {
      const lean = l.lean * (1 - 0.3 * now.close) + 0.05 * Math.sin(t * 0.17 + l.seed * 6.3);
      const roll = l.roll + 0.06 * Math.sin(t * 0.13 + l.seed * 11);
      const c = Math.cos(lean);
      const s = Math.sin(lean);
      const cr = Math.cos(roll);
      const sr = Math.sin(roll);
      tx = sr * s;
      ty = cr * s;
      tz = -c;
      // it bends within the sky's own face: across the way it goes, seen from him...
      const b = 0.55 * Math.sin(l.seed * 40); // ...a little toward him or away
      const cb = Math.cos(b);
      const sb = Math.sin(b);
      const ax = cr * cb - sr * c * sb;
      const ay = -sr * cb - cr * c * sb;
      const az = -s * sb;
      // it begins in its stem's way: turned back out of its own about the axis that leads from the one into the other
      const stem = STEMS[l.stem]!;
      const sl = (stem.tilt * Math.PI) / 180 + 0.16 * (l.seed - 0.5);
      const sa = (stem.az * Math.PI) / 180 + 0.5 * (fract(l.seed * 7.7) - 0.5) + 0.05 * Math.sin(t * 0.11 + l.stem * 2.1);
      const ox = Math.sin(sa) * Math.sin(sl);
      const oy = Math.cos(sa) * Math.sin(sl);
      const oz = -Math.cos(sl);
      kx = oy * tz - oz * ty;
      ky = oz * tx - ox * tz;
      kz = ox * ty - oy * tx;
      const long = Math.sqrt(kx * kx + ky * ky + kz * kz) || 1;
      about = Math.atan2(long, ox * tx + oy * ty + oz * tz);
      kx /= long;
      ky /= long;
      kz /= long;
      const back = Math.cos(about);
      const off = -Math.sin(about);
      const along = (kx * ax + ky * ay + kz * az) * (1 - back);
      nx = ax * back + (ky * az - kz * ay) * off + kx * along;
      ny = ay * back + (kz * ax - kx * az) * off + ky * along;
      nz = az * back + (kx * ay - ky * ax) * off + kz * along;
      tx = ox;
      ty = oy;
      tz = oz;
    } else {
      const lean = l.lean * (1 - 0.35 * now.taut) + SWAYS.by * (own[o + 2]! * swayCos + own[o + 3]! * swaySin);
      const c = Math.cos(lean);
      const s = Math.sin(lean);
      const cr = own[o]!;
      const sr = own[o + 1]!;
      const j = (lines[l.parent]!.first + l.at) * 3;
      px = place[j]!;
      py = place[j + 1]!;
      pz = place[j + 2]!;
      const ux = way[j]!;
      const uy = way[j + 1]!;
      const uz = way[j + 2]!;
      const vx = side[j]! * l.side;
      const vy = side[j + 1]! * l.side;
      const vz = side[j + 2]! * l.side;
      tx = ux * c - vx * s;
      ty = uy * c - vy * s;
      tz = uz * c - vz * s;
      const mx = -vx * c - ux * s;
      const my = -vy * c - uy * s;
      const mz = -vz * c - uz * s;
      nx = mx * cr + (ty * mz - tz * my) * sr;
      ny = my * cr + (tz * mx - tx * mz) * sr;
      nz = mz * cr + (tx * my - ty * mx) * sr;
    }
    const opened = ease((now.open * 1.8 - l.late) / 0.8);
    const curl = (l.curl + (l.curl < 0 ? -l.shut : l.shut) * (1 - opened) + BREATHES.by * (own[o + 4]! * breathCos + own[o + 5]! * breathSin)) * loose;
    const bow = limb ? 1 - 0.3 * now.taut : 1 - 0.5 * now.taut;
    for (let i = 0; i < l.count; i++) {
      if (i) {
        const s = (l.first + i) * STEP;
        const half = (steps[s]! * bow + steps[s + 1]! * curl + steps[s + 11]! * now.drag + (steps[s + 2]! * waveCos - steps[s + 3]! * waveSin + steps[s + 4]!) * loose) / 2;
        // the sine over its angle, and the cosine, of half the turn (the series are good to a millionth up to three radians)
        const q = half * half;
        const small = q < 9;
        const over = small ? 1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - (q / 156) * (1 - q / 210)))))) : Math.sin(half) / half;
        const ch = small ? 1 - (q / 2) * (1 - (q / 12) * (1 - (q / 30) * (1 - (q / 56) * (1 - (q / 90) * (1 - (q / 132) * (1 - (q / 182) * (1 - q / 240))))))) : Math.cos(half);
        const sh = half * over;
        const ca = 1 - 2 * sh * sh;
        const sa = 2 * sh * ch;
        const cw = steps[s + 5]!;
        const sw = steps[s + 6]!;
        const chord = steps[s + 7]! * over; // of an arc that turns so far, along the middle of its two ends' ways
        const bx = ty * nz - tz * ny;
        const by = tz * nx - tx * nz;
        const bz = tx * ny - ty * nx;
        px += (tx * ch + nx * sh) * chord;
        py += (ty * ch + ny * sh) * chord;
        pz += (tz * ch + nz * sh) * chord;
        const ox = tx;
        const oy = ty;
        const oz = tz;
        tx = ox * ca + nx * sa;
        ty = oy * ca + ny * sa;
        tz = oz * ca + nz * sa;
        nx = (nx * ca - ox * sa) * cw + bx * sw;
        ny = (ny * ca - oy * sa) * cw + by * sw;
        nz = (nz * ca - oz * sa) * cw + bz * sw;
        if (about && u[i - 1]! < l.parts) { // out of its stem into its own way
          const leaves = about * (smooth(u[i]! / l.parts) - smooth(u[i - 1]! / l.parts));
          const c1 = Math.cos(leaves);
          const s1 = Math.sin(leaves);
          const dt = (kx * tx + ky * ty + kz * tz) * (1 - c1);
          const dn = (kx * nx + ky * ny + kz * nz) * (1 - c1);
          const vx = tx;
          const vy = ty;
          const vz = tz;
          tx = vx * c1 + (ky * vz - kz * vy) * s1 + kx * dt;
          ty = vy * c1 + (kz * vx - kx * vz) * s1 + ky * dt;
          tz = vz * c1 + (kx * vy - ky * vx) * s1 + kz * dt;
          const mx = nx;
          const my = ny;
          const mz = nz;
          nx = mx * c1 + (ky * mz - kz * my) * s1 + kx * dn;
          ny = my * c1 + (kz * mx - kx * mz) * s1 + ky * dn;
          nz = mz * c1 + (kx * my - ky * mx) * s1 + kz * dn;
        }
        if (l.falls > 0) { // it hangs, and comes toward him
          const du = u[i]! - u[i - 1]!;
          const g = l.falls * now.close * du * 1.6 * (u[i - 1]! + du / 2);
          ty -= g;
          tz -= g * 0.35;
          const one = 1 / Math.sqrt(tx * tx + ty * ty + tz * tz);
          tx *= one;
          ty *= one;
          tz *= one;
          const off = nx * tx + ny * ty + nz * tz;
          nx -= tx * off;
          ny -= ty * off;
          nz -= tz * off;
          const two = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          nx *= two;
          ny *= two;
          nz *= two;
        }
      }
      const j = (l.first + i) * 3;
      place[j] = px;
      place[j + 1] = py;
      place[j + 2] = pz;
      way[j] = tx;
      way[j + 1] = ty;
      way[j + 2] = tz;
      side[j] = nx;
      side[j + 1] = ny;
      side[j + 2] = nz;
    }
  }
  sort(of as Made, finest);
  return hand(of as Made, now, finest);
}

/** The lines from the farthest to the nearest, each by its middle. From one picture to the next hardly any two change places, so each is only let down to where it belongs. */
function sort(of: Made, finest: number): void {
  const { lines, place, far, order } = of;
  for (let k = 0; k < lines.length; k++) {
    const l = lines[k]!;
    if (l.level > finest) continue; // (not laid: it stays where it was among the others)
    const mid = (l.first + (l.count >> 1)) * 3;
    const x = place[mid]!;
    const y = place[mid + 1]!;
    far[k] = place[mid + 2]! - 0.01 * Math.sqrt(x * x + y * y);
  }
  for (let n = 1; n < order.length; n++) {
    const k = order[n]!;
    const away = far[k]!;
    let to = n;
    while (to > 0 && far[order[to - 1]!]! < away) {
      order[to] = order[to - 1]!;
      to--;
    }
    order[to] = k;
  }
}

/** ...and hands them over in that order, as they are drawn. */
function hand(of: Made, now: ClaimPose, finest: number): { nodes: number; tips: number } {
  const { lines, place, way, us, order, steps, drawn, tips } = of;
  const gone = now.near * POINT_AT;
  let at = 0;
  let e = 0;
  for (let n = 0; n < order.length; n++) {
    const l = lines[order[n]!]!;
    if (l.level > finest) continue;
    const u = us[l.level]!;
    const thick = now.swell * l.radius * (1 + (l.great - 1) * now.close);
    for (let i = 0; i < l.count; i++) {
      const j = (l.first + i) * 3;
      const s = (l.first + i) * STEP;
      const reach = steps[s + 9]!;
      drawn[at] = place[j]!;
      drawn[at + 1] = place[j + 1]!;
      drawn[at + 2] = place[j + 2]! - gone;
      drawn[at + 3] = thick * steps[s + 8]!;
      drawn[at + 4] = way[j]! * reach;
      drawn[at + 5] = way[j + 1]! * reach;
      drawn[at + 6] = way[j + 2]! * reach;
      drawn[at + 7] = l.late;
      drawn[at + 8] = u[i]!;
      drawn[at + 9] = l.level;
      drawn[at + 10] = l.seed;
      drawn[at + 11] = steps[s + 10]!;
      at += NODE;
    }
    const end = (l.first + l.count - 1) * 3;
    tips[e] = place[end]!;
    tips[e + 1] = place[end + 1]!;
    tips[e + 2] = place[end + 2]! - gone;
    tips[e + 3] = l.from + l.length;
    tips[e + 4] = l.seed;
    tips[e + 5] = l.level;
    tips[e + 6] = l.radius;
    tips[e + 7] = l.late;
    e += TIP;
  }
  drawn[at + 8] = -1; // (so that the last line ends)
  return { nodes: at / NODE, tips: e / TIP };
}
