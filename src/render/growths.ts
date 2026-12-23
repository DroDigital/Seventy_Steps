/**
 * What grows where no sun comes (2026-12-23): the fungi of the places under the earth and beyond it, the deep's "strange leprous corals and grotesque brachiate efflorescences", and the eggs of
 * its spawning pools. Each shines a little of itself, and has a body: a cap is brightest under its rim, where its gills are, and dull at its crown; its stalk is lit by it from above and dies
 * into the dark toward the foot; an egg is a ball of jelly with a dark thing curled in it. (Until then a fungus was a lump of twenty faces on a black post, in the anomalies' own teal and
 * violet, and the eggs hung apart before the wall: flat hexagons in the dark, all of them.)
 *
 * All is built in the frame of a wall's thing: x along the wall, y up from the floor, z out from the wall's face; but a `troop`, which stands free, about its own middle. Render only.
 */

import * as THREE from 'three';
import { createRng, type Rng } from '../core/rng';
import { tint } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';

type V3 = readonly [number, number, number];
/** A piece of a growth: what shines, what is lit by it, and the soil or the crust it stands in. */
export interface Growth { kind: 'glow' | 'faint' | 'soil'; geo: THREE.BufferGeometry }

/** The pale light a growth has where its dungeon says none (`DungeonLook.grows`): a cold phosphor, a bluish white (no anomaly's hue). */
export const PALE: Rgb = [0.72, 0.9, 0.95];
const LEPROUS: Rgb = [0.62, 0.58, 0.54];
const TURN = Math.PI * 2;

/**
 * A skin drawn over rings of `sides` points each, from the foot up, out and over: `at` says where the point at `a` round ring `j` is, `shade` its colour. Smooth, its seam and its closed ends
 * too (a ring of no width closes it).
 */
