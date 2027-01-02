/**
 * What goes through what in the films (2026-12-26, asked for: "make sure nothing ever clips through anything"): the page's half of tools/film_clips.mjs. A scene is gone through a
 * moment at a time without being drawn; everybody's skin is carried by its joints as the picture carries it, and each point of it is asked how deep it is in what stands there (a
 * set's pieces, each a body of its own), in anybody else, and, for a hand or a forearm, in their own clothes. The lens is asked how near it comes to anything.
 */

import * as THREE from 'three';
import { lengthOf, lensOf, shotAt } from '../src/data/film';
import { FILMS } from '../src/data/films';
import { bringHands } from '../src/render/film/handModel';
import { bringLaid } from '../src/render/film/laid';
import { bringMoves } from '../src/render/film/moves';
import { bringProps } from '../src/render/film/propModel';
import { momentOf } from '../src/render/film/filmSet';
import { SETS } from '../src/render/film/sets';
import { bonesNow } from '../src/render/figureBones';
import { loadCreatureModels } from '../src/render/models/modelLoad';

export const SEE_THROUGH = new Set(['glass', 'glow', 'faint', 'shade']);
/** What gives way to whoever lies in it or under it: a mattress, a pillow and a blanket (drape.ts lays that over them). */
const BEDDING = (name, wide) => (name === 'cloth' && wide > 0.5) || (name === 'wool' && wide > 1.2);
/** How far whoever sits on a thing goes into it, metres: a stuffed seat. */
const SOFT = (name, wide) => (/^(plush|leather|felt)$/.test(name) && wide > 0.3 ? 0.035 : 0);
const CELL = 0.05;

/** Pieces of a mesh that hang together, each with its own box: a thousand things are one mesh. */
export function piecesOf(geo) {
  const pos = geo.getAttribute('position').array;
  const n = pos.length / 3;
  const index = geo.index ? geo.index.array : Uint32Array.from({ length: n }, (_, i) => i);
  // points at one place are one point
  const size = 1 << Math.ceil(Math.log2(n * 2 + 16));
  const table = new Int32Array(size).fill(-1);
  const same = new Int32Array(n);
  const q = (v) => Math.round(v * 5000);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [q(pos[i * 3]), q(pos[i * 3 + 1]), q(pos[i * 3 + 2])];
    let h = ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (size - 1);
    for (;;) {
      const j = table[h];
      if (j < 0) {
        table[h] = i;
        same[i] = i;
        break;
      }
      if (q(pos[j * 3]) === x && q(pos[j * 3 + 1]) === y && q(pos[j * 3 + 2]) === z) {
        same[i] = j;
        break;
      }
      h = (h + 1) & (size - 1);
    }
  }
  const up = Int32Array.from({ length: n }, (_, i) => i);
  const find = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [find(same[index[t]]), find(same[index[t + 1]]), find(same[index[t + 2]])];
    up[b] = a;
    up[find(c)] = a;
  }
  const byRoot = new Map();
  for (let t = 0; t < index.length; t += 3) {
    const r = find(same[index[t]]);
    let p = byRoot.get(r);
    if (!p) byRoot.set(r, (p = { tris: [], min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }));
    for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) {
      const v = pos[index[t + k] * 3 + a];
      p.tris.push(v);
      if (v < p.min[a]) p.min[a] = v;
      if (v > p.max[a]) p.max[a] = v;
    }
  }
  const out = [];
  for (const p of byRoot.values()) {
    const T = (p.tris = Float32Array.from(p.tris));
    let volume = 0;
    for (let i = 0; i < T.length; i += 9) volume += (T[i] * (T[i + 4] * T[i + 8] - T[i + 5] * T[i + 7]) - T[i + 1] * (T[i + 3] * T[i + 8] - T[i + 5] * T[i + 6]) + T[i + 2] * (T[i + 3] * T[i + 7] - T[i + 4] * T[i + 6])) / 6;
    const wide = Math.hypot(...[0, 1, 2].map((a) => p.max[a] - p.min[a]));
    if (volume < 1e-9 && wide > 1.5) continue; // (a sheet, or a room seen from within)
    if (wide > 40) continue; // (a sky)
    p.wide = wide;
    p.sign = Math.sign(volume) || 1;
    out.push(p);
  }
  return out;
}

