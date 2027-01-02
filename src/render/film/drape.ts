/**
 * How cloth lies about a forearm in a film (2026-12-26, asked for: "the sleeves should fall onto his wrists naturally and physically logical", and so for whoever draws the sign).
 * A sleeve is wider than the arm in it: it comes down until it rests on the top of the wrist, what is slack hangs under it, drawn in at the sides and creased, and it slides toward
 * the elbow as the hand is lifted. All of it is told from one thing, which way is down as the arm lies now. Render only.
 */

import * as THREE from 'three';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';

/** Half of an arm's breadth `y` metres over the wrist: through the palm's way, and across it. */
const ARM = { thick: 0.0225, wide: 0.0295, grows: 0.048 };
export const armAt = (y: number): readonly [thick: number, wide: number] => [ARM.thick + ARM.grows * Math.max(0, y), ARM.wide + ARM.grows * Math.max(0, y)];

/** Metres over the wrist from where a sleeve begins to fall to where all of it does, and how far it slides, up and down the arm. */
export const HANG = { from: 0.21, to: 0.035, up: 0.02, down: 0.01 };
/** The share of its fall a sleeve has `y` metres over the wrist: none where the elbow holds it. */
export const fallAt = (y: number): number => 1 - THREE.MathUtils.smoothstep(y, HANG.to, HANG.from);

/** Down, as an arm lies: across it (0 when it stands upright, 1 when it lies), and how far what is on it slides along it. */
export interface Down {
  x: number;
  z: number;
  slide: number;
}
/** For a forearm whose hand is at -y, as `m` has it in the world. */
export function downOf(m: THREE.Matrix4, out: Down): Down {
  const e = m.elements;
  const size = Math.hypot(e[0], e[1], e[2]) || 1;
  const [x, y, z] = [-e[1] / size, -e[5] / size, -e[9] / size];
  const across = Math.hypot(x, z);
  const lies = Math.min(1, across * 1.5) / Math.max(1e-6, across); // (on an arm that is half lifted it still rests)
  out.x = x * lies;
  out.z = z * lies;
  out.slide = y > 0 ? HANG.up * y : HANG.down * y;
  return out;
}

/** How far an oval of these half-breadths goes the way (x, z). */
export const reaches = ([thick, wide]: readonly [number, number], x: number, z: number): number => Math.hypot(thick * x, wide * z);
/** The breadths `k` of the way (0..1) along such a row of them. */
export function breadthAt(along: Drape['along'], k: number): readonly [thick: number, wide: number] {
  const at = Math.min(1, Math.max(0, k)) * (along.length - 1);
  const [a, b] = [along[Math.floor(at)], along[Math.ceil(at)]];
  return [a[0] + (b[0] - a[0]) * (at % 1), a[1] + (b[1] - a[1]) * (at % 1)];
}

export interface Drape {
  /** Its half-breadths through the palm's way and across, metres, evenly from its mouth to its end up the arm. */
  along: readonly (readonly [thick: number, wide: number])[];
  /** Its outline `y` metres over the wrist, all the way round (`turn` 0..1), where it is no such oval: a sleeve's own. */
  about?: (y: number, turn: number) => readonly [x: number, z: number];
  /** How high over the world's floor the table is that it lies on. */
  rests?: number;
  /** How thick its cloth is. */
  cloth: number;
  /** From where to where along the forearm, over the wrist. */
  from: number;
  to: number;
  /** How deep its creases are, metres, and how much wider its mouth is than the rest, a share. */
  crease: number;
  flare: number;
  /** Its mouth is turned in so wide, metres, and sewn down all the way round (2027-01-02: seen from a hand's breadth off, a cuff with no hem was a strip of paper). */
  hem?: number;
  /** How far over its mouth a seam runs round it, metres. */
  seam?: number;
  /** How far in from its mouth anyone sees of it, metres: from there on it is as dark as it is in a sleeve (2027-01-02: where the coat's lay tight over a bent arm, a thread of white linen came through it). */
  shown?: number;
  /** It is part of a sleeve that is solved as cloth and goes with that (filmCloth.ts): laid once, as it hangs from an arm that hangs. */
  still?: boolean;
}

const [ROUND, ROWS, LIP] = [60, 20, 3];
/** And with a hem: a corner for every stitch and every hole between two; how far from the seam, metres, its rows lie; how far the cloth stands out that is double there, and is drawn in by the thread. */
const SEWN = { round: 136, rows: [-0.0021, -0.0012, -0.0005, 0, 0.0005, 0.0012, 0.0024], proud: 0.0006, drawn: 0.0005 } as const;

