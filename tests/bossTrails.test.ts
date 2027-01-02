/**
 * What a great adversary draws after it over the ground (docs/BOSS_MOTION.md; the author, 2026-12-28: no boss's grounding ever slides, not
 * even as it turns on the spot). A serpent goes along his own line and not across it, is folded back upon himself nowhere, and is laid
 * round again where he stops; a train of rags, a rope, the hem of a robe and what light leaves behind it are held by the ground, come after
 * when they are drawn, and lie still once their body does.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import type { Motion } from '../src/data/motion/motionTypes';
import type { Variant } from '../src/data/registry';
import { createLife } from '../src/render/models/life/modelLife';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { livingChains } from '../src/render/models/modelLiving';
import { createModelPlayer } from '../src/render/models/modelPlayer';
import { boneMatrices, createChains, createScratch, type ChainState } from '../src/render/models/modelPose';
import { resolveCreature, toCombatant } from '../src/systems/creatures';
import { ADVERSARIES } from './lifeRig';
import { modelOf } from './modelRig';

const TICK = 1 / 60;
const DEG = Math.PI / 180;

/** Something it does for so many ticks: how it goes in each of them, metres and radians, and the move it is in. */
interface Beat { ticks: number; left?: number; ahead?: number; turned?: number; move?: string }

const combatantOf = (id: string): ReturnType<typeof toCombatant> => {
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  return toCombatant(resolveCreature(base!, form as Variant | undefined)!);
};
const pace = (id: string): number => combatantOf(id).speed * TICK;
/** How far it comes round in a tick at `rate` degrees a second, or as quickly as it ever does. */
const turns = (id: string, rate: number): number => Math.min(rate * DEG, combatantOf(id).brain!.params.turnRate) * TICK;

