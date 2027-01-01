/**
 * A long garment hung as cloth (2026-12-06, the author: the robes "split and you can see through them, they should have a
 * cloth-simulation"). Each robe is closed all round (tools/creatures/drape.py) and hangs on columns of bones round the body, each from the
 * hips to the fold at the knee and on to the hem; the cloth between two columns rides both. Each drawn frame they are solved as cloth:
 * the fold and the hem of each column a weight on a spring toward where the clip has it, and falling; each kept at its length from the
 * one above; each kept near its neighbours round the ring (it stretches a little, gathers a little, never parts); the cloth down each
 * column and between it and the next kept out of the legs, on its own side of them (drapeLegs.ts), and from sinking under the ground. Then
 * each bone is turned, by the least turn, from where the clip points it to where the cloth hangs. Render only, pure: run at the end of
 * modelPose.ts's `boneMatrices`, on the bones it has posed (its geometry: modelBones.ts).
 *
 * How it goes with its wearer (2026-12-28). What damps the cloth is the body it hangs about, not the room: it lags as the body starts, is
 * carried along, swings on as the body stops, and comes to rest; the air of its going lays it back a little, more the faster it goes.
 * (It was damped against the world: whoever walked faster than a stroll dragged his robe at the end of its tether, a hand's breadth and
 * more behind him and as stiff as a board.) And where a knee is lifted into it, it gathers in the groin, so that it bends over the knee and
 * not past it.
 */

import type { CreatureModel, ModelDrape } from './modelFormat';
import { fit, len3, nearest, turn, turnOnto, writeBone } from './modelBones';
import { HARD, HELD_AT, LINES, SLIDES, beside, besideLeg, createHomes, layHomes, legsOf, type Legs } from './drapeLegs';
import type { Placement, PoseScratch } from './modelPose';

/** What a body's garments carry between frames: each column's fold and hem in the world, fold then hem, and how fast they go; and the matrix
 * of the hips each garment hangs from. */
export interface DrapeState { p: Float32Array; v: Float32Array; b: Float32Array; live: boolean; drags: Uint8Array | null } // (and by weight, which are hems that drag over the floor: those of the columns the names `hems` are of)
export const createDrapes = (model: CreatureModel, hems?: RegExp): DrapeState => {
  const n = model.drapes.reduce((s, d) => s + d.columns.length * 2, 0);
  return { p: new Float32Array(n * 3), v: new Float32Array(n * 3), b: new Float32Array(model.drapes.length * 12), live: false, drags: hems ? Uint8Array.from(model.drapes.flatMap((d) => d.columns.flatMap(([, l]) => [0, hems.test(model.bones[l].name) ? 1 : 0]))) : null };
};

export const DRAPE = {
  gravity: 9.8 * 0.2, // what pulls each weight down past its spring (as a chain's: modelPose.ts)
  lower: 0.78, // the hem springs back at this share of the fold's stiffness (looser, and so later)
  margin: 0.015, // metres of cloth kept between a leg's capsule and the cloth (scaled with the body)
  gather: 0.25, // how much nearer than the clip has them two columns may come: the cloth gathers
  lever: 2.5, // the most a push below the hips is carried out to the fold (the column turns about the hips; cloth near them bends instead)
  push: 0.085, // of a column's half, how far a leg pushes the cloth at most in one pass: a leg come through it in a frame takes it out over a few
  speed: 4, // metres a second the cloth moves at most past its wearer (scaled): what its pushes leave it is not flung on
  rise: 0.2, // how far above level a column may be lifted, as a share of its length (a robe over a knee, never over the hips)
  tether: [0.64, 0.96], // how far the fold and the hem may stray from where the clip has them, in halves of a column: it lags and gives, it never tangles (but as far as a leg puts it out it goes)
  air: 0.022, // how far the air of its going lays a cloth of a robe's weight back: by this times its speed squared, as a slope
  bent: [0.9, 0.5], // over a lifted knee: from this much of a bend (its cosine) the cloth begins to gather in the groin, and at this much it does so wholly...
  gathers: 0.6, // ...to this share of its length at the least
  lifts: 1.25, // and how far that thigh lifts the cloth where it is sewn on, at most: this many times as far as the leg is wide
  gap: [0.4, 0.8], // between the legs the cloth is kept from falling through by as much as its own way out is square to the gap: from here, wholly from here
  steep: [0.35, 0.75], // a foot is one lifted off the ground, with sides of its own to the cloth, by how steeply it points (a sine): from here, wholly from here
  iterations: 4, // passes of the cloth's constraints each step
  rate: 120, // steps a second
  drags: { grips: 18, near: 0.03 }, // a hem that drags: how hard the floor holds it, metres a second each second (scaled), and how far off it no more
  sinks: [0.05, 4], // how far the hips it is sewn to are under the floor of one who goes down into that, metres, and from there on how many times as far it may go under: else none goes under, whatever its clip does (a coat that falls in a heap lies on it)
  reset: 1.6, // columns from where the clip has it past which the cloth is laid there again (a body placed anew)
} as const;