/** Whatever of cloth hangs lower than the table it lies on is laid out on that (unless the whole arm hangs beside it). `m`: where it is in the world. */
function onTable(position: Float32Array, m: THREE.Matrix4, high: number): void {
  const e = m.elements;
  if (e[13] < high) return;
  const [ux, uy, uz] = [e[1], e[5], e[9]]; // how much higher in the world each of its own ways goes
  const all = ux * ux + uy * uy + uz * uz;
  for (let n = 0; n < position.length; n += 3) {
    const short = high - (ux * position[n] + uy * position[n + 1] + uz * position[n + 2] + e[13]);
    if (short <= 0) continue;
    const up = (short * (1 - 0.04)) / all; // (what lay lowest is still lowest, by a hair)
    position[n] += ux * up;
    position[n + 1] += uy * up;
    position[n + 2] += uz * up;
  }
}

/** A sleeve's end or a cuff, as cloth that hangs from an arm: it lies as it should whenever its place in the world is found. `seed`: no two are creased alike. */
export function drape(d: Drape, tone: Rgb, material: THREE.Material, seed: number): THREE.Mesh {
  // rows of points from high inside, down to the mouth, round its lip and up the outside
  const rows: [y: number, deep: number][] = [];
  if (!d.still) rows.push([d.from + (d.to - d.from) * 0.8 + 0.0012, 1]); // (drawn in about the arm up there: nobody looks up a sleeve and out at the shoulder; one that goes with its own sleeve would come out of the folds of that)
  for (let i = 0; i <= 5; i++) rows.push([d.from + (d.to - d.from) * (1 - i / 5) * 0.8 + 0.0012, 1]);
  for (let i = 1; i < LIP; i++) rows.push([d.from + 0.0012 * (1 - Math.sin((Math.PI * i) / LIP)), 1 - i / LIP]);
  const [round, seam] = d.hem ? [SEWN.round, d.from + d.hem] : [ROUND, -1];
  const near = d.hem ? SEWN.rows.map((off) => seam + off) : [];
  const lies = Array.from({ length: ROWS + 1 }, (_, i) => d.from + 0.0012 + (d.to - d.from) * (i / ROWS)).filter((y) => near.every((at) => Math.abs(at - y) > 0.0009));
  const [first, ...others] = [...lies, ...near].sort((a, b) => a - b);
  rows.push([first, 0]);
  const sewn = rows.length + 1;
  if (d.seam) rows.push([d.from + d.seam - 0.0007, 0], [d.from + d.seam, 0.3], [d.from + d.seam + 0.0007, 0]);
  for (const y of others) rows.push([y, 0]);
  /** How far it stands out there for the cloth that is turned in under it, and the thread that draws both together. */
  const turned = (y: number): number => (d.hem ? SEWN.proud * (1 - THREE.MathUtils.smoothstep(y, seam - 0.0002, seam + 0.0016)) - SEWN.drawn * Math.exp(-(((y - seam) / 0.0006) ** 2)) : 0);
  if (d.about) rows.push([d.to + 0.0018, 0.5], [d.to + 0.0012, 1.4], [d.to - 0.003, 2.4]); // (turned up: its edge goes in to the sleeve it is turned up on, or one would see down between them)
  const count = rows.length * (round + 1);
  const [position, uv] = [new Float32Array(count * 3), new Float32Array(count * 2)];
  const index: number[] = [];
  rows.forEach(([y, deep], r) => {
    for (let i = 0; i <= round; i++) {
      const n = r * (round + 1) + i;
      uv.set([(i / round) * (d.along[0][0] + d.along[0][1]) * Math.PI, y - (deep > 0.5 ? 0.3 : 0)], n * 2);
      if (r === 0 || i === round) continue;
      const [a, b] = [n, n - round - 1];
      index.push(a, b + 1, b, a, a + 1, b + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  if (d.still) g.setAttribute('aWorn', new THREE.BufferAttribute(new Float32Array(count * 2).fill(1), 2)); // (all of it goes with the sleeve's cloth: wornCoat.ts)
  tint(g, tone);
  const colour = g.getAttribute('color');
  for (let i = 0; i < 3 * (round + 1); i++) for (let k = 0; k < 3; k++) colour.setComponent(i, k, tone[k] * (i < 2 * (round + 1) ? 0.06 : 0.4)); // (and it is dark)
  rows.forEach(([y, deep], r) => {
    const off = Math.abs(y - seam);
    if (!d.hem || deep || off > 0.0006) return;
    for (let i = 0; i <= round; i++) for (let k = 0; k < 3; k++) colour.setComponent(r * (round + 1) + i, k, tone[k] * (off > 0.0002 ? 0.78 : i % 2 ? 1.06 : 0.42)); // (a stitch, and where the next one goes in)
  });
  const { shown } = d;
  if (shown) rows.forEach(([y], r) => {
    const left = 1 - 0.94 * THREE.MathUtils.smoothstep(y - d.from, shown, shown + 0.02);
    for (let i = r * (round + 1); i < (r + 1) * (round + 1); i++) for (let k = 0; k < 3; k++) colour.setComponent(i, k, colour.getComponent(i, k) * left);
  });
  if (d.seam) for (let i = sewn * (round + 1); i < (sewn + 1) * (round + 1); i++) for (let k = 0; k < 3; k++) colour.setComponent(i, k, tone[k] * 0.74);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (d.from + d.to) / 2, 0), 0.2);

  const lay = ({ x: gx, z: gz, slide }: Down): void => {
    const m = Math.hypot(gx, gz);
    const [nx, nz] = m > 1e-4 ? [gx / m, gz / m] : [1, 0]; // down, across the arm
    rows.forEach(([y, deep], r) => {
      const mouth = 1 - THREE.MathUtils.smoothstep(y, d.from, d.from + 0.06);
      const [narrow, long] = [1 - 0.13 * m * mouth, 1 + 0.07 * m * mouth];
      const wider = 1 + d.flare * mouth;
      const broad = breadthAt(d.along, (y - d.from) / (d.to - d.from));
      const gone = Math.max(0, slide - HANG.up) * fallAt(y); // (drawn far up the arm it lies where that is broader, and must go round it there: the arm came through a cuff)
      const more = ARM.grows * gone + 0.0018 * Math.min(1, gone / 0.012);
      const [tx, tz] = [broad[0] * wider + more, broad[1] * wider + more];
      // the slack over the arm: it falls by that, until some of its upper side rests on what is in it
      const fall = Math.max(0, reaches([tx, tz], nx, nz) * long - d.cloth - reaches(armAt(y), nx, nz) - more) * m;
      for (let i = 0; i <= round; i++) {
        const a = ((i % round) / round) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const its = d.about?.(y, (i % round) / round);
        const [px, pz] = its ? [its[0] * wider, its[1] * wider] : [tx * c, tz * s];
        const low = px * nx + pz * nz; // how far down it hangs from the arm's middle...
        const side = -px * nz + pz * nx; // ...and how far aside
        const under = 0.5 + (0.5 * low) / Math.max(1e-4, reaches([tx, tz], nx, nz));
        const fold = d.crease * (0.35 + 0.65 * under * m) * (0.55 + 0.45 * mouth) * (
          Math.sin(y * 300 + 1.5 * Math.sin(a * 2 + seed) + seed * 3) * (0.55 + 0.45 * Math.sin(a * 3 + y * 60 + seed * 1.7))
          + 0.6 * Math.sin(a * 5 + y * 95 + seed * 2.3) * (0.4 + 0.6 * mouth));
        const inset = r || d.still ? 1 - (deep * d.cloth - fold - (deep ? 0 : turned(y))) / Math.max(0.01, Math.hypot(px, pz)) : 0.3;
        const [l, q] = [low * long * inset, side * narrow * inset];
        const [x, z] = [l * nx - q * nz, l * nz + q * nx];
        const n = (r * (round + 1) + i) * 3;
        position[n] = x + fall * nx;
        position[n + 1] = y + slide * fallAt(y) + 0.004 * under * m * mouth * -1; // (the mouth's under side hangs a little toward the hand)
        position[n + 2] = z + fall * nz;
      }
    });
    if (d.rests !== undefined) onTable(position, mesh.matrixWorld, d.rests);
    g.computeVertexNormals();
    const normal = g.getAttribute('normal') as THREE.BufferAttribute;
    for (let r = 0; r < rows.length; r++) { // (and where it closes on itself, one normal for both)
      const [p, q] = [r * (round + 1), r * (round + 1) + round];
      const [x, y, z] = [normal.getX(p) + normal.getX(q), normal.getY(p) + normal.getY(q), normal.getZ(p) + normal.getZ(q)];
      const l = Math.hypot(x, y, z) || 1;
      for (const v of [p, q]) normal.setXYZ(v, x / l, y / l, z / l);
    }
    g.getAttribute('position').needsUpdate = normal.needsUpdate = true;
  };

  const mesh = new THREE.Mesh(g, material);
  if (d.still) {
    lay({ x: 0, z: 0, slide: 0 });
    return mesh;
  }
  const [was, now]: [Down, Down] = [{ x: 9, z: 9, slide: 9 }, { x: 0, z: 0, slide: 0 }];
  mesh.updateMatrixWorld = (force) => {
    THREE.Mesh.prototype.updateMatrixWorld.call(mesh, force);
    downOf(mesh.matrixWorld, now);
    now.slide = (mesh.userData.up as number | undefined) ?? now.slide; // (a shirt's sleeve goes up the arm as far as the coat's over it does: wornCoat.ts)
    if (Math.hypot(now.x - was.x, now.z - was.z, (now.slide - was.slide) * 20) < 0.004) return;
    Object.assign(was, now);
    lay(now);
  };
  return mesh;
}
