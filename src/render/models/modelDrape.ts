/**
 * A long garment hung as cloth (2026-12-06, the author: the robes "split and you can see through them, they should have a
 * cloth-simulation"). Each robe is closed all round (tools/creatures/drape.py) and hangs on columns of bones round the body, each from the
 * hips to the fold at the knee and on to the hem; the cloth between two columns rides both. Each drawn frame they are solved as cloth:
 * the fold and the hem of each column a weight on a spring toward where the clip has it, and falling; each kept at its length from the
 * one above; each kept near its neighbours round the ring (it stretches a little, gathers a little, never parts); the cloth down each
 * column and midway between two kept out of the legs' capsules (no nearer them than the margin, nor than it hangs at rest: where it is
 * sewn on at the hips it may lie closer) and from sinking under the ground. Then each bone is turned, by the least turn, from where the
 * clip points it to where the cloth hangs. Render only, pure: run at the end of modelPose.ts's `boneMatrices`, on the bones it has posed
 * (its geometry: modelBones.ts).
 */

import type { CreatureModel, ModelDrape } from './modelFormat';
import { fit, len3, near, nearest, turn, turnOnto, writeBone } from './modelBones';
import type { Placement, PoseScratch } from './modelPose';

/** What a body's garments carry between frames: each column's fold and hem in the world, fold then hem, and how fast they go. */
export interface DrapeState { p: Float32Array; v: Float32Array; live: boolean }
export const createDrapes = (model: CreatureModel): DrapeState => {
  const n = model.drapes.reduce((s, d) => s + d.columns.length * 2, 0);
  return { p: new Float32Array(n * 3), v: new Float32Array(n * 3), live: false };
};

export const DRAPE = {
  gravity: 9.8 * 0.2, // what pulls each weight down past its spring (as a chain's: modelPose.ts)
  lower: 0.78, // the hem springs back at this share of the fold's stiffness (looser, and so later)
  margin: 0.015, // metres of cloth kept between a leg's capsule and the cloth (scaled with the body)
  gather: 0.25, // how much nearer than the clip has them two columns may come: the cloth gathers
  sewn: 0.25, // of the way from the hips to the fold, the cloth lies on the hips: a leg pushes only what hangs below
  lever: 2.5, // the most a push below the hips is carried out to the fold (the column turns about the hips; cloth near them bends instead)
  push: 0.04, // metres a leg pushes the cloth at most in one pass (scaled): a leg come through it in a frame takes it out over a few
  speed: 4, // metres a second the cloth moves at most (scaled): what its pushes leave it is not flung on
  rise: 0.2, // how far above level a column may be lifted, as a share of its length (a robe over a knee, never over the hips)
  tether: [0.3, 0.45], // metres the fold and the hem may stray from where the clip has them (scaled): it lags and gives, it never tangles
  iterations: 4, // passes of the cloth's constraints each step
  rate: 120, // steps a second
  reset: 1.5, // metres from where the clip has it past which the cloth is laid there again (a body placed anew)
} as const;

// scratch, grown to the largest garment: targets, joints, what each step began at, the clip's lower arms, the legs' capsules (and which
// lie along the ground), and the least distance each stretch of cloth keeps from each capsule
let T = new Float32Array(0), J = new Float32Array(0), P0 = new Float32Array(0), LEN = new Float32Array(0), CAPS = new Float32Array(0), NEED = new Float32Array(0);
let FLAT = new Uint8Array(0), BOX = new Float32Array(0); // (BOX: each capsule's segment's least and most x, y and z)
const grow = (cols: number, caps: number): void => {
  if (T.length >= cols * 6 && CAPS.length >= caps * 7 && NEED.length >= cols * 4 * caps) return;
  [T, J, P0, LEN] = [new Float32Array(cols * 6), new Float32Array(cols * 3), new Float32Array(cols * 6), new Float32Array(cols * 2)];
  const k = Math.max(caps, 1);
  [CAPS, NEED, FLAT, BOX] = [new Float32Array(k * 7), new Float32Array(cols * 4 * k), new Uint8Array(k), new Float32Array(k * 6)];
};

