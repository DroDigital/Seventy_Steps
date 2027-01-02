/**
 * What each bone of a model is to its motion (docs/BOSS_MOTION.md): the names its data gives (data/motion), read against the model's own
 * bones once. A name it has no bone for is left out, so a kind's rig serves every body of it.
 */

import type { LegRig, Motion } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import type { Limb } from './limb';

export interface Arm {
  shoulder: number; // -1: none of its own
  upper: number;
  fore: number;
  hand: number;
  side: 1 | -1;
  swing: number;
}

export interface Leg extends Limb {
  foot: string;
  side: 1 | -1 | 0;
  fore: boolean; // it hangs from the chest, not the hips
  hand: boolean; // it is an arm, that bears only while its hand lies on the ground
  sole: readonly number[]; // the bones of its foot: the last of its own, and what hangs under that and is no thing it holds
  mate: number; // the leg across from it (-1: none)
  toes: { at: readonly [number, number, number]; bones: readonly number[] }; // what its foot rolls over as the heel comes up, off its ankle at rest, and the toes that stay on the ground as it does
  length: number; // from the hip to the ground, at rest, along its bones (of a foot with no leg to it, a man's share of the height)
}

export interface Rig {
  hips: number;
  trunk: readonly number[];
  chest: number; // the last of the trunk (or the hips)
  head: number;
  crown: readonly number[]; // the neck, and the head at its end
  arms: readonly Arm[];
  legs: readonly Leg[];
  hands: readonly Leg[]; // the arms whose hands it sets on the ground at times
  base: number; // what one with no legs creeps on (-1: none)
  limbs: RegExp | null; // what of it is a limb, and neither an arm nor a leg
  hung: readonly number[] | null; // of one whose hips are its chest too: what hangs from them (column.ts); null: it is no such body
  follows: number; // seconds each bone of its trunk, or of that, comes after the one before it (0: all at once)
}

const ABREAST = 0.09; // of the height: how far from being across from each other the feet of a pair may stand at rest

const TOE = /^toe/i;
const LEGLESS = 0.45; // of the height, how long a leg is that does not show

const SIDES = { 1: 'L', [-1]: 'R', 0: '' } as Readonly<Record<number, string>>;

/** Every bone below `top` (not itself). */
export function underneath(model: CreatureModel, top: number): number[] {
  const under = new Uint8Array(model.bones.length);
  const out: number[] = [];
  for (let i = top + 1; i < model.bones.length; i++) {
    const up = model.bones[i].parent;
    if (up === top || (up >= 0 && under[up])) {
      under[i] = 1;
      out.push(i);
    }
  }
  return out;
}

/** The staffs it leans on: each a leg of it that goes down through an arm and on past its hand. */
export const staffsOf = ({ legs, arms }: Rig): Leg[] => legs.filter(({ bones }) => arms.some(({ hand }) => bones.slice(0, -1).includes(hand)));

/** The middle of the skin that hangs on `bones` more than on any other. */
function middleOf(model: CreatureModel, bones: readonly number[]): readonly [number, number, number] | null {
  const lod = model.lods[0];
  const on = new Set(bones);
  const sum = [0, 0, 0];
  let n = 0;
  for (let v = 0; lod && v < lod.verts; v++) {
    let most = v * 4;
    for (let k = 1; k < 4; k++) if (lod.weights[v * 4 + k] > lod.weights[most]) most = v * 4 + k;
    if (!on.has(lod.bones[most])) continue;
    for (let c = 0; c < 3; c++) sum[c] += lod.pos[v * 3 + c];
    n++;
  }
  return n ? [sum[0] / n, sum[1] / n, sum[2] / n] : null;
}

const rigs = new WeakMap<CreatureModel, Map<Motion['rig'], Rig>>();

export function rigOf(model: CreatureModel, motion: Motion): Rig {
  let known = rigs.get(model);
  if (!known) rigs.set(model, (known = new Map()));
  let rig = known.get(motion.rig);
  if (!rig) known.set(motion.rig, (rig = made(model, motion)));
  return rig;
}

