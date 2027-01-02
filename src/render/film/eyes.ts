/**
 * The investigator's eyes in a film (2027-01-02; what they are like: eyeForm.ts): the skin of his own face about each is cut finer, laid over the ball as lids and opened, each lid gets its edge and its
 * lashes, and behind them stands the ball. All of it is one with his body: it is lit, and casts, and goes with his head as the rest of that does. Where his eyes go and how far they are shut is told each
 * frame, and only what moves is laid anew. Beyond the brow, the nose and the cheek his face is as it was. Render only.
 */

import * as THREE from 'three';
import { AT_REST, ballAt, between, column, EYE, EYES_AT as AT, lidAt, lowerEdge, outside, share, smooth, upperEdge, type Looks } from './eyeForm';
import type { Figure } from '../figures';
import { cutAway, divided } from './finer';

const FACE = [-42, 36] as const; // how far back and how far out from there what is his face lies: the brim of his hat hangs before his eyes
const FINE = [1.7, 0.85] as const; // how long an edge is at the most about his eyes, and on his lids
const REACH = 6; // how far down a lower lid what its edge does is felt
const H = 0.3; // over how much a slope is measured
const ABOUT = [7, 18] as const; // within how far of an eye his face, whose own faces are as long as that, is rubbed smooth, and where no longer
const [CELL, WIDE, TALL] = [0.7, 84, 76]; // what is measured of his face about an eye, and in how many steps
const [LEFT, FOOT] = [-30, -27]; // from where on

const LASHES = [
  { count: 46, long: 5.4, thick: 0.13, from: 0.1, to: 0.985, down: -0.42, curl: 0.17 },
  { count: 19, long: 2.3, thick: 0.065, from: 0.34, to: 0.95, down: -0.62, curl: 0.05 },
] as const;
const DRAWN = [[0.3, 1.1], [0.1, 0.3]] as const; // from where on, millimetres to a pixel, the upper lashes are no longer made out one by one, and where they are but the dark edge of a lid; and the lower, which are finer, and are gone there (from below, end on, they were a row of dots)
const JOINTS = 4; // of a lash
const ROUND = 3;
const ACROSS = 4; // points across the edge of a lid
const LONG = 56; // and along it
const [RINGS, TURNS] = [18, 52]; // the ball's
const [SKIN, BALL, LASH, EDGE] = [0, 1, 2, 3]; // what a corner is, as shaders/wetEyes.ts tells them apart

/** What an eye of his is made of: from which corner of his body on, and how many of them. */
export interface EyeParts {
  readonly skin: readonly [first: number, count: number];
  readonly edges: readonly [first: number, count: number];
  readonly ball: readonly [first: number, count: number];
  readonly lashes: readonly [first: number, count: number];
}
export interface Eyes {
  /** Has his right eye stand so, and his left, for a lens that makes out so many millimetres of them. */
  stand(right: Looks, left: Looks, fine?: number): void;
  readonly parts: readonly EyeParts[];
}

/** Some number from nought to one that is always the same for the same. */
const dice = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Where a corner is by an eye (eyeForm.ts), of a body's form: `i` 0 his right one, 1 his left. */
const placed = (g: THREE.BufferGeometry, i: number): ((v: number) => readonly [x: number, y: number, z: number]) => {
  const [pos, way] = [g.getAttribute('position'), i ? 1 : -1];
  return (v) => [(pos.getX(v) * 1000 - AT[i][0]) * way, pos.getY(v) * 1000 - AT[i][1], pos.getZ(v) * 1000 - EYE.flat];
};
const near = (g: THREE.BufferGeometry, i: number, is: (x: number, y: number) => boolean): ((v: number) => boolean) => {
  const at = placed(g, i);
  return (v) => {
    const [x, y, z] = at(v);
    return z > FACE[0] && z < FACE[1] && Math.abs(x) < 30 && Math.abs(y) < 30 && is(x, y);
  };
};

/** What is told of his face about an eye step by step: read between them, with no edge at any. */
const read = (map: Float32Array, x: number, y: number): number => {
  const [u, v] = [Math.min(WIDE - 2, Math.max(1, (x - LEFT) / CELL)), Math.min(TALL - 2, Math.max(1, (y - FOOT) / CELL))];
  const [i, j] = [Math.round(u), Math.round(v)];
  const parts = (t: number): number[] => [0.5 * (0.5 - t) ** 2, 0.75 - t * t, 0.5 * (0.5 + t) ** 2];
  const [across, up] = [parts(u - i), parts(v - j)];
  let sum = 0;
  for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) sum += across[a] * up[b] * map[(j + b - 1) * WIDE + i + a - 1];
  return sum;
};