/** A garment's legs: their capsules (bone, two ends at rest, a radius), how near each stretch of the cloth is to each at rest, and which
 * lie along the ground at rest (a foot, its toes: more across than up). */
interface Legs { caps: readonly (readonly number[])[]; rest: Float32Array; flat: Uint8Array }
const legSets = new WeakMap<ModelDrape, Legs>();
function legsOf(model: CreatureModel, d: ModelDrape): Legs {
  let legs = legSets.get(d);
  if (!legs) {
    const caps = model.parts.flatMap((p) => p.capsules).filter((c) => d.legs.includes(c[0]));
    const n = d.columns.length;
    const [at, rest, cap] = [new Float32Array(n * 6), new Float32Array(n * 4 * caps.length), new Float32Array(7)];
    d.columns.forEach(([u, l], c) => {
      J.set(model.bones[u].at, c * 3);
      at.set(model.bones[l].at, c * 6);
      at.set(d.hems[c], c * 6 + 3);
    });
    for (let q = 0; q < n * 4; q++) {
      ends(at, 0, q, n, E);
      caps.forEach((c, i) => {
        cap.set(c.slice(1, 7));
        rest[q * caps.length + i] = nearest(E[0], E[1], E[2], E[3], E[4], E[5], cap, 0).d;
      });
    }
    const flat = Uint8Array.from(caps, (c) => (Math.abs(c[5] - c[2]) < Math.hypot(c[4] - c[1], c[6] - c[3]) ? 1 : 0));
    legSets.set(d, (legs = { caps, rest, flat }));
  }
  return legs;
}

const v3 = [0, 0, 0], w3 = [0, 0, 0];

/**
 * Solves every garment of `model` for this frame and turns its bones: `s` and `out` (matrices from `at`) as `boneMatrices` left them,
 * the clip's; `phase` the body's own (its idle sway), `dt` seconds on from the last frame.
 */
