/**
 * The silver key (2026-12-26, asked for: "every texture should have way more detail"; it was three rings and a rod): as it is told of, near five inches long, tarnished, and covered with arabesques nobody
 * can read. Its bow is a cusped ring of twisted wire round a knot that has no end, with an eye in the middle of it; a beaded collar; a shank cut with a vine that winds down it; and wards like a
 * small labyrinth. Drawn 0.3 m long and upright, its bow at the top (`KEY`); whoever holds it scales it. Render only.
 */

import * as THREE from 'three';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import { turned } from './furnish';

/** Where its bit ends and its bow does. */
export const KEY = { foot: -0.153, head: 0.121 } as const;
/** How far hands have rubbed it: 1 where it is bright, 0 in the cuts, where no finger comes. Told as a grey while it is made, and coloured at the end (`tarnished`). */
const worn = (k: number): Rgb => {
  const s = Math.min(1, Math.max(0, k));
  return [s, s, s];
};
/** Old silver, from its cuts to its backs: black, then brown as strong tea, then a warm grey, and bright only where it is handled. */
const TARNISH: readonly (readonly [worn: number, tone: Rgb])[] = [[0, [0.05, 0.043, 0.042]], [0.34, [0.21, 0.165, 0.125]], [0.68, [0.55, 0.51, 0.46]], [1, [0.86, 0.87, 0.9]]];
const DULL = 0.5; // how much of that is lost where it has lain untouched: in spots, as breath and years leave them
function tarnished(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const [at, hue] = [g.getAttribute('position'), g.getAttribute('color')];
  for (let v = 0; v < at.count; v++) {
    const [x, y, z] = [at.getX(v) * 100, at.getY(v) * 100, at.getZ(v) * 100];
    const spots = Math.sin(1.9 * x + 0.7 * y + 1.3) * Math.sin(1.4 * y - 1.6 * z + 0.4) + 0.55 * Math.sin(4.3 * x - 3.1 * y + 2.1) * Math.sin(3.7 * z + 2.9 * y + 0.7);
    const k = hue.getX(v) * (1 - DULL * THREE.MathUtils.smoothstep(spots, 0.05, 0.85));
    const i = Math.max(1, TARNISH.findIndex(([to]) => k <= to));
    const [[from, a], [to, b]] = [TARNISH[i - 1], TARNISH[i]];
    const s = (k - from) / (to - from);
    hue.setXYZ(v, a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s);
  }
  return g;
}

