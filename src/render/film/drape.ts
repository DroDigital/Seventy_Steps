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

/** Metres a sleeve comes down to rest on what is in it, where down is (x, z) across the arm. */
export type Falls = (x: number, z: number) => number;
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
  /** How far the sleeve it is sewn to falls (`hungSleeves`), by which way is down; none: it falls by its own slack alone. */
  falls?: Falls;
  /** How far the forearm is turned about its length, radians: a sleeve goes with that at the wrist, and less and less toward the elbow. */
  turned?: () => number;
  /** What lies between it and the arm, metres: a cuff in a coat's sleeve. */
  over?: number;
}

/** The share of a sleeve `y` metres over the wrist that the elbow keeps from turning with the wrist (as the world's people are bound: figureGrip.ts). */
const keptAt = (y: number): number => 0.75 * THREE.MathUtils.smoothstep(y, 0.03, 0.19);

const [ROUND, ROWS, LIP] = [60, 20, 3];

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
  rows.push([d.from + (d.to - d.from) * 0.8 + 0.0012, 1]); // (drawn in about the arm up there: nobody looks up a sleeve and out at the shoulder)
  for (let i = 0; i <= 5; i++) rows.push([d.from + (d.to - d.from) * (1 - i / 5) * 0.8 + 0.0012, 1]);
  for (let i = 1; i < LIP; i++) rows.push([d.from + 0.0012 * (1 - Math.sin((Math.PI * i) / LIP)), 1 - i / LIP]);
  for (let i = 0; i <= ROWS; i++) rows.push([d.from + 0.0012 + (d.to - d.from) * (i / ROWS), 0]);
  if (d.about) rows.push([d.to + 0.0018, 0.5], [d.to + 0.0012, 1.4], [d.to - 0.004, 5]); // (turned up: its edge goes in to the sleeve it is turned up on, or one would see down between them)
  const count = rows.length * (ROUND + 1);
  const [position, uv] = [new Float32Array(count * 3), new Float32Array(count * 2)];
  const index: number[] = [];
  rows.forEach(([y, deep], r) => {
    for (let i = 0; i <= ROUND; i++) {
      const n = r * (ROUND + 1) + i;
      uv.set([(i / ROUND) * (d.along[0][0] + d.along[0][1]) * Math.PI, y - (deep > 0.5 ? 0.3 : 0)], n * 2);
      if (r === 0 || i === ROUND) continue;
      const [a, b] = [n, n - ROUND - 1];
      index.push(a, b + 1, b, a, a + 1, b + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  tint(g, tone);
  const colour = g.getAttribute('color');
  for (let i = 0; i < 3 * (ROUND + 1); i++) for (let k = 0; k < 3; k++) colour.setComponent(i, k, tone[k] * (i < 2 * (ROUND + 1) ? 0.06 : 0.4)); // (and it is dark)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (d.from + d.to) / 2, 0), 0.2);

  const lay = ({ x: gx, z: gz, slide }: Down, turn: number): void => {
    const m = Math.hypot(gx, gz);
    const [nx, nz] = m > 1e-4 ? [gx / m, gz / m] : [1, 0]; // down, across the arm
    rows.forEach(([y, deep], r) => {
      const mouth = 1 - THREE.MathUtils.smoothstep(y, d.from, d.from + 0.06);
      const [narrow, long] = [1 - 0.13 * m * mouth, 1 + 0.07 * m * mouth];
      const wider = 1 + d.flare * mouth;
      const broad = breadthAt(d.along, (y - d.from) / (d.to - d.from));
      const [tx, tz] = [broad[0] * wider, broad[1] * wider];
      // the slack over the arm: it falls by that, until some of its upper side rests on what is in it
      const [rise, wide] = [reaches(armAt(y), nx, nz) + (d.over ?? 0), reaches(armAt(y), -nz, nx) + (d.over ?? 0)];
      let own = Math.max(0, reaches([tx, tz], nx, nz) * long - d.cloth - rise);
      if (d.about) {
        own = 1;
        for (let i = 0; i < ROUND; i++) {
          const [px, pz] = d.about(y, i / ROUND);
          const [up, aside] = [-(px * nx + pz * nz) * wider * long - d.cloth, ((pz * nx - px * nz) * wider * narrow) / wide];
          if (up > 0 && Math.abs(aside) < 0.95) own = Math.min(own, up - rise * Math.sqrt(1 - aside * aside));
        }
        own = own === 1 ? 0 : Math.max(0, own);
      }
      const sewn = d.falls === undefined ? own : d.falls(nx, nz) * fallAt(y);
      const fall = (own * mouth + sewn * (1 - mouth)) * m;
      const kept = turn ? keptAt(y) : 0;
      const [stays, goes] = [1 - kept + kept * Math.cos(turn), kept * Math.sin(turn)];
      for (let i = 0; i <= ROUND; i++) {
        const a = ((i % ROUND) / ROUND) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const its = d.about?.(y, (i % ROUND) / ROUND);
        const [px, pz] = its ? [its[0] * wider, its[1] * wider] : [tx * c, tz * s];
        const low = px * nx + pz * nz; // how far down it hangs from the arm's middle...
        const side = -px * nz + pz * nx; // ...and how far aside
        const under = 0.5 + (0.5 * low) / Math.max(1e-4, reaches([tx, tz], nx, nz));
        const fold = d.crease * (0.35 + 0.65 * under * m) * (0.55 + 0.45 * mouth) * (
          Math.sin(y * 300 + 1.5 * Math.sin(a * 2 + seed) + seed * 3) * (0.55 + 0.45 * Math.sin(a * 3 + y * 60 + seed * 1.7))
          + 0.6 * Math.sin(a * 5 + y * 95 + seed * 2.3) * (0.4 + 0.6 * mouth));
        const inset = r ? 1 - (deep * d.cloth - fold) / Math.max(0.01, Math.hypot(px, pz)) : 0.3;
        const [l, q] = [low * long * inset, side * narrow * inset];
        const [x, z] = [l * nx - q * nz, l * nz + q * nx];
        const n = (r * (ROUND + 1) + i) * 3;
        position[n] = x * stays - z * goes + fall * nx;
        position[n + 1] = y + slide * fallAt(y) + 0.004 * under * m * mouth * -1; // (the mouth's under side hangs a little toward the hand)
        position[n + 2] = z * stays + x * goes + fall * nz;
      }
    });
    if (d.rests !== undefined) onTable(position, mesh.matrixWorld, d.rests);
    g.computeVertexNormals();
    const normal = g.getAttribute('normal') as THREE.BufferAttribute;
    for (let r = 0; r < rows.length; r++) { // (and where it closes on itself, one normal for both)
      const [p, q] = [r * (ROUND + 1), r * (ROUND + 1) + ROUND];
      const [x, y, z] = [normal.getX(p) + normal.getX(q), normal.getY(p) + normal.getY(q), normal.getZ(p) + normal.getZ(q)];
      const l = Math.hypot(x, y, z) || 1;
      for (const v of [p, q]) normal.setXYZ(v, x / l, y / l, z / l);
    }
    g.getAttribute('position').needsUpdate = normal.needsUpdate = true;
  };

  const mesh = new THREE.Mesh(g, material);
  const [was, now]: [Down, Down] = [{ x: 9, z: 9, slide: 9 }, { x: 0, z: 0, slide: 0 }];
  let turnedWas = 9;
  mesh.updateMatrixWorld = (force) => {
    THREE.Mesh.prototype.updateMatrixWorld.call(mesh, force);
    downOf(mesh.matrixWorld, now);
    const turn = d.turned?.() ?? 0;
    if (Math.hypot(now.x - was.x, now.z - was.z, (now.slide - was.slide) * 20, turn - turnedWas) < 0.004) return;
    Object.assign(was, now);
    turnedWas = turn;
    lay(now, turn);
  };
  return mesh;
}