export function drapeBones(model: CreatureModel, s: PoseScratch, out: Float32Array, at: number, place: Placement, st: DrapeState, dt: number, time: number, phase: number): void {
  const { wq, wp } = s;
  const s0 = place.scale;
  let base = 0;
  let reset = !st.live || dt <= 0 || dt > 0.2;
  for (const d of model.drapes) {
    const n = d.columns.length;
    grow(n, model.parts.reduce((k, p) => k + p.capsules.length, 0));
    const { caps, rest, flat } = legsOf(model, d);
    // the legs' capsules where the clip has them now
    caps.forEach((c, i) => {
      const o = at + c[0] * 12;
      for (let e = 0; e < 2; e++) for (let r = 0; r < 3; r++) CAPS[i * 7 + e * 3 + r] = out[o + r * 4] * c[1 + e * 3] + out[o + r * 4 + 1] * c[2 + e * 3] + out[o + r * 4 + 2] * c[3 + e * 3] + out[o + r * 4 + 3];
      CAPS[i * 7 + 6] = c[7] * s0 + DRAPE.margin * s0;
      for (let r = 0; r < 3; r++) [BOX[i * 6 + r], BOX[i * 6 + 3 + r]] = [Math.min(CAPS[i * 7 + r], CAPS[i * 7 + 3 + r]), Math.max(CAPS[i * 7 + r], CAPS[i * 7 + 3 + r])];
    });
    // where the clip has each column's fold and hem, with a slow ripple running round the hem (each column a beat after the one before)
    let [cx, cz] = [0, 0];
    for (const [u] of d.columns) [cx, cz] = [cx + wp[u * 3] / n, cz + wp[u * 3 + 2] / n];
    const hips = model.bones[d.columns[0][0]].parent * 4; // (the columns hang from the hips: down along them is the garment's axis)
    turn(wq, hips, 0, -1, 0, v3);
    AXIS[0] = cx; AXIS[2] = cz; AXIS[1] = wp[d.columns[0][0] * 3 + 1]; [AXIS[3], AXIS[4], AXIS[5]] = v3;
    const amount = (d.sway[0] * Math.PI) / 180;
    for (let c = 0; c < n; c++) {
      const [u, l] = d.columns[c];
      const [bu, bl, hem] = [model.bones[u].at, model.bones[l].at, d.hems[c]];
      J[c * 3] = wp[u * 3]; J[c * 3 + 1] = wp[u * 3 + 1]; J[c * 3 + 2] = wp[u * 3 + 2];
      turn(wq, u * 4, (bl[0] - bu[0]) * s0, (bl[1] - bu[1]) * s0, (bl[2] - bu[2]) * s0, v3);
      turn(wq, l * 4, (hem[0] - bl[0]) * s0, (hem[1] - bl[1]) * s0, (hem[2] - bl[2]) * s0, w3);
      const [ox, oz] = [J[c * 3] - cx, J[c * 3 + 2] - cz];
      const on = Math.hypot(ox, oz) || 1;
      const w = amount * Math.sin((time * d.sway[1] + phase + c / n) * 2 * Math.PI);
      const [lu, ll] = [len3(v3[0], v3[1], v3[2]), len3(w3[0], w3[1], w3[2])];
      [LEN[c * 2], LEN[c * 2 + 1]] = [lu, ll];
      const k = c * 6;
      T[k] = J[c * 3] + v3[0] + (ox / on) * lu * w * 0.5; T[k + 1] = J[c * 3 + 1] + v3[1]; T[k + 2] = J[c * 3 + 2] + v3[2] + (oz / on) * lu * w * 0.5;
      T[k + 3] = T[k] + w3[0] + (ox / on) * ll * w; T[k + 4] = T[k + 1] + w3[1]; T[k + 5] = T[k + 2] + w3[2] + (oz / on) * ll * w;
      const p = (base + c * 2) * 3;
      if (!reset && len3(st.p[p] - T[k], st.p[p + 1] - T[k + 1], st.p[p + 2] - T[k + 2]) > DRAPE.reset * s0) reset = true;
    }
    // which push the cloth straight off themselves, never down: a foot, and a leg lying across below the folds (knelt on, fallen)
    let foldY = 0;
    for (let c = 0; c < n; c++) foldY += T[c * 6 + 1] / n;
    for (let i = 0; i < caps.length; i++) {
      const k = i * 7;
      const across = Math.abs(CAPS[k + 4] - CAPS[k + 1]) < len3(CAPS[k + 3] - CAPS[k], 0, CAPS[k + 5] - CAPS[k + 2]);
      FLAT[i] = flat[i] || (across && Math.max(CAPS[k + 1], CAPS[k + 4]) < foldY) ? 1 : 0;
    }
    // how near each stretch of cloth may come to each leg: the capsule and the margin, or as near as it hangs at rest
    for (let k = 0; k < n * 4 * caps.length; k++) NEED[k] = Math.min(CAPS[(k % caps.length) * 7 + 6], rest[k] * s0);
    if (reset) {
      for (let c = 0; c < n * 2; c++) for (let r = 0; r < 3; r++) [st.p[(base + c) * 3 + r], st.v[(base + c) * 3 + r]] = [T[c * 3 + r], 0];
    } else step(d, n, caps.length, base, st, dt, place.y + 0.005 * s0, s0);
    hang(model, d, n, base, st, s, out, at, s0);
    base += n * 2;
  }
  st.live = true;
}

const E = [0, 0, 0, 0, 0, 0];
/** Stretch `q` of the cloth (four a column: down it to the fold, on to the hem, and the same midway to the next column), its two ends
 * from `src` (fold and hem a column, from `off`; the joints are J's, and an upper stretch begins below what is sewn on): into `e`. */
function ends(src: Float32Array, off: number, q: number, n: number, e: number[]): void {
  const c = q >> 2, kind = q & 3;
  const c2 = kind >= 2 ? (c + 1) % n : c;
  const la = kind & 1 ? 0 : -1, lb = kind & 1 ? 1 : 0;
  for (let r = 0; r < 3; r++) {
    e[3 + r] = (src[(off + c * 2 + lb) * 3 + r] + src[(off + c2 * 2 + lb) * 3 + r]) / 2;
    const top = (J[c * 3 + r] + J[c2 * 3 + r]) / 2;
    e[r] = la < 0 ? top + (e[3 + r] - top) * DRAPE.sewn : (src[(off + c * 2 + la) * 3 + r] + src[(off + c2 * 2 + la) * 3 + r]) / 2;
  }
}

