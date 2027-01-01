/**
 * How one that dies goes down on the ground (docs/BOSS_MOTION.md; 2027-01-01). Its death was made about the middle of it: the hips stayed
 * where they were and all the rest went round them, so that one who fell on his face had his feet drawn out backward from under him, half
 * his height over the floor, and hands that had come down to catch him slid on it. Here what has come down stays where it lies, and the body
 * falls from there: in every picture it is looked at what of its skin touches the ground, and the whole of it is moved by what most of that
 * would have slid. A man falls forward over his own feet; one that has come down on his breast draws his feet after him. And a hand that its
 * clip has a little way in the floor lies on it, at the end of an arm that bends the more. Where hands and feet are drawn apart on it, as far
 * as its arms and legs let it each stays where it came down. What goes down into the ground goes there. Pure numbers, no Three.js, and nothing is allocated a frame.
 */

import { DEATH_FALL } from '../../../data/motion/motionTuning';
import { furthest, hangsOn } from '../hangsOn';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { lifted } from './clear';
import { near, smooth } from './drift';
import { hingesOf, reach, type Limb } from './limb';
import { staffsOf, underneath, type Rig } from './rig';
import { placeOn, type Stand } from './stand';

type Point = readonly [number, number, number];
interface Felt { bone: number; at: Point }

const MOSTLY = 128; // of 255: how much of a point of the skin has to hang on a bone to go with it

const felts = new WeakMap<CreatureModel, Map<number, readonly Felt[]>>(); // (its feet are asked for twice, and another of its kind may come)

/** The furthest points, each way, of the skin that hangs mostly on each bone that `which` holds of. */
function skinOf(model: CreatureModel, which: (bone: number) => boolean): Felt[] {
  const lod = model.lods[0];
  if (!lod) return [];
  const { pos, weights } = lod;
  const mostly = (v: number): boolean => Math.max(weights[v * 4], weights[v * 4 + 1], weights[v * 4 + 2], weights[v * 4 + 3]) >= MOSTLY;
  let felt = felts.get(model);
  if (!felt) felts.set(model, (felt = new Map()));
  const out: Felt[] = [];
  for (const [bone, skin] of hangsOn(model)) {
    if (!which(bone)) continue;
    let all = felt.get(bone);
    if (!all) felt.set(bone, (all = furthest(model, skin.filter(mostly)).map((v): Felt => ({ bone, at: [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]] }))));
    out.push(...all);
  }
  return out;
}

/** A hand or a foot. */
interface End {
  limb: Limb;
  hinge: Float32Array;
  skin: readonly Felt[];
  long: number; // the limb's length, metres
  arm: boolean;
  down: boolean;
  x: number; z: number; // how far off where its clip has it it is kept...
  on: number; // ...which point of its skin touched the ground last (of a foot that goes over on its toes it is not the ankle that stays)...
  atX: number; atZ: number; // ...and where its clip had that then, the whole moved as it was
  short: number; gets: number; // how much shorter than its clip has it an arm is drawn for that, metres, and how fast that changes
}

export interface DeathFall {
  /** How far all of it has been moved by that, metres of its model. */
  readonly moved: readonly [x: number, z: number];
  /** All of it moved by what would have slid, and what has come down kept there, in `pose` and `stand`: last of all, when it is posed as it is to be drawn. `amount`: how far it is dead. */
  lay(pose: Pose, stand: Stand, amount: number, dt: number): void;
  /** It lives: nothing of that is left. */
  forget(): void;
}

