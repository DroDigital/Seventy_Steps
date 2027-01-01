/**
 * The foot of a mass that has no feet (docs/BOSS_MOTION.md; 2026-12-28, the author: "make sure the bosses feet/grounding never slides even
 * when it turns on the spot"): what of it lies on the ground stays where it came down, however the body goes, turns, stops, steps aside or
 * is struck; it is let go lobe by lobe and never two side by side; and the skin is hung on those lobes without a tear.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import type { Motion } from '../src/data/motion/motionTypes';
import { CREEP, SOLE } from '../src/data/motion/soleTuning';
import type { CombatantDef } from '../src/data/placeholders';
import type { Variant } from '../src/data/registry';
import { createLife } from '../src/render/models/life/modelLife';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { boneMatrices, createScratch, pointOn } from '../src/render/models/modelPose';
import { MODELS } from '../src/render/models/modelSwitch';
import { soleOf, type Sole } from '../src/render/models/skinSole';
import { tidied } from '../src/render/models/skinStray';
import { EVADE } from '../src/systems/bossArena';
import { resolveCreature, toCombatant } from '../src/systems/creatures';
import { stepAt } from '../src/systems/travel';
import { ADVERSARIES, loadedOf } from './lifeRig';

const TICK = 1 / 60;
const DEG = Math.PI / 180;
const MASSES = ADVERSARIES.filter((id) => motionOf(id)?.sole);
const CREEPERS = MASSES.filter((id) => !motionOf(id)!.sole!.pulled); // (the others are hauled along by feet of their own)

/** The model of `id` as its file has it, read anew. */
function read(id: string): CreatureModel {
  const b = readFileSync(`public/creatures/models/${id}.s7m`);
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
}

/** What the simulation has of `id`: how fast it goes, and its moves. */
function fighter(id: string): CombatantDef {
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  return toCombatant((resolveCreature(id) ?? resolveCreature(base!, form as Variant | undefined))!);
}

/** One tick of its way: metres to its left and ahead, radians to its left, and what else is told of it. */
interface Going extends Partial<PlayInput> { left?: number; ahead?: number; turned?: number }

/** Where the skin of its foot and the middles of its lobes are after a tick, in the world: x, y, z of each. */
interface Drawn { skin: Float32Array; lobes: Float32Array }

/** The skin of `model` that treads the ground: points low on its first level that hang on its lobes. */
function treads({ lods, height }: CreatureModel, { first, lowest }: Sole): number[] {
  const { pos, bones, weights, verts } = lods[0]!;
  const on = Array.from({ length: verts }, (_, v) => v).filter((v) => {
    const held = [0, 1, 2, 3].reduce((sum, k) => sum + (bones[v * 4 + k]! >= first ? weights[v * 4 + k]! : 0), 0);
    return held > 250 && pos[v * 3 + 1]! < lowest + 0.02 * height;
  });
  return on.filter((_, i) => i % Math.ceil(on.length / 160) === 0);
}