// scratch, grown to the largest garment: targets, joints, what each step began at, the lengths of each column's halves (and of the upper one as it is
// gathered), how far each weight may stray this frame, how fast the hips carry each weight along with them, the legs' capsules, each one's box, and the least distance each stretch of cloth keeps from each foot
let T = new Float32Array(0), J = new Float32Array(0), P0 = new Float32Array(0), LEN = new Float32Array(0), UP = new Float32Array(0), TIE = new Float32Array(0), GO = new Float32Array(0);
let CAPS = new Float32Array(0), NEED = new Float32Array(0), BOX = new Float32Array(0), FROM = new Float32Array(0);
const HOMES = createHomes();
const grow = (cols: number, caps: number): void => {
  if (T.length >= cols * 6 && CAPS.length >= caps * 7 && NEED.length >= cols * 4 * caps) return;
  [T, J, P0, LEN, UP, TIE, GO] = [new Float32Array(cols * 6), new Float32Array(cols * 3), new Float32Array(cols * 6), new Float32Array(cols * 2), new Float32Array(cols), new Float32Array(cols * 2), new Float32Array(cols * 6)];
  const k = Math.max(caps, 1);
  [CAPS, NEED, BOX, FROM] = [new Float32Array(k * 7), new Float32Array(cols * 4 * k), new Float32Array(k * 6), new Float32Array(cols * LINES * k)];
};

/** How near each stretch of a garment is to each foot at rest (four stretches a column: `ends`). */
const feetSets = new WeakMap<ModelDrape, Float32Array>();
function feetOf(model: CreatureModel, d: ModelDrape, set: Legs): Float32Array {
  let rest = feetSets.get(d);
  if (!rest) {
    const n = d.columns.length;
    const [at, joints, cap] = [new Float32Array(n * 6), J.slice(), new Float32Array(7)];
    d.columns.forEach(([u, l], c) => {
      J.set(model.bones[u].at, c * 3);
      at.set(model.bones[l].at, c * 6);
      at.set(d.hems[c], c * 6 + 3);
    });
    rest = new Float32Array(n * 4 * set.caps.length);
    for (let q = 0; q < n * 4; q++) {
      ends(at, 0, q, n, E);
      set.caps.forEach((c, i) => {
        cap.set(c.slice(1, 7));
        rest![q * set.caps.length + i] = nearest(E[0], E[1], E[2], E[3], E[4], E[5], cap, 0).d;
      });
    }
    J.set(joints);
    feetSets.set(d, rest);
  }
  return rest;
}

/** How wide the cloth is cut between each column and the next, at the fold and at the hem. */
const widthSets = new WeakMap<ModelDrape, Float32Array>();
let WIDE: Float32Array = new Float32Array(0);
function widthsOf(model: CreatureModel, d: ModelDrape): Float32Array {
  let wide = widthSets.get(d);
  if (!wide) {
    const n = d.columns.length;
    const at = (c: number, lv: number): readonly number[] => (lv ? d.hems[c % n] : model.bones[d.columns[c % n][1]].at);
    wide = new Float32Array(n * 2);
    for (let i = 0; i < n * 2; i++) {
      const [a, b] = [at(i >> 1, i & 1), at((i >> 1) + 1, i & 1)];
      wide[i] = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    }
    widthSets.set(d, wide);
  }
  return wide;
}

const v3 = [0, 0, 0], w3 = [0, 0, 0];
// the garment's own axis this frame: where its middle is at the hips, and which way is down along it; how its hips have gone since the last frame (the
// one move, a turn and a way, that takes them from there to here), and how fast its middle goes through the air
const AXIS = [0, 0, 0, 0, -1, 0];
const GONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const WIND = [0, 0, 0];

/**
 * Solves every garment of `model` for this frame and turns its bones: `s` and `out` (matrices from `at`) as `boneMatrices` left them,
 * the clip's; `phase` the body's own (its idle sway), `dt` seconds on from the last frame.
 */