/** Moves the weights at `level` of stretch `q`'s column (and the next, midway) by `k` of (x, y, z). */
function move(st: DrapeState, base: number, q: number, n: number, level: number, k: number, x: number, y: number, z: number): void {
  const c = q >> 2;
  for (let i = 0; i < ((q & 3) >= 2 ? 2 : 1); i++) {
    const o = (base + ((c + i) % n) * 2 + level) * 3;
    st.p[o] += x * k; st.p[o + 1] += y * k; st.p[o + 2] += z * k;
  }
}

/** `dt` seconds of the cloth: each weight on its spring and falling, then held by what holds it; its speed what it moved. */
function step(d: ModelDrape, n: number, nc: number, base: number, st: DrapeState, dt: number, floor: number, scale: number): void {
  const steps = Math.max(1, Math.round(dt * DRAPE.rate));
  const h = dt / steps;
  for (let k = 0; k < steps; k++) {
    for (let c = 0; c < n; c++) for (let lv = 0; lv < 2; lv++) {
      const o = (base + c * 2 + lv) * 3, t = (c * 2 + lv) * 3;
      const stiff = lv ? d.stiff * DRAPE.lower : d.stiff, damp = lv ? d.damp * Math.sqrt(DRAPE.lower) : d.damp;
      for (let r = 0; r < 3; r++) {
        const goal = lv ? st.p[o - 3 + r] + T[t + r] - T[t - 3 + r] : T[t + r]; // (the hem: where the clip has it below the fold as it hangs now)
        P0[t + r] = st.p[o + r];
        st.v[o + r] += (stiff * (goal - st.p[o + r]) - damp * st.v[o + r] - (r === 1 ? DRAPE.gravity * d.weight : 0)) * h;
        st.p[o + r] += st.v[o + r] * h;
      }
    }
    for (let it = 0; it < DRAPE.iterations; it++) constrain(d, n, nc, base, st, floor, scale);
    for (let c = 0; c < n * 2; c++) {
      const o = (base + c) * 3;
      const vx = (st.p[o] - P0[c * 3]) / h, vy = (st.p[o + 1] - P0[c * 3 + 1]) / h, vz = (st.p[o + 2] - P0[c * 3 + 2]) / h;
      const k = Math.min(1, (DRAPE.speed * scale) / (len3(vx, vy, vz) || 1));
      st.v[o] = vx * k; st.v[o + 1] = vy * k; st.v[o + 2] = vz * k;
    }
  }
}

// the garment's own axis this frame: where its hips are and which way is down along it (the cloth is outside the legs: away from it)
const AXIS = [0, 0, 0, 0, -1, 0];
const OUT = [0, 0, 0];
/** The way a stretch touching a capsule is pushed out (into OUT, of unit length) and how far (returned): away from the garment's axis and
 * across the leg, so the cloth comes out on the outer side of it even where a leg came through it in a frame; off a foot (`flat`), straight
 * off it and never down, so a hem to the ground rides up over a toe. */