export function skin(rings: number, sides: number, at: (j: number, a: number) => V3, shade: (j: number, a: number, i: number) => Rgb): THREE.BufferGeometry {
  const wide = sides + 1;
  const [pos, col, uv] = [new Float32Array(rings * wide * 3), new Float32Array(rings * wide * 3), new Float32Array(rings * wide * 2)];
  const point: boolean[] = [];
  for (let j = 0; j < rings; j++) {
    let across = 0;
    for (let i = 0; i <= sides; i++) {
      const a = ((i % sides) / sides) * TURN;
      const [p, c, k] = [at(j, a), shade(j, a, i % sides), (j * wide + i) * 3];
      pos.set(p, k);
      col.set(c, k);
      uv.set([(i / sides) * 0.6, j * 0.12], (j * wide + i) * 2);
      const first = j * wide * 3;
      across = Math.max(across, Math.hypot(p[0] - pos[first]!, p[1] - pos[first + 1]!, p[2] - pos[first + 2]!));
    }
    point.push(across < 1e-5);
  }
  const index: number[] = [];
  for (let j = 0; j + 1 < rings; j++) for (let i = 0; i < sides; i++) {
    const [a, b, c, d] = [j * wide + i, j * wide + i + 1, (j + 1) * wide + i + 1, (j + 1) * wide + i];
    if (!point[j]) index.push(a, d, b);
    if (!point[j + 1]) index.push(b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const n = geo.getAttribute('normal') as THREE.BufferAttribute;
  const one = (from: number[]): void => {
    const sum = from.reduce((v, k) => v.add(new THREE.Vector3().fromBufferAttribute(n, k)), new THREE.Vector3()).normalize();
    for (const k of from) n.setXYZ(k, sum.x, sum.y, sum.z);
  };
  for (let j = 0; j < rings; j++) one(point[j] ? Array.from({ length: wide }, (_, i) => j * wide + i) : [j * wide, j * wide + sides]);
  return geo;
}

/** The frame about a line's direction: two ways across it. */
function across(dir: THREE.Vector3): [THREE.Vector3, THREE.Vector3] {
  const u = new THREE.Vector3(0, 0, 1).cross(dir);
  if (u.lengthSq() < 1e-6) u.set(1, 0, 0);
  u.normalize();
  return [u, u.clone().cross(dir).normalize()];
}

/** A stem along a bent line of points, as thick at each as `thick` says and as light as `shade`. Open at its ends: they are in what it grows from and what it bears. */
function stem(line: readonly THREE.Vector3[], thick: readonly number[], sides: number, shade: (j: number) => Rgb): THREE.BufferGeometry {
  const frames = line.map((_, j) => across(line[Math.min(line.length - 1, j + 1)]!.clone().sub(line[Math.max(0, j - 1)]!).normalize()));
  return skin(line.length, sides, (j, a) => {
    const [p, [u, v], r] = [line[j]!, frames[j]!, thick[j]!];
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    return [p.x + u.x * x + v.x * y, p.y + u.y * x + v.y * y, p.z + u.z * x + v.z * y];
  }, (j) => shade(j));
}

/** A low mound with a ragged edge, what a growth stands in: `r` about (x, z), `h` high in its middle, its rim a little under the floor, none of it behind `back` (the wall's face). */
function mound(x: number, z: number, r: number, h: number, c: Rgb, seed: number, back = 0.01): THREE.BufferGeometry {
  const out = [1, 0.8, 0.5, 0.24, 0] as const;
  const edge = (a: number): number => 1 + 0.12 * Math.sin(3 * a + seed) + 0.08 * Math.sin(5 * a + seed * 1.7);
  return skin(out.length, 18, (j, a) => {
    const k = out[j]!;
    const rr = r * k * (1 + (edge(a) - 1) * k);
    return [x + Math.cos(a) * rr, -0.03 + (h + 0.03) * (1 - k * k) * (1 + 0.18 * Math.sin(4 * a + seed + j) * k), z + Math.max(back - z, Math.sin(a) * rr)];
  }, (j) => scaleRgb(c, 0.5 + 0.1 * j));
}

interface Fungus { foot: THREE.Vector3; top: THREE.Vector3; r: number; stalk: number; open: number; seed: number; light: number; pipe?: boolean }

/** How far a cap reaches under and over the top of its stalk (a pipe's bell hangs from the crook of it). */
const reachOf = (m: Fungus): [number, number] => (m.pipe ? [m.r * 1.2, m.r * 0.2] : [m.r * (0.28 + 0.3 * (1 - m.open)), m.r * (0.57 + 0.36 * (1 - m.open))]);

/** A cap: under it its gills from the stalk out to the rim, light and dark by turns, over it its flesh, duller to the crown. A young one is a bell, an old one spread. */
function capOf(m: Fungus, tone: Rgb): THREE.BufferGeometry {
  const bell = 1 - m.open;
  const form = [
    [(m.stalk / m.r) * 0.8, 0.05], [0.55, -0.02 - 0.12 * bell], [0.93, -0.08 - 0.3 * bell], [1, -0.05 - 0.28 * bell], [0.97, 0.03 - 0.2 * bell],
    [0.8, 0.17 - 0.02 * bell], [0.55, 0.28 + 0.14 * bell], [0.28, 0.35 + 0.3 * bell], [0, 0.37 + 0.36 * bell],
  ] as const;
  const light = [0, 0, 0, 0.95, 0.82, 0.66, 0.52, 0.42, 0.38] as const;
  const lean = m.top.clone().sub(m.foot).setY(0).multiplyScalar(0.35 / Math.max(0.1, m.top.y)).add(new THREE.Vector3(0, 1, 0)).normalize();
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), lean);
  const p = new THREE.Vector3();
  return skin(form.length, m.r > 0.1 ? 22 : 14, (j, a) => {
    const [r, y] = form[j]!;
    const k = r * r; // (its rim waves, its middle does not)
    const rr = r * (1 + k * (0.05 * Math.sin(2 * a + m.seed) + 0.035 * Math.sin(3 * a + m.seed * 2.3)));
    p.set(Math.cos(a) * rr, y + 0.045 * k * Math.sin(3 * a + m.seed * 1.4), Math.sin(a) * rr).multiplyScalar(m.r).applyQuaternion(turn);
    return [m.top.x + p.x, m.top.y + p.y, m.top.z + p.z];
  }, (j, _a, i) => scaleRgb(tone, m.light * (j < 3 ? (i % 2 ? 1 : 0.5) : light[j]!)));
}

