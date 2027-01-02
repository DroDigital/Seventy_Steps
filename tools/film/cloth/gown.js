/**
 * A nightshirt as cloth (2027-01-02; tools/film_lay.page.js): sewn from its net (src/render/film/shirtCut.ts), a thread along every side of its meshes and one across them either way. It is cut wider than it was
 * drawn, and its sleeves longer, so it hangs in folds from the shoulders; its hem is turned over and sewn, and its front is double where it is buttoned. Under it there is nothing but whoever is in it (`BARE`).
 */

import * as THREE from 'three';
import { woven } from './coat.js';
import { createCloth, STUFFS } from './solver';

const HEMMED = { rows: { near: 2, far: 1 }, stiff: 4, weight: 1.9 }; // so many meshes up from its hem it is two and three cloths thick
const BUTTONED = { rows: { near: 28, far: 15 }, off: { near: 2, far: 1 }, stiff: 7, weight: 1.9 }; // and so on beside its front's middle, as far down as that opens: points to either side
const LONGER = 1.08; // a sleeve, than the arm in it: an elbow bends in it
const ROUNDS = 2.2; // how much harder than a flat piece of it a sleeve is to bend: it is a pipe, and the crook of an arm folds it round
const CREASED = { from: -0.45, to: 0.25, times: 12, by: 0.5 }; // a thread that turns back at a point by more than this (the cosine between its two halves) is a crease as paper has it: eased out, so many times over, by so much of the way
const APART = 0.0125; // metres, less than from one of its threads to the next: a fold lies on the cloth beside it, and does not go through
const STRAIGHT = -0.8; // two threads that part at a point by more than this (the cosine between them) are one run through it

/** What there is under it, as trunks.json tells the others': metres up; how far it is to their side, before and behind, from an axis `z`; millimetres. */
const FORM = [
  [0.74, 160, 112, 118], [0.8, 168, 114, 130], [0.86, 173, 114, 140], [0.92, 169, 112, 136], [1.0, 154, 108, 116], [1.07, 147, 106, 108], [1.15, 150, 110, 112], [1.25, 160, 117, 122],
  [1.32, 164, 116, 126], [1.37, 160, 110, 126], [1.41, 142, 99, 121], [1.45, 114, 85, 107], [1.485, 80, 68, 84], [1.53, 60, 59, 61],
];
const WAYS = 80;
const AWAY = 8; // (millimetres: what body.js takes off the others', which were measured outside)
export const BARE = {
  trunk: {
    z: -0.012,
    low: 0.7425,
    step: 0.01,
    far: Array.from({ length: 79 }, (_, row) => {
      const y = 0.7425 + row * 0.01;
      const i = Math.max(1, FORM.findIndex(([at]) => at >= y));
      const [a, b] = [FORM[i - 1], FORM[i]];
      const k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
      const [side, front, back] = [1, 2, 3].map((e) => a[e] + (b[e] - a[e]) * k);
      return Array.from({ length: WAYS }, (_, w) => {
        const turn = ((w + 0.5) / WAYS) * 2 * Math.PI;
        const [s, c] = [Math.sin(turn), Math.cos(turn)];
        return AWAY + 1 / Math.hypot(s / side, c / (c > 0 ? front : back));
      });
    }),
  },
  yoke: { from: [0.068, 1.447, -0.026], in: [0.041, 0.041], to: [0, -0.004, -0.01], at: [0.044, 0.046] },
  leg: { hip: [0.08, 0.084], knee: [0.062, 0.06], foot: [0.049, 0.046], calf: [{ at: [0, 0.16, -0.026], r: [0.042, 0.041] }, { at: [0, 0.29, -0.032], r: [0.05, 0.05] }] }, // (a shin and a calf as bareFeet.ts draws them, and some millimetres: its hem goes along them; the calf from the ankle)
  arm: { wrist: [0.027, 0.033], elbow: [0.041, 0.044], upper: [0.047, 0.05], top: [0.044, 0.046], palm: [0.024, 0.04] },
};