export function drapeBones(model: CreatureModel, s: PoseScratch, out: Float32Array, at: number, place: Placement, st: DrapeState, dt: number, time: number, phase: number): void {
  const { wq, wp } = s;
  const s0 = place.scale;
  let base = 0;
  let reset = !st.live || dt <= 0 || dt > 0.2;
  for (let g = 0; g < model.drapes.length; g++) {
    const d = model.drapes[g];
    const n = d.columns.length;
    grow(n, model.parts.reduce((k, p) => k + p.capsules.length, 0));
    const set = legsOf(model, d);
    const { caps } = set;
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
    const hips = model.bones[d.columns[0][0]].parent; // (the columns hang from the hips: down along them is the garment's axis)
    turn(wq, hips * 4, 0, -1, 0, v3);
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
      if (!reset && len3(st.p[p] - T[k], st.p[p + 1] - T[k + 1], st.p[p + 2] - T[k + 2]) > DRAPE.reset * (lu + ll)) reset = true;
    }
    carried(out, at + hips * 12, st, g * 12, base, n, reset ? 0 : dt);
    layHomes(HOMES, set, n, J, AXIS, CAPS);
    WIDE = widthsOf(model, d);
    gathered(set, n, s0);
    // how near each stretch of cloth may come to each foot: the capsule and the margin, or as near as it hangs at rest
    const rest = feetOf(model, d, set);
    for (let k = 0; k < n * 4 * caps.length; k++) NEED[k] = Math.min(CAPS[(k % caps.length) * 7 + 6], rest[k] * s0);
    if (reset) {
      for (let c = 0; c < n * 2; c++) for (let r = 0; r < 3; r++) [st.p[(base + c) * 3 + r], st.v[(base + c) * 3 + r]] = [T[c * 3 + r], 0];
    } else step(d, set, n, base, st, dt, place.y + 0.005 * s0, s0);
    hang(model, d, n, base, st, s, out, at, s0);
    base += n * 2;
  }
  st.live = true;
}

/** How fast the hips (their matrix at `out[m]`; as it was last frame, at `st.b[g]`) take each weight along where it hangs now, as if it were one with them: into
 * GO. A robe that stands out from a body spinning round goes the faster for it, and stands out still. And how fast they go themselves: into WIND. */
function carried(out: Float32Array, m: number, st: DrapeState, g: number, base: number, n: number, dt: number): void {
  const { b, p } = st;
  const size = b[g] * b[g] + b[g + 1] * b[g + 1] + b[g + 2] * b[g + 2] || 1;
  for (let r = 0; r < 3; r++) {
    const i = r * 4;
    for (let c = 0; c < 3; c++) GONE[i + c] = (out[m + i] * b[g + c * 4] + out[m + i + 1] * b[g + c * 4 + 1] + out[m + i + 2] * b[g + c * 4 + 2]) / size;
    GONE[i + 3] = out[m + i + 3] - GONE[i] * b[g + 3] - GONE[i + 1] * b[g + 7] - GONE[i + 2] * b[g + 11];
  }
  for (let r = 0; r < 3; r++) {
    const i = r * 4;
    WIND[r] = dt > 0 ? (out[m + i + 3] - b[g + i + 3]) / dt : 0;
    for (let c = 0; c < n * 2; c++) {
      const o = (base + c) * 3;
      GO[c * 3 + r] = dt > 0 ? (GONE[i] * p[o] + GONE[i + 1] * p[o + 1] + GONE[i + 2] * p[o + 2] + GONE[i + 3] - p[o + r]) / dt : 0;
    }
  }
  for (let i = 0; i < 12; i++) b[g + i] = out[m + i];
}

/** Where a thigh is lifted into the cloth: each column's top rides up over it (its joint, in J), and what is too much of its upper half, from there over the
 * knee, gathers in the groin (into UP: how long it is as it hangs). */