/** ...and its stalk, swollen at the foot, bent a little, pale under the cap and dark at the ground. */
function stalkOf(m: Fungus, tone: Rgb): THREE.BufferGeometry {
  const t = [0, 0.1, 0.32, 0.6, 0.85, 1] as const;
  const side = new THREE.Vector3(Math.cos(m.seed), 0, Math.sin(m.seed)).multiplyScalar(Math.min(0.05, m.top.y * 0.07));
  const line = t.map((k) => m.foot.clone().lerp(m.top, k).addScaledVector(side, Math.sin(k * Math.PI)));
  line.at(-1)!.y += 0.06 * m.r; // (its end is in the cap)
  return stem(line, [1.7, 1.2, 0.95, 0.86, 0.9, 1].map((k) => k * m.stalk), m.r > 0.1 ? 9 : 6, (j) => scaleRgb(tone, 0.24 + 0.72 * t[j]! ** 2));
}

/** An Indian pipe, or the parody of one: a stalk that crooks over at its head, and the bell that nods from it. */
function pipeOf(m: Fungus, tone: Rgb): THREE.BufferGeometry {
  const [dx, dz] = [Math.cos(m.seed), Math.sin(m.seed)];
  const line = [m.foot, m.foot.clone().lerp(m.top, 0.6), ...([[0, -0.4], [0.2, 0], [0.55, -0.12], [0.7, -0.5], [0.72, -0.95], [0.72, -0.9]] as const).map(([o, y]) => m.top.clone().add(new THREE.Vector3(dx * o * m.r, y * m.r, dz * o * m.r)))];
  return stem(line, [0.3, 0.2, 0.18, 0.18, 0.24, 0.42, 0.46, 0].map((k) => k * m.r), 8, (j) => scaleRgb(tone, m.light * [0.26, 0.5, 0.7, 0.75, 0.7, 0.85, 1.05, 0.3][j]!));
}

/** Where a clump stands: the most it reaches along the wall either way, and out from it. */
const ROOM = { along: 1.3, out: 1.05 } as const;
const inRoom = (m: Fungus): void => void (m.top.x = Math.max(-ROOM.along + m.r, Math.min(ROOM.along - m.r, m.top.x)), m.top.z = Math.max(m.r * 1.1 + 0.02, Math.min(ROOM.out - m.r * 1.1, m.top.z)));

/** Moves the caps of `all` out of one another and off the stalks they would be run through by, the first holding its place, each kept where `hold` keeps it, and makes smaller what has no room. */
function apart(all: Fungus[], hold: (m: Fungus) => void, least = 0.03): Fungus[] {
  const meets = (a: Fungus, b: Fungus): boolean => {
    const [[al, ah], [bl, bh]] = [reachOf(a), reachOf(b)];
    return a.top.y + ah > b.top.y - bl && b.top.y + bh > a.top.y - al;
  };
  /** Where a's stalk is at the height of b's cap, if it passes there. */
  const passes = (a: Fungus, b: Fungus): THREE.Vector3 | null => (a.top.y > b.top.y ? a.foot.clone().lerp(a.top, (b.top.y + 0.1 * b.r) / a.top.y) : null);
  const gap = (a: Fungus, b: Fungus): { d: number; x: number; z: number } => {
    let out = { d: Infinity, x: 1, z: 0 };
    const see = (x: number, z: number, clear: number): void => { const l = Math.hypot(x, z); if (l - clear < out.d) out = { d: l - clear, x: l > 1e-4 ? x / l : 1, z: l > 1e-4 ? z / l : 0 }; };
    if (meets(a, b)) see(b.top.x - a.top.x, b.top.z - a.top.z, 1.1 * (a.r + b.r));
    const by = passes(a, b);
    if (by) see(b.top.x - by.x, b.top.z - by.z, 1.1 * b.r + 1.2 * a.stalk);
    return out;
  };
  const done: Fungus[] = [];
  for (const m of all) {
    for (let turn = 0; turn < 24; turn++) {
      hold(m);
      const worst = done.map((o) => gap(o, m)).reduce((w, g) => (g.d < w.d ? g : w), { d: Infinity, x: 1, z: 0 });
      if (worst.d >= 0) break;
      m.top.x += worst.x * (0.01 - worst.d);
      m.top.z += worst.z * (0.01 - worst.d);
    }
    hold(m);
    for (let turn = 0; turn < 12 && done.some((o) => gap(o, m).d < 0 || gap(m, o).d < 0); turn++) m.r *= 0.86;
    if (m.r > least && done.every((o) => gap(o, m).d >= 0 && gap(m, o).d >= 0)) done.push(m);
  }
  return done;
}

