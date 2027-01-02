/**
 * What a gait loop does, measured off it once (docs/BOSS_MOTION.md): the ground line of each foot (where it is through the loop, when it
 * bears weight, how far through its swing it is when it does not, and the middle it goes about), and how the body is carried already
 * (the pelvis' turn and list, the chest's, the arms' swing), so that what is added is only what is missing. Pure numbers, no Three.js.
 */

import { BOUND, FEET, LEANS } from '../../../data/motion/motionTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip } from '../modelPose';
import { wrap } from './pace';
import type { Rig } from './rig';
import { createStand, faceOf, placeOn, solveStand } from './stand';
import { lowestOf, treadsOf } from './tread';

export const BEATS = 64; // the points of a loop it is read at

export interface FootLine {
  x: Float32Array; // where it is, by beat: metres, to the body's left and ahead
  z: Float32Array;
  down: Uint8Array; // whether it bears weight, by beat
  through: Float32Array; // how far through its swing it is (0 to 1), by beat; 0 where it stands
  on: Float32Array; // how far through its stance, by beat; 0 where it is in the air
  stay: Float32Array; // and how much of the loop that stance takes; of one in the air, the stance it comes down into
  mid: readonly [x: number, z: number]; // the middle of its ground line
  floor: number; // the height it stands at
  lands: number; // the phase it comes down at, 0 to 1
  stands: number; // the middle of its stance, 0 to 1
  duty: number; // how much of the loop it stands
  air: number; // how much of it its (longest) swing takes
  half: number; // half the length of its ground line, metres
  bears: boolean; // it is set down and the body goes over it: not a cane carried at a run, nor a foot that only stirs under a robe
  once: boolean; // and that once a loop, so that its stance may be shortened
  aims: boolean; // its end is never turned over: it points somewhere (the tip of an arm that curls under does not)...
  faces: number; // ...and that way through its stance, radians to its left, in the middle of it
  hip: readonly [x: number, y: number, z: number]; // where its hip is through its stance, in the middle of it
  ankle: readonly [x: number, y: number, z: number]; // its ankle then, off its point
  span: number; // its thigh and its shin together
  rolls: readonly [along: number, up: number]; // how much nearer its hip and higher its ankle is with the heel well up behind
}

/** How far a thing swings with the stride, each way: `cos`, its share that is widest as the left foot lands, and `sin`, a quarter of a loop after. */
export interface Swing { cos: number; sin: number }

export interface Gait {
  feet: readonly FootLine[];
  left: number; // the phase the left hind foot (a man's left, the first of many) lands at
  fore: number; // and the left forefoot, of a body that goes on four; the same as `left` of any other
  hips: Swing; // the pelvis' turn about the upright, radians, from `left`
  list: Swing; // and its tilt to the side
  chest: Swing; // the chest's turn, from `fore`
  sway: Swing; // the hips' place from side to side, metres
  bob: Swing; // and how they rise and fall, twice a loop, from its lowest
  low: number; // the phase at which a body is at its lowest: between two steps at a walk, over the standing leg at a run
  arms: readonly Swing[]; // each arm's swing ahead and back (behind is more)
  elbows: readonly Swing[]; // and how its elbow bends, radians, from `left`
  gathers: number; // the phase a beast's hind feet come down at together, in a gallop or a bound: its back is gathered then (-1: it goes foot by foot)
  arch: Swing; // how far its chest is bent down off its hips, radians, from `gathers`
}

const NONE: Swing = { cos: 0, sin: 0 };
const CARRIED = 0.45; // how far from the ground's own pace a foot may go back under a body and still be said to stand on it
const TURNED = 0.6; // (the cosine of half of it) how far a foot is tipped over before it is no more a foot that points
const ROLLED = (38 * Math.PI) / 180; // how far up on its toes a foot is thought to be as it is taken up
const LOWER = 0.45; // of its height's range in a loop: a foot further than this from where it stands is off the ground
const SHORTEST = 0.12; // of a loop: a foot that stands for less than this does not bear weight
const DIPS = 0.2; // of a loop: what is in the ground for less than this only dips into it, and does not stand there

/** The rhythm of `v`, by beat, from the phase `from`: how much of it goes round once a loop (or `times`). */
function swingOf(v: ArrayLike<number>, from: number, times = 1): Swing {
  let [cos, sin] = [0, 0];
  for (let k = 0; k < BEATS; k++) {
    const a = 2 * Math.PI * times * (k / BEATS - from);
    cos += v[k] * Math.cos(a);
    sin += v[k] * Math.sin(a);
  }
  return { cos: (2 * cos) / BEATS, sin: (2 * sin) / BEATS };
}