function gathered(set: Legs, n: number, scale: number): void {
  const legs = set.legs.length;
  const caps = set.caps.length;
  for (let c = 0; c < n; c++) {
    const [q, j] = [c * LINES, c * 3];
    UP[c] = LEN[c * 2];
    for (let k = 0; k < legs; k++) {
      const leg = set.legs[k];
      if (leg.length < 2) continue;
      besideLeg(HOMES, CAPS, caps, leg, q, J[j], J[j + 1], J[j + 2], set.sewn[q * legs + k] * scale);
      const lift = Math.min(beside.by, DRAPE.lifts * beside.wide);
      if (lift > 0) {
        J[j] += beside.ux * lift; J[j + 1] += beside.uy * lift; J[j + 2] += beside.uz * lift;
      }
    }
  }
  for (let q = 0; q < n * LINES; q++) for (let k = 0; k < legs; k++) { // how near each line now begins to each leg
    const [c, w] = [Math.floor(q / LINES), (q % LINES) / LINES];
    const [i, j] = [c * 3, ((c + 1) % n) * 3];
    const [x, y, z] = [J[i] + (J[j] - J[i]) * w, J[i + 1] + (J[j + 1] - J[i + 1]) * w, J[i + 2] + (J[j + 2] - J[i + 2]) * w];
    besideLeg(HOMES, CAPS, caps, set.legs[k], q, x, y, z, 0);
    const [ox, oy, oz] = [x - beside.qx, y - beside.qy, z - beside.qz];
    FROM[q * legs + k] = ox * beside.nx + oy * beside.ny + oz * beside.nz < 0 ? 0 : len3(ox, oy, oz);
  }
  for (let c = 0; c < n; c++) {
    const [q, j, t, len] = [c * LINES, c * 3, c * 6, LEN[c * 2]];
    for (let k = 0; k < legs; k++) {
      const leg = set.legs[k];
      if (leg.length < 2) continue;
      const i = leg[0] * 7;
      const [kx, ky, kz, wide] = [CAPS[i + 3], CAPS[i + 4], CAPS[i + 5], CAPS[i + 6]];
      // is this knee under this column? how far it is from where the clip has the column's upper half
      const [gx, gy, gz] = [T[t] - J[j], T[t + 1] - J[j + 1], T[t + 2] - J[j + 2]];
      const s = Math.max(0, ((kx - J[j]) * gx + (ky - J[j + 1]) * gy + (kz - J[j + 2]) * gz) / (gx * gx + gy * gy + gz * gz || 1));
      const over = Math.min(1, Math.max(0, 2 - len3(kx - J[j] - gx * s, ky - J[j + 1] - gy * s, kz - J[j + 2] - gz * s) / wide));
      if (over <= 0) continue;
      const [a, b] = [(q * caps + leg[0]) * 3, (q * caps + leg[1]) * 3];
      const { way } = HOMES;
      const [wx, wy, wz] = [way[a] + way[b], way[a + 1] + way[b + 1], way[a + 2] + way[b + 2]]; // the way out over the knee
      const wl = wide / (len3(wx, wy, wz) || 1);
      const [x, y, z] = [kx + wx * wl - J[j], ky + wy * wl - J[j + 1], kz + wz * wl - J[j + 2]];
      const far = len3(x, y, z) || 1;
      const plumb = (x * AXIS[3] + y * AXIS[4] + z * AXIS[5]) / far; // how near straight down the cloth goes to it
      const bend = Math.min(1, Math.max(0, (DRAPE.bent[0] - plumb) / (DRAPE.bent[0] - DRAPE.bent[1])));
      const to = Math.min(len, Math.max(DRAPE.gathers * len, far));
      UP[c] = Math.min(UP[c], len + (to - len) * over * bend * bend * (3 - 2 * bend));
    }
  }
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
    e[r] = la < 0 ? top + (e[3 + r] - top) * HELD_AT[0] : (src[(off + c * 2 + la) * 3 + r] + src[(off + c2 * 2 + la) * 3 + r]) / 2;
  }
}

/** Moves the weights at `level` of column `c` (and of the next, for what hangs midway) by `k` of (x, y, z). */
function move(st: DrapeState, base: number, c: number, midway: boolean, n: number, level: number, k: number, x: number, y: number, z: number): void {
  for (let i = 0; i < (midway ? 2 : 1); i++) {
    const o = (base + ((c + i) % n) * 2 + level) * 3;
    st.p[o] += x * k; st.p[o + 1] += y * k; st.p[o + 2] += z * k;
  }
}

/** `dt` seconds of the cloth: each weight on its spring and falling, then held by what holds it; its speed what it moved. */
function step(d: ModelDrape, set: Legs, n: number, base: number, st: DrapeState, dt: number, floor: number, scale: number): void {
  const steps = Math.max(1, Math.round(dt * DRAPE.rate));
  const h = dt / steps;
  const fast = len3(WIND[0], WIND[1], WIND[2]);
  const air = DRAPE.air / Math.max(0.25, d.weight);
  for (let i = 0; i < n * 2; i++) TIE[i] = DRAPE.tether[i & 1] * LEN[i];
  const laid = (air * fast) / Math.sqrt(1 + (air * fast * fast) ** 2); // (the air lays each half of a column back against the way they go: the sine of that slope)
  for (let k = 0; k < steps; k++) {
    for (let c = 0; c < n; c++) for (let lv = 0; lv < 2; lv++) {
      const o = (base + c * 2 + lv) * 3, t = (c * 2 + lv) * 3;
      const stiff = lv ? d.stiff * DRAPE.lower : d.stiff, damp = lv ? d.damp * Math.sqrt(DRAPE.lower) : d.damp;
      const back = LEN[c * 2 + lv] * laid;
      const free = lv && st.drags ? 1 - gripped(st, base + c * 2 + 1, floor, scale) : 1; // (what lies on the floor is carried round by nobody)
      for (let r = 0; r < 3; r++) {
        const goal = (lv ? st.p[o - 3 + r] + T[t + r] - T[t - 3 + r] : T[t + r]) - WIND[r] * back; // (the hem: where the clip has it below the fold as it hangs now)
        P0[t + r] = st.p[o + r];
        st.v[o + r] += (stiff * (goal - st.p[o + r]) - damp * (st.v[o + r] - (r === 1 ? 1 : free) * GO[t + r]) - (r === 1 ? DRAPE.gravity * d.weight : 0)) * h;
        st.p[o + r] += st.v[o + r] * h;
      }
    }
    for (let it = 0; it < DRAPE.iterations; it++) constrain(d, set, n, base, st, floor, scale);
    if (st.drags) for (let c = 0; c < n; c++) drag(st, base + c * 2 + 1, (c * 2 + 1) * 3, floor, scale, h);
    for (let c = 0; c < n * 2; c++) {
      const o = (base + c) * 3, t = c * 3;
      const vx = (st.p[o] - P0[t]) / h - GO[t], vy = (st.p[o + 1] - P0[t + 1]) / h - GO[t + 1], vz = (st.p[o + 2] - P0[t + 2]) / h - GO[t + 2];
      const k = Math.min(1, (DRAPE.speed * scale) / (len3(vx, vy, vz) || 1));
      st.v[o] = GO[t] + vx * k; st.v[o + 1] = GO[t + 1] + vy * k; st.v[o + 2] = GO[t + 2] + vz * k;
    }
  }
}