function way(e: number[], m: typeof near, c: Float32Array, k: number, need: number, flat: boolean): number {
  let ux = m.nx, uy = Math.max(0, m.ny), uz = m.nz;
  if (!flat) {
    const px = e[0] + (e[3] - e[0]) * m.s, py = e[1] + (e[4] - e[1]) * m.s, pz = e[2] + (e[5] - e[2]) * m.s;
    let ox = px - AXIS[0], oy = py - AXIS[1], oz = pz - AXIS[2];
    const along = ox * AXIS[3] + oy * AXIS[4] + oz * AXIS[5];
    ox -= along * AXIS[3]; oy -= along * AXIS[4]; oz -= along * AXIS[5];
    const ax = c[k + 3] - c[k], ay = c[k + 4] - c[k + 1], az = c[k + 5] - c[k + 2];
    const al = len3(ax, ay, az) || 1;
    const across = m.t > 0 && m.t < 1 ? (ox * ax + oy * ay + oz * az) / al : 0; // (off an end: straight out)
    ux = ox - (across * ax) / al; uy = oy - (across * ay) / al; uz = oz - (across * az) / al;
  }
  let ul = len3(ux, uy, uz);
  if (ul < 1e-6) {
    ux = flat ? 0 : m.nx; uy = flat ? 1 : m.ny; uz = flat ? 0 : m.nz; ul = flat ? 1 : m.d || 1;
  }
  OUT[0] = ux / ul; OUT[1] = uy / ul; OUT[2] = uz / ul;
  const nd = m.nx * OUT[0] + m.ny * OUT[1] + m.nz * OUT[2]; // how far out along that way it is now; it goes on until it is `need` from the leg
  return -nd + Math.sqrt(Math.max(0, nd * nd - m.d * m.d + need * need));
}

/** One pass of what holds the cloth, the softest first and the hardest last, so what is left undone is the softest's: round the ring
 * (cloth stretches), near the clip and at its lengths, out of the legs (a body is not gone through), above the ground. */
function constrain(d: ModelDrape, n: number, nc: number, base: number, st: DrapeState, floor: number, scale: number): void {
  const p = st.p;
  for (let lv = 0; lv < 2; lv++) for (let c = 0; c < (d.closed ? n : n - 1); c++) { // round the ring: it stretches a little, gathers a little
    const i = (base + c * 2 + lv) * 3, j = (base + ((c + 1) % n) * 2 + lv) * 3, ti = (c * 2 + lv) * 3, tj = (((c + 1) % n) * 2 + lv) * 3;
    const rest = len3(T[ti] - T[tj], T[ti + 1] - T[tj + 1], T[ti + 2] - T[tj + 2]);
    const now = len3(p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2]) || 1e-6;
    const want = Math.min(rest * (1 + d.stretch), Math.max(rest * (1 - DRAPE.gather), now));
    if (want === now) continue;
    const k = (now - want) / now / 2;
    for (let r = 0; r < 3; r++) {
      const dd = (p[j + r] - p[i + r]) * k;
      p[i + r] += dd; p[j + r] -= dd;
    }
  }
  for (let c = 0; c < n; c++) { // near the clip, never lifted over the hips, and each at its length from the one above
    const f = (base + c * 2) * 3, hm = (base + c * 2 + 1) * 3;
    tether(p, f, c * 6, DRAPE.tether[0] * scale);
    tether(p, hm, c * 6 + 3, DRAPE.tether[1] * scale);
    const below = (p[f] - J[c * 3]) * AXIS[3] + (p[f + 1] - J[c * 3 + 1]) * AXIS[4] + (p[f + 2] - J[c * 3 + 2]) * AXIS[5];
    const low = -DRAPE.rise * LEN[c * 2]; // (lifted no higher than a little above level: down along the garment's axis at least this)
    if (below < low) for (let r = 0; r < 3; r++) p[f + r] += (low - below) * AXIS[3 + r];
    fit(p, f, J, c * 3, LEN[c * 2]);
    fit(p, hm, p, f, LEN[c * 2 + 1]);
  }
  for (let q = 0; q < n * 4; q++) { // out of the legs: a stretch pushed off a capsule, its ends by how near each is to the touch
    if ((q & 3) >= 2 && !d.closed && q >> 2 === n - 1) continue;
    ends(p, base, q, n, E);
    for (let i = 0; i < nc; i++) {
      const k7 = i * 7, b6 = i * 6, need = NEED[q * nc + i];
      if (BOX[b6] - need > Math.max(E[0], E[3]) || BOX[b6 + 3] + need < Math.min(E[0], E[3]) || BOX[b6 + 1] - need > Math.max(E[1], E[4])
        || BOX[b6 + 4] + need < Math.min(E[1], E[4]) || BOX[b6 + 2] - need > Math.max(E[2], E[5]) || BOX[b6 + 5] + need < Math.min(E[2], E[5])) continue; // (apart on an axis: they cannot touch)
      const m = nearest(E[0], E[1], E[2], E[3], E[4], E[5], CAPS, k7);
      if (m.d >= need) continue;
      const k = Math.min(way(E, m, CAPS, k7, need, FLAT[i] === 1), DRAPE.push * scale);
      if ((q & 1) === 0) move(st, base, q, n, 0, k * Math.min(DRAPE.lever, 1 / (DRAPE.sewn + (1 - DRAPE.sewn) * m.s)), OUT[0], OUT[1], OUT[2]); // (its top is sewn on: the fold carries it)
      else {
        const w = (1 - m.s) ** 2 + m.s ** 2;
        move(st, base, q, n, 0, (k * (1 - m.s)) / w, OUT[0], OUT[1], OUT[2]);
        move(st, base, q, n, 1, (k * m.s) / w, OUT[0], OUT[1], OUT[2]);
      }
      ends(p, base, q, n, E); // (where it is now, for the next capsule)
    }
  }
  for (let c = 0; c < n; c++) { // above the ground (unless the clip lays it lower)
    const f = (base + c * 2) * 3, hm = (base + c * 2 + 1) * 3;
    p[f + 1] = Math.max(p[f + 1], Math.min(T[c * 6 + 1], floor));
    p[hm + 1] = Math.max(p[hm + 1], Math.min(T[c * 6 + 4], floor));
  }
}