/** A clump of fungi: five to seven great ones splayed from one root, the tallest at the heart of it, and small ones in twos and threes to either side. */
export function clump(seed: number, tone: Rgb = PALE, soil: Rgb = [0.5, 0.5, 0.5]): Growth[] {
  const rng = createRng(seed);
  const [cx, cz, high] = [(rng() - 0.5) * 0.4, 0.46, 0.8 + 0.35 * rng()];
  const all: Fungus[] = [];
  const grow = (fx: number, fz: number, tx: number, ty: number, tz: number, r: number, open: number): void => void all.push({
    foot: new THREE.Vector3(fx, -0.02, Math.max(0.05, fz)), top: new THREE.Vector3(tx, ty, tz), r, stalk: Math.max(0.008, r * (0.15 + 0.05 * rng())), open, seed: rng() * 40, light: 0.6 + 0.25 * rng(),
  });
  const n = 5 + Math.floor(rng() * 3);
  const from = rng() * TURN;
  for (let i = 0; i < n; i++) {
    const [k, a] = [i / (n - 1), from + i * 2.4 + (rng() - 0.5) * 0.5];
    const [splay, h] = [0.06 + 0.42 * k, high * (1.05 - 0.68 * k) * (0.92 + 0.16 * rng())];
    grow(cx + Math.cos(a) * splay * 0.3, cz + Math.sin(a) * splay * 0.22, cx + Math.cos(a) * splay * 1.2, h, cz + Math.sin(a) * splay * 0.75, (0.25 - 0.1 * k) * (0.85 + 0.3 * rng()), Math.min(1, 0.95 - 0.55 * k + 0.2 * rng()));
  }
  for (const side of [-1, 1]) {
    const [sx, sz] = [side * (0.72 + 0.3 * rng()), 0.22 + 0.45 * rng()];
    const m = 3 + Math.floor(rng() * 2);
    for (let i = 0; i < m; i++) {
      const [a, r] = [rng() * TURN, 0.045 + 0.055 * rng()];
      const [x, z] = [sx + Math.cos(a) * 0.05 * i, sz + Math.sin(a) * 0.05 * i];
      grow(x, z, x + Math.cos(a) * 0.07, 0.1 + 0.24 * rng(), z + Math.sin(a) * 0.07, r, 0.2 + 0.6 * rng());
    }
  }
  const made = apart(all, inRoom);
  return [{ kind: 'soil', geo: mound(cx, cz, 0.34 + 0.08 * rng(), 0.09, soil, seed % 97) }, ...drawn(made, tone)];
}

/** Each of them as it is drawn: its cap, and its stalk. */
const drawn = (all: readonly Fungus[], tone: Rgb): Growth[] => all.flatMap((m): Growth[] => [{ kind: 'glow', geo: capOf(m, tone) }, { kind: 'faint', geo: stalkOf(m, tone) }]);

/** How far a troop of fungi reaches from its root, and how high, in metres. */
export const TROOP = { r: 1, h: 1.5 } as const;