/** How much of weight `i` lies on the floor, if it is a hem that drags over it: 0 to 1. */
const gripped = (st: DrapeState, i: number, floor: number, scale: number): number => (st.drags![i] ? Math.min(1, Math.max(0, 1 - (st.p[i * 3 + 1] - floor) / (DRAPE.drags.near * scale))) : 0);

/** The floor holds weight `i`, that was at `P0[t]` as this step of `h` seconds began: it stays where it lies till it is drawn harder than that, and then comes after, the slower for it. */
function drag(st: DrapeState, i: number, t: number, floor: number, scale: number, h: number): void {
  const grip = gripped(st, i, floor, scale);
  if (grip <= 0) return;
  const { p } = st;
  const o = i * 3;
  const [dx, dz] = [p[o] - P0[t], p[o + 2] - P0[t + 2]];
  const goes = Math.max(0, 1 - (DRAPE.drags.grips * scale * grip * h * h) / (Math.hypot(dx, dz) || 1));
  p[o] = P0[t] + dx * goes;
  p[o + 2] = P0[t + 2] + dz * goes;
}

/** One pass of what holds the cloth, the softest first and the hardest last, so what is left undone is the softest's: round the ring
 * (cloth stretches), near the clip and at its lengths, out of the legs (a body is not gone through), above the ground. */
function constrain(d: ModelDrape, set: Legs, n: number, base: number, st: DrapeState, floor: number, scale: number): void {
  const p = st.p;
  for (let lv = 0; lv < 2; lv++) for (let c = 0; c < (d.closed ? n : n - 1); c++) { // round the ring: it stretches a little, gathers a little
    const i = (base + c * 2 + lv) * 3, j = (base + ((c + 1) % n) * 2 + lv) * 3, ti = (c * 2 + lv) * 3, tj = (((c + 1) % n) * 2 + lv) * 3;
    const clip = len3(T[ti] - T[tj], T[ti + 1] - T[tj + 1], T[ti + 2] - T[tj + 2]);
    const cut = WIDE[c * 2 + lv] * scale; // (how wide the cloth between them is; a clip that draws them further apart has it so)
    const now = len3(p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2]) || 1e-6;
    const want = Math.min(Math.max(clip, cut) * (1 + d.stretch), Math.max(Math.min(clip, cut) * (1 - DRAPE.gather), now));
    if (want === now) continue;
    const k = (now - want) / now / 2;
    for (let r = 0; r < 3; r++) {
      const dd = (p[j + r] - p[i + r]) * k;
      p[i + r] += dd; p[j + r] -= dd;
    }
  }
  for (let c = 0; c < n; c++) { // near the clip, never lifted over the hips, and each at its length from the one above
    const f = (base + c * 2) * 3, hm = (base + c * 2 + 1) * 3;
    tether(p, f, c * 6, TIE[c * 2]);
    tether(p, hm, c * 6 + 3, TIE[c * 2 + 1]);
    const below = (p[f] - J[c * 3]) * AXIS[3] + (p[f + 1] - J[c * 3 + 1]) * AXIS[4] + (p[f + 2] - J[c * 3 + 2]) * AXIS[5];
    const low = -DRAPE.rise * UP[c]; // (lifted no higher than a little above level: down along the garment's axis at least this)
    if (below < low) for (let r = 0; r < 3; r++) p[f + r] += (low - below) * AXIS[3 + r];
    fit(p, f, J, c * 3, UP[c]);
    fit(p, hm, p, f, LEN[c * 2 + 1]);
  }
  const lines = set.legs.length ? (d.closed ? n : n - 1) * LINES + (d.closed ? 0 : 1) : 0;
  for (let q = 1; q < lines; q += 2) offLegs(set, n, q, base, st, scale);
  for (let q = 0; q < lines; q += 2) offLegs(set, n, q, base, st, scale); // (the columns' own last: which side of a leg each fold is on is theirs to say)
  offFeet(d, set, n, base, st);
  for (let c = 0; c < n; c++) { // above the ground (but of one who goes down into that, and whose clip lays it lower)
    const f = (base + c * 2) * 3, hm = (base + c * 2 + 1) * 3;
    const least = set.caps.length ? floor - Math.max(0, floor - J[c * 3 + 1] - DRAPE.sinks[0] * scale) * DRAPE.sinks[1] : -Infinity;
    p[f + 1] = Math.max(p[f + 1], Math.min(floor, Math.max(least, T[c * 6 + 1])));
    const up = Math.min(floor, Math.max(least, T[c * 6 + 4])) - p[hm + 1];
    if (up <= 0) continue;
    p[hm + 1] += up;
    // (and what would be under it lies out from them on it, and is not pushed up in a heap at their feet)
    const [ox, oz] = [J[c * 3] - AXIS[0], J[c * 3 + 2] - AXIS[2]];
    const out = Math.min(up, LEN[c * 2 + 1] * 0.5) / (Math.hypot(ox, oz) || 1);
    if (len3(p[hm] + ox * out - p[f], p[hm + 1] - p[f + 1], p[hm + 2] + oz * out - p[f + 2]) < LEN[c * 2 + 1]) [p[hm], p[hm + 2]] = [p[hm] + ox * out, p[hm + 2] + oz * out];
  }
}