/** `swings`: the bones of `model` that swing by themselves, or are a thing in its hand, and say nothing of where it stands. `whole`: all of it may be moved (a serpent's rings lie where he has laid them). `off`: by bone, how far what has come off it has (fallen.ts): that lies by itself. */
export function createDeathFall(model: CreatureModel, rig: Rig, swings: ReadonlySet<number>, whole: boolean, off: Float32Array | null, root: number): DeathFall {
  const { height, bones } = model;
  const staffs = staffsOf(rig); // (both its hands may be on that)
  const loose = new Set([...swings, ...staffs.flatMap(({ bones: l }) => [l[l.length - 1], ...underneath(model, l[l.length - 1])])]);
  const felt = whole ? skinOf(model, (b) => !loose.has(b)) : [];
  const limbs = rig.legs.filter((l) => l.bones.length > 2 && !staffs.includes(l)).map((limb): { limb: Limb; arm: boolean } => ({ limb, arm: limb.hand }));
  const theirs = new Set([...limbs.map(({ limb }) => limb), ...staffs].flatMap((l) => [...l.bones]));
  for (const { upper, fore, hand } of rig.arms) {
    if (upper < 0 || fore < 0 || hand < 0 || theirs.has(hand)) continue;
    const way: number[] = [];
    for (let b = hand; b >= 0 && b !== bones[upper].parent; b = bones[b].parent) way.unshift(b);
    if (way.length > 2 && way[0] === upper) limbs.push({ limb: { bones: way, knee: Math.max(1, way.indexOf(fore)), below: underneath(model, hand), point: { bone: hand, at: bones[hand].at } }, arm: true });
  }
  const hinges = hingesOf(model, limbs.map(({ limb }) => limb), [...model.clips.values()].filter((c) => /^(idle|walk|death)$/.test(c.name)));
  const ends = limbs.map(({ limb, arm }, i): End => {
    const last = limb.bones[limb.bones.length - 1];
    const long = limb.bones.reduce((sum, b, k) => (k ? sum + Math.hypot(...bones[b].at.map((v, c) => v - bones[limb.bones[k - 1]].at[c])) : 0), 0);
    return { limb, hinge: hinges[i], skin: skinOf(model, (b) => b === last || (limb.below.includes(b) && !loose.has(b))), long, arm, down: false, x: 0, z: 0, on: 0, atX: 0, atZ: 0, short: 0, gets: 0 };
  });
  const feet = new Set(rig.legs.flatMap(({ sole }) => [...sole]));
  const weighs = felt.map(({ bone }) => (feet.has(bone) ? DEATH_FALL.feet : 1));
  const [now, was] = [new Float32Array(felt.length * 3), new Float32Array(felt.length * 3)];
  const [shareOf, slipX, slipZ] = [new Float32Array(felt.length), new Float32Array(felt.length), new Float32Array(felt.length)];
  const spot = new Float32Array(3);
  let known = false;
  const moved: [x: number, z: number] = [0, 0]; // how far all of it is moved...
  let [vx, vz, toX, toZ] = [0, 0, 0, 0]; // ...how fast that changes, and how far it is to be

  /** How most of what touches the ground slides over it, metres a second, into `M`: how much that holds of it, 0 to 1 (nothing touches it, or it goes down into the ground and is held there by nothing). */
  const M: [number, number] = [0, 0];
  const slides = (dt: number): number => {
    let [n, all, gone] = [0, 0, 0];
    M[0] = M[1] = 0;
    for (let i = 0; i < felt.length; i++) {
      const high = Math.max(now[i * 3 + 1], was[i * 3 + 1]) / height;
      const sunk = now[i * 3 + 1] < -DEATH_FALL.under * height;
      if (sunk) gone++;
      if (sunk || high > DEATH_FALL.near || (off && off[felt[i].bone] > 0.5)) continue;
      const share = (1 - smooth(high / DEATH_FALL.near)) * weighs[i];
      if (share <= 0) continue;
      [shareOf[n], slipX[n], slipZ[n]] = [share, (now[i * 3] - was[i * 3]) / dt, (now[i * 3 + 2] - was[i * 3 + 2]) / dt];
      [M[0], M[1], all] = [M[0] + share * slipX[n], M[1] + share * slipZ[n], all + share];
      n++;
    }
    if (!n) return 0;
    [M[0], M[1]] = [M[0] / all, M[1] / all];
    // (the middling of them and not the mean: of two feet of which one is drawn up, the other stands quite still)
    const soft = DEATH_FALL.still * height;
    for (let pass = 0; pass < DEATH_FALL.passes; pass++) {
      let [sx, sz, sum] = [0, 0, 0];
      for (let i = 0; i < n; i++) {
        const by = shareOf[i] / Math.hypot(slipX[i] - M[0], slipZ[i] - M[1], soft);
        [sx, sz, sum] = [sx + by * slipX[i], sz + by * slipZ[i], sum + by];
      }
      [M[0], M[1]] = [sx / sum, sz / sum];
    }
    // (and where as much of it stays as goes that way, it lies there, and only spreads or is drawn in)
    const wide = DEATH_FALL.alike * height;
    let [stays, goes] = [0, 0];
    for (let i = 0; i < n; i++) {
      stays += shareOf[i] / (1 + (slipX[i] ** 2 + slipZ[i] ** 2) / wide ** 2);
      goes += shareOf[i] / (1 + ((slipX[i] - M[0]) ** 2 + (slipZ[i] - M[1]) ** 2) / wide ** 2);
    }
    return (1 - smooth(gone / felt.length / DEATH_FALL.sinks)) * smooth((goes / Math.max(1e-6, stays) - 1) / DEATH_FALL.more);
  };

  /** What of its ends has come down stays there, as far as its limb lets it; and none of them is in the floor. */
  const keeps = (pose: Pose, stand: Stand, amount: number, dt: number): void => {
    const [x, z] = moved;
    for (const end of ends) {
      const { limb, hinge, skin, long } = end;
      if (!skin.length) continue;
      placeOn(model, stand, skin[end.on].bone, skin[end.on].at, spot, 0);
      const [goesX, goesZ] = [spot[0] + x - end.atX, spot[2] + z - end.atZ];
      let low = Infinity;
      skin.forEach(({ bone, at }, i) => {
        placeOn(model, stand, bone, at, spot, 0);
        if (spot[1] >= low) return;
        low = spot[1];
        [end.on, end.atX, end.atZ] = [i, spot[0] + x, spot[2] + z];
      });
      const a = limb.bones[limb.bones.length - 1] * 3;
      const { p } = stand;
      const out = smooth(p[limb.bones[0] * 3 + 1] / height / DEATH_FALL.goes); // (one whose shoulder is in the ground is in it as well)
      const down = !(off && off[limb.bones[limb.bones.length - 1]] > 0.5) && low < (end.down ? 2 : 1) * DEATH_FALL.near * height && low > -DEATH_FALL.under * height && out > 0;
      if (known && down && end.down) [end.x, end.z] = [end.x - goesX, end.z - goesZ];
      else if (dt > 0) {
        const lets = near(DEATH_FALL.lets * root, dt);
        [end.x, end.z] = [end.x * (1 - lets), end.z * (1 - lets)];
      }
      end.down = down;
      const far = Math.hypot(end.x, end.z);
      const [most, freely] = [DEATH_FALL.keeps * long, 0.6 * DEATH_FALL.keeps * long];
      if (far > 2 * most) [end.x, end.z] = [(end.x * 2 * most) / far, (end.z * 2 * most) / far];
      const kept = out * (far <= freely ? 1 : (freely + (most - freely) * Math.tanh((far - freely) / (most - freely))) / far); // (and the nearer it is to the end of its reach the more it is drawn after)
      const up = end.arm ? lifted(-low, DEATH_FALL.eases * height) * out * amount : 0;
      let [tx, ty, tz] = [end.x * kept, up, end.z * kept];
      if (end.arm) [tx, tz] = gives(end, p, limb.bones[0] * 3, a, tx, ty, tz, dt);
      if (Math.hypot(tx, tz) < 1e-4 && ty < 1e-4) continue;
      for (let c = 0; c < 4; c++) Q[c] = stand.q[(a / 3) * 4 + c];
      reach(model, pose, stand, limb, hinge, p[a] + tx, p[a + 1] + ty, p[a + 2] + tz, Q, 0, 1, 1);
    }
  };

  return {
    moved,
    forget() {
      if (!known) return;
      known = false;
      moved[0] = moved[1] = vx = vz = toX = toZ = 0;
      for (const end of ends) [end.down, end.x, end.z, end.short, end.gets] = [false, 0, 0, 0, 0];
    },
    lay(pose, stand, amount, dt) {
      for (let i = 0; i < felt.length; i++) placeOn(model, stand, felt[i].bone, felt[i].at, now, i * 3);
      if (known && dt > 0) {
        const held = slides(dt);
        const [goesX, goesZ] = [-M[0] * held, -M[1] * held];
        // (it is a weight, and takes that pace up as one: what is kept where it lies makes up for it)
        const w = 1 / (DEATH_FALL.takes * root);
        const e = Math.exp(-w * dt);
        const [offX, offZ] = [moved[0] - toX, moved[1] - toZ];
        const [byX, byZ] = [(vx - goesX + w * offX) * dt, (vz - goesZ + w * offZ) * dt];
        [toX, toZ] = [toX + goesX * dt, toZ + goesZ * dt];
        [moved[0], moved[1]] = [toX + (offX + byX) * e, toZ + (offZ + byZ) * e];
        [vx, vz] = [goesX + (vx - goesX - w * byX) * e, goesZ + (vz - goesZ - w * byZ) * e];
      }
      was.set(now);
      keeps(pose, stand, amount, dt);
      known = true;
      const [x, z] = moved;
      bones.forEach(({ parent }, i) => {
        stand.p[i * 3] += x;
        stand.p[i * 3 + 2] += z;
        if (parent >= 0) return;
        pose.pos[i * 3] += x;
        pose.pos[i * 3 + 2] += z;
      });
    },
  };
}