/** A troop of fungi that stands free of any wall: the great ones splayed from one root to every side, the tallest at the heart of it, and small ones in a ring about their foot. */
export function troop(seed: number, tone: Rgb = PALE, soil: Rgb = [0.5, 0.5, 0.5]): Growth[] {
  const rng = createRng(seed);
  const from = rng() * TURN;
  const one = (a: number, foot: number, out: number, y: number, r: number, open: number): Fungus => ({
    foot: new THREE.Vector3(Math.cos(a) * foot, -0.02, Math.sin(a) * foot), top: new THREE.Vector3(Math.cos(a) * out, y, Math.sin(a) * out),
    r, stalk: Math.max(0.008, r * (0.15 + 0.05 * rng())), open, seed: rng() * 40, light: 0.6 + 0.25 * rng(),
  });
  const n = 7 + Math.floor(rng() * 3);
  const great = Array.from({ length: n }, (_, i) => {
    const k = i / (n - 1);
    const out = 0.05 + 0.62 * k;
    return one(from + i * 2.4 + (rng() - 0.5) * 0.4, out * 0.34, out, (i ? 1.06 - 0.6 * k : 1.28) * (0.94 + 0.12 * rng()), (0.3 - 0.13 * k) * (0.88 + 0.24 * rng()), Math.min(1, 0.95 - 0.5 * k + 0.2 * rng()));
  });
  const small = Array.from({ length: 9 }, (_, i) => {
    const out = 0.64 + 0.26 * rng();
    return one(from + (i / 9) * TURN + (rng() - 0.5) * 0.5, out, out + 0.04, 0.12 + 0.24 * rng(), 0.05 + 0.055 * rng(), 0.2 + 0.6 * rng());
  });
  const made = apart([...great, ...small], (m) => {
    const [far, most] = [Math.hypot(m.top.x, m.top.z), TROOP.r - 1.1 * m.r];
    if (far > most) [m.top.x, m.top.z] = [(m.top.x * most) / far, (m.top.z * most) / far];
  });
  return [{ kind: 'soil', geo: mound(0, 0, 0.5, 0.1, soil, seed % 97, -Infinity) }, ...drawn(made, tone)];
}

/** The Shunned House's "detestable parodies of toadstools and Indian pipes": `n` of them, no more than a hand or two high, about (x, z) on a floor at `y`, no further from it along z than `deep` (the depth of a step), `s` times their size. */
export function tuft(x: number, z: number, n: number, seed: number, tone: Rgb, y = 0, s = 1, deep = Infinity): THREE.BufferGeometry[] {
  const rng = createRng(Math.floor(Math.abs(seed) * 977) + 1);
  const all = Array.from({ length: n }, (): Fungus => {
    const [a, far, h, r] = [rng() * TURN, 0.35 * s * Math.sqrt(rng()), (0.08 + 0.22 * rng()) * s, (0.045 + 0.05 * rng()) * s];
    const foot = new THREE.Vector3(x + Math.cos(a) * far, 0, z + Math.max(-deep, Math.min(deep, Math.sin(a) * far)));
    return { foot, top: foot.clone().add(new THREE.Vector3(Math.cos(a) * 0.03 * s, h, 0)), r, stalk: Math.max(0.006, r * 0.2), open: 0.2 + 0.8 * rng(), seed: rng() * 40, light: 0.7 + 0.3 * rng(), pipe: rng() < 0.25 };
  }).sort((p, q) => q.r - p.r);
  const made = apart(all, (m) => void (m.top.z = Math.max(z - deep, Math.min(z + deep, m.top.z))), 0.02 * s);
  return made.flatMap((m) => (m.pipe ? [pipeOf(m, tone)] : [capOf(m, tone), stalkOf(m, tone)])).map((g) => g.translate(0, y, 0));
}