// a line of the cloth, its joint, its fold and its hem; and what of the legs lies beside a point of it (their middle lines there, and the way out from each)
const LINE = [0, 0, 0, 0, 0, 0, 0, 0, 0];
const SIDES = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]];

/** Line `q` of the cloth (a column, or one between it and the next) held off the legs on its own side of them, and from going through between them. */
function offLegs(set: Legs, n: number, q: number, base: number, st: DrapeState, scale: number): void {
  const c = Math.floor(q / LINES), w2 = (q % LINES) / LINES, w1 = 1 - w2; // (how much of it is its own column's, and how much the next one's)
  const c2 = (c + 1) % n;
  const i = (base + c * 2) * 3, j = (base + c2 * 2) * 3;
  const p = st.p;
  for (let r = 0; r < 3; r++) {
    LINE[r] = J[c * 3 + r] * w1 + J[c2 * 3 + r] * w2;
    LINE[3 + r] = p[i + r] * w1 + p[j + r] * w2;
    LINE[6 + r] = p[i + 3 + r] * w1 + p[j + 3 + r] * w2;
  }
  const fx = LINE[3], fy = LINE[4], fz = LINE[5], hx = LINE[6], hy = LINE[7], hz = LINE[8];
  const ox = HOMES.out[q * 3], oy = HOMES.out[q * 3 + 1], oz = HOMES.out[q * 3 + 2], reach = HOMES.reach[q];
  let moved = false;
  const legs = set.legs.length;
  const HELD = HELD_AT.length;
  for (let h = 0; h < (q & 1 ? HELD + 1 : HELD * 2); h++) { // (one between those only as far down as a knee: which side of the shins the hem hangs on is the others' to say)
    const s = HELD_AT[h % HELD];
    const top = h < HELD ? 0 : 3;
    const most = DRAPE.push * LEN[c * 2 + (top ? 1 : 0)];
    for (let k = 0; k <= legs; k++) { // each leg; and, last, what is between the two
      const x = LINE[top] + (LINE[top + 3] - LINE[top]) * s, y = LINE[top + 1] + (LINE[top + 4] - LINE[top + 1]) * s, z = LINE[top + 2] + (LINE[top + 5] - LINE[top + 2]) * s;
      if (k === 0 && x * ox + y * oy + z * oz > reach) break; // (out past them all, as most of it is)
      let by = 0, ux = 0, uy = 0, uz = 0;
      if (k < legs) {
        const wide = CAPS[set.legs[k][0] * 7 + 6];
        const from = Math.min(wide, FROM[q * legs + k]); // (it begins where it is sewn on, and comes clear of the leg as it goes down)
        besideLeg(HOMES, CAPS, set.caps.length, set.legs[k], q, x, y, z, Math.min(set.rest[(q * HELD * 2 + h) * legs + k] * scale, top ? Infinity : from + (wide - from) * s));
        by = beside.by; ux = beside.ux; uy = beside.uy; uz = beside.uz;
        if (k < 2) {
          const side = SIDES[k];
          side[0] = beside.qx; side[1] = beside.qy; side[2] = beside.qz; side[3] = beside.nx; side[4] = beside.ny; side[5] = beside.nz;
        }
      } else {
        if (legs !== 2) continue;
        const [a, b] = SIDES;
        const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2];
        const at = ((x - a[0]) * ex + (y - a[1]) * ey + (z - a[2]) * ez) / (ex * ex + ey * ey + ez * ez || 1);
        if (at <= 0 || at >= 1) continue; // (not between them)
        ux = a[3] + (b[3] - a[3]) * at; uy = a[4] + (b[4] - a[4]) * at; uz = a[5] + (b[5] - a[5]) * at;
        const along = (ux * ex + uy * ey + uz * ez) / (ex * ex + ey * ey + ez * ez || 1);
        ux -= ex * along; uy -= ey * along; uz -= ez * along;
        const square = len3(ux, uy, uz); // (with one leg before the other, their gap has no side for a line that lies behind both: it goes by less and less)
        if (square <= DRAPE.gap[0]) continue;
        ux /= square; uy /= square; uz /= square;
        by = -((x - a[0] - ex * at) * ux + (y - a[1] - ey * at) * uy + (z - a[2] - ez * at) * uz) * Math.min(1, (square - DRAPE.gap[0]) / (DRAPE.gap[1] - DRAPE.gap[0]));
      }
      if (by <= 0) continue;
      by = Math.min(by, most);
      const w = top ? by / ((1 - s) * (1 - s) + s * s) : by * Math.min(DRAPE.lever, 1 / s); // (its top is sewn on: the fold carries it)
      const f = top ? w * (1 - s) : w, m = top ? w * s : 0;
      LINE[3] += ux * f; LINE[4] += uy * f; LINE[5] += uz * f;
      LINE[6] += ux * m; LINE[7] += uy * m; LINE[8] += uz * m;
      moved = true;
    }
  }
  if (!moved) return;
  const both = 1 / (w1 * w1 + w2 * w2); // (each column by its share of the line, and by so much that the line is where it should be)
  const [k1, k2] = [w1 * both, w2 * both];
  const [x, y, z, u, v, w] = [LINE[3] - fx, LINE[4] - fy, LINE[5] - fz, LINE[6] - hx, LINE[7] - hy, LINE[8] - hz];
  p[i] += x * k1; p[i + 1] += y * k1; p[i + 2] += z * k1;
  p[i + 3] += u * k1; p[i + 4] += v * k1; p[i + 5] += w * k1;
  loosen(p, i, c * 2);
  if (k2 === 0) return;
  p[j] += x * k2; p[j + 1] += y * k2; p[j + 2] += z * k2;
  p[j + 3] += u * k2; p[j + 4] += v * k2; p[j + 5] += w * k2;
  loosen(p, j, c2 * 2);
}