/** How far his face stands out about an eye, as his model has it, the edges of its faces rubbed down. */
function faceAbout(g: THREE.BufferGeometry, i: number): Float32Array {
  const at = placed(g, i);
  const index = g.index!.array;
  let map = new Float32Array(WIDE * TALL).fill(-99);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [at(index[t]), at(index[t + 1]), at(index[t + 2])];
    if ([a, b, c].some(([x, y, z]) => z < FACE[0] || z > FACE[1] || Math.abs(x) > 60 || Math.abs(y) > 60)) continue;
    const area = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(area) < 1e-6) continue;
    const step = (v: number, from: number): number => (v - from) / CELL;
    const [x0, x1] = [Math.max(0, Math.ceil(step(Math.min(a[0], b[0], c[0]), LEFT))), Math.min(WIDE - 1, Math.floor(step(Math.max(a[0], b[0], c[0]), LEFT)))];
    const [y0, y1] = [Math.max(0, Math.ceil(step(Math.min(a[1], b[1], c[1]), FOOT))), Math.min(TALL - 1, Math.floor(step(Math.max(a[1], b[1], c[1]), FOOT)))];
    for (let q = y0; q <= y1; q++) for (let p = x0; p <= x1; p++) {
      const [x, y] = [LEFT + p * CELL, FOOT + q * CELL];
      const k = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / area;
      const l = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / area;
      if (k < -1e-4 || l < -1e-4 || k + l > 1.0001) continue;
      map[q * WIDE + p] = Math.max(map[q * WIDE + p], k * a[2] + l * b[2] + (1 - k - l) * c[2]);
    }
  }
  const reach = Math.ceil(5.5 / CELL);
  for (const by of [1, WIDE]) {
    const out = new Float32Array(map.length);
    for (let v = 0; v < map.length; v++) {
      const [place, end] = by === 1 ? [v % WIDE, WIDE] : [Math.floor(v / WIDE), TALL];
      let [sum, n] = [0, 0];
      for (let d = -reach; d <= reach; d++) {
        if (place + d < 0 || place + d >= end || map[v + d * by] < -98) continue;
        const k = Math.exp(-((d * CELL) ** 2) / (2 * 2.1 ** 2));
        [sum, n] = [sum + k * map[v + d * by], n + k];
      }
      out[v] = n ? sum / n : -99;
    }
    map = out;
  }
  return map;
}

/** How much of the light about it a place about his eyes has: what stands up from it within a finger's breadth takes the rest. */
function lightOn(heights: Float32Array): Float32Array {
  const out = new Float32Array(heights.length);
  const WAYS = 16;
  for (let j = 0; j < TALL; j++) for (let i = 0; i < WIDE; i++) {
    const z = heights[j * WIDE + i];
    let sum = 0;
    for (let a = 0; a < WAYS; a++) {
      const [dx, dy] = [Math.cos((a / WAYS) * 2 * Math.PI), Math.sin((a / WAYS) * 2 * Math.PI)];
      let high = 0;
      for (let far = CELL * 1.5; far < 9; far *= 1.45) {
        const [x, y] = [Math.round(i + (dx * far) / CELL), Math.round(j + (dy * far) / CELL)];
        if (x < 0 || y < 0 || x >= WIDE || y >= TALL) break;
        high = Math.max(high, (heights[y * WIDE + x] - z) / far);
      }
      sum += 1 / (1 + high * high); // (of the light that comes evenly from before it)
    }
    out[j * WIDE + i] = sum / WAYS;
  }
  return out;
}

/** `g`, and after its corners one more for each of `like`, which is as that one is. */
function grown(g: THREE.BufferGeometry, like: Uint32Array): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  const first = g.getAttribute('position').count;
  for (const name of Object.keys(g.attributes)) {
    const was = g.getAttribute(name) as THREE.BufferAttribute;
    const n = was.itemSize;
    const array = new (was.array.constructor as new (n: number) => THREE.TypedArray)((first + like.length) * n);
    array.set(was.array.subarray(0, first * n) as never);
    for (let v = 0; v < like.length; v++) for (let k = 0; k < n; k++) array[(first + v) * n + k] = was.array[like[v] * n + k];
    out.setAttribute(name, new THREE.BufferAttribute(array, n, was.normalized));
  }
  out.boundingSphere = g.boundingSphere;
  out.boundingBox = g.boundingBox;
  return out;
}