/** A wire laid along `way` (0..1), `thick(s, a)` its radius there and round it, `rubbed(s, a)` how bright; closed, its ends meet. */
function wire(way: (s: number) => THREE.Vector3, thick: (s: number, a: number) => number, rubbed: (s: number, a: number) => number, along: number, round: number, closed = false): THREE.BufferGeometry {
  const at = Array.from({ length: along + 1 }, (_, i) => way(i / along));
  const forward = at.map((p, i) => {
    const [a, b] = closed ? [at[(i - 1 + along) % along], at[(i + 1) % along]] : [at[Math.max(0, i - 1)], at[Math.min(along, i + 1)]];
    return b.clone().sub(a).normalize() ?? p;
  });
  const out: THREE.Vector3[] = [new THREE.Vector3(0, 0, 1).addScaledVector(forward[0], -forward[0].z).normalize()];
  if (out[0].lengthSq() < 0.5) out[0].set(1, 0, 0);
  for (let i = 1; i <= along; i++) out.push(out[i - 1].clone().addScaledVector(forward[i], -out[i - 1].dot(forward[i])).normalize()); // (carried along, so that it does not turn over)
  const [pos, col, index]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i <= along; i++) {
    const side = forward[i].clone().cross(out[i]);
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * Math.PI * 2;
      const r = thick(i / along, a);
      const p = at[i].clone().addScaledVector(out[i], Math.cos(a) * r).addScaledVector(side, Math.sin(a) * r);
      pos.push(p.x, p.y, p.z);
      col.push(...worn(rubbed(i / along, a)));
      if (i < along && j < round) {
        const n = i * (round + 1) + j;
        index.push(n, n + round + 1, n + 1, n + 1, n + round + 1, n + round + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const nor = g.getAttribute('normal');
  const alike = (a: number, b: number): void => { // the seam along it (and where it meets itself) is no edge
    const n = new THREE.Vector3(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize();
    for (const v of [a, b]) nor.setXYZ(v, n.x, n.y, n.z);
  };
  for (let i = 0; i <= along; i++) alike(i * (round + 1), i * (round + 1) + round);
  if (closed) for (let j = 0; j <= round; j++) alike(j, along * (round + 1) + j);
  return g;
}

const bead = (x: number, y: number, z: number, r: number, k = 1): THREE.BufferGeometry => tint(new THREE.SphereGeometry(r, 18, 12).translate(x, y, z), worn(k));
const MIDDLE = 0.066; // of the bow

function bow(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const cusped = (r: number, deep: number) => (s: number): THREE.Vector3 => {
    const a = s * Math.PI * 2 + Math.PI / 2;
    const lobe = Math.abs(Math.cos(1.5 * (a - Math.PI / 2)));
    const far = r * (1 - deep + deep * lobe ** 0.7);
    return new THREE.Vector3(Math.cos(a) * far, MIDDLE + Math.sin(a) * far, 0);
  };
  const rope = (s: number, a: number): number => Math.abs(Math.cos(1.5 * a + s * Math.PI * 36)) ** 0.7; // (1 on the back of a wire, 0 between two of them)
  out.push(wire(cusped(0.044, 0.24), (s, a) => 0.0037 + 0.0015 * rope(s, a), (s, a) => 1.5 * rope(s, a) - 0.25, 720, 24, true)); // the ring, of three wires twisted
  out.push(wire(cusped(0.0372, 0.24), () => 0.0016, () => 0.62, 160, 9, true));
  const knot = (size: number) => (s: number): THREE.Vector3 => { // a knot that has no end
    const t = s * Math.PI * 2;
    return new THREE.Vector3(((Math.sin(t) + 2 * Math.sin(2 * t)) / 3) * size, MIDDLE + ((Math.cos(t) - 2 * Math.cos(2 * t)) / 3) * size, -Math.sin(3 * t) * 0.0036);
  };
  out.push(wire(knot(0.0355), (_, a) => 0.0031 * (1 - 0.16 * Math.max(0, Math.cos(2 * a)) ** 6), (_, a) => 1 - 0.75 * Math.max(0, Math.cos(2 * a)) ** 6, 260, 16, true));
  // the eye in the middle of it
  out.push(tint(new THREE.TorusGeometry(0.0088, 0.0021, 12, 40).translate(0, MIDDLE, 0), worn(0.95)), tint(new THREE.SphereGeometry(0.0079, 28, 18).scale(1, 1, 0.62).translate(0, MIDDLE, 0), worn(0.72)));
  for (const s of [-1, 1]) out.push(tint(new THREE.SphereGeometry(1, 18, 12).scale(0.0014, 0.0054, 0.0012).translate(0, MIDDLE, s * 0.0046), worn(-1)));
  for (const a of [90, 210, 330].map((d) => (d * Math.PI) / 180)) { // a flower at the point of each lobe
    const [x, y] = [Math.cos(a) * 0.0492, MIDDLE + Math.sin(a) * 0.0492];
    out.push(bead(x, y, 0, 0.0052), bead(x + Math.cos(a) * 0.0066, y + Math.sin(a) * 0.0066, 0, 0.0032));
    for (const s of [-1, 1]) out.push(bead(x - Math.sin(a) * s * 0.0058, y + Math.cos(a) * s * 0.0058, 0, 0.0029, 0.85));
  }
  for (const a of [30, 150, 270].map((d) => (d * Math.PI) / 180)) { // and where two of them meet, they are bound
    const [x, y] = [Math.cos(a) * 0.0322, MIDDLE + Math.sin(a) * 0.0322];
    out.push(bead(x, y, 0, 0.0064, 0.9), bead(x - Math.cos(a) * 0.0068, y - Math.sin(a) * 0.0068, 0, 0.0027));
    for (const s of [-1, 1]) out.push(bead(x + Math.cos(a) * 0.0018 - Math.sin(a) * s * 0.0066, y + Math.sin(a) * 0.0018 + Math.cos(a) * s * 0.0066, 0, 0.0034, 0.8));
  }
  for (const s of [-1, 1]) { // and scrolls that bear it on the collar
    out.push(wire((k) => {
      const [turn, r] = [k * Math.PI * 3.1, 0.0128 * (1 - k) ** 0.85 + 0.0016];
      return new THREE.Vector3(s * (0.0148 - Math.cos(turn) * r * 1.02), 0.0188 + Math.sin(turn) * r * 0.92 - 0.002 * k, 0);
    }, (k) => 0.0029 - 0.0011 * k, (k, a) => 0.55 + 0.45 * Math.cos(a) + 0.2 * k, 90, 12));
    out.push(bead(s * 0.0148, 0.0168, 0, 0.0027));
  }
  return out;
}

type At = readonly [x: number, y: number];
/** A line that turns in on itself about `c`, `r` out at first and `to` at last, from `a` on by `turns`. */
const scroll = (c: At, r: number, to: number, a: number, turns: number, n = 46): At[] => Array.from({ length: n + 1 }, (_, i) => {
  const k = i / n;
  const [far, at] = [to + (r - to) * (1 - k) ** 1.15, a + turns * 2 * Math.PI * k];
  return [c[0] + Math.cos(at) * far, c[1] + Math.sin(at) * far];
});
const FAR = 0.003; // metres: farther than that from a line, nobody asks how far
/** How far a place is from the nearest of these lines, each from corner to corner; at most `FAR`. */
function offLines(lines: readonly (readonly At[])[]): (x: number, y: number) => number {
  const cells = new Map<number, number[][]>(); // of each square `FAR` wide, the pieces of line within `FAR` of it
  const cell = (x: number, y: number): number => (Math.floor(x / FAR) + 500) * 1000 + Math.floor(y / FAR) + 500;
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
    for (let x = Math.floor(Math.min(ax, bx) / FAR) - 1; x <= Math.floor(Math.max(ax, bx) / FAR) + 1; x++) for (let y = Math.floor(Math.min(ay, by) / FAR) - 1; y <= Math.floor(Math.max(ay, by) / FAR) + 1; y++) {
      const key = cell((x + 0.5) * FAR, (y + 0.5) * FAR);
      const its = cells.get(key);
      if (its) its.push([ax, ay, bx - ax, by - ay]);
      else cells.set(key, [[ax, ay, bx - ax, by - ay]]);
    }
  }
  return (x, y) => {
    let least = FAR;
    for (const [ax, ay, dx, dy] of cells.get(cell(x, y)) ?? []) {
      const k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      least = Math.min(least, Math.hypot(x - ax - dx * k, y - ay - dy * k));
    }
    return least;
  };
}

const SHANK = { top: -0.024, low: -0.136, r: 0.0074, ring: 0.49 } as const; // metres; and how far down it is a ring goes round it
const GRAVEN = { wide: 0.00078, deep: 0.0006 } as const; // metres: half as broad as a line cut into the silver, and how deep

/** A tendril that runs down the shank on either side of it, a curl in each of its bends: laid flat, round it and down it. */
function tendrils(): (readonly At[])[] {
  const long = SHANK.top - SHANK.low;
  const round = 2 * Math.PI * SHANK.r;
  const bends = 8;
  const out: At[][] = [];
  for (const [side, from] of [[1, 0], [-1, round / 2]] as const) {
    const wave = (k: number): number => side * 0.0052 * Math.sin(k * bends * Math.PI);
    out.push(Array.from({ length: 161 }, (_, i): At => [from + wave(i / 160), SHANK.top - (long * i) / 160]));
    for (let b = 0; b < bends; b++) {
      const way = side * (b % 2 ? 1 : -1);
      const y = SHANK.top - (long * (b + 0.5)) / bends;
      out.push(scroll([from + way * 0.0008, y], 0.0043, 0.0007, way > 0 ? 0 : Math.PI, way * 1.55) as At[]);
    }
  }
  return [-1, 0, 1].flatMap((n) => out.map((line) => line.map(([x, y]): At => [x + n * round, y]))); // (it meets itself behind)
}

function shank(): THREE.BufferGeometry[] {
  const { top, low, r, ring } = SHANK;
  const cut = offLines(tendrils());
  const bands = (s: number): number => Math.exp(-(((s - ring) / 0.03) ** 2));
  const plain = (s: number): number => Math.min(1, Math.min(s, 1 - s) * 22) * (1 - bands(s));
  const [along, round] = [320, 88];
  const deep = new Float32Array((along + 1) * (round + 1));
  for (let i = 0; i <= along; i++) for (let j = 0; j <= round; j++) deep[i * (round + 1) + j] = plain(i / along) * Math.max(0, 1 - cut((j / round) * 2 * Math.PI * r, top + ((low - top) * i) / along) / GRAVEN.wide) ** 0.7;
  const graven = (s: number, a: number): number => deep[Math.round(s * along) * (round + 1) + Math.round((a / (2 * Math.PI)) * round)];
  return [
    turned([[0, 0.027], [0.0085, 0.024], [0.0072, 0.018], [0.0108, 0.0145], [0.0142, 0.0095], [0.0112, 0.0045], [0.0088, 0.0015], [0.0118, -0.002], [0.0118, -0.012], [0.0086, -0.0155], [0.0104, -0.019], [0.0084, -0.0235], [0, -0.0235]], worn(0.8), 48),
    ...Array.from({ length: 18 }, (_, i) => bead(Math.cos((i / 18) * Math.PI * 2) * 0.0122, -0.007, Math.sin((i / 18) * Math.PI * 2) * 0.0122, 0.0021)),
    wire((s) => new THREE.Vector3(0, top + (low - top) * s, 0), (s, a) => r - 0.0005 * s - GRAVEN.deep * graven(s, a) + 0.0028 * bands(s), (s, a) => 0.94 - 1.1 * graven(s, a), along, round),
    turned([[0, -0.134], [0.0078, -0.134], [0.0094, -0.138], [0.0078, -0.142], [0.0052, -0.145], [0.0062, -0.148], [0.0042, -0.152], [0, -0.153]], worn(0.85), 32),
  ];
}

/** The bit: what its edge is cut to, and what goes through it. */
const BIT: readonly (readonly At[])[] = [
  [[0.003, -0.1325], [0.0495, -0.1325], [0.0505, -0.1315], [0.0505, -0.1215], [0.0455, -0.1205], [0.0455, -0.1168], [0.0525, -0.1158], [0.0525, -0.1032], [0.0455, -0.1022], [0.0455, -0.0985], [0.0505, -0.0975], [0.0505, -0.0875], [0.0495, -0.0865], [0.003, -0.0865]],
  [[0.014, -0.1283], [0.0128, -0.1268], [0.0128, -0.1256], [0.014, -0.1243], [0.0355, -0.1243], [0.0367, -0.1256], [0.0367, -0.1268], [0.0355, -0.1283]],
  [[0.014, -0.0947], [0.0128, -0.0934], [0.0128, -0.0922], [0.014, -0.0907], [0.0355, -0.0907], [0.0367, -0.0922], [0.0367, -0.0934], [0.0355, -0.0947]],
  // a cross in the middle of it, its arms broader at their ends
  Array.from({ length: 48 }, (_, i): At => {
    const a = (i / 48) * 2 * Math.PI;
    const r = 0.0026 + 0.0054 * Math.abs(Math.cos(2 * a)) ** 1.6;
    return [0.0245 + Math.cos(a) * r, -0.1095 + Math.sin(a) * r];
  }),
];
const CUSHION = { thick: 0.002, round: 0.0011, rises: 0.0016, cell: 0.00032 }; // metres: half of how thick it is at its edge, how round that is, how much thicker in the middle; and how fine it is told
/** And what is cut into either face of it: arabesques, and a line that goes about them. */
const CUTS = { wide: 0.00052, deep: 0.00055, rim: 0.00165 };
const ARABESQUES = [
  ...[1, -1].flatMap((s) => [
    scroll([0.0158, -0.1095 + s * 0.0098], 0.0042, 0.0005, s * 2.2, s * 1.7), scroll([0.0332, -0.1095 + s * 0.0098], 0.0042, 0.0005, Math.PI - s * 2.2, -s * 1.7), scroll([0.0415, -0.1095 + s * 0.0052], 0.0045, 0.0005, -s * 1.9, -s * 1.6),
    scroll([0.0085, -0.1095 + s * 0.0045], 0.0037, 0.0005, -s * 1.3, s * 1.5), scroll([0.0433, -0.1095 + s * 0.0174], 0.0036, 0.0005, -s * 2.6, s * 1.4), scroll([0.0072, -0.1095 + s * 0.0165], 0.0031, 0.0005, s * 0.4, -s * 1.3),
  ]),
];

/** Its wards: a small cushion cut through and through, and on either face of it lines that turn in on themselves. */
function wards(): THREE.BufferGeometry {
  const { thick, round, rises, cell } = CUSHION;
  const [x0, y0, nx, ny] = [0.0024, -0.1332, Math.ceil(0.0508 / cell), Math.ceil(0.0474 / cell)];
  const edge = offLines(BIT.map((ring) => [...ring, ring[0]]));
  const cut = offLines(ARABESQUES);
  const within = (x: number, y: number): boolean => BIT.reduce((odd, ring) => ring.reduce((is, [bx, by], i) => {
    const [ax, ay] = ring[(i + ring.length - 1) % ring.length];
    return ay > y !== by > y && x < ((ax - bx) * (y - by)) / (ay - by) + bx ? !is : is;
  }, odd), false);
  const inside = (x: number, y: number): number => (within(x, y) ? 1 : -1) * edge(x, y);
  const [pos, col, index]: [number[], number[], number[]] = [[], [], []];
  const at = new Int32Array((nx + 1) * (ny + 1)).fill(-1);
  const off = Float32Array.from(at, (_, n) => inside(x0 + (n % (nx + 1)) * cell, y0 + Math.floor(n / (nx + 1)) * cell));
  const corner = (n: number): number => {
    if (at[n] >= 0) return at[n];
    let [x, y, d] = [x0 + (n % (nx + 1)) * cell, y0 + Math.floor(n / (nx + 1)) * cell, off[n]];
    if (d < cell * 0.25) { // (what would be past its edge, or all but on it, goes on to it)
      const e = cell * 0.2;
      const [gx, gy] = [inside(x + e, y) - inside(x - e, y), inside(x, y + e) - inside(x, y - e)];
      const l = Math.hypot(gx, gy) || 1;
      [x, y, d] = [x - (gx / l) * d, y - (gy / l) * d, 0];
    }
    const line = Math.min(cut(x, y), Math.abs(d - CUTS.rim));
    const deep = d > 0.0009 ? Math.max(0, 1 - line / CUTS.wide) : 0;
    const bowl = (1 - ((x - 0.0275) / 0.0255) ** 2) * (1 - 0.8 * ((y + 0.1095) / 0.0235) ** 2);
    const high = d <= 0 ? 0 : thick - round + Math.sqrt(Math.max(0, round * round - Math.max(0, round - d) ** 2)) + rises * Math.max(0, bowl) - CUTS.deep * deep;
    pos.push(x, y, high);
    col.push(...worn(d <= 0 ? 0.3 : 0.92 - 1.15 * deep ** 0.7));
    return (at[n] = pos.length / 3 - 1);
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const n = j * (nx + 1) + i;
    const four = [n, n + 1, n + nx + 2, n + nx + 1];
    if (four.every((m) => off[m] < cell * 0.25)) continue;
    const [a, b, c, d] = four.map(corner);
    index.push(a, b, c, a, c, d);
  }
  const count = pos.length / 3;
  const both = new THREE.BufferGeometry();
  both.setAttribute('position', new THREE.Float32BufferAttribute([...pos, ...pos.map((v, i) => (i % 3 === 2 ? -v : v))], 3));
  both.setAttribute('color', new THREE.Float32BufferAttribute([...col, ...col], 3));
  both.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 4), 2));
  both.setIndex([...index, ...index.map((_, i) => index[i - (i % 3) + [0, 2, 1][i % 3]] + count)]);
  both.computeVertexNormals();
  return both;
}

export const silverKey = (): THREE.BufferGeometry[] => [...bow(), ...shank(), wards()].map(tarnished);