/** Whether a piece has an inside: a sheet has edges, that only one of its faces is at. */
export function shut(T) {
  const edges = new Map();
  const key = (i) => `${Math.round(T[i] * 5000)},${Math.round(T[i + 1] * 5000)},${Math.round(T[i + 2] * 5000)}`;
  for (let i = 0; i < T.length; i += 9) {
    const k = [key(i), key(i + 3), key(i + 6)];
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      if (k[a] === k[b]) continue;
      const e = k[a] < k[b] ? `${k[a]}|${k[b]}` : `${k[b]}|${k[a]}`;
      edges.set(e, (edges.get(e) ?? 0) + 1);
    }
  }
  let open = 0;
  for (const n of edges.values()) if (n === 1) open++;
  return open < edges.size * 0.01;
}

/** How many times the surface of `T` goes round a point (1 inside of it), and how far the nearest of it is, squared. */
export function about(T, x, y, z) {
  let turns = 0;
  let near = 1e9;
  for (let i = 0; i < T.length; i += 9) {
    const [ax, ay, az] = [T[i] - x, T[i + 1] - y, T[i + 2] - z];
    const [bx, by, bz] = [T[i + 3] - x, T[i + 4] - y, T[i + 5] - z];
    const [cx, cy, cz] = [T[i + 6] - x, T[i + 7] - y, T[i + 8] - z];
    const [la, lb, lc] = [Math.sqrt(ax * ax + ay * ay + az * az), Math.sqrt(bx * bx + by * by + bz * bz), Math.sqrt(cx * cx + cy * cy + cz * cz)];
    const det = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
    turns += 2 * Math.atan2(det, la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb);
    const d = toTriangle(ax, ay, az, bx, by, bz, cx, cy, cz);
    if (d < near) near = d;
  }
  return [turns / (4 * Math.PI), near];
}

const P = [0, 0, 0]; // the point of the triangle last asked about that was nearest to the origin
/** The squared distance from the origin to a triangle. */
export function toTriangle(ax, ay, az, bx, by, bz, cx, cy, cz) {
  const [abx, aby, abz] = [bx - ax, by - ay, bz - az];
  const [acx, acy, acz] = [cx - ax, cy - ay, cz - az];
  const at = (u, v) => {
    P[0] = ax + abx * u + acx * v;
    P[1] = ay + aby * u + acy * v;
    P[2] = az + abz * u + acz * v;
    return P[0] * P[0] + P[1] * P[1] + P[2] * P[2];
  };
  const d1 = -(abx * ax + aby * ay + abz * az);
  const d2 = -(acx * ax + acy * ay + acz * az);
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const d3 = -(abx * bx + aby * by + abz * bz);
  const d4 = -(acx * bx + acy * by + acz * bz);
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const d5 = -(abx * cx + aby * cy + abz * cz);
  const d6 = -(acx * cx + acy * cy + acz * cz);
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return at(1 - w, w);
  }
  const k = 1 / (va + vb + vc);
  return at(vb * k, vc * k);
}