/** Brings the point at `p[o..]` within `most` of where the clip has it (`T[t..]`). */
function tether(p: Float32Array, o: number, t: number, most: number): void {
  const off = len3(p[o] - T[t], p[o + 1] - T[t + 1], p[o + 2] - T[t + 2]);
  if (off > most) for (let r = 0; r < 3; r++) p[o + r] = T[t + r] + ((p[o + r] - T[t + r]) * most) / off;
}

/** Each column's two bones turned from where the clip points them to where the cloth hangs: the upper about its joint onto its fold, the
 * lower from the fold onto its hem; their matrices written again, and their turns and joints left for the skin (modelPose.ts). */
function hang(model: CreatureModel, d: ModelDrape, n: number, base: number, st: DrapeState, s: PoseScratch, out: Float32Array, at: number, s0: number): void {
  const { wq, wp } = s;
  for (let c = 0; c < n; c++) {
    const [u, l] = d.columns[c];
    const [bu, bl, hem] = [model.bones[u].at, model.bones[l].at, d.hems[c]];
    const [f, h] = [(base + c * 2) * 3, (base + c * 2 + 1) * 3];
    turn(wq, u * 4, bl[0] - bu[0], bl[1] - bu[1], bl[2] - bu[2], v3);
    [w3[0], w3[1], w3[2]] = [st.p[f] - wp[u * 3], st.p[f + 1] - wp[u * 3 + 1], st.p[f + 2] - wp[u * 3 + 2]];
    turnOnto(wq, u * 4, v3, w3);
    writeBone(out, at + u * 12, wq, u * 4, wp[u * 3], wp[u * 3 + 1], wp[u * 3 + 2], bu, s0);
    turn(wq, u * 4, (bl[0] - bu[0]) * s0, (bl[1] - bu[1]) * s0, (bl[2] - bu[2]) * s0, v3); // (the fold where the upper bone now puts it: no seam)
    [wp[l * 3], wp[l * 3 + 1], wp[l * 3 + 2]] = [wp[u * 3] + v3[0], wp[u * 3 + 1] + v3[1], wp[u * 3 + 2] + v3[2]];
    turn(wq, l * 4, hem[0] - bl[0], hem[1] - bl[1], hem[2] - bl[2], v3);
    [w3[0], w3[1], w3[2]] = [st.p[h] - wp[l * 3], st.p[h + 1] - wp[l * 3 + 1], st.p[h + 2] - wp[l * 3 + 2]];
    turnOnto(wq, l * 4, v3, w3);
    writeBone(out, at + l * 12, wq, l * 4, wp[l * 3], wp[l * 3 + 1], wp[l * 3 + 2], bl, s0);
  }
}
