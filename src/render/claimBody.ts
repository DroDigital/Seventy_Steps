/**
 * The body of what is seen in the night sky (docs/OUTSIDENESS.md 4): lines that leave one point among the stars, branch, and end each in a curl so fine that
 * from here it is a star. Every line is a curve that carries its children; what moves it is its curvature alone, so nothing of it ever bends like a stick: a curl
 * opens from its root to its tip, each line a little after the one that carries it, and a slow current runs out along all of them.
 *
 * Pure numbers, without Three.js. Its axes: z toward the point, y up, x to the right of whoever looks at it, who stands at 0. `pose` lays every node for a moment.
 */

/** How far off the point lies, in the body's own measure: what comes nearer comes nearer by a share of this. */
export const POINT_AT = 100;

interface Line {
  parent: number; // the line that carries it (-1: it leaves the point itself)
  at: number; // ...and at which of that one's nodes
  level: number;
  first: number;
  count: number;
  length: number;
  lean: number; // the angle at which it leaves
  side: number; // 1: on the outer side of its parent's bend, and bending the other way; -1: on the inner side
  roll: number; // how far it is turned out of its parent's plane
  bend: number; // radians it turns along its first half...
  sweep: number; // ...along its second...
  curl: number; // ...and at its end when it lies open
  shut: number; // and how many more when it is rolled up
  twist: number; // radians it winds about itself
  radius: number;
  seed: number;
  late: number; // 0..1: when it stirs
}

/** What leaves the point: how steeply, in which direction (degrees from straight up, clockwise), how long, how it bends. Written by hand: this is the composition. */
interface Limb { az: number; tilt: number; length: number; bend: number; sweep: number; curl: number; twist: number; radius: number; late: number; kin: number }
const LIMBS: readonly Limb[] = [
  { az: -72, tilt: 74, length: 150, bend: 0.75, sweep: 0.9, curl: 2.6, twist: 0.9, radius: 1.15, late: 0.05, kin: 9 }, // the long one to the left, and down over the roofs
  { az: 68, tilt: 66, length: 128, bend: 0.6, sweep: 1.1, curl: -3.0, twist: -0.8, radius: 1.0, late: 0.2, kin: 8 },
  { az: -24, tilt: 60, length: 138, bend: 0.5, sweep: 0.7, curl: 2.2, twist: -0.5, radius: 1.05, late: 0.12, kin: 8 }, // over one's head
  { az: 26, tilt: 70, length: 112, bend: 0.95, sweep: 0.6, curl: -2.6, twist: 0.6, radius: 0.9, late: 0.3, kin: 7 },
  { az: -122, tilt: 64, length: 104, bend: 0.5, sweep: 0.8, curl: -3.2, twist: -1.0, radius: 0.85, late: 0.26, kin: 7 },
  { az: 122, tilt: 72, length: 116, bend: 0.7, sweep: 0.8, curl: 3.1, twist: 1.0, radius: 0.9, late: 0.16, kin: 8 },
  { az: 176, tilt: 42, length: 96, bend: 0.15, sweep: 0.35, curl: 1.6, twist: 0.3, radius: 0.6, late: 0.42, kin: 5 }, // the one that comes down for him
  { az: -160, tilt: 78, length: 70, bend: 0.8, sweep: 0.9, curl: 3.4, twist: 0.7, radius: 0.5, late: 0.5, kin: 5 },
  { az: -48, tilt: 82, length: 84, bend: 1.1, sweep: 0.8, curl: -3.4, twist: 0.5, radius: 0.55, late: 0.45, kin: 6 },
  { az: 96, tilt: 80, length: 76, bend: 0.9, sweep: 1.0, curl: 3.6, twist: -0.6, radius: 0.5, late: 0.55, kin: 5 },
  { az: 4, tilt: 80, length: 74, bend: 1.0, sweep: 0.9, curl: 3.2, twist: -0.7, radius: 0.5, late: 0.5, kin: 5 },
];

const NODES = [34, 26, 18, 12] as const; // along a line of each level
const KIN = [0, 6, 4, 0] as const; // how many a line of a level carries (the limbs' own number stands above)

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
  /** Of each node: how far along its line (0..1), its line's level, a number of its line's own, and how far from the line's tip (in the body's measure). */
  fixed: Float32Array;
  /** Of each node: x, y, z and how thick the line is there. */
  place: Float32Array;
  /** ...and the way the line runs there, with what its line has opened (0..1) in the fourth. */
  way: Float32Array;
}