function made(model: CreatureModel, motion: Motion): Rig {
  const names = new Map(model.bones.map((b, i) => [b.name, i]));
  const bone = (name: string | null | undefined, side = 0): number => (name ? names.get(name.replaceAll('*', SIDES[side])) ?? -1 : -1);
  const rig = motion.rig ?? {};
  const hips = bone(rig.hips);
  const trunk = (rig.trunk ?? []).map((b) => bone(b)).filter((b) => b >= 0);
  const upon = (b: number, top: number): boolean => { // whether bone `b` is carried by `top`
    for (let i = b; i >= 0; i = model.bones[i].parent) if (i === top) return true;
    return false;
  };
  const chest = trunk.length ? trunk[trunk.length - 1] : hips;
  const limbsOf = (specs: readonly LegRig[], hand: boolean): Leg[] => specs.flatMap((spec) => {
    const [from, to] = [bone(spec.from, spec.side), bone(spec.to, spec.side)];
    if (from < 0 || !upon(to, from)) return [];
    const name = spec.foot.replaceAll('*', SIDES[spec.side]);
    const flesh = hand ? middleOf(model, [to, ...underneath(model, to)]) : null;
    const anchor = hand ? flesh && { bone: to, at: flesh } : model.anchors.find((a) => a.name === name);
    if (!anchor) return [];
    const bones = [to];
    while (bones[0] !== from) bones.unshift(model.bones[bones[0]].parent);
    const rest = bones.map((b) => model.bones[b].at);
    let length = Math.hypot(...anchor.at.map((v, c) => v - rest[rest.length - 1][c]));
    for (let i = 1; i < rest.length; i++) length += Math.hypot(rest[i][0] - rest[i - 1][0], rest[i][1] - rest[i - 1][1], rest[i][2] - rest[i - 1][2]);
    if (bones.length < 3) length = Math.max(length, LEGLESS * model.height);
    const knee = Math.max(1, bones.indexOf(bone(spec.knee, spec.side)));
    const below = underneath(model, to);
    const sole = [to, ...below.filter((b) => !rig.things?.test(model.bones[b].name))];
    const toes = below.filter((b) => model.bones[b].parent === to && (hand || TOE.test(model.bones[b].name)));
    const middle = (c: number): number => (toes.length ? toes.reduce((sum, b) => sum + model.bones[b].at[c], 0) / toes.length : anchor.at[c]) - model.bones[to].at[c];
    return [{
      foot: name, side: spec.side, fore: chest >= 0 && chest !== hips && upon(from, chest), hand, bones, knee, below, sole, point: { bone: anchor.bone, at: anchor.at }, mate: -1, length,
      toes: { at: [middle(0), middle(1), middle(2)] as const, bones: toes },
    }];
  });
  const legs = limbsOf(rig.legs ?? [], false);
  legs.forEach((leg, i) => {
    const other = (l: Leg, k: number): boolean => k !== i && l.side === -leg.side && l.fore === leg.fore;
    const off = (l: Leg): number => Math.hypot(l.point.at[0] + leg.point.at[0], l.point.at[2] - leg.point.at[2]);
    if (!leg.side) return;
    legs.forEach((l, k) => {
      if (other(l, k) && off(l) < ABREAST * model.height && (leg.mate < 0 || off(l) < off(legs[leg.mate]))) leg.mate = k;
    });
  });
  const head = bone(rig.head);
  const crown = [...(rig.neck ?? []).map((b) => bone(b)), head].filter((b) => b >= 0);
  const arms = (rig.arms ?? []).map((a): Arm => {
    const [shoulder, upper, fore, hand] = a.bones.map((b) => bone(b, a.side));
    return { shoulder, upper, fore, hand, side: a.side, swing: a.swing ?? 1 };
  }).filter((a) => a.upper >= 0 && a.fore >= 0 && a.hand >= 0);
  return {
    hips, trunk, chest, head, crown, arms, legs, hands: limbsOf(rig.hands ?? [], true), base: bone(rig.base), limbs: rig.limbs ?? null,
    hung: rig.hung?.map((b) => bone(b)).filter((b) => b >= 0) ?? null, follows: rig.follows ?? 0,
  };
}
