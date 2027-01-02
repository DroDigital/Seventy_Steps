/**
 * Bare shins and feet for whoever goes down the stair in a nightshirt (2027-01-02, asked for: "make them better in every way"; they went in shoes and trousers). One form, modelled here as the forms under the
 * skin are: a shin with the calf behind it, the ankle's two knuckles, the heel and its tendon, an instep, the ball and five toes, all run into each other. It bends at the ankle and at the ball, where a shoe does
 * not: the toes stay flat on a step while the heel comes up. Metres; the left one, the right its mirror; from the ankle's joint, which is as high over the sole as the figure's own. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import type { Actor } from './filmCast';
import { smoothMaterial } from './fine';
import { casts } from './setKit';

const SOLE = -0.07; // under the ankle
const BALL = { y: -0.061, z: 0.105 } as const; // where the toes bend (filmReach.ts `ankleOver`)
const KNEE = 0.39; // over it
const TOES = [
  // from the ball to the tip: across, along; how thick at either
  [[-0.0235, 0.116], [-0.0225, 0.168], 0.0142, 0.0118], [[-0.0045, 0.122], [-0.0025, 0.1735], 0.0098, 0.0083], [[0.0105, 0.119], [0.0135, 0.1655], 0.0093, 0.0079], [[0.0235, 0.112], [0.0275, 0.1535], 0.0089, 0.0076], [[0.0355, 0.1], [0.0395, 0.1365], 0.0088, 0.0077],
] as const;

const near = (x: number): number => Math.min(1, Math.max(0, x));
/** Two forms run into each other over `k` metres. */
const into = (a: number, b: number, k: number): number => {
  const h = Math.max(0, 1 - Math.abs(a - b) / k);
  return Math.min(a, b) - (h * h * k) / 4;
};
type P = readonly [x: number, y: number, z: number];
/** A bone with its flesh: round, from `a` as thick as `ra` to `b`, `rb`. */
function limb(x: number, y: number, z: number, a: P, b: P, ra: number, rb: number): number {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const k = near(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz));
  return Math.hypot(x - a[0] - bx * k, y - a[1] - by * k, z - a[2] - bz * k) - ra - (rb - ra) * k;
}
function ball(x: number, y: number, z: number, at: P, r: P): number {
  const [dx, dy, dz] = [(x - at[0]) / r[0], (y - at[1]) / r[1], (z - at[2]) / r[2]];
  const far = Math.hypot(dx, dy, dz);
  return (far - 1) * Math.min(r[0], r[1], r[2]);
}

/** How far a place is off it. */
function off(x: number, y: number, z: number): number {
  let d = limb(x * 1.04, y, z, [0, -0.004, -0.006], [0, 0.11, -0.01], 0.0335, 0.0365);
  d = into(d, limb(x, y, z, [0.002, 0.11, -0.008], [0.003, 0.33, -0.004], 0.0375, 0.0465), 0.05); // (under a knee a shin is some millimetres broader than that: there it is in the shirt, and would be through it as the legs pass each other)
  if (y > 0.05) return into(d, limb(x, y, z, [0.006, 0.16, -0.026], [0.004, 0.29, -0.032], 0.032, 0.039), 0.05);
  d = into(d, limb(x, y, z, [0, -0.035, -0.046], [0, 0.085, -0.036], 0.011, 0.0125), 0.026); // the tendon
  d = into(d, ball(x, y, z, [0.034, -0.007, -0.01], [0.0125, 0.0155, 0.0125]), 0.014);
  d = into(d, ball(x, y, z, [-0.034, 0.003, -0.002], [0.0125, 0.0155, 0.0135]), 0.014);
  let foot = ball(x, y, z, [0, -0.0445, -0.03], [0.0315, 0.03, 0.036]);
  foot = into(foot, limb(x, y, z, [0.002, -0.008, 0.008], [-0.007, -0.0455, 0.088], 0.0325, 0.0225), 0.03); // the instep
  foot = into(foot, limb(x, y, z, [0.012, -0.05, -0.012], [0.031, -0.0555, 0.088], 0.0225, 0.0165), 0.03);
  foot = into(foot, limb(x, y, z, [-0.01, -0.043, 0.0], [-0.0235, -0.0525, 0.1], 0.024, 0.0185), 0.028);
  foot = into(foot, limb(x, y, z, [-0.022, -0.054, 0.104], [0.03, -0.0565, 0.094], 0.017, 0.0142), 0.02); // the ball
  d = into(d, foot, 0.03);
  let toes = 1;
  for (const [a, b, ra, rb] of TOES) {
    const toe = limb(x, y, z, [a[0], SOLE + ra + 0.0025, a[1]], [b[0], SOLE + rb, b[1]], ra, rb);
    toes = into(toes, toe, 0.0035);
  }
  d = into(d, toes, 0.011);
  const under = SOLE - y; // it stands on what it stands on
  const flat = Math.max(0, 1 - Math.abs(d - under) / 0.008);
  return Math.max(d, under) + (flat * flat * 0.008) / 4;
}