/** The fold and the hem at `p[o..]`, weights `t` and the next, may be as far from where the clip has them as a leg has just put them: else the tether drew them back through a knee that is lifted further than any clip lifts it. */
function loosen(p: Float32Array, o: number, t: number): void {
  for (let i = 0; i < 6; i += 3) {
    const [k, q] = [t + i / 3, t * 3 + i];
    TIE[k] = Math.max(TIE[k], len3(p[o + i] - T[q], p[o + i + 1] - T[q + 1], p[o + i + 2] - T[q + 2]));
  }
}

/** Every stretch of the cloth put off the feet it touches: straight off one on the ground and never down, so a hem to the ground rides up over a toe. */
function offFeet(d: ModelDrape, set: Legs, n: number, base: number, st: DrapeState): void {
  const nc = set.caps.length;
  for (let q = 0; q < n * 4; q++) {
    if ((q & 3) >= 2 && !d.closed && q >> 2 === n - 1) continue;
    ends(st.p, base, q, n, E);
    for (let i = 0; i < nc; i++) {
      if (!set.flat[i]) continue;
      const k7 = i * 7, b6 = i * 6, need = NEED[q * nc + i];
      if (BOX[b6] - need > Math.max(E[0], E[3]) || BOX[b6 + 3] + need < Math.min(E[0], E[3]) || BOX[b6 + 1] - need > Math.max(E[1], E[4])
        || BOX[b6 + 4] + need < Math.min(E[1], E[4]) || BOX[b6 + 2] - need > Math.max(E[2], E[5]) || BOX[b6 + 5] + need < Math.min(E[2], E[5])) continue; // (apart on an axis: they cannot touch)
      const m = nearest(E[0], E[1], E[2], E[3], E[4], E[5], CAPS, k7);
      if (m.d >= need) continue;
      // straight off a foot on the ground, and never down; off one that is lifted by the cloth's own side of it, as off a leg
      const ex = CAPS[k7 + 3] - CAPS[k7], ey = CAPS[k7 + 4] - CAPS[k7 + 1], ez = CAPS[k7 + 5] - CAPS[k7 + 2];
      const steep = Math.min(1, Math.max(0, (Math.abs(ex * AXIS[3] + ey * AXIS[4] + ez * AXIS[5]) / (len3(ex, ey, ez) || 1) - DRAPE.steep[0]) / (DRAPE.steep[1] - DRAPE.steep[0])));
      const o = (((q >> 2) * LINES + ((q & 3) >= 2 ? LINES / 2 : 0)) * nc + i) * 3; // (which of the lines that hold off the legs this is)
      const wx = HOMES.way[o], wy = HOMES.way[o + 1], wz = HOMES.way[o + 2];
      const own = m.nx * wx + m.ny * wy + m.nz * wz;
      const slides = 1 - steep * (1 - SLIDES), along = own + steep * (Math.max(own, HARD) - own) - own * slides;
      let ux = m.nx * slides + wx * along, uy = m.ny * slides + wy * along, uz = m.nz * slides + wz * along;
      if (uy < 0) uy *= steep;
      let ul = len3(ux, uy, uz);
      if (ul < 1e-6) {
        ux = 0; uy = 1; uz = 0; ul = 1;
      }
      ux /= ul; uy /= ul; uz /= ul;
      const nd = m.nx * ux + m.ny * uy + m.nz * uz; // how far out along that way it is now; it goes on until it is `need` from the foot
      const c = q >> 2, midway = (q & 3) >= 2;
      const k = Math.min(-nd + Math.sqrt(Math.max(0, nd * nd - m.d * m.d + need * need)), DRAPE.push * LEN[c * 2 + (q & 1)]);
      if ((q & 1) === 0) move(st, base, c, midway, n, 0, k * Math.min(DRAPE.lever, 1 / (HELD_AT[0] + (1 - HELD_AT[0]) * m.s)), ux, uy, uz); // (its top is sewn on: the fold carries it)
      else {
        const w = (1 - m.s) ** 2 + m.s ** 2;
        move(st, base, c, midway, n, 0, (k * (1 - m.s)) / w, ux, uy, uz);
        move(st, base, c, midway, n, 1, (k * m.s) / w, ux, uy, uz);
      }
      ends(st.p, base, q, n, E); // (where it is now, for the next capsule)
    }
  }
}