/**
 * How far over the ground the hand of `end`, at `a` of `p`, is kept of (`x`, `up`, `z`), its shoulder at `s`: an arm does not fold in one
 * picture, as his weight comes down on a hand that lies there nearly as far off as it can. That slips on a little before it holds him.
 */
function gives(end: End, p: Float32Array, s: number, a: number, x: number, up: number, z: number, dt: number): [x: number, z: number] {
  const [ox, oy, oz] = [p[a] - p[s], p[a + 1] - p[s + 1] + up, p[a + 2] - p[s + 2]];
  const was = Math.hypot(ox, oy - up, oz);
  const [hx, hz] = [ox + x, oz + z];
  const wants = was - Math.hypot(hx, oy, hz);
  const w = 1 / DEATH_FALL.folds;
  const e = Math.exp(-w * Math.max(0, dt));
  const off = end.short - wants;
  const by = (end.gets + w * off) * Math.max(0, dt);
  [end.short, end.gets] = [wants + (off + by) * e, (end.gets - w * by) * e];
  const flat = Math.hypot(hx, hz);
  const long = was - end.short;
  if (flat < 1e-4 || long <= Math.abs(oy)) return [x, z];
  const k = Math.sqrt(long * long - oy * oy) / flat;
  return [hx * k - ox, hz * k - oz];
}

const Q = new Float32Array(4);