/** A shelf of fungus on a wall, or a root: `r` out from it, banded as it grew, its rim the palest. Its own middle is at its root, half of it in what it grows from. */
export function bracket(r: number, tone: Rgb, seed = 0): THREE.BufferGeometry {
  const form = [[0, -0.16], [0.6, -0.12], [0.94, -0.03], [1, 0.03], [0.93, 0.09], [0.76, 0.13], [0.58, 0.19], [0.4, 0.23], [0.22, 0.29], [0, 0.31]] as const;
  const light = [0.5, 0.72, 0.95, 1, 0.8, 0.5, 0.68, 0.42, 0.5, 0.36] as const;
  return skin(form.length, 20, (j, a) => {
    const [k, y] = form[j]!;
    const rr = r * k * (1 + 0.07 * k * Math.sin(3 * a + seed) + 0.04 * k * Math.sin(5 * a + seed * 2));
    return [Math.cos(a) * rr, r * (y + 0.04 * k * Math.sin(2 * a + seed)), Math.sin(a) * rr];
  }, (j) => scaleRgb(tone, light[j]!));
}

/** A number of its own (0 to 1) for these three. */
type Hash = (k: number, depth: number, seed: number) => number;

/** A brachiate efflorescence: coral branching and branching again, a cold light at each tip. Its foot at (u, y, v); `hash` says how it turns. */
export function efflorescence(u: number, y: number, v: number, h: number, seed: number, light: Rgb, hash: Hash): { body: THREE.BufferGeometry[]; tips: THREE.BufferGeometry[] } {
  const [body, tips]: THREE.BufferGeometry[][] = [[], []];
  const grow = (a: THREE.Vector3, dir: THREE.Vector3, len: number, r: number, depth: number): void => {
    const b = a.clone().addScaledVector(dir, len);
    const tone = (k: number): Rgb => mixRgb([LEPROUS[0] * (0.62 + k * 0.1), LEPROUS[1] * (0.6 + k * 0.1), LEPROUS[2] * 0.7], light, k >= 3 ? 0.35 : 0); // (dark at the foot, and touched by its own light at the tips)
    body.push(stem([a.clone().addScaledVector(dir, -r * 0.4), a.clone().lerp(b, 0.5), b], [r, r * 0.84, r * 0.72], depth < 2 ? 7 : 5, (j) => tone(depth + j * 0.5)));
    if (depth >= 3) { tips.push(tint(new THREE.IcosahedronGeometry(r * 1.6, 1).translate(b.x, b.y, b.z), light)); return; }
    for (let k = 0; k < (depth < 2 ? 3 : 2); k++) {
      const t = hash(k, depth, seed) * TURN;
      grow(b, new THREE.Vector3(dir.x * 0.4 + Math.cos(t) * 0.7, dir.y * 0.4 + 0.5, dir.z * 0.4 + Math.sin(t) * 0.7).normalize(), len * 0.66, r * 0.62, depth + 1);
    }
  };
  grow(new THREE.Vector3(u, y, v), new THREE.Vector3(0, 1, 0), h * 0.38, h * 0.05, 0);
  return { body, tips };
}