/** `net` as cloth; `size`: how much bigger than their figure they are, each way: one is as broad as he is short. */
export function gown(net, stuff, size) {
  const { count, cut, quads, full, parts, front, grain } = net;
  const s = STUFFS[stuff];
  const cloth = createCloth(count, s.air);
  cloth.apart = APART;
  const scale = new THREE.Vector3(...size);
  const p = Array.from({ length: count }, (_, i) => new THREE.Vector3().fromArray(cut, i * 3).multiply(scale));
  const { by, ring } = woven(net);
  const sleeved = new Uint8Array(count);
  for (const { name, points } of parts) if (name !== 'shirt') for (const i of points) sleeved[i] = net.held[i] < 1 ? 1 : 0;
  const hem = new Uint8Array(count);
  const { points } = parts.find(({ name }) => name === 'shirt');
  for (const i of points) if (ring[i] < HEMMED.rows[grain] && cut[i * 3 + 1] < 0.6) hem[i] = 1;
  const doubled = new Uint8Array(count);
  for (const row of front.slice(0, BUTTONED.rows[grain])) for (let c = -BUTTONED.off[grain]; c < BUTTONED.off[grain]; c++) doubled[row[row.length / 2 + c]] = 1;

  const d = new THREE.Vector3();
  const drawn = (a, b) => d.subVectors(p[b], p[a]).length();
  const wider = (a, b) => (full[a] + full[b]) / 2;
  const longer = (a, b) => 1 + ((LONGER - 1) * (sleeved[a] + sleeved[b])) / 2;
  const longs = new Map(); // how long the thread between two points was cut
  const key = (a, b) => Math.min(a, b) * 65536 + Math.max(a, b);
  const sew = (a, b, by_, gives) => {
    if (longs.has(key(a, b))) return;
    const first = drawn(a, b);
    longs.set(key(a, b), first * by_);
    cloth.thread(a, b, first * by_, gives, first);
  };
  const spread = new Float64Array(count);
  const [u, v] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < quads.length; i += 4) { // (the first two of a mesh lie across it, as the last two do)
    const [a, b, c, e] = quads.subarray(i, i + 4);
    const [w, l] = [(wider(a, b) + wider(c, e)) / 2, (longer(a, e) + longer(b, c)) / 2];
    const area = (u.subVectors(p[c], p[a]).cross(v.subVectors(p[e], p[b])).length() / 2) * w * l;
    for (const k of [a, b, c, e]) spread[k] += area / 4;
    const [across, down] = [(drawn(a, b) + drawn(c, e)) / 2, (drawn(a, e) + drawn(b, c)) / 2];
    const slant = Math.hypot(across * w, down * l) / Math.hypot(across, down);
    sew(a, c, slant, s.slants);
    sew(b, e, slant, s.slants);
  }
  for (let i = 0; i < quads.length; i += 4) {
    const [a, b, c, e] = quads.subarray(i, i + 4);
    sew(a, b, wider(a, b), s.gives);
    sew(e, c, wider(e, c), s.gives);
    sew(a, e, longer(a, e), s.gives);
    sew(b, c, longer(b, c), s.gives);
  }
  for (let i = 0; i < count; i++) {
    const thick = hem[i] ? HEMMED : doubled[i] ? BUTTONED : { weight: 1, stiff: sleeved[i] ? ROUNDS : 1 };
    cloth.light[i] = 1 / (s.weight * thick.weight * spread[i]);
    const ways = by[i].map((o) => d.subVectors(p[o], p[i]).normalize().clone());
    const taken = new Set();
    for (let a = 0; a < ways.length; a++) {
      if (taken.has(a)) continue;
      let [best, most] = [-1, STRAIGHT];
      for (let b = a + 1; b < ways.length; b++) if (!taken.has(b) && ways[a].dot(ways[b]) < most) [best, most] = [b, ways[a].dot(ways[b])];
      if (best < 0) continue;
      taken.add(a).add(best);
      const long = (longs.get(key(i, by[i][a])) + longs.get(key(i, by[i][best]))) / 2;
      cloth.bend(by[i][a], i, by[i][best], (thick.stiff * s.stiff * Math.sqrt(spread[i])) / long ** 3);
    }
  }
  return { cloth, fits: [() => {}] };
}

/** Gives of a shirt's points, as they lie, where they are to be told: the same, but for the creases that are sharper than linen has. The cloth itself goes on as it lay. */
export function pressed(net) {
  const { count, cut, held } = net;
  const { by } = woven(net);
  const at = (i) => new THREE.Vector3().fromArray(cut, i * 3);
  const runs = by.map((its, i) => { // the threads that go through each point: from whom, to whom
    const ways = its.map((o) => at(o).sub(at(i)).normalize());
    const out = [];
    for (let a = 0; a < ways.length; a++) for (let b = a + 1; b < ways.length; b++) if (ways[a].dot(ways[b]) < STRAIGHT) out.push([its[a], its[b]]);
    return out;
  });
  const [a, b, mid] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let [now, next] = [new Float64Array(count * 3), new Float64Array(count * 3)];
  const sharp = new Float64Array(count);
  return (p) => {
    now.set(p);
    for (let n = 0; n < CREASED.times; n++) {
      for (let i = 0; i < count; i++) {
        sharp[i] = 0;
        for (const [x, y] of runs[i]) {
          mid.fromArray(now, i * 3);
          const turns = a.fromArray(now, x * 3).sub(mid).normalize().dot(b.fromArray(now, y * 3).sub(mid).normalize());
          sharp[i] = Math.max(sharp[i], THREE.MathUtils.smoothstep(turns, CREASED.from, CREASED.to));
        }
      }
      next.set(now);
      for (let i = 0; i < count; i++) {
        if (held[i] === 1) continue;
        const much = by[i].reduce((most, o) => Math.max(most, 0.6 * sharp[o]), sharp[i]) * CREASED.by;
        if (much < 1e-3) continue;
        mid.set(0, 0, 0);
        for (const o of by[i]) mid.add(a.fromArray(now, o * 3));
        a.fromArray(now, i * 3).lerp(mid.divideScalar(by[i].length), much).toArray(next, i * 3);
      }
      [now, next] = [next, now];
    }
    return now;
  };
}