/** `id` drawn tick after tick as it goes its `way`; `foot`: it stands on lobes, and not as its maker hung it. */
function drawn(id: string, way: readonly Going[], foot = true): Drawn[] {
  const model = loadedOf(id);
  const sole = soleOf(model)!;
  const motion: Motion = foot ? motionOf(id)! : { ...motionOf(id)!, sole: null };
  const player = createModelPlayer(model, createLife(model, motion, model.height, 0.3));
  const scratch = createScratch(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  const { pos, bones, weights } = model.lods[0]!;
  const points = treads(model, sole);
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const at = { x: 0, y: 0, z: 0 };
  let time = 1;
  return way.map(({ left = 0, ahead = 0, turned = 0, ...told }) => {
    const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
    place.x += left * c + ahead * s;
    place.z += ahead * c - left * s;
    place.yaw += turned;
    time += TICK;
    const pose = player.update({
      time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: Math.hypot(left, ahead), moved: { left, ahead }, turned, seed: 0.3, stage: 0,
      quarry: { left: 0, up: 1.45, ahead: 2 + 0.7 * model.height }, ...told,
    });
    boneMatrices(model, pose, place, scratch, mats, 0, undefined, TICK, time);
    const skin = new Float32Array(points.length * 3);
    points.forEach((v, i) => {
      const rest = [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!] as const;
      for (let k = v * 4; k < v * 4 + 4; k++) {
        if (!weights[k]) continue;
        pointOn(mats, 0, bones[k]!, rest, at);
        skin[i * 3] += (at.x * weights[k]!) / 255;
        skin[i * 3 + 1] += (at.y * weights[k]!) / 255;
        skin[i * 3 + 2] += (at.z * weights[k]!) / 255;
      }
    });
    const lobes = new Float32Array(sole.count * 3);
    for (let i = 0; i < sole.count; i++) {
      pointOn(mats, 0, sole.first + i, model.bones[sole.first + i]!.at, at);
      lobes.set([at.x, at.y, at.z], i * 3);
    }
    return { skin, lobes };
  });
}

/** How far the points of `ticks` that are on the ground slide over it in a second, of its height, the mean of them; and how many are on it, of them all. */
function slides(id: string, ticks: readonly Drawn[]): { much: number; on: number } {
  const { height } = loadedOf(id);
  const low = 0.004 * height;
  let [sum, on, all] = [0, 0, 0];
  for (let k = 1; k < ticks.length; k++) {
    const [a, b] = [ticks[k - 1]!.skin, ticks[k]!.skin];
    for (let i = 0; i < b.length; i += 3) {
      all++;
      if (a[i + 1]! > low || b[i + 1]! > low) continue;
      on++;
      sum += Math.hypot(b[i]! - a[i]!, b[i + 2]! - a[i + 2]!);
    }
  }
  return { much: on ? sum / on / height / TICK : 0, on: on / all };
}

const ticks = (count: number, each: Going | ((k: number) => Going)): Going[] => Array.from({ length: count }, (_, k) => (typeof each === 'function' ? each(k) : each));

/** Every way a mass goes over the ground: each from standing, and to a stand again. */
function waysOf(id: string): [string, Going[]][] {
  const step = fighter(id).speed * TICK;
  const [stand, on] = [ticks(30, {}), Math.round(100 * Math.sqrt(Math.max(1, loadedOf(id).height / 6)))];
  const ways: [string, Going][] = [
    ['ahead', { ahead: step }],
    ['aside', { left: step * 0.6 }],
    ['back', { ahead: -step * 0.6 }],
    ['turning slowly', { turned: 45 * DEG * TICK }],
    ['turning on the spot', { turned: -150 * DEG * TICK }],
    ['going round him', { left: step * 0.5, ahead: step * 0.3, turned: 40 * DEG * TICK }],
  ];
  return ways.map(([name, way]) => [name, [...stand, ...ticks(on, way), ...stand]]);
}

const went = new Map<string, [string, Drawn[]][]>();

/** `id` drawn as it goes each of those ways. */
function goings(id: string): [string, Drawn[]][] {
  let all = went.get(id);
  if (!all) went.set(id, (all = waysOf(id).map(([name, way]) => [name, drawn(id, way)])));
  return all;
}

describe('the foot of a mass', () => {
  it('is what every great adversary stands on that has no feet to stand on', () => {
    expect(MASSES).toEqual(expect.arrayContaining(['shoggoth', 'shoggoth_boss', 'the_unnamable', 'daemon_pipers', 'azathoth', 'high_priest_eldritch', 'tsathoggua']));
  });

  it.each(MASSES)('of %s stays where it was set down, whichever way it goes and however fast it turns', (id) => {
    for (const [name, drew] of goings(id)) {
      const { much, on } = slides(id, drew);
      expect(much, `${name}: so much of its height a second`).toBeLessThan(motionOf(id)!.strewn ? 0.07 : 0.05); // (the end of a trunk goes about on the ground, among sixteen arms that stay: bossStrewn.test.ts)
      expect(on, `${name}: so much of it is on the ground`).toBeGreaterThan(0.15);
    }
  });

  it.each(['shoggoth', 'daemon_pipers', 'azathoth'])('of %s slid as its maker hung it', (id) => { // (what the measure is worth)
    const turning = waysOf(id).find(([name]) => name === 'turning on the spot')![1];
    expect(slides(id, drawn(id, turning, false)).much).toBeGreaterThan(0.2);
  });

  it.each(CREEPERS)('of %s is let go lobe by lobe, never two side by side, and each stands its while', (id) => {
    const model = loadedOf(id);
    const { count } = soleOf(model)!;
    for (const [name, drew] of goings(id)) {
      const floor = Array.from({ length: count }, (_, i) => Math.min(...drew.map(({ lobes }) => lobes[i * 3 + 1]!)));
      const off = drew.map(({ lobes }) => floor.map((low, i) => lobes[i * 3 + 1]! > low + 0.002 * model.height));
      const down = Array.from({ length: count }, () => -Infinity);
      let least = Infinity;
      off.forEach((of, k) => {
        expect(of.filter(Boolean).length, `${name}@${k}: off the ground at once`).toBeLessThanOrEqual(Math.floor(CREEP.off * count));
        of.forEach((up, i) => {
          expect(up && of[(i + 1) % count], `${name}@${k}: lobe ${i} and the next`).toBe(false);
          if (up || !k || !off[k - 1]![i]) return;
          least = Math.min(least, k - down[i]!);
          down[i] = k;
        });
      });
      expect(least, `${name}: ticks from one setting-down of a lobe to its next`).toBeGreaterThanOrEqual(13);
    }
  });

  it.each(CREEPERS)('of %s is drawn out behind it in no blow of its own, however far that throws it and however fast it whirls it', (id) => {
    const model = loadedOf(id);
    const { count, radius } = soleOf(model)!;
    for (const [move, { frames, motion, hit }] of Object.entries(fighter(id).moves)) {
      if (!model.clips.has(move) || move === 'evade') continue;
      const way = ticks(frames, (frame) => ({ kind: 'attack', move, frame, frames, window: hit?.window, ahead: motion ? stepAt(motion, frame) * (motion.dir === 'back' ? -1 : 1) : 0 }));
      let far = 0;
      for (const { lobes } of drawn(id, way)) {
        const [x, z] = [0, 2].map((c) => Array.from({ length: count }, (_, i) => lobes[i * 3 + c]!).reduce((sum, v) => sum + v, 0) / count);
        for (let i = 0; i < count; i++) far = Math.max(far, Math.hypot(lobes[i * 3]! - x!, lobes[i * 3 + 2]! - z!) / radius);
      }
      expect(far, `${move}: how far a lobe is from the middle of them, of the radius`).toBeLessThan(1.7);
    }
  });

  it.each(CREEPERS.filter((id) => fighter(id).moves.evade))('of %s skims no floor as it is carried aside from a blow', (id) => {
    const [from, until] = EVADE.motion!.window;
    const far = EVADE.motion!.distance / (until - from);
    const aside = ticks(EVADE.frames, (frame) => ({ kind: 'evade', move: 'evade', frame, frames: EVADE.frames, left: frame > from && frame <= until ? far : 0 }));
    const { much } = slides(id, drawn(id, [...ticks(30, {}), ...aside, ...ticks(20, {})]));
    expect(much).toBeLessThan(0.05);
  });
});

describe('the skin of a mass', () => {
  // (until 2027-01-01 the silk of the High Priest and the heap of the Pipers lay three metres long under them for a tenth of a second, like a plank)
  it.each(MASSES)('of %s comes along as it is carried aside from a blow, and is not drawn out into a plank', (id) => {
    const [from, until] = EVADE.motion!.window;
    const far = EVADE.motion!.distance / (until - from);
    const aside = ticks(EVADE.frames, (frame) => ({ kind: 'evade', move: 'evade', frame, frames: EVADE.frames, left: frame > from && frame <= until ? far : 0 }));
    const wide = ({ lobes }: Drawn): number => {
      const xs = Array.from({ length: lobes.length / 3 }, (_, i) => lobes[i * 3]!);
      return Math.max(...xs) - Math.min(...xs);
    };
    const all = drawn(id, [...ticks(30, {}), ...aside, ...ticks(20, {})]).map(wide);
    expect(Math.max(...all) / all[29]!).toBeLessThan(2.1);
  });

  it.each(MASSES)('of %s hangs whole on its lobes, and what was there before keeps its place', (id) => {
    const [was, now] = [read(id), loadedOf(id)];
    const { first, count, middle } = soleOf(now)!;
    expect(first).toBe(was.bones.length);
    expect(now.bones.length).toBe(first + count + (middle < 0 ? 0 : 1));
    expect(now.bones.slice(0, first)).toEqual(was.bones);
    for (const lod of now.lods) {
      let on = 0;
      for (let v = 0; v < lod.verts * 4; v += 4) {
        expect(lod.weights[v]! + lod.weights[v + 1]! + lod.weights[v + 2]! + lod.weights[v + 3]!).toBe(255);
        for (let k = v; k < v + 4; k++) {
          expect(lod.bones[k]).toBeLessThan(now.bones.length);
          if (lod.bones[k]! < first) continue;
          on++;
          expect(lod.pos[(v / 4) * 3 + 1]!).toBeLessThan(motionOf(id)!.sole!.high * now.height + 1e-4);
        }
      }
      expect(on).toBeGreaterThan(0);
    }
  });

  it('is left as it was of one that has feet, and of all of them where their life is switched off', () => {
    const footed = tidied(read('father_dagon'));
    expect(soleOf(footed)).toBeNull();
    expect(footed.bones.length).toBe(read('father_dagon').bones.length);
    MODELS.life = false;
    try {
      const plain = tidied(read('shoggoth'));
      expect(soleOf(plain)).toBeNull();
      expect(plain.bones.length).toBe(read('shoggoth').bones.length);
    } finally {
      MODELS.life = true;
    }
  });
});

describe('the High Priest’s second body', () => {
  it('is not to be seen, nor its foot, till the first has gone out of its silk', () => {
    const { frames } = fighter('high_priest_eldritch').moves.priest_slip!;
    const { height } = loadedOf('high_priest_eldritch');
    const drew = drawn('high_priest_eldritch', ticks(120, (frame) => ({ kind: 'attack', move: 'priest_slip', frame, frames })));
    const wide = ({ skin }: Drawn): number => Math.max(...[0, 2].map((c) => {
      const all = Array.from(skin).filter((_, i) => i % 3 === c);
      return Math.max(...all) - Math.min(...all);
    })) / height;
    expect(wide(drew[40]!)).toBeLessThan(0.1);
    expect(wide(drew[118]!)).toBeGreaterThan(0.3); // (and then all of it is there at once)
  });
});

describe('what the Unnamable holds out of itself', () => {
  it('is borne up off the floor, though its bulk is thrown back over it', () => {
    const id = 'the_unnamable';
    const model = loadedOf(id);
    const { clears } = motionOf(id)!.sole!;
    const { pos, bones, weights, verts } = model.lods[0]!;
    const held = Array.from({ length: verts }, (_, v) => v).filter((v) => weights[v * 4]! > 200 && clears!.test(model.bones[bones[v * 4]!]!.name));
    expect(held.length).toBeGreaterThan(100);
    const player = createModelPlayer(model, createLife(model, motionOf(id)!, model.height, 0.3));
    const [scratch, mats, at] = [createScratch(model.bones.length), new Float32Array(model.bones.length * 12), { x: 0, y: 0, z: 0 }];
    const engulf = fighter(id).moves.unnamable_engulf!;
    let low = Infinity;
    for (let frame = 0; frame < engulf.frames; frame++) {
      const pose = player.update({ time: 1 + frame * TICK, dt: TICK, kind: 'attack', move: 'unnamable_engulf', frame, frames: engulf.frames, window: engulf.hit?.window, travelled: 0, moved: { left: 0, ahead: 0 }, turned: 0, seed: 0.3, stage: 0 });
      boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, mats, 0, undefined, TICK, 1 + frame * TICK);
      for (const v of held) {
        pointOn(mats, 0, bones[v * 4]!, [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!], at);
        low = Math.min(low, at.y);
      }
    }
    expect(low).toBeGreaterThan(0.5 * SOLE.clear * model.height);
  });
});