/** A tube of the deep's: a skin like leather flared to a lip, and down inside it a throat that shines; the great ones have a crown of feelers about the mouth. */
function tube(foot: THREE.Vector3, top: THREE.Vector3, r: number, light: Rgb, seed: number, crown: number): Growth[] {
  const up = top.clone().sub(foot).normalize();
  const [u, v] = across(up);
  const ring = (at: THREE.Vector3, k: number, a: number): V3 => { const [x, y] = [Math.cos(a) * r * k, Math.sin(a) * r * k]; return [at.x + u.x * x + v.x * y, at.y + u.y * x + v.y * y, at.z + u.z * x + v.z * y]; };
  const bend = new THREE.Vector3(Math.cos(seed), 0, Math.sin(seed)).multiplyScalar(0.03);
  const axis = (t: number): THREE.Vector3 => foot.clone().lerp(top, t).addScaledVector(bend, Math.sin(t * Math.PI));
  const [outer, inner] = [[[0, 1.25], [0.12, 0.95], [0.4, 0.86], [0.7, 0.95], [0.92, 1.12], [1, 1.36]], [[1, 1.36], [1.01, 1.16], [0.93, 0.86], [0.82, 0.62], [0.76, 0]]] as const;
  const out: Growth[] = [
    { kind: 'faint', geo: skin(outer.length, 14, (j, a) => ring(axis(outer[j]![0]), outer[j]![1] * (1 + 0.05 * Math.sin(5 * a + seed)), a), (j) => mixRgb(scaleRgb(LEPROUS, 0.34 + 0.1 * j), light, j > 3 ? 0.18 * (j - 3) : 0)) },
    { kind: 'glow', geo: skin(inner.length, 14, (j, a) => ring(axis(inner[j]![0]), inner[j]![1] * (j < 2 ? 1 + 0.05 * Math.sin(5 * a + seed) : 1), a), (j) => scaleRgb(light, [0.42, 0.62, 0.85, 0.7, 0.4][j]!)) },
  ];
  for (let i = 0; i < crown; i++) {
    const a = (i / crown) * TURN + seed;
    const [root, dir] = [new THREE.Vector3(...ring(axis(1), 1.2, a)), u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))];
    const long = r * (1.7 + 0.5 * Math.sin(seed * 3 + i * 2.1));
    const at = (t: number): THREE.Vector3 => root.clone().addScaledVector(dir, long * t).addScaledVector(up, long * (1.15 * t - 1.05 * t * t)); // (out and up, and over)
    out.push({ kind: 'glow', geo: stem([0, 0.25, 0.5, 0.75, 1].map(at), [0.17, 0.14, 0.11, 0.08, 0.01].map((k) => k * r), 5, (j) => scaleRgb(light, 0.24 + 0.17 * j)) });
  }
  return out;
}