/**
 * The height a foot stands at in a loop on the spot: its lowest, unless that is only a dip into the ground on its way from one stance to
 * the next (the hind feet of a seated toad step so: the clip has them go under where they should go over). `near`: how close is level.
 */
function levelOf(y: Float32Array, near: number): number {
  const least = Math.min(...y);
  if (least > -near || y.filter((h) => h <= least + near).length > DIPS * BEATS) return least;
  const over = Array.from(y).filter((h) => h > -near / 2);
  const about = over.filter((h) => h <= Math.min(...over) + near).sort((a, b) => a - b);
  return about.length ? about[about.length >> 1] : least;
}

/**
 * When a foot bears weight: while the ground carries it back under the body at its own pace, and it is not lifted. (By its height alone it
 * cannot be told: some are set down on their toes, some dip in the swing.) In a loop that turns or stands on the spot, whenever it is
 * down. `stride`: how far its loop carries it, nought if nowhere.
 */
function standsOf(x: Float32Array, y: Float32Array, z: Float32Array, length: number, stride: number, marks: readonly number[]): FootLine {
  const travels = stride > 0;
  const range = Math.max(...y) - Math.min(...y);
  const goes = (k: number): number => (z[k] - z[(k + 1) % BEATS]) / (stride / BEATS); // back, against the ground's own pace
  const paced = travels ? Array.from(y).filter((_, k) => Math.abs(goes(k) - 1) < CARRIED).sort((a, b) => a - b) : [];
  const near = Math.max(0.012 * length, 0.16 * range);
  const level = paced.length ? paced[paced.length >> 1] : levelOf(y, near); // the height it stands at
  const down = new Uint8Array(BEATS);
  for (let k = 0; k < BEATS; k++) {
    const off = Math.abs(y[k] - level);
    const flat = off <= near;
    down[k] = travels ? ((Math.abs(goes(k) - 1) < CARRIED && off <= LOWER * range) || (goes(k) > 0.1 && flat) ? 1 : 0) : flat ? 1 : 0;
  }
  // a beat alone against its neighbours is the measure's, not the foot's
  for (let pass = 0; pass < 2; pass++) for (let k = 0; k < BEATS; k++) {
    const [a, b] = [down[(k + BEATS - 1) % BEATS], down[(k + 1) % BEATS]];
    if (a === b) down[k] = a;
  }
  const standing = down.reduce((s, v) => s + v, 0);
  const stirs = travels && standing < SHORTEST * BEATS; // (it is never seen to stand)
  if (stirs || !standing || standing === BEATS) down.fill(1);
  const through = new Float32Array(BEATS);
  let lands = marks.length ? marks[0] : 0;
  let stands = 0;
  let longest = 0;
  let swings = 0;
  if (!stirs && standing && standing < BEATS) {
    for (let k = 0; k < BEATS; k++) {
      if (down[k] || !down[(k + BEATS - 1) % BEATS]) continue; // (the first beat it is off the ground)
      let n = 0;
      swings++;
      while (!down[(k + n) % BEATS]) n++;
      for (let i = 0; i < n; i++) through[(k + i) % BEATS] = (i + 1) / (n + 1);
      if (n <= longest) continue;
      longest = n;
      lands = ((k + n) % BEATS) / BEATS;
      let on = 0;
      while (down[(k + n + on) % BEATS]) on++;
      stands = ((k + n + on / 2) / BEATS) % 1;
    }
  }
  const [on, stay] = [new Float32Array(BEATS), new Float32Array(BEATS).fill(1)];
  if (standing && standing < BEATS && !stirs) for (let k = 0; k < BEATS; k++) {
    let [behind, before, air] = [0, 0, 0];
    while (!down[(k + air) % BEATS]) air++; // (one in the air: to where it comes down)
    const at = (k + air) % BEATS;
    while (down[(at + before) % BEATS]) before++;
    if (!air) while (down[(at + BEATS - 1 - behind) % BEATS]) behind++;
    stay[k] = (behind + before) / BEATS;
    on[k] = air ? 0 : (behind + 0.5) / (behind + before);
  }
  let [mx, mz, floor, n] = [0, 0, 0, 0];
  let [back, beats, first, last] = [0, 0, Infinity, -Infinity];
  for (let k = 0; k < BEATS; k++) if (down[k]) {
    [mx, mz, floor, n] = [mx + x[k], mz + z[k], floor + y[k], n + 1];
    [first, last] = [Math.min(first, z[k]), Math.max(last, z[k])];
    const next = (k + 1) % BEATS;
    if (down[next]) [back, beats] = [back + z[k] - z[next], beats + 1];
  }
  const bears = !travels || (!stirs && standing < BEATS && beats > 0 && Math.abs(back / beats / (stride / BEATS) - 1) < CARRIED);
  return { x, z, down, through, on, stay, mid: [mx / n, mz / n], floor: floor / n, lands, stands, duty: n / BEATS, air: longest / BEATS, half: (last - first) / 2, bears, once: bears && travels && swings === 1, aims: true, faces: 0, hip: [0, 0, 0], ankle: [0, 0, 0], span: length, rolls: [0, 0] };
}