/** Every point of a skin where its joints carry it, in the world. */
function carried(skin, into, clothes) {
  const bones = bonesNow(skin);
  const g = skin.mesh.geometry;
  const [pos, si, sw] = [g.getAttribute('position'), g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight')];
  const n = pos.count;
  const out = into?.length === n * 3 ? into : new Float32Array(n * 3);
  skin.mesh.updateWorldMatrix(true, false);
  const e = skin.mesh.matrixWorld.elements;
  for (let i = 0; i < n; i++) {
    let [bx, by, bz, bw, ex, ey, ez, ew] = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k);
      if (k && !(w > 0)) continue;
      const o = Math.round(si.getComponent(i, k)) * 8;
      let [x, y, z, r] = [bones[o], bones[o + 1], bones[o + 2], bones[o + 3]];
      const s = bones[o + 7] || 1;
      const [tx, ty, tz] = [bones[o + 4] / s, bones[o + 5] / s, bones[o + 6] / s];
      if (x * bx + y * by + z * bz + r * bw < 0) [x, y, z, r] = [-x, -y, -z, -r];
      bx += w * x;
      by += w * y;
      bz += w * z;
      bw += w * r;
      ex += w * 0.5 * (tx * r + ty * z - tz * y);
      ey += w * 0.5 * (ty * r + tz * x - tx * z);
      ez += w * 0.5 * (tz * r + tx * y - ty * x);
      ew += w * -0.5 * (tx * x + ty * y + tz * z);
    }
    const l = Math.hypot(bx, by, bz, bw) || 1;
    [bx, by, bz, bw, ex, ey, ez, ew] = [bx / l, by / l, bz / l, bw / l, ex / l, ey / l, ez / l, ew / l];
    const [px, py, pz] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const [ix, iy, iz] = [by * pz - bz * py + bw * px, bz * px - bx * pz + bw * py, bx * py - by * px + bw * pz];
    const x = px + 2 * (by * iz - bz * iy) + 2 * (bw * ex - ew * bx + by * ez - bz * ey);
    const y = py + 2 * (bz * ix - bx * iz) + 2 * (bw * ey - ew * by + bz * ex - bx * ez);
    const z = pz + 2 * (bx * iy - by * ix) + 2 * (bw * ez - ew * bz + bx * ey - by * ex);
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  clothes?.over(out); // (what is cloth on them lies as it was laid, and not as the skin under it would)
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [out[i * 3], out[i * 3 + 1], out[i * 3 + 2]];
    out[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    out[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    out[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
  return out;
}

/** Which part of someone a joint's points are. */
function zoneOf(name) {
  const side = /[RL](?=\d|~|$)/.exec(name)?.[0] ?? '';
  if (/^(hand|palm|thumb|index|middle|ring|little)/.test(name)) return `hand${side}`;
  if (/^(elbow|fore)/.test(name)) return `forearm${side}`;
  if (/^(arm|upper|shoulder|clav)/.test(name)) return `arm${side}`;
  if (/^leg/.test(name)) return `thigh${side}`;
  if (/^knee/.test(name)) return `shin${side}`;
  if (/^(foot|toe)/.test(name)) return `foot${side}`;
  if (/^(skirt|coat)/.test(name)) return 'skirts';
  if (/^(head|hat)/.test(name)) return 'head';
  return 'trunk';
}

const zones = new WeakMap();
/** What each point of a skin is of, and which of them are drawn at all. */
function mapped(skin) {
  const g = skin.mesh.geometry;
  let z = zones.get(g);
  if (z) return z;
  const [si, sw, n] = [g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight'), g.getAttribute('position').count];
  const of = new Array(n);
  for (let i = 0; i < n; i++) {
    let [best, most] = [0, -1];
    for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > most) [best, most] = [si.getComponent(i, k), sw.getComponent(i, k)];
    of[i] = zoneOf(skin.names[Math.round(best)] ?? '');
  }
  const drawn = [...new Set(g.index ? g.index.array : of.keys())];
  const many = new Map();
  for (const i of drawn) many.set(of[i], (many.get(of[i]) ?? 0) + 1);
  const passed = new Map();
  const asked = drawn.filter((i) => { // (some hundreds of each part: enough to find a fold that is through something)
    const n = passed.get(of[i]) ?? 0;
    passed.set(of[i], n + 1);
    return n % Math.ceil(many.get(of[i]) / (/^(hand|forearm)/.test(of[i]) ? 500 : 700)) === 0;
  });
  zones.set(g, (z = { of, drawn, asked, index: g.index ? g.index.array : Uint32Array.from(of.keys()) }));
  return z;
}

const EVERYWHERE = [[-1e6, -1e6, -1e6], [1e6, 1e6, 1e6]];
const spread = (a, b, c, lo, hi) => [Math.floor((Math.max(lo, Math.min(a, b, c)) - 0.02) / CELL), Math.floor((Math.min(hi, Math.max(a, b, c)) + 0.02) / CELL)];
/** The faces `T` (nine numbers each) by the cells they are in, in a box. */
function celled(T, [lo, hi]) {
  const cells = new Map();
  for (let i = 0, id = 0; i < T.length; i += 9, id++) {
    const [x0, x1] = spread(T[i], T[i + 3], T[i + 6], lo[0], hi[0]);
    const [y0, y1] = spread(T[i + 1], T[i + 4], T[i + 7], lo[1], hi[1]);
    const [z0, z1] = spread(T[i + 2], T[i + 5], T[i + 8], lo[2], hi[2]);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const key = x * 4194304 + y * 2048 + z;
      const c = cells.get(key);
      if (c) c.push(id);
      else cells.set(key, [id]);
    }
  }
  return cells;
}

/** Somebody's surface where it is within a box, to be asked how deep a place is under it. */
function surface(parts, wanted, [lo, hi]) {
  const faces = [];
  const of_ = [];
  for (const { at, map } of parts) {
    const { index, of } = map;
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
      if (at[a] < lo[0] || at[a] > hi[0] || at[a + 1] < lo[1] || at[a + 1] > hi[1] || at[a + 2] < lo[2] || at[a + 2] > hi[2] || !wanted(of[index[t]])) continue;
      faces.push(at[a], at[a + 1], at[a + 2], at[b], at[b + 1], at[b + 2], at[c], at[c + 1], at[c + 2]);
      of_.push(of[index[t]]);
    }
  }
  return under(Float32Array.from(faces), (id) => of_[id]);
}

/** Asks of faces how deep a place is under the nearest of them, in a box. */
function under(T, zoneOf_ = () => '', box = EVERYWHERE) {
  const cells = celled(T, box);
  /** How far under it a place is, metres (nothing, outside of it), and what of it is over it. */
  return (x, y, z) => {
    const c = cells.get(Math.floor(x / CELL) * 4194304 + Math.floor(y / CELL) * 2048 + Math.floor(z / CELL));
    if (!c) return null;
    let [near, dot, zone] = [1e9, 0, -1];
    for (const its of c) {
      const i = its * 9;
      const d = toTriangle(T[i] - x, T[i + 1] - y, T[i + 2] - z, T[i + 3] - x, T[i + 4] - y, T[i + 5] - z, T[i + 6] - x, T[i + 7] - y, T[i + 8] - z);
      if (d > near + 1e-9) continue;
      const [ux, uy, uz, vx, vy, vz] = [T[i + 3] - T[i], T[i + 4] - T[i + 1], T[i + 5] - T[i + 2], T[i + 6] - T[i], T[i + 7] - T[i + 1], T[i + 8] - T[i + 2]];
      const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const s = -(P[0] * nx + P[1] * ny + P[2] * nz) / (Math.hypot(nx, ny, nz) || 1);
      if (d < near - 1e-9 || Math.abs(s) > Math.abs(dot)) [near, dot, zone] = [d, s, its];
    }
    const deep = Math.sqrt(near);
    return dot < 0 && Math.abs(dot) > 0.5 * deep ? { deep, zone: zoneOf_(zone) } : null;
  };
}

/** All of somebody's faces but those of `but`: with them a place is known to be in them, and not only behind a fold's edge. */
function wholeOf(parts, but) {
  const faces = [];
  for (const { at, map } of parts) {
    const { index, of } = map;
    for (let t = 0; t < index.length; t += 3) {
      if (but(of[index[t]])) continue;
      for (let k = 0; k < 3; k++) faces.push(at[index[t + k] * 3], at[index[t + k] * 3 + 1], at[index[t + k] * 3 + 2]);
    }
  }
  return Float32Array.from(faces);
}

/** How many times such a surface goes round a place. */
function turnsOf(T, x, y, z) {
  let turns = 0;
  for (let i = 0; i < T.length; i += 9) {
    const [ax, ay, az] = [T[i] - x, T[i + 1] - y, T[i + 2] - z];
    const [bx, by, bz] = [T[i + 3] - x, T[i + 4] - y, T[i + 5] - z];
    const [cx, cy, cz] = [T[i + 6] - x, T[i + 7] - y, T[i + 8] - z];
    const [la, lb, lc] = [Math.sqrt(ax * ax + ay * ay + az * az), Math.sqrt(bx * bx + by * by + bz * bz), Math.sqrt(cx * cx + cy * cy + cz * cz)];
    const det = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
    turns += Math.atan2(det, la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb);
  }
  return turns / (2 * Math.PI);
}

const TRIED = 16;
/** The deepest of these places that is in `T` in truth. */
function surely(places, T) {
  places.sort((a, b) => b.deep - a.deep);
  const step = Math.max(1, places.length / TRIED);
  for (let i = 0; i < places.length; i += step) {
    const p = places[Math.floor(i)];
    if (turnsOf(T, ...p.at) > 0.5) return p;
  }
  return null;
}

const boxOf = (at, drawn) => {
  const [lo, hi] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
  for (const i of drawn) for (let a = 0; a < 3; a++) {
    const v = at[i * 3 + a];
    if (v < lo[a]) lo[a] = v;
    if (v > hi[a]) hi[a] = v;
  }
  return [lo, hi];
};

const nameOf = (o) => o.name || o.parent?.name || o.material.name || `thing of ${o.geometry.getAttribute('position').count} points`;

/** How long each part of the work took, ms. */
export const took = {};
const timed = (name, f) => {
  const t0 = performance.now();
  const out = f();
  took[name] = (took[name] ?? 0) + performance.now() - t0;
  return out;
};

/** Goes through a scene, `every` so many seconds, and says what goes through what: the deepest of each, and when. `all`: also what the lens does not look at. */
export async function clips(id, { every = 0.5, from = 0, to = 1e9, least = 0.01, all = false } = {}) {
  for (const k of Object.keys(took)) delete took[k];
  const scene = Object.values(FILMS).flatMap((f) => f.scenes).find((s) => s.id === id);
  const ids = [...new Set([scene.set, ...scene.shots.map((s) => s.set ?? scene.set)])];
  await Promise.all([bringHands(), bringMoves(), bringLaid([id]), bringProps(ids.flatMap((i) => SETS[i].things ?? [])), loadCreatureModels(ids.flatMap((i) => SETS[i].bodies ?? []))]);
  const sets = new Map();
  const pieces = new Map(); // by geometry
  const found = new Map();
  const [m, back, p, q] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3()];
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.04, 220);
  let where = '';
  let t = 0;
  const tell = (what, deep, at) => {
    const key = `${where} ${what}`;
    const was = found.get(key);
    const more = !was || deep > was.deep;
    found.set(key, { from: was?.from ?? t, to: t, deep: more ? deep : was.deep, at: more ? at.map((v) => +v.toFixed(2)) : was.at, when: more ? t : was.when });
  };
  const seen = (x, y, z) => {
    if (all) return true;
    p.set(x, y, z).project(camera);
    return Math.abs(p.x) < 1.04 && Math.abs(p.y) < 1.04 && p.z < 1;
  };
  for (t = from + every / 2; t < Math.min(to, lengthOf(scene)); t += every) {
    const { index } = shotAt(scene, t);
    const its = scene.shots[index].set ?? scene.set;
    if (!sets.has(its)) sets.set(its, SETS[its].make());
    const set = sets.get(its);
    where = `${id} shot ${index}`;
    const m_ = momentOf(scene, t, every, index);
    set.tick(m_);
    set.cast?.dress(m_.time, !set.windy);
    set.root.updateMatrixWorld(true);
    const lens = lensOf(scene, t, 1);
    camera.position.set(...lens.eye);
    camera.up.set(Math.sin((lens.roll * Math.PI) / 180), Math.cos((lens.roll * Math.PI) / 180), 0);
    camera.lookAt(...lens.at);
    camera.fov = lens.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const people = [];
    const things = [];
    (function walk(o, whose) {
      if (!o.visible) return;
      const actor = o.userData.actor;
      if (actor) people.push((whose = { who: actor.who, parts: [], place: o }));
      if (o.isMesh && o.layers.isEnabled(0)) {
        if (o.skin && whose) {
          whose.parts.push({ skin: o.skin });
        } else if (!whose && !SEE_THROUGH.has(o.name) && !o.isInstancedMesh && o.geometry.getAttribute('position') && o.material.uniforms && o.material.depthWrite && !o.material.transparent) things.push(o);
      }
      for (const c of o.children) walk(c, whose);
    })(set.root, null);
    for (const a of people) {
      for (const part of a.parts) {
        part.map = mapped(part.skin);
        part.at = timed('skins', () => carried(part.skin, null, part.skin.mesh.geometry.getAttribute('aCloth') && a.place.userData.actor.clothes));
      }
      const boxes = a.parts.map((part) => boxOf(part.at, part.map.drawn));
      a.box = [boxes.reduce((lo, [b]) => lo.map((v, i) => Math.min(v, b[i])), [1e9, 1e9, 1e9]), boxes.reduce((hi, [, b]) => hi.map((v, i) => Math.max(v, b[i])), [-1e9, -1e9, -1e9])];
    }
    // the lens, and what it is in or all but touches
    const eye = lens.eye;
    timed('things', () => { for (const o of things) {
      let list = pieces.get(o.geometry);
      if (!list) pieces.set(o.geometry, (list = timed('pieces', () => piecesOf(o.geometry))));
      m.copy(o.matrixWorld);
      back.copy(m).invert();
      const size = m.getMaxScaleOnAxis();
      q.set(...eye).applyMatrix4(back);
      for (const c of list) {
        if (['x', 'y', 'z'].some((k, a) => q[k] < c.min[a] - 0.12 || q[k] > c.max[a] + 0.12)) continue;
        const [turns, near] = about(c.tris, q.x, q.y, q.z);
        const d = Math.sqrt(near) * size;
        if (turns * c.sign > 0.6) tell(`the lens is in the ${nameOf(o)}`, d, eye);
        else if (d < 0.07) tell(`the lens is by the ${nameOf(o)}`, 0.07 - d, eye);
      }
      const placed = m.elements.join();
      if (list.placed !== placed) { // each piece's box, in the world
        list.placed = placed;
        for (const c of list) {
          const [l, h] = [(c.lo = [1e9, 1e9, 1e9]), (c.hi = [-1e9, -1e9, -1e9])];
          for (let k = 0; k < 8; k++) {
            p.set(k & 1 ? c.max[0] : c.min[0], k & 2 ? c.max[1] : c.min[1], k & 4 ? c.max[2] : c.min[2]).applyMatrix4(m);
            [p.x, p.y, p.z].forEach((v, i) => ((l[i] = Math.min(l[i], v)), (h[i] = Math.max(h[i], v))));
          }
        }
      }
      for (const a of people) {
        const [lo, hi] = a.box;
        for (const c of list) {
          if (BEDDING(o.name, c.wide)) continue;
          const { lo: l, hi: h } = c;
          if (l[0] > hi[0] || h[0] < lo[0] || l[1] > hi[1] || h[1] < lo[1] || l[2] > hi[2] || h[2] < lo[2]) continue;
          if (!(c.closed ??= shut(c.tris))) continue;
          let ask = c.ask;
          if (!ask && c.tris.length > 9 * 60) {
            if (c.wide < 1.5) ask = c.ask = under(c.tris);
            else {
              const [from_, to_] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
              for (let k = 0; k < 8; k++) {
                p.set(k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], k & 4 ? hi[2] : lo[2]).applyMatrix4(back);
                [p.x, p.y, p.z].forEach((v, i) => ((from_[i] = Math.min(from_[i], v)), (to_[i] = Math.max(to_[i], v))));
              }
              ask = under(c.tris, undefined, [from_, to_]);
            }
          }
          const soft = SOFT(o.name, c.wide);
          for (const { at, map } of a.parts) for (const i of map.asked) {
            const [x, y, z] = [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]];
            if (x < l[0] || x > h[0] || y < l[1] || y > h[1] || z < l[2] || z > h[2]) continue;
            q.set(x, y, z).applyMatrix4(back);
            if (['x', 'y', 'z'].some((k, n) => q[k] < c.min[n] || q[k] > c.max[n])) continue;
            let deep = 0;
            if (ask) deep = (ask(q.x, q.y, q.z)?.deep ?? 0) * size;
            else {
              const [turns, near] = about(c.tris, q.x, q.y, q.z);
              if (turns * c.sign > 0.6) deep = Math.sqrt(near) * size;
            }
            if (deep < least + (/^(hand|forearm)/.test(map.of[i]) ? soft / 3 : soft) || !seen(x, y, z)) continue;
            const mid = [0, 1, 2].map((n) => ((l[n] + h[n]) / 2).toFixed(1)).join(' ');
            tell(`${a.who}'s ${map.of[i]} in the ${nameOf(o)} at ${mid} (${[0, 1, 2].map((n) => (h[n] - l[n]).toFixed(2)).join(' x ')})`, deep, [x, y, z]);
          }
        }
      }
    } });
    // people in each other, and hands and forearms in their own clothes
    timed('people', () => { for (const a of people) for (const b of people) {
      if (a !== b && a.box[0].some((v, i) => v > b.box[1][i] || a.box[1][i] < b.box[0][i])) continue;
      const own = a === b;
      const box = own ? [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]] : a.box.map((v) => [...v]);
      if (own) for (const { at, map } of a.parts) for (const i of map.drawn) if (/^(hand|forearm)/.test(map.of[i])) for (let k = 0; k < 3; k++) {
        box[0][k] = Math.min(box[0][k], at[i * 3 + k]);
        box[1][k] = Math.max(box[1][k], at[i * 3 + k]);
      }
      const near = [box[0].map((v) => v - CELL), box[1].map((v) => v + CELL)];
      const whole = own ? surface(b.parts, (z) => /^(trunk|skirts|thigh|shin|head)/.test(z), near) : surface(b.parts, () => true, near);
      const hits = new Map(); // by what is in what
      const across = own && ['R', 'L'].map((s) => surface(b.parts, (z) => z === `forearm${s}` || z === `hand${s}`, near));
      for (const { at, map } of a.parts) for (const i of map.asked) {
        const zone = map.of[i];
        if (own && !/^(hand|forearm)/.test(zone)) continue;
        const [x, y, z] = [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]];
        for (const ask of own ? [whole, across[zone.endsWith('R') ? 1 : 0]] : [whole]) {
          const hit = ask(x, y, z);
          if (!hit || hit.deep < least || !seen(x, y, z)) continue;
          const what = `${zone} in ${hit.zone}`;
          if (!hits.has(what)) hits.set(what, []);
          hits.get(what).push({ deep: hit.deep, at: [x, y, z] });
        }
      }
      const solid = new Map();
      for (const [what, places] of hits) {
        const [zone, its] = what.split(' in ');
        const mine = own ? zone.slice(-1) : '';
        if (!solid.has(mine)) solid.set(mine, wholeOf(b.parts, (z) => own && /^(arm|forearm|hand)/.test(z) && z.endsWith(mine)));
        const sure = surely(places, solid.get(mine));
        if (sure) tell(`${a.who}'s ${zone} in ${own ? 'their own' : `${b.who}'s`} ${its}`, sure.deep, sure.at);
      }
    } });
  }
  for (const s of sets.values()) s.dispose();
  return [...found].map(([what, f]) => ({ what, ...f }));
}