/** The deep's garden on a hall's floor: a crust of leprous coral, tubes standing out of it whose throats shine, and an efflorescence branching at either side. */
export function reef(seed: number, light: Rgb = PALE, stone: Rgb = [0.5, 0.5, 0.5]): Growth[] {
  const rng: Rng = createRng(seed);
  const [cx, cz] = [(rng() - 0.5) * 0.3, 0.48];
  const out: Growth[] = [{ kind: 'soil', geo: mound(cx, cz, 0.46, 0.14, mixRgb(stone, LEPROUS, 0.6), seed % 89) }];
  const n = 4 + Math.floor(rng() * 3);
  const from = rng() * TURN;
  for (let i = 0; i < n; i++) {
    const [k, a] = [i / (n - 1), from + i * 2.4];
    const splay = 0.05 + 0.3 * k;
    const [x, z] = [cx + Math.cos(a) * splay * 0.7, cz + Math.sin(a) * splay * 0.5];
    const h = (0.95 - 0.6 * k) * (0.8 + 0.3 * rng());
    const r = (0.085 - 0.03 * k) * (0.85 + 0.3 * rng());
    out.push(...tube(new THREE.Vector3(x, 0, z), new THREE.Vector3(cx + Math.cos(a) * splay * 1.5, h, cz + Math.sin(a) * splay * 0.95), r, light, rng() * 40, i < 2 ? 10 : 0));
  }
  const hash: Hash = (k, d, s) => { const v = Math.sin(k * 127.1 + d * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (const side of [-1, 1]) {
    const h = 0.42 + 0.3 * rng();
    const { body, tips } = efflorescence(cx + side * (0.62 + 0.14 * rng()), -0.02, 0.4 + 0.16 * rng(), h, seed % 71 + side, light, hash);
    out.push(...body.map((geo): Growth => ({ kind: 'faint', geo })), ...tips.map((geo): Growth => ({ kind: 'glow', geo })));
  }
  return out;
}

const JELLY: Rgb = [0.5, 0.48, 0.33]; // the spawn's own light: straw in a green city, and no anomaly's hue
const SLIME: Rgb = [0.17, 0.2, 0.17];

/** An egg: a ball of jelly, its pole turned to `look`, and in it, dark, the thing that is curled there. Its back is in what it was laid on. */
function egg(at: THREE.Vector3, r: number, look: THREE.Vector3, seed: number, light: number): THREE.BufferGeometry {
  const rings = [0, 0.2, 0.38, 0.6, 0.95, 1.4, 1.9, 2.4] as const;
  const [u, v] = across(look);
  return skin(rings.length, 12, (j, a) => {
    const [s, c] = [Math.sin(rings[rings.length - 1 - j]!) * r, Math.cos(rings[rings.length - 1 - j]!) * r];
    const [x, y] = [Math.cos(a) * s, Math.sin(a) * s];
    return [at.x + u.x * x + v.x * y + look.x * c, at.y + u.y * x + v.y * y + look.y * c, at.z + u.z * x + v.z * y + look.z * c];
  }, (j, a) => {
    const ring = rings.length - 1 - j;
    const curled = ring < 2 || (ring === 2 && Math.sin(a + seed) > -0.3) || (ring === 3 && Math.sin(a + seed) > 0.72); // (its head, and a tail to one side of it)
    return curled ? scaleRgb(JELLY, 0.12) : scaleRgb(JELLY, light * (ring === 2 || ring === 3 ? 0.8 : ring < 6 ? 1 : 0.55));
  });
}

/** A clutch of the Deep Ones' eggs on a wall: laid each against its fellows in a boss of slime, the largest at the heart of it. Its middle some 1.1 m up. */
export function eggClutch(seed: number): Growth[] {
  const rng = createRng(seed);
  const [cx, cy, wide, high, deep] = [(rng() - 0.5) * 0.24, 1.08 + (rng() - 0.5) * 0.3, 0.56, 0.62, 0.13];
  const boss = (x: number, y: number): number => deep * Math.max(0, 1 - ((x - cx) / wide) ** 2 - ((y - cy) / high) ** 2);
  const [n, from] = [26 + Math.floor(rng() * 9), rng() * TURN];
  const ragged = (a: number): number => 0.78 + 0.12 * Math.sin(2 * a + seed) + 0.08 * Math.sin(5 * a + seed * 1.7);
  const eggs = Array.from({ length: n }, (_, i) => { // laid out from the middle as seeds are in a flower's head, the wider apart the nearer the heart
    const a = from + i * 2.39996;
    const far = ((i + 0.5) / n) ** 0.42 * ragged(a);
    return { x: cx + Math.cos(a) * wide * far + (rng() - 0.5) * 0.02, y: cy + Math.sin(a) * high * far + (rng() - 0.5) * 0.02, r: 0 };
  });
  for (let pass = 0; pass < 3; pass++) for (const e of eggs) { // ...and each swollen until it is pressed against another
    const near = eggs.filter((o) => o !== e).map((o) => ({ d: Math.hypot(o.x - e.x, o.y - e.y, boss(o.x, o.y) - boss(e.x, e.y)), r: o.r }));
    e.r = Math.max(0.03, Math.min(0.13, ...near.map(({ d, r }) => (r ? d * 1.05 - r : d * 0.56))));
  }
  const mat = skin(6, 22, (j, a) => {
    const k = [1.06, 0.96, 0.75, 0.5, 0.25, 0][j]!;
    const rag = 1 + 0.07 * k * Math.sin(3 * a + seed) + 0.05 * k * Math.sin(7 * a + seed * 1.3);
    return [cx - Math.cos(a) * wide * k * rag, cy + Math.sin(a) * high * k * rag, j ? deep * (1 - k * k) * 0.92 + 0.012 : -0.01];
  }, (j) => scaleRgb(SLIME, 0.6 + 0.14 * j));
  return [
    { kind: 'faint', geo: mat },
    ...eggs.map(({ x, y, r }): Growth => ({ kind: 'glow', geo: egg(new THREE.Vector3(x, y, boss(x, y) + 0.45 * r), r, new THREE.Vector3((rng() - 0.5) * 1.1, (rng() - 0.35) * 1.1, 1).normalize(), rng() * 40, 0.75 + 0.35 * rng()) })),
  ];
}