/** Where every joint of `id` is in the world after each tick of `beats`, and after those every hem of what it wears. */
function drawn(id: string, beats: readonly Beat[], motion: Motion = motionOf(id)!, chains: ChainState = livingChains(modelOf(id), 0.3)): Float32Array[] {
  const model = modelOf(id);
  const { moves } = combatantOf(id);
  const player = createModelPlayer(model, createLife(model, motion, model.height, 0.3));
  const scratch = createScratch(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  const hems = model.drapes.flatMap((d) => d.columns.map(([, bone], c) => ({ bone, at: d.hems[c]! })));
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const out: Float32Array[] = [];
  let time = 1;
  for (const { ticks, left = 0, ahead = 0, turned = 0, move } of beats) for (let k = 0; k < ticks; k++) {
    const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
    place.x += left * c + ahead * s;
    place.z += ahead * c - left * s;
    place.yaw += turned;
    const pose = player.update({
      time, dt: TICK, kind: move ? 'attack' : 'carried', move: move ?? null, frame: move ? k : 0, frames: move ? ticks : 1, window: move ? moves[move]!.hit?.window : undefined,
      travelled: Math.hypot(left, ahead), moved: { left, ahead }, turned, seed: 0.3, stage: 0, quarry: { left: 0, up: 1.45, ahead: 2 + 0.7 * model.height },
    });
    boneMatrices(model, pose, place, scratch, mats, 0, chains, TICK, time);
    time += TICK;
    const at = new Float32Array(scratch.wp.length + hems.length * 3);
    at.set(scratch.wp);
    hems.forEach(({ bone, at: [x, y, z] }, h) => {
      for (let r = 0; r < 3; r++) at[scratch.wp.length + h * 3 + r] = mats[bone * 12 + r * 4]! * x + mats[bone * 12 + r * 4 + 1]! * y + mats[bone * 12 + r * 4 + 2]! * z + mats[bone * 12 + r * 4 + 3]!;
    });
    out.push(at);
  }
  return out;
}

/** The joints of `model` of the names `names`, from the first to the last. */
const joints = (model: CreatureModel, names: RegExp): number[] => model.bones.flatMap((b, i) => (names.test(b.name) ? [i] : []));

/** What of `id` drags: the joints its data names, or the hems it wears over them. */
function dragging(id: string): number[] {
  const model = modelOf(id);
  const { trails, lies } = motionOf(id)!;
  const wears = model.drapes.flatMap((d) => d.columns.map(([, bone]) => model.bones[bone]!.name));
  if (trails?.cloth) return wears.flatMap((name, h) => (trails.bones.test(name) ? [model.bones.length + h] : []));
  return joints(model, trails?.bones ?? lies!);
}

/**
 * How fast the points `of` that are lower than `low` of its height go over the ground on the whole, heights a second: of a joint only what
 * goes athwart the line it lies in, from the joint before it to the one after; of a hem, all of it.
 */
function slides(model: CreatureModel, ticks: readonly Float32Array[], of: readonly number[], low: number): number {
  let [sum, count] = [0, 0];
  for (const i of of) {
    const before = model.bones[i]?.parent ?? i;
    const next = model.bones.findIndex((b) => b.parent === i);
    const after = next < 0 ? i : next;
    for (let k = 1; k < ticks.length; k++) {
      const [was, now] = [ticks[k - 1]!, ticks[k]!];
      if (Math.max(was[i * 3 + 1]!, now[i * 3 + 1]!) > low * model.height) continue;
      const [dx, dz] = [now[i * 3]! - was[i * 3]!, now[i * 3 + 2]! - was[i * 3 + 2]!];
      const [tx, tz] = [0, 2].map((c) => now[after * 3 + c]! - now[before * 3 + c]! + was[after * 3 + c]! - was[before * 3 + c]!);
      sum += before === after ? Math.hypot(dx, dz) : Math.abs(dx * tz! - dz * tx!) / (Math.hypot(tx!, tz!) || 1);
      count++;
    }
  }
  return count ? sum / count / TICK / model.height : 0;
}

describe('the father of serpents', () => {
  const model = modelOf('yig');
  const { serpent, ...asItWas } = motionOf('yig')!;
  const line = joints(model, serpent!.line);
  const step = pace('yig');
  const stand: Beat = { ticks: 60 };
  const blow = (move: string, ahead = 0): Beat => ({ ticks: combatantOf('yig').moves[move]!.frames, ahead, move });

  it.each([
    ['as he sets off, goes and stops', [{ ticks: 100, ahead: step }, { ticks: 90 }]],
    ['as he goes to one side', [{ ticks: 100, left: 0.6 * step }, { ticks: 60 }]],
    ['as he comes round on the spot', [{ ticks: 100, turned: 100 * DEG * TICK }, { ticks: 40 }]],
    ['as he goes and whirls about', [{ ticks: 50, ahead: step }, { ticks: 60, turned: 180 * DEG * TICK }, { ticks: 40 }]],
  ] as const)('goes along his own line and is not swept over the ground: %s', (_, beats) => {
    const ticks = drawn('yig', [stand, ...beats]).slice(50);
    expect(slides(model, ticks, line, 0.12)).toBeLessThan(0.2);
  });

  it('was swept over it as his clips have him', () => {
    const ticks = drawn('yig', [stand, { ticks: 100, ahead: step }, { ticks: 90 }], asItWas).slice(50);
    expect(slides(model, ticks, line, 0.12)).toBeGreaterThan(0.5);
  });

  it('is of one piece, above the ground and folded back upon himself nowhere, one thing upon another', () => {
    const script: Beat[] = [
      stand, { ticks: 70, ahead: step }, { ticks: 25 }, { ticks: 40, left: -0.6 * step }, { ticks: 60, turned: 3 * TICK }, { ticks: 45, ahead: -0.6 * step }, { ticks: 30, left: 0.6 * step, turned: TICK },
      { ticks: 90 }, blow('yig_coils'), blow('yig_coils_2'), blow('yig_strike', 0.05), { ticks: 20 }, blow('yig_slither', 0.08), { ticks: 60 },
    ];
    const strikes = script.flatMap((b) => Array<boolean>(b.ticks).fill(!!b.move));
    const far = (at: ArrayLike<number>, i: number, u: number): number[] => [0, 1, 2].map((c) => at[i * 3 + c]! - at[u * 3 + c]!);
    let [stretched, low, folded, lashed] = [0, 0, 0, 0];
    drawn('yig', script).forEach((at, k) => line.forEach((i, l) => {
      const { parent, at: rest } = model.bones[i]!;
      low = Math.max(low, (Math.min(0, rest[1]) - at[i * 3 + 1]!) / model.height);
      if (l < 2) return;
      const [way, before] = [far(at, i, parent), far(at, parent, model.bones[parent]!.parent)];
      const long = Math.hypot(...rest.map((v, c) => v - model.bones[parent]!.at[c]!));
      stretched = Math.max(stretched, Math.abs(Math.hypot(...way) / long - 1));
      const cos = way.reduce((sum, v, c) => sum + v * before[c]!, 0) / (Math.hypot(...way) * Math.hypot(...before));
      const bent = Math.acos(Math.min(1, Math.max(-1, cos))) / DEG;
      if (strikes[k]) lashed = Math.max(lashed, bent);
      else folded = Math.max(folded, bent);
    }));
    expect(stretched, 'drawn out').toBeLessThan(0.02);
    expect(low, 'under the ground').toBeLessThan(0.02);
    expect(folded, 'folded back').toBeLessThan(125);
    expect(lashed, 'folded back in a blow').toBeLessThan(150); // (at the root of its lash his clip itself has his tail at 120)
  });

  it('lies in his coil again once he has stood a while', () => {
    const [went, stood] = [drawn('yig', [stand, { ticks: 100, ahead: step }, { ticks: 300 }]), drawn('yig', [{ ticks: 460 }])].map((ticks) => ticks.at(-1)!);
    const off = joints(model, serpent!.coil).map((i) => Math.hypot(went![i * 3]! - stood![i * 3]!, went![i * 3 + 2]! - 100 * step - stood![i * 3 + 2]!) / model.height);
    expect(Math.max(...off)).toBeLessThan(0.12);
  });

  it('strikes with his tail where his clip has it', () => {
    for (const move of ['yig_coils', 'yig_coils_2', 'yig_coils_3']) {
      const [from, to] = combatantOf('yig').moves[move]!.hit!.window;
      const [now, clip] = [drawn('yig', [stand, blow(move)]), drawn('yig', [stand, blow(move)], asItWas)].map((ticks) => ticks.slice(60 + from, 60 + to));
      const tail = joints(model, /^(coil(9|1\d)|tail\d)$/);
      for (let k = 0; k < now!.length; k++) for (const i of tail) {
        expect(Math.hypot(...[0, 1, 2].map((c) => now![k]![i * 3 + c]! - clip![k]![i * 3 + c]!)) / model.height, `${move}@${from + k}`).toBeLessThan(0.16);
      }
    }
  });
});

describe('what drags over the ground', () => {
  /** Those of whom something lies on the ground, and how much of the way it was swept over it is the most it may still go (a heavy hem hangs from what goes round, flares up off the floor with it, and is only slowed). */
  const DRAGS = [['colour_out_of_space', 0.5], ['hastur', 0.7], ['nyarlathotep_eldritch', 0.95], ['shub_niggurath', 0.65]] as const;
  const round = (id: string): Beat[] => [{ ticks: 60 }, { ticks: 60, turned: turns(id, 120) }];
  /** How it slides from tick `from` of `beats` on: as it does, and as if the ground held none of it. */
  const both = (id: string, beats: readonly Beat[], from: number): number[] => {
    const model = modelOf(id);
    const loose = createChains(model, 0.3, motionOf(id)!.lies, { bones: /^$/ });
    return [undefined, loose].map((chains) => slides(model, drawn(id, beats, motionOf(id), chains).slice(from), dragging(id), 0.04));
  };

  it.each(DRAGS)('of %s is held by it as its body comes round on the spot', (id, most) => {
    expect(dragging(id).length).toBeGreaterThan(5);
    const [held, swept] = both(id, round(id), 60);
    expect(swept!).toBeGreaterThan(0.1);
    expect(held!).toBeLessThan(most * swept!);
  });

  it.each(DRAGS)('of %s is drawn no lower than it would lie of itself', (id) => {
    const model = modelOf(id);
    const loose = createChains(model, 0.3, motionOf(id)!.lies, { bones: /^$/ });
    const [held, swept] = [undefined, loose].map((chains) => Math.min(...drawn(id, round(id), motionOf(id), chains).slice(60).flatMap((at) => dragging(id).map((i) => at[i * 3 + 1]!))) / model.height);
    expect(held!).toBeGreaterThan(swept! - 0.006);
  });

  it.each(['father_dagon', 'bokrug', 'shub_niggurath', 'hastur'])('of %s hangs as high as it would of itself, where it does not lie', (id) => {
    const model = modelOf(id);
    const loose = createChains(model, 0.3, motionOf(id)!.lies, { bones: /^$/ });
    const beats: Beat[] = [{ ticks: 60 }, { ticks: 90, ahead: pace(id) }, { ticks: 90 }, { ticks: 40, turned: turns(id, 120) }, { ticks: 60 }];
    const [held, swept] = [undefined, loose].map((chains) => {
      const ticks = drawn(id, beats, motionOf(id), chains).slice(20);
      return dragging(id).map((i) => ticks.reduce((sum, at) => sum + at[i * 3 + 1]!, 0) / ticks.length / model.height);
    });
    held!.forEach((high, k) => expect(Math.abs(high - swept![k]!), model.bones[dragging(id)[k]!]!.name).toBeLessThan(0.02));
  });

  it.each(DRAGS)('of %s lies still once its body does', (id) => {
    const [held, swept] = both(id, [...round(id), { ticks: 180 }], 240);
    expect(held!).toBeLessThan(swept! + 0.02); // (no more than its breath stirs of it)
  });

  it('is held on no body whose data does not say so', () => {
    for (const id of ADVERSARIES) {
      const { lies, trails } = motionOf(id)!;
      const { drags, drape } = livingChains(modelOf(id), 0.3);
      expect(!!drags, id).toBe(!!lies || (!!trails && !trails.cloth));
      expect(!!drape.drags, id).toBe(!!trails?.cloth);
    }
  });
});