/** How far the line from `a` through `b` is bent at `b` on its way to `c`, radians. */
function angle(p: Float32Array, a: number, b: number, c: number): number {
  const [ux, uy, uz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
  const [vx, vy, vz] = [p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2]];
  return Math.atan2(Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), ux * vx + uy * vy + uz * vz);
}

const gaits = new WeakMap<Rig, WeakMap<ModelClip, Gait>>();

/** `clip`, a loop of `model`, measured (once). `travels`: it is one that carries it over the ground. */
export function gaitOf(model: CreatureModel, rig: Rig, clip: ModelClip, travels: boolean): Gait {
  let known = gaits.get(rig);
  if (!known) gaits.set(rig, (known = new WeakMap()));
  let gait = known.get(clip);
  if (gait) return gait;
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  const line = (): Float32Array => new Float32Array(BEATS);
  const treads = treadsOf(model, rig.legs);
  const feet = rig.legs.map(() => [line(), line(), line()] as const);
  const [hipsTurn, hipsList, chestTurn, sway, height, bent] = [line(), line(), line(), line(), line(), line()];
  const down = (b: number): number => { // how far bone `b` looks down
    faceOf(stand, b, 0, 0, 1, v);
    return -Math.asin(Math.max(-1, Math.min(1, v[1])));
  };
  const arms = rig.arms.map(line);
  const elbows = rig.arms.map(line);
  const v = new Float32Array(3);
  const aims = rig.legs.map(() => true);
  const facing = rig.legs.map(() => new Float32Array(BEATS)); // the way each foot points, by beat
  const posed = rig.legs.map(() => new Float32Array(BEATS * 7)); // each leg's hip, its ankle, and how long it is between them with its knee straight, by beat
  for (let k = 0; k < BEATS; k++) {
    sampleClip(clip, (k / BEATS) * clip.frames, pose);
    solveStand(model, pose, stand);
    rig.legs.forEach((leg, i) => {
      placeOn(model, stand, leg.point.bone, leg.point.at, v, 0);
      for (let c = 0; c < 3; c++) feet[i][c][k] = c === 1 && leg.hand ? lowestOf(model, stand, treads[i]) : v[c]; // (a hand lies on the ground with whatever of it is lowest)
      const [h, b, a] = [leg.bones[0] * 3, leg.bones[Math.min(leg.knee, leg.bones.length - 1)] * 3, leg.bones[leg.bones.length - 1] * 3];
      const { p, q } = stand;
      const e = leg.bones[leg.bones.length - 1] * 4;
      if (Math.hypot(q[e + 1], q[e + 3]) < TURNED) aims[i] = false;
      facing[i][k] = wrap(2 * Math.atan2(q[e + 1], q[e + 3]));
      for (let c = 0; c < 3; c++) [posed[i][k * 7 + c], posed[i][k * 7 + 3 + c]] = [p[h + c], p[a + c] - v[c]];
      posed[i][k * 7 + 6] = Math.hypot(p[b] - p[h], p[b + 1] - p[h + 1], p[b + 2] - p[h + 2]) + Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]);
    });
    if (rig.hips >= 0) {
      faceOf(stand, rig.hips, 0, 0, 1, v);
      hipsTurn[k] = Math.atan2(v[0], v[2]);
      faceOf(stand, rig.hips, 1, 0, 0, v);
      hipsList[k] = Math.asin(Math.max(-1, Math.min(1, v[1])));
      sway[k] = stand.p[rig.hips * 3];
      height[k] = stand.p[rig.hips * 3 + 1];
    }
    if (rig.chest >= 0) {
      faceOf(stand, rig.chest, 0, 0, 1, v);
      chestTurn[k] = Math.atan2(v[0], v[2]);
    }
    if (rig.hips >= 0) bent[k] = down(rig.chest) - down(rig.hips);
    rig.arms.forEach((arm, i) => {
      const [a, b] = [arm.upper * 3, arm.fore * 3];
      arms[i][k] = Math.atan2(stand.p[a + 2] - stand.p[b + 2], Math.hypot(stand.p[a + 1] - stand.p[b + 1], stand.p[a] - stand.p[b])); // (behind the shoulder: more)
      elbows[i][k] = angle(stand.p, a, b, arm.hand * 3);
    });
  }
  const lines = rig.legs.map((leg, i): FootLine => {
    const foot = standsOf(feet[i][0], feet[i][1], feet[i][2], leg.length, travels ? clip.stride : 0, (clip.markers[leg.foot] ?? []).map((f) => f / clip.frames));
    if (leg.hand && foot.floor > LEANS.raised[1] * leg.length) [foot.bears, foot.once] = [false, false]; // (a hand that only swings by has a lowest place too)
    if (!leg.hand && !travels && foot.floor > FEET.held / 2 * leg.length) { // (a paw held up as the body stands, with a flute in it, stands on nothing: the ground is as far under it as its sole is)
      sampleClip(clip, foot.stands * clip.frames, pose);
      solveStand(model, pose, stand);
      const high = lowestOf(model, stand, treads[i]);
      if (high > FEET.held * leg.length) [foot.bears, foot.once, foot.floor] = [false, false, foot.floor - high];
    }
    const mean = new Float32Array(7);
    for (let k = 0; k < BEATS; k++) if (foot.down[k]) for (let c = 0; c < 7; c++) mean[c] += posed[i][k * 7 + c] / (foot.duty * BEATS);
    let [sin, cos] = [0, 0];
    if (aims[i]) for (let k = 0; k < BEATS; k++) if (foot.down[k]) [sin, cos] = [sin + Math.sin(facing[i][k]), cos + Math.cos(facing[i][k])];
    const faces = Math.atan2(sin, cos);
    if (leg.bones.length < 3) return { ...foot, aims: aims[i], faces, once: false }; // (one with no leg to it reaches as far as it likes)
    const [behind, over] = [Math.max(0, leg.toes.at[2]), Math.max(0, -leg.toes.at[1])]; // its ankle, back from what it rolls over, and above it
    return {
      ...foot, aims: aims[i], faces, hip: [mean[0], mean[1], mean[2]], ankle: [mean[3], mean[4], mean[5]], span: mean[6],
      rolls: [behind * (1 - Math.cos(ROLLED)) + over * Math.sin(ROLLED), Math.max(0, behind * Math.sin(ROLLED) - over * (1 - Math.cos(ROLLED)))],
    };
  });
  const hind = Math.max(0, rig.legs.findIndex((l) => l.side === 1 && !l.fore));
  const forefoot = rig.legs.findIndex((l) => l.side === 1 && l.fore);
  const left = lines.length ? lines[hind].lands : 0;
  const fore = forefoot >= 0 ? lines[forefoot].lands : left;
  const duty = lines.length ? lines[hind].duty : 0.5;
  const low = left + (duty >= 0.5 ? (duty - 0.5) / 2 : duty / 2);
  const other = rig.legs[hind]?.mate ?? -1;
  const apart = other >= 0 ? ((lines[other].lands - left + 1.5) % 1) - 0.5 : 0.5; // of the loop, how long after the one its fellow comes down
  const gathers = travels && rig.legs.some((l) => l.fore && l.side) && Math.abs(apart) < BOUND ? left + apart / 2 : -1;
  const flat = (of: Float32Array): Float32Array => of.map((a) => wrap(a - of[0]));
  const has = (b: number, v: () => Swing): Swing => (b >= 0 ? v() : NONE);
  gait = {
    feet: lines, left, fore, low,
    hips: has(rig.hips, () => swingOf(flat(hipsTurn), left)), list: has(rig.hips, () => swingOf(hipsList, left)),
    chest: has(rig.chest, () => swingOf(flat(chestTurn), fore)), sway: has(rig.hips, () => swingOf(sway, left)),
    bob: has(rig.hips, () => swingOf(height, low, 2)), arms: arms.map((a) => swingOf(a, left)), elbows: elbows.map((e) => swingOf(e, left)), gathers, arch: gathers < 0 ? NONE : swingOf(bent, gathers),
  };
  known.set(clip, gait);
  return gait;
}

/** Which beat of a loop the phase `p` is at. */
export const beatAt = (p: number): number => Math.floor((((p % 1) + 1) % 1) * BEATS) % BEATS;