/** Of a place on it: skin where it is rubbed, on a bone or cold is redder, and its toes end in nails. */
function toned(x: number, y: number, z: number, n: THREE.Vector3): Rgb {
  let red = 0.55 * near(1 - Math.hypot(x, y + 0.045, z + 0.05) / 0.04) + 0.5 * near(1 - Math.abs(Math.hypot(Math.abs(x) - 0.036, y + 0.002) / 0.02)) * (z < 0.02 && y > -0.03 ? 1 : 0);
  red = Math.max(red, 0.6 * near((z - 0.1) / 0.06));
  let nail = 0;
  for (const [, b, , rb] of TOES) if (n.y > 0.45 && Math.abs(x - b[0]) < rb * 0.72 && Math.abs(z - b[1] - rb * 0.35) < rb * 0.75 && y > SOLE + rb) nail = 1;
  const sole = near((SOLE + 0.006 - y) / 0.006);
  const [light, warm] = [1 + 0.16 * nail - 0.25 * sole, red * (1 - 0.6 * nail)];
  return [light * (1 + 0.03 * warm), light * (1 - 0.2 * warm), light * (1 - 0.24 * warm)];
}

interface Form {
  rest: Float32Array;
  ways: Float32Array;
  tone: Float32Array;
  index: number[];
  foot: Float32Array; // how much of each corner goes with the foot, and...
  toes: Float32Array; // ...with its toes
  moves: Uint32Array; // the corners that go with more than the shin
}
const made = new Map<number, Form>();

/** The form as a net of faces about `cell` metres wide: a corner in every cell its skin goes through, in the middle of where that crosses the cell's edges. */
function formOf(cell: number): Form {
  const known = made.get(cell);
  if (known) return known;
  const [lo, hi] = [[-0.068, -0.078, -0.094], [0.068, KNEE, 0.196]] as const;
  const [nx, ny, nz] = [0, 1, 2].map((e) => Math.ceil((hi[e] - lo[e]) / cell) + 1);
  const at = (i: number, j: number, k: number): number => (i * ny + j) * nz + k;
  const field = new Float32Array(nx * ny * nz).fill(1);
  for (let j = 0; j < ny; j++) {
    const y = lo[1] + j * cell;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const z = lo[2] + k * cell;
      if (y > 0.06 && z > 0.07) continue;
      field[at(i, j, k)] = off(lo[0] + i * cell, y, z);
    }
  }
  const corner = new Int32Array(nx * ny * nz).fill(-1);
  const [pos, index]: [number[], number[]] = [[], []];
  const STEPS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const;
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
    let [n, x, y, z] = [0, 0, 0, 0];
    for (const [a, b, c] of STEPS) for (let u = 0; u < 2; u++) for (let v = 0; v < 2; v++) {
      const [p, q, r] = a ? [0, u, v] : b ? [u, 0, v] : [u, v, 0];
      const [f, g] = [field[at(i + p, j + q, k + r)], field[at(i + p + a, j + q + b, k + r + c)]];
      if (f < 0 === g < 0) continue;
      const t = f / (f - g);
      n++;
      x += i + p + a * t;
      y += j + q + b * t;
      z += k + r + c * t;
    }
    if (!n) continue;
    corner[at(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (x / n) * cell, lo[1] + (y / n) * cell, lo[2] + (z / n) * cell);
  }
  for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) {
    const f = field[at(i, j, k)];
    for (const [a, b, c] of STEPS) {
      const g = field[at(i + a, j + b, k + c)];
      if (f < 0 === g < 0) continue;
      const round = a ? [at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k)] : b ? [at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1)] : [at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k)];
      const [p, q, r, s] = round.map((n) => corner[n]);
      if (Math.min(p, q, r, s) < 0) continue;
      if (f < 0) index.push(p, q, r, p, r, s);
      else index.push(p, r, q, p, s, r);
    }
  }
  const count = pos.length / 3;
  const [rest, ways, tone, foot, toes] = [Float32Array.from(pos), new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count), new Float32Array(count)];
  const n = new THREE.Vector3();
  const H = 5e-4;
  for (let v = 0; v < count; v++) {
    const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
    n.set(off(x + H, y, z) - off(x - H, y, z), off(x, y + H, z) - off(x, y - H, z), off(x, y, z + H) - off(x, y, z - H)).normalize().toArray(ways, v * 3);
    tone.set(toned(x, y, z, n), v * 3);
    foot[v] = THREE.MathUtils.smoothstep(-y * 0.85 + z * 0.45, -0.03, 0.026);
    toes[v] = THREE.MathUtils.smoothstep(z, BALL.z - 0.012, BALL.z + 0.014);
  }
  const moves = Uint32Array.from([...foot.keys()].filter((v) => foot[v] > 0));
  const form = { rest, ways, tone, index, foot, toes, moves };
  made.set(cell, form);
  return form;
}