/** Brings the point at `p[o..]` within `most` of where the clip has it (`T[t..]`). */
function tether(p: Float32Array, o: number, t: number, most: number): void {
  const off = len3(p[o] - T[t], p[o + 1] - T[t + 1], p[o + 2] - T[t + 2]);
  if (off > most) for (let r = 0; r < 3; r++) p[o + r] = T[t + r] + ((p[o + r] - T[t + r]) * most) / off;
}

/** Each column's two bones turned from where the clip points them to where the cloth hangs: the upper about its joint onto its fold (and drawn in toward the
 * hips by what is gathered there), the lower from the fold onto its hem; their matrices written again, and their turns and joints left for the skin (modelPose.ts). */
function hang(model: CreatureModel, d: ModelDrape, n: number, base: number, st: DrapeState, s: PoseScratch, out: Float32Array, at: number, s0: number): void {
  const { wq, wp } = s;
  for (let c = 0; c < n; c++) {
    const [u, l] = d.columns[c];
    const [bu, bl, hem] = [model.bones[u].at, model.bones[l].at, d.hems[c]];
    const [f, h] = [(base + c * 2) * 3, (base + c * 2 + 1) * 3];
    turn(wq, u * 4, bl[0] - bu[0], bl[1] - bu[1], bl[2] - bu[2], v3);
    [w3[0], w3[1], w3[2]] = [st.p[f] - J[c * 3], st.p[f + 1] - J[c * 3 + 1], st.p[f + 2] - J[c * 3 + 2]];
    turnOnto(wq, u * 4, v3, w3);
    turn(wq, u * 4, (bl[0] - bu[0]) * s0, (bl[1] - bu[1]) * s0, (bl[2] - bu[2]) * s0, v3);
    const drawn = UP[c] / LEN[c * 2] - 1; // (less than nothing: it is gathered)
    [wp[u * 3], wp[u * 3 + 1], wp[u * 3 + 2]] = [J[c * 3] + v3[0] * drawn, J[c * 3 + 1] + v3[1] * drawn, J[c * 3 + 2] + v3[2] * drawn];
    writeBone(out, at + u * 12, wq, u * 4, wp[u * 3], wp[u * 3 + 1], wp[u * 3 + 2], bu, s0);
    [wp[l * 3], wp[l * 3 + 1], wp[l * 3 + 2]] = [wp[u * 3] + v3[0], wp[u * 3 + 1] + v3[1], wp[u * 3 + 2] + v3[2]]; // (the fold where the upper bone now puts it: no seam)
    turn(wq, l * 4, hem[0] - bl[0], hem[1] - bl[1], hem[2] - bl[2], v3);
    [w3[0], w3[1], w3[2]] = [st.p[h] - wp[l * 3], st.p[h + 1] - wp[l * 3 + 1], st.p[h + 2] - wp[l * 3 + 2]];
    turnOnto(wq, l * 4, v3, w3);
    writeBone(out, at + l * 12, wq, l * 4, wp[l * 3], wp[l * 3 + 1], wp[l * 3 + 2], bl, s0);
  }
}