/** Where a line's nodes lie along it: closer together toward its end, where it curls. */
const along = (i: number, n: number): number => 1 - (1 - i / (n - 1)) ** 1.45;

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
  const grow = (parent: number, kin: number): void => {
    const p = lines[parent]!;
    if (p.level >= NODES.length - 1) return;
    for (let k = 0; k < kin; k++) {
      const u = 0.16 + (0.74 * (k + 0.5 * spread(0.2, 1.4))) / kin;
      const at = Math.min(p.count - 3, Math.max(1, Math.round((1 - (1 - u) ** (1 / 1.45)) * (p.count - 1))));
      const level = p.level + 1;
      const side = k % 2 === 0 ? 1 : -1;
      const child = add({
        parent, at, level, side,
        length: p.length * spread(0.34, 0.62) * (1.08 - 0.55 * u),
        lean: spread(0.3, 0.62),
        roll: spread(-0.7, 0.7),
        bend: spread(0.3, 1.1),
        sweep: spread(0.5, 1.5),
        curl: spread(1.8, 4.4),
        shut: spread(7, 12),
        twist: spread(-0.9, 0.9),
        radius: p.radius * spread(0.42, 0.6) * (1 - 0.45 * u),
        seed: r(),
        late: Math.min(1, p.late + 0.12 + 0.22 * u + spread(0, 0.1)),
      });
      grow(child, KIN[level]!);
    }
  };
  for (const l of LIMBS) {
    const i = add({
      parent: -1, at: 0, level: 0, side: 1, length: l.length, lean: (l.tilt * Math.PI) / 180, roll: (l.az * Math.PI) / 180, bend: l.bend, sweep: l.sweep,
      curl: l.curl, shut: Math.sign(l.curl) * 6, twist: l.twist, radius: l.radius, seed: r(), late: l.late,
    });
    grow(i, l.kin);
  }
  const fixed = new Float32Array(nodes * 4);
  for (const l of lines) {
    for (let i = 0; i < l.count; i++) {
      const u = along(i, l.count);
      fixed.set([u, l.level, l.seed, (1 - u) * l.length], (l.first + i) * 4);
    }
  }
  return { lines, nodes, fixed, place: new Float32Array(nodes * 4), way: new Float32Array(nodes * 4) };
}

export interface ClaimPose {
  time: number; // seconds: what sways it
  open: number; // 0: every curl shut; 1: all open
  near: number; // 0..1 of the way between the point and whoever looks
}

const ease = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));

/** Lays every node for a moment. Parents come before their children in `lines`, so one walk is enough. */
export function pose(body: ClaimBody, now: ClaimPose): void {
  const { lines, place, way } = body;
  const frames = new Float32Array(body.nodes * 3); // the side toward which each node's line bends
  const t = now.time;
  for (const l of lines) {
    let [px, py, pz] = [0, 0, POINT_AT];
    let tx: number, ty: number, tz: number, nx: number, ny: number, nz: number;
    const [c, s] = [Math.cos(l.lean), Math.sin(l.lean)];
    if (l.parent < 0) {
      const [ax, ay] = [Math.sin(l.roll), Math.cos(l.roll)];
      [tx, ty, tz] = [ax * s, ay * s, -c];
      [nx, ny, nz] = [-ax * c, -ay * c, -s]; // toward whoever looks
    } else {
      const p = lines[l.parent]!;
      const j = p.first + l.at;
      [px, py, pz] = [place[j * 4]!, place[j * 4 + 1]!, place[j * 4 + 2]!];
      const [ux, uy, uz] = [way[j * 4]!, way[j * 4 + 1]!, way[j * 4 + 2]!];
      const [vx, vy, vz] = [frames[j * 3]! * l.side, frames[j * 3 + 1]! * l.side, frames[j * 3 + 2]! * l.side];
      [tx, ty, tz] = [ux * c - vx * s, uy * c - vy * s, uz * c - vz * s];
      [nx, ny, nz] = [-vx * c - ux * s, -vy * c - uy * s, -vz * c - uz * s];
      const [cr, sr] = [Math.cos(l.roll), Math.sin(l.roll)];
      const [bx, by, bz] = [ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx];
      [nx, ny, nz] = [nx * cr + bx * sr, ny * cr + by * sr, nz * cr + bz * sr];
    }
    const opened = ease((now.open * 1.75 - l.late) / 0.75);
    const breath = Math.sin(t * 0.42 - l.late * 3 + l.seed * 2.1);
    const curl = l.curl + Math.sign(l.curl) * Math.abs(l.shut) * (1 - opened) + 0.22 * breath;
    const bend = l.bend + 0.07 * Math.sin(t * 0.23 + l.seed * 6.3);
    let u0 = 0;
    for (let i = 0; i < l.count; i++) {
      const u = along(i, l.count);
      if (i) {
        const du = u - u0;
        const m = u0 + du / 2;
        const wave = 0.5 * Math.sin(6.3 * (m * 1.1 - t * 0.075) + l.seed * 6.3) * m;
        const turn = (bend * 2 * (1 - m) + l.sweep * 2 * m + curl * 5 * m * m * m * m + wave) * du;
        const wind = l.twist * du;
        const [ca, sa] = [Math.cos(turn), Math.sin(turn)];
        const [bx, by, bz] = [ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx];
        const half = l.length * du * 0.5;
        px += tx * half; py += ty * half; pz += tz * half;
        const [ox, oy, oz] = [tx, ty, tz];
        tx = ox * ca + nx * sa; ty = oy * ca + ny * sa; tz = oz * ca + nz * sa;
        nx = nx * ca - ox * sa; ny = ny * ca - oy * sa; nz = nz * ca - oz * sa;
        const [cw, sw] = [Math.cos(wind), Math.sin(wind)];
        nx = nx * cw + bx * sw; ny = ny * cw + by * sw; nz = nz * cw + bz * sw;
        px += tx * half; py += ty * half; pz += tz * half;
      }
      u0 = u;
      const j = l.first + i;
      place[j * 4] = px; place[j * 4 + 1] = py; place[j * 4 + 2] = pz;
      place[j * 4 + 3] = l.radius * (0.16 + 0.84 * (1 - u) ** 0.8);
      way[j * 4] = tx; way[j * 4 + 1] = ty; way[j * 4 + 2] = tz; way[j * 4 + 3] = opened;
      frames[j * 3] = nx; frames[j * 3 + 1] = ny; frames[j * 3 + 2] = nz;
    }
  }
  const gone = now.near * POINT_AT;
  for (let j = 0; j < body.nodes; j++) place[j * 4 + 2]! -= gone;
}