/** Gives somebody bare shins and feet of this colour, and toes that bend; what is drawn of them goes with their joints when `lay` is called, once they stand as they are to. */
export function barefoot(a: Actor, tone: Rgb, close: boolean): { lay(): void } {
  const { f } = a;
  const form = formOf(close ? 0.004 : 0.008);
  const count = form.foot.length;
  const material = smoothMaterial([0.16, 13, 0.35], 0.06);
  const both = (['R', 'L'] as const).map((side) => {
    const s = side === 'R' ? -1 : 1;
    const [knee, ankle] = side === 'R' ? [f.kneeR, f.footR] : [f.kneeL, f.footL];
    const toe = new THREE.Group();
    toe.position.set(0, BALL.y, BALL.z);
    ankle.add(toe);
    if (side === 'R') f.toeR = toe;
    else f.toeL = toe;
    const g = new THREE.BufferGeometry();
    const [pos, nor] = [new Float32Array(count * 3), new Float32Array(count * 3)];
    const colour = new Float32Array(count * 3);
    for (let v = 0; v < count * 3; v++) {
      const mirrored = v % 3 === 0 ? s : 1;
      pos[v] = form.rest[v] * mirrored + ankle.position.getComponent(v % 3);
      nor[v] = form.ways[v] * mirrored;
      colour[v] = form.tone[v] * tone[v % 3];
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    g.setIndex(s > 0 ? form.index : form.index.map((_, i, all) => all[i - (i % 3) + [0, 2, 1][i % 3]]));
    const mesh = casts(new THREE.Mesh(g, material));
    mesh.name = 'bare foot';
    mesh.frustumCulled = false;
    knee.add(mesh);
    return { s, ankle, toe, g, pos, nor };
  });
  const [p, q, n, m] = Array.from({ length: 4 }, () => new THREE.Vector3());
  return {
    lay() {
      for (const { s, ankle, toe, g, pos, nor } of both) {
        for (const v of form.moves) {
          const o = v * 3;
          p.set(form.rest[o] * s, form.rest[o + 1], form.rest[o + 2]);
          n.set(form.ways[o] * s, form.ways[o + 1], form.ways[o + 2]);
          const [foot, toes] = [form.foot[v], form.toes[v]];
          q.copy(p);
          m.copy(n);
          if (toes > 0) {
            q.sub(toe.position).applyQuaternion(toe.quaternion).add(toe.position).lerp(p, 1 - toes);
            m.applyQuaternion(toe.quaternion).lerp(n, 1 - toes);
          }
          q.applyQuaternion(ankle.quaternion).lerp(p, 1 - foot).add(ankle.position).toArray(pos, o);
          m.applyQuaternion(ankle.quaternion).lerp(n, 1 - foot).normalize().toArray(nor, o);
        }
        g.getAttribute('position').needsUpdate = true;
        g.getAttribute('normal').needsUpdate = true;
      }
    },
  };
}
