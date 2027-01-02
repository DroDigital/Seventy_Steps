/**
 * A whole coat as cloth (2026-12-27; tools/film_lay.page.js): cut from its net (src/render/film/coatNets.ts), a thread along every side of its meshes and one across them either way. Its body is as wide as it
 * was modelled over what is under it; its sleeves are taken in to what a tailor would leave them (sleeve.js), and cut with a bend at the elbow.
 */

import * as THREE from 'three';
import { at, CUT, HEMMED, lettingOut, WIDE } from './sleeve.js';
import { createCloth, STUFFS } from './solver';

const EDGED = { rings: 3, by: 3 }; // a coat's edges and its hem are turned in as well: so many meshes in, and so much stiffer
const STRAIGHT = -0.8; // two threads that part at a point by more than this (the cosine between them) are one run through it

/** Its meshes' sides: which two points; and of each point its neighbours, and how many meshes in from an edge it lies. */
export function woven({ count, quads }) {
  const sides = new Map();
  for (let i = 0; i < quads.length; i += 4) for (let k = 0; k < 4; k++) {
    const [a, b] = [quads[i + k], quads[i + ((k + 1) % 4)]];
    const key = Math.min(a, b) * 65536 + Math.max(a, b);
    sides.set(key, (sides.get(key) ?? 0) + 1);
  }
  const by = Array.from({ length: count }, () => []);
  const ring = new Int32Array(count).fill(99);
  let edge = [];
  const pairs = [...sides].map(([key, faces]) => {
    const [a, b] = [Math.floor(key / 65536), key % 65536];
    by[a].push(b);
    by[b].push(a);
    if (faces === 1) edge.push(a, b);
    return [a, b];
  });
  for (let n = 0; n < 8 && edge.length; n++) {
    const next = [];
    for (const i of edge) if (ring[i] > n) ring[i] = n;
    for (const i of edge) for (const o of by[i]) if (ring[o] > n + 1) next.push(o);
    edge = next;
  }
  return { pairs, by, ring };
}

/** `net` as cloth, and what lets its right sleeve out, and its left. `elbows`: from the figure's frame into the right elbow's own, and the left's; `size`: how much bigger than their figure they are, each way. */
export function coat(net, elbows, stuff, size) {
  const { count, rest, quads, parts } = net;
  const s = STUFFS[stuff];
  const cloth = createCloth(count, s.air);
  const p = Array.from({ length: count }, (_, i) => new THREE.Vector3().fromArray(rest, i * 3));
  const { pairs, by, ring } = woven(net);
  // where on a sleeve each point is: up the arm from the elbow, and across it
  const on = new Array(count).fill(null);
  parts.slice(0, 2).forEach(({ points }, side) => {
    const its = [...points].map((i) => [i, p[i].clone().applyMatrix4(elbows[side])]);
    const rows = new Map(); // the middle of the sleeve, and how wide it is, by centimetres up
    for (const [, q] of its) {
      const n = Math.round(q.y * 100);
      const row = rows.get(n) ?? [];
      rows.set(n, row);
      row.push(q);
    }
    const told = new Map([...rows].map(([n]) => {
      const near = [-1, 0, 1].flatMap((d) => rows.get(n + d) ?? []);
      const mid = near.reduce((sum, q) => sum.addScaledVector(q, 1 / near.length), new THREE.Vector3());
      return [n, { mid, wide: near.reduce((sum, q) => sum + Math.hypot(q.x - mid.x, q.z - mid.z) / near.length, 0) }];
    }));
    for (const [i, q] of its) {
      const { mid, wide } = told.get(Math.round(q.y * 100));
      const wanted = q.y > 0.2 ? THREE.MathUtils.lerp(at(WIDE[stuff], 0.2), 0.12, Math.min(1, (q.y - 0.2) / 0.07)) : at(WIDE[stuff], q.y);
      const crook = q.y > CUT.from && q.y < CUT.to ? (CUT.more - (q.z - mid.z) * CUT.bend) / (CUT.to - CUT.from) : 0;
      on[i] = { q, side, narrow: Math.min(1, wanted / wide), crook };
    }
  });
  const [d, scale] = [new THREE.Vector3(), new THREE.Vector3(...size)];
  const outs = [lettingOut(cloth), lettingOut(cloth)];
  /** How far it is from one point to another as it was modelled; and on a sleeve, how far across it as it is cut, how far along it, and how much more the crook's cut gives that. */
  const between = (a, b) => {
    const drawn = d.subVectors(p[b], p[a]).multiply(scale).length();
    if (!on[a] || !on[b]) return { drawn, long: drawn };
    d.subVectors(on[b].q, on[a].q).multiplyScalar(drawn / Math.max(1e-9, d.length()));
    const [across, along, crook] = [(Math.hypot(d.x, d.z) * (on[a].narrow + on[b].narrow)) / 2, Math.abs(d.y), (on[a].crook + on[b].crook) / 2];
    return { drawn, long: Math.hypot(across, along * (1 + crook)), sleeve: [across, along, (on[a].q.y + on[b].q.y) / 2, crook] };
  };
  const sew = (a, b, gives) => {
    const { drawn, long, sleeve } = between(a, b);
    cloth.thread(a, b, long, gives, drawn);
    if (sleeve) outs[on[a].side].add(...sleeve);
  };
  const spread = new Float64Array(count);
  const [u, v] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < quads.length; i += 4) {
    const [a, b, c, e] = quads.subarray(i, i + 4);
    const area = u.subVectors(p[c], p[a]).multiply(scale).cross(v.subVectors(p[e], p[b]).multiply(scale)).length() / 2;
    for (const k of [a, b, c, e]) spread[k] += area / 4;
    sew(a, c, s.slants);
    sew(b, e, s.slants);
  }
  for (const [a, b] of pairs) sew(a, b, s.gives);
  const sleeves = new Set(parts.slice(0, 2).flatMap(({ points }) => [...points]));
  for (let i = 0; i < count; i++) {
    cloth.light[i] = 1 / (s.weight * spread[i]);
    const ways = by[i].map((o) => d.subVectors(p[o], p[i]).normalize().clone());
    const hem = sleeves.has(i) ? 1 + (HEMMED[stuff] - 1) * Math.max(0, 1 - ring[i] / HEMMED.rows) : 1 + (EDGED.by - 1) * Math.max(0, 1 - ring[i] / EDGED.rings);
    const taken = new Set();
    for (let a = 0; a < ways.length; a++) {
      if (taken.has(a)) continue;
      let [best, most] = [-1, STRAIGHT];
      for (let b = a + 1; b < ways.length; b++) if (!taken.has(b) && ways[a].dot(ways[b]) < most) [best, most] = [b, ways[a].dot(ways[b])];
      if (best < 0) continue;
      taken.add(a).add(best);
      const long = (between(i, by[i][a]).long + between(i, by[i][best]).long) / 2;
      cloth.bend(by[i][a], i, by[i][best], (hem * s.stiff * Math.sqrt(spread[i])) / long ** 3);
    }
  }
  return { cloth, fits: outs.map((o) => o.fit) };
}