/** Gives him eyes: once the rest of his body is as it stays, and before anything hangs on it. */
export function eyed(f: Figure): Eyes {
  const skin = f.skin!;
  const about = (x: number, y: number): boolean => outside(column(x), y) < ABOUT[1];
  const lids = (x: number, y: number): boolean => share(column(x), y) > 0.6 && outside(column(x), y) < 6.5;
  const faceAt = [0, 1].map((i) => faceAbout(skin.mesh.geometry, i));
  for (const [most, is] of [[FINE[0], about], [FINE[1], lids]] as const) for (const i of [0, 1]) {
    const g = skin.mesh.geometry;
    skin.mesh.geometry = divided(g, near(g, i, is), most / 1000);
  }
  cutAway(f, (g) => {
    const both = [0, 1].map((i) => ({ at: placed(g, i), is: near(g, i, about) }));
    return (v) => {
      for (const { at, is } of both) {
        if (!is(v)) continue;
        const [x, y] = at(v);
        return outside(column(x), y);
      }
      return 9;
    };
  });
  const was = skin.mesh.geometry;
  const first = was.getAttribute('position').count;
  const used = new Set(was.index!.array as Iterable<number>);
  const cheek = [...used].find(near(was, 0, (x, y) => Math.abs(x) < 3 && y < -13 && y > -18))!;
  const his = [0, 1].map((i) => [...used].filter(near(was, i, about)));
  const [edges, ball] = [2 * (LONG + 1) * ACROSS, RINGS * TURNS + 1];
  const lashes = LASHES.reduce((sum, { count }) => sum + count, 0) * (JOINTS + 1) * ROUND;
  const starts = [first, first + his[0].length + edges + ball + lashes];
  // all that moves lies together after the rest, each eye's after the other's: so little is sent anew with every look
  const g = grown(was, Uint32Array.from(his.flatMap((corners) => [...corners, ...new Array<number>(edges + ball + lashes).fill(cheek)])));
  const now = Uint32Array.from({ length: first }, (_, v) => v);
  his.forEach((corners, i) => corners.forEach((v, n) => (now[v] = starts[i] + n)));
  const faces: number[] = Array.from(was.index!.array, (v) => now[v]);
  const all = g.getAttribute('position').count;
  const [pos, nrm, tint, bone, weight, loose, under] = ['position', 'normal', 'color', 'aSkinIndex', 'aSkinWeight', 'aLoose', 'aUnder'].map((name) => g.getAttribute(name) as THREE.BufferAttribute);
  const [head, hat] = ['head', 'hat'].map((name) => skin.names.indexOf(name));
  for (let v = first; v < all; v++) for (let k = 0; k < 4; k++) if (bone.getComponent(v, k) === hat) bone.setComponent(v, k, head); // (his brow goes with his head, and not with what he wears on it)
  const is = new THREE.BufferAttribute(new Float32Array(all * 2), 2);
  g.setAttribute('aEye', is);
  const sides = [0, 1].map((i) => {
    const way = i ? 1 : -1;
    const at = placed(g, i);
    const skin0 = starts[i];
    const edge0 = skin0 + his[i].length;
    const ball0 = edge0 + edges;
    const lash0 = ball0 + ball;
    const end = lash0 + lashes;
    for (let v = edge0; v < end; v++) {
      bone.setXYZW(v, head, head, head, head);
      weight.setXYZW(v, 1, 0, 0, 0);
      loose.setXYZW(v, 0, 0, 0, 0);
      under.setX(v, 0);
      is.setXY(v, v < ball0 ? EDGE : v < lash0 ? BALL : LASH, 1);
    }
    const [places, ways] = [pos.array as Float32Array, nrm.array as Int8Array];
    const put = (v: number, x: number, y: number, z: number): void => {
      places[v * 3] = (x * way + AT[i][0]) / 1000;
      places[v * 3 + 1] = (y + AT[i][1]) / 1000;
      places[v * 3 + 2] = (z + EYE.flat) / 1000;
    };
    const face = (v: number, x: number, y: number, z: number): void => {
      const l = 127 / (Math.hypot(x, y, z) || 1);
      ways[v * nrm.itemSize] = Math.round(x * way * l);
      ways[v * nrm.itemSize + 1] = Math.round(y * l);
      ways[v * nrm.itemSize + 2] = Math.round(z * l);
    };
    const wind = (a: number, b: number, c: number): void => void (way > 0 ? faces.push(a, b, c) : faces.push(a, c, b));

    // his own skin: where each corner of it was, how his face slopes there, and how much of that is rubbed smooth
    const own = his[i].map((_, n) => {
      const v = skin0 + n;
      const [x, y0, z] = at(v);
      const [c, beside] = [column(x), column(x + H)];
      const [high, low] = [upperEdge(c, AT_REST), lowerEdge(c, AT_REST)];
      const over = y0 > (high + low) / 2;
      const within = x > EYE.nose[0] && x < EYE.temple[0];
      const y = within && Math.abs(outside(c, y0)) < 0.05 ? (over ? high : low) : y0; // (where it is cut, to a hair)
      const rubbed = 1 - smooth(ABOUT[0], ABOUT[1], outside(c, y));
      const up = Math.max(0.24, nrm.getZ(v));
      const [sx, sy] = [(-nrm.getX(v) * way) / up, -nrm.getY(v) / up];
      const face_ = (px: number, py: number): number => between(z + sx * (px - x) + sy * (py - y0), read(faceAt[i], px, py), rubbed);
      const h = face_(x, y);
      const felt = over ? 1 - smooth(0, c.fold - high + 2.2, y - high) : 1 - smooth(0, REACH, low - y); // how far it goes with the edge of its lid
      return { v, c, beside, y, rubbed, over, h, hx: (face_(x + 1, y) - face_(x - 1, y)) / 2, hy: (face_(x, y + 1) - face_(x, y - 1)) / 2, nx: nrm.getX(v) * way, ny: nrm.getY(v), nz: nrm.getZ(v), high, low, felt: within ? felt : 0 };
    });
    type Own = (typeof own)[number];
    const made = (o: Own, c: Own['c'], y: number, its: Looks): number => {
      const face_ = o.h + o.hx * (c.x - o.c.x) + o.hy * (y - o.y);
      const k = share(c, y);
      return k ? between(face_, lidAt(c, y, its), k) : face_;
    };
    const lay = (o: Own, its: Looks): void => {
      const y = o.felt ? o.y + o.felt * (o.over ? upperEdge(o.c, its) - o.high : lowerEdge(o.c, its) - o.low) : o.y;
      const z = made(o, o.c, y, its);
      put(o.v, o.c.x, y, z);
      const [fx, fy] = [(z - made(o, o.beside, y, its)) / H, (made(o, o.c, y - H, its) - z) / H];
      const l = Math.hypot(fx, fy, 1);
      const k = Math.max(o.rubbed, share(o.c, y));
      face(o.v, between(o.nx, fx / l, k), between(o.ny, fy / l, k), between(o.nz, 1 / l, k));
    };

    // how dark its hollows are; on what of a lid is laid in folds while his eye is open, half as if it were shut
    const lit = [AT_REST, { ...AT_REST, shut: 1 }].map((its) => lightOn(Float32Array.from({ length: WIDE * TALL }, (_, n) => {
      const [c, y] = [column(LEFT + (n % WIDE) * CELL), FOOT + Math.floor(n / WIDE) * CELL];
      if (!its.shut && outside(c, y) < 0) return ballAt(c, y, its);
      return between(faceAt[i][n], lidAt(c, y, its), share(c, y));
    })));
    for (const { v, c, y, felt, rubbed } of own) {
      const made_ = share(c, y);
      is.setXY(v, SKIN, Math.max(rubbed, made_));
      const has = between(read(lit[0], c.x, y), read(lit[1], c.x, y), 0.5 * felt);
      const dark = between(1, between(0.25, 1, has), rubbed);
      const red = made_ * smooth(3.2, 0.4, Math.max(0, outside(c, y))); // (thin skin toward the edge of a lid)
      tint.setXYZ(v, tint.getX(v) * dark * between(1, 0.96, red), tint.getY(v) * dark * between(1, 0.82, red), tint.getZ(v) * dark * between(1, 0.8, red));
    }

    // the edges of his lids, from just under the skin over to the ball
    const spread = Array.from({ length: LONG + 1 }, (_, l) => between(EYE.nose[0] + 0.02, EYE.temple[0] - 0.02, 0.5 - 0.5 * Math.cos((l / LONG) * Math.PI)));
    const along = [spread, spread.map((x) => x + 0.2)].map((xs) => xs.map(column));
    const across = (upper: boolean, k: number, c: Own['c'], its: Looks): readonly [y: number, z: number] => {
      const edge = (upper ? upperEdge : lowerEdge)(c, its);
      const out = upper ? 1 : -1;
      if (!k) return [edge + out * 0.25, lidAt(c, edge + out * 0.25, its) - 0.07];
      if (k === 1) return [edge, lidAt(c, edge, its) - 0.01];
      const y = edge + (upper ? 0.05 : (0.85 * c.thick) / EYE.lid) * (k === 2 ? 0.55 : 1);
      const in_ = ballAt(c, y, its);
      return k === 2 ? [y, between(in_, lidAt(c, edge, its), 0.45)] : [y, in_ - 0.3];
    };
    const layEdges = (its: Looks): void => {
      for (let lid = 0; lid < 2; lid++) for (let l = 0; l <= LONG; l++) {
        const [here, ahead] = along.map((columns) => Array.from({ length: ACROSS }, (_, k) => across(!lid, k, columns[l], its)));
        for (let k = 0; k < ACROSS; k++) {
          const v = edge0 + (lid * (LONG + 1) + l) * ACROSS + k;
          put(v, spread[l], ...here[k]);
          const [[y0, z0], [y1, z1]] = [here[Math.max(0, k - 1)], here[Math.min(ACROSS - 1, k + 1)]];
          const rise = Math.abs(y1 - y0);
          face(v, ((here[k][1] - ahead[k][1]) / 0.2) * rise, (lid ? -1 : 1) * (z1 - z0), Math.max(0.05, rise));
        }
      }
    };
    for (let lid = 0; lid < 2; lid++) for (let l = 0; l < LONG; l++) for (let k = 0; k < ACROSS - 1; k++) {
      const a = edge0 + (lid * (LONG + 1) + l) * ACROSS + k;
      const [b, c, d] = [a + ACROSS, a + ACROSS + 1, a + 1];
      if (lid) {
        wind(a, b, c);
        wind(a, c, d);
      } else { // (it looks down)
        wind(a, c, b);
        wind(a, d, c);
      }
    }
    for (let v = edge0; v < ball0; v++) tint.setXYZ(v, 0.78, 0.61, 0.57);

    // the ball; which way each place on it looks is found where it is lit
    const round = [[0, 0], ...Array.from({ length: RINGS * TURNS }, (_, n) => {
      const [out, turn] = [(Math.floor(n / TURNS) + 1) / RINGS, ((n % TURNS) / TURNS) * 2 * Math.PI];
      return [Math.cos(turn) * out * (Math.cos(turn) < 0 ? 16.4 : 15), Math.sin(turn) * out * 8.6];
    })].map(([x, y]) => ({ c: column(x), beside: column(x + H), y }));
    const layBall = (its: Looks): void => round.forEach(({ c, y }, n) => put(ball0 + n, c.x, y, ballAt(c, y, its)));
    round.forEach(({ c, beside, y }, n) => {
      const z = ballAt(c, y, AT_REST);
      face(ball0 + n, (z - ballAt(beside, y, AT_REST)) / H, (ballAt(c, y - H, AT_REST) - z) / H, 1);
      tint.setXYZ(ball0 + n, 1, 1, 1);
    });
    for (let t = 0; t < TURNS; t++) {
      const u = (t + 1) % TURNS;
      wind(ball0, ball0 + 1 + t, ball0 + 1 + u);
      for (let r = 0; r < RINGS - 1; r++) {
        const [a, b] = [ball0 + 1 + r * TURNS + t, ball0 + 1 + r * TURNS + u];
        wind(a, a + TURNS, b + TURNS);
        wind(a, b + TURNS, b);
      }
    }

    // his lashes
    const hairs = LASHES.flatMap((kind, lower) => Array.from({ length: kind.count }, (_, n) => {
      const s = between(kind.from, kind.to, (n + 0.2 + 0.6 * dice(n + lower * 50 + i * 200)) / kind.count);
      const x = between(EYE.nose[0], EYE.temple[0], s);
      const long = kind.long * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.12))) * (0.8 + 0.35 * dice(n + 7.3 + lower * 50 + i * 200));
      return { kind, lower: lower === 1, c: column(x), beside: column(x + H), long, fan: (s - 0.42) * 1.1 + 0.3 * (dice(n + 3.1 + i * 200) - 0.5) };
    }));
    const [p, d, a, b] = Array.from({ length: 4 }, () => new THREE.Vector3());
    const layLashes = (its: Looks, fine: number): void => hairs.forEach(({ kind, lower, c, beside, long: whole, fan }, n) => {
      const [from, gone] = DRAWN[lower ? 1 : 0];
      const lost = smooth(from, gone, fine);
      const long = whole * between(1, lower ? 0.1 : 0.3, lost);
      const broad = lower ? kind.thick * (1 - lost) : Math.max(kind.thick, 0.3 * Math.min(fine, DRAWN[0][1]));
      const y = lower ? lowerEdge(c, its) - 0.3 : upperEdge(c, its) + 0.15;
      const z = ballAt(c, y, its);
      p.set(c.x, y, lidAt(c, y, its) - 0.1);
      d.set((z - ballAt(beside, y, its)) / H, (ballAt(c, y - H, its) - z) / H, 1).normalize();
      d.x = d.x * 0.6 + fan;
      d.y = d.y * 0.7 + kind.down;
      d.normalize();
      for (let j = 0; j <= JOINTS; j++) {
        a.set(d.z, 0, -d.x).normalize();
        b.crossVectors(d, a);
        const wide = broad * (1 - j / JOINTS) ** 0.6 + 0.012;
        for (let r = 0; r < ROUND; r++) {
          const [q, u] = [Math.cos((r / ROUND) * 2 * Math.PI), Math.sin((r / ROUND) * 2 * Math.PI)];
          const [x1, y1, z1] = [a.x * q + b.x * u, a.y * q + b.y * u, a.z * q + b.z * u];
          const v = lash0 + (n * (JOINTS + 1) + j) * ROUND + r;
          put(v, p.x + x1 * wide, p.y + y1 * wide, p.z + z1 * wide);
          face(v, x1, y1, z1);
        }
        p.addScaledVector(d, long / JOINTS);
        d.y += kind.curl;
        d.normalize();
      }
    });
    for (let n = 0; n < hairs.length; n++) for (let j = 0; j < JOINTS; j++) for (let r = 0; r < ROUND; r++) {
      const [q, u] = [lash0 + (n * (JOINTS + 1) + j) * ROUND, (r + 1) % ROUND];
      wind(q + r, q + u, q + ROUND + u);
      wind(q + r, q + ROUND + u, q + ROUND + r);
    }
    for (let v = lash0; v < end; v++) tint.setXYZ(v, 1, 1, 1);

    for (const o of own) lay(o, AT_REST);
    const moving = own.filter((o) => o.felt > 0.002 || (share(o.c, o.y) > 0.02 && Math.hypot(o.c.x, o.y) < 13));
    const stand = (its: Looks, fine: number): void => {
      for (const o of moving) lay(o, its);
      layEdges(its);
      layBall(its);
      layLashes(its, fine);
    };
    stand(AT_REST, 0);
    const parts: EyeParts = { skin: [skin0, his[i].length], edges: [edge0, edges], ball: [ball0, ball], lashes: [lash0, lashes] };
    return { stand, parts, from: skin0, count: end - skin0, stood: AT_REST, seen: 0 };
  });
  g.setIndex(faces);
  skin.mesh.geometry = g;
  const material = skin.mesh.material as THREE.ShaderMaterial;
  const looks = new THREE.Vector4(0, 0, 0, 0);
  material.uniforms.uLooks = { value: looks };
  material.defines.EYES_MADE = '';
  const changed = (a: Looks, b: Looks): boolean => Math.abs(a.aside - b.aside) + Math.abs(a.up - b.up) > 0.003 || Math.abs(a.shut - b.shut) > 0.003;
  return {
    parts: sides.map((s) => s.parts),
    stand(right, left, fine = 0) {
      looks.set(right.aside, right.up, left.aside, left.up);
      sides.forEach((side, i) => {
        const its = i ? left : right;
        if (!changed(side.stood, its) && Math.abs(side.seen - fine) < 0.04) return;
        side.stood = { ...its };
        side.seen = fine;
        side.stand(side.stood, fine);
        for (const moved of [pos, nrm]) {
          moved.addUpdateRange(side.from * moved.itemSize, side.count * moved.itemSize);
          moved.needsUpdate = true;
        }
      });
    },
  };
}
