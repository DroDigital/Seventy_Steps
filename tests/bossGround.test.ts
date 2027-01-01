/**
 * What of a great adversary comes down to the ground, and what its skin hangs on (docs/BOSS_MOTION.md; 2026-12-28): a tail, a rope, a
 * tendril lies on the ground and goes not through it, and is wrung no more than flesh is; one that rears lets go of the ground with its
 * forepaws; and no part of its skin is dragged about by a bone it has nothing to do with.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import type { Variant } from '../src/data/registry';
import { lowestOf, type Point } from '../src/render/models/life/clear';
import { createLife } from '../src/render/models/life/modelLife';
import { createOnLegs } from '../src/render/models/life/onLegs';
import { rigOf } from '../src/render/models/life/rig';
import { createStand, solveStand } from '../src/render/models/life/stand';
import { parseModel, type CreatureModel, type ModelLod } from '../src/render/models/modelFormat';
import { livingChains } from '../src/render/models/modelLiving';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { boneMatrices, createChains, createScratch } from '../src/render/models/modelPose';
import { tidied } from '../src/render/models/skinStray';
import { attacksOf, resolveCreature, toCombatant } from '../src/systems/creatures';
import { ADVERSARIES, blowOn, living, sharpest, type Living, type Tick } from './lifeRig';
import { modelOf } from './modelRig';

const TICK = 1 / 60;
const WALKED = 120; // ticks of each way it goes
const DRAWN = 4; // ticks in which what bears a limb that lies on the ground goes into it, and takes that along, or comes up again and draws it out
const DEG = Math.PI / 180;

/** Its joints as they are drawn, in the world, how each is turned there of itself (on what bears it), and which of them the ground holds up. */
interface Drawn { at: Float32Array; turn: Float32Array; own: Float32Array; held: Uint8Array }

/** Every joint of `id` as it is drawn, tick after tick: standing, going each way, coming round, and in each of its blows. */
function* drawn(id: string): Generator<[string, Drawn]> {
  const model = modelOf(id);
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  const def = resolveCreature(base!, form as Variant | undefined)!;
  const { speed, moves, brain } = toCombatant(def);
  const player = createModelPlayer(model, createLife(model, motionOf(id)!, model.height, 0.3));
  const chains = livingChains(model, 0.3);
  const scratch = createScratch(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  let time = 1;
  const tick = (left: number, ahead: number, turned: number, more: Partial<PlayInput>): Drawn => {
    const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
    place.x += left * c + ahead * s;
    place.z += ahead * c - left * s;
    place.yaw += turned;
    const pose = player.update({
      time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: Math.hypot(left, ahead), moved: { left, ahead }, turned, seed: 0.3, stage: 0,
      quarry: { left: 0, up: 1.45, ahead: 2 + 0.7 * model.height }, ...more,
    });
    boneMatrices(model, pose, place, scratch, mats, 0, chains, TICK, time);
    time += TICK;
    return { at: scratch.wp, turn: scratch.wq, own: pose.rot, held: chains.lying!.kept };
  };
  const step = speed * TICK;
  for (const [name, left, ahead, turned] of [['stand', 0, 0, 0], ['ahead', 0, step, 0], ['aside', step * 0.6, 0, 0], ['back', 0, -step * 0.6, 0], ['turn', 0, 0, Math.min(1.5, brain!.params.turnRate) * TICK]] as const) {
    for (let k = 0; k < WALKED; k++) yield [`${name}@${k}`, tick(left, ahead, turned, {})];
  }
  for (const name of attacksOf(def)) {
    const { frames, hit } = moves[name]!;
    for (let f = 0; f < frames; f++) yield [`${name}@${f}`, tick(0, 0, 0, { kind: 'attack', move: name, frame: f, frames, window: hit?.window })];
    for (let k = 0; k < 20; k++) yield [`after ${name}@${k}`, tick(0, 0, 0, {})];
  }
}

/** The most of something, and where it was so. */
class Worst {
  much = 0;
  where = '';
  of(much: number, where: string): void {
    if (much > this.much) [this.much, this.where] = [much, where];
  }
}

const LYING = ADVERSARIES.filter((id) => motionOf(id)?.lies);

describe('what of a great adversary comes down to the ground', () => {
  it.each(LYING)('of %s lies on it, bent and wrung no more than flesh is', (id) => {
    const model = modelOf(id);
    const { lies, limp } = motionOf(id)!;
    const limb = model.bones.flatMap((b, i) => (lies!.test(b.name) ? [i] : []));
    const grows = id === 'cthulhu'; // (from a face that he beats into the ground as he falls on it: there they begin; and as far as they curl of themselves they may)
    const bears = model.bones[limb[0]!]!.parent; // (where what bears it goes down into the ground itself, as a mouth does that dives, it takes the limb with it)
    const loose = new Set(model.chains.flatMap((c) => [...c.bones]));
    const first = (i: number): number => (lies!.test(model.bones[model.bones[i]!.parent]!.name) ? first(model.bones[i]!.parent) : i);
    const roots = limb.map(first);
    expect(limb.length).toBeGreaterThan(1);
    const [low, bent, wrung] = [new Worst(), new Worst(), new Worst()];
    const goes: { in: boolean; low: Worst }[] = [];
    for (const [where, { at, turn, own: itself, held }] of drawn(id)) for (const [k, i] of limb.entries()) {
      const { parent, name, at: rest } = model.bones[i]!;
      if (!k) goes.push({ in: at[bears * 3 + 1]! <= 0, low: new Worst() });
      const from = Math.min(0, rest[1], grows ? at[roots[k]! * 3 + 1]! : 0);
      goes[goes.length - 1]!.low.of((from - at[i * 3 + 1]!) / model.height, `${name} ${where}`);
      if (held[i]! < 2 || limp?.of.test(name)) continue; // (a rope has no shape of its own: it is bent as it falls)
      const next = model.bones.find((b) => b.parent === i && lies!.test(b.name));
      if (!next || loose.has(i) || !lies!.test(model.bones[parent]!.name)) continue; // (what hangs loose bends as a whip does: modelPose.ts)
      // how far it is bent off how it rests on what bears it, and turned about its own length
      const long = Math.hypot(...next.at.map((v, c) => v - rest[c]!));
      const d = next.at.map((v, c) => (v - rest[c]!) / long);
      const [px, py, pz, pw] = [-turn[parent * 4]!, -turn[parent * 4 + 1]!, -turn[parent * 4 + 2]!, turn[parent * 4 + 3]!];
      const [x, y, z, w] = [turn[i * 4]!, turn[i * 4 + 1]!, turn[i * 4 + 2]!, turn[i * 4 + 3]!];
      const v = [pw * x + px * w + py * z - pz * y, pw * y - px * z + py * w + pz * x, pw * z + px * y - py * x + pz * w];
      const own = pw * w - px * x - py * y - pz * z;
      const about = v.reduce((sum, u, c) => sum + u * d[c]!, 0);
      const across = Math.hypot(...v.map((u, c) => u - about * d[c]!));
      const [ox, oy, oz, ow] = [itself[i * 4]!, itself[i * 4 + 1]!, itself[i * 4 + 2]!, itself[i * 4 + 3]!];
      const along = ox * d[0]! + oy * d[1]! + oz * d[2]!;
      const curled = Math.atan2(Math.hypot(ox - along * d[0]!, oy - along * d[1]!, oz - along * d[2]!), Math.hypot(ow, along));
      const far = Math.atan2(across, Math.hypot(own, about));
      if (!grows || far > curled + DEG) bent.of((2 * far) / DEG, `${name} ${where}`);
      wrung.of((2 * Math.atan2(Math.abs(about), Math.abs(own))) / DEG, `${name} ${where}`);
    }
    goes.forEach(({ low: { much, where } }, k) => {
      if (!goes.slice(Math.max(0, k - DRAWN), k + DRAWN + 1).some((g) => g.in)) low.of(much, where);
    });
    expect(low.much, `under the ground: ${low.where}`).toBeLessThan(0.02);
    expect(bent.much, `bent: ${bent.where}`).toBeLessThan(62);
    expect(wrung.much, `wrung: ${wrung.where}`).toBeLessThan(25);
  });
});

/** The blows that threw a limb over on the ground (till 2026-12-31): the part of it that was struck, and from where (x its left, z ahead). */
const STRUCK: Readonly<Record<string, readonly (readonly [part: string, x: number, z: number])[]>> = {
  yeb: [['cleft', 0, -1], ['cleft', 0, 1], ['cleft', 1, 0]],
  the_hound: [['jaw', 1, 0], ['hips', 0, -1], ['hips', 0, 1], ['head', 1, 0]],
  other_gods: [['snout', 1, 0]],
  brown_jenkin: [['body', 1, 0], ['hips', 1, 0]],
  bokrug: [['forefootL', 1, 0]],
};

/** Which way each link of `limb` points, and how high its joint is, tick after tick: standing, going each way, coming round, and struck. `ground`: that is under it. */
function pointing(id: string, limb: readonly { bone: number; dir: readonly number[] }[], ground: boolean): [string, Float32Array][] {
  const l = living(id);
  const { model } = l;
  const { speed, brain } = toCombatant(resolveCreature(/^(.+?)(?:_(eldritch|boss))?$/.exec(id)![1]!, /_(eldritch|boss)$/.exec(id)?.[1] as Variant | undefined)!);
  const chains = ground ? livingChains(model, 0.3) : createChains(model, 0.3);
  const scratch = createScratch(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const out: [string, Float32Array][] = [];
  let time = 1;
  const tick = (name: string, left: number, ahead: number, turned: number): void => {
    const [s, c] = [Math.sin(place.yaw), Math.cos(place.yaw)];
    place.x += left * c + ahead * s;
    place.z += ahead * c - left * s;
    place.yaw += turned;
    const pose = l.player.update({ time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: Math.hypot(left, ahead), moved: { left, ahead }, turned, seed: 0.3, stage: 0, quarry: { left: 0, up: 1.45, ahead: 2 + 0.7 * model.height } });
    boneMatrices(model, pose, place, scratch, mats, 0, chains, TICK, time);
    time += TICK;
    const ways = new Float32Array(limb.length * 4);
    limb.forEach(({ bone, dir: [x, y, z] }, k) => {
      const [a, b, d, w] = scratch.wq.subarray(bone * 4, bone * 4 + 4);
      const [p, q, r] = [b! * z! - d! * y!, d! * x! - a! * z!, a! * y! - b! * x!];
      ways.set([x! + 2 * (w! * p + b! * r - d! * q), y! + 2 * (w! * q + d! * p - a! * r), z! + 2 * (w! * r + a! * q - b! * p), scratch.wp[bone * 3 + 1]!], k * 4);
    });
    out.push([name, ways]);
  };
  const step = speed * TICK;
  const turn = brain!.params.turnRate * TICK;
  for (const [name, left, ahead, turned] of [['stand', 0, 0, 0], ['ahead', 0, step, 0], ['stand', 0, 0, 0], ['back', 0, -step * 0.6, 0], ['turn', 0, 0, turn], ['stand', 0, 0, 0], ['turn', 0, 0, -turn]] as const) for (let k = 0; k < 90; k++) tick(`${name}@${k}`, left, ahead, turned);
  for (const [part, x, z] of STRUCK[id] ?? []) {
    const { capsules } = model.parts.find(({ name }) => name === part)!;
    l.player.wound!(blowOn(l, l.play(1)[0]!, capsules[0]![0], [x, z], true));
    for (let k = 0; k < 90; k++) tick(`${part} struck@${k}`, 0, 0, 0);
  }
  return out;
}

describe('a limb that lies on the ground', () => {
  it.each(LYING)('of %s is turned over by it in no one frame', (id) => {
    const model = modelOf(id);
    const { lies } = motionOf(id)!;
    const limb = model.bones.flatMap(({ name, at }, bone) => {
      const next = model.bones.find((b) => b.parent === bone && lies!.test(b.name));
      if (!lies!.test(name) || !next) return [];
      const long = Math.hypot(...next.at.map((v, c) => v - at[c]!));
      return [{ bone, long, dir: next.at.map((v, c) => (v - at[c]!) / long) }];
    });
    const [lying, hanging] = [pointing(id, limb, true), pointing(id, limb, false)];
    const turns = (ways: readonly [string, Float32Array][], k: number, o: number): number => 2 * Math.asin(Math.min(1, Math.hypot(...[0, 1, 2].map((c) => ways[k]![1][o + c]! - ways[k - 1]![1][o + c]!)) / 2));
    const worst = new Worst();
    for (let k = 1; k < lying.length; k++) limb.forEach(({ bone, long }, i) => {
      const falls = Math.abs(lying[k]![1][i * 4 + 3]! - lying[k - 1]![1][i * 4 + 3]!) / long; // (one whose joint comes down has to lie down by as much)
      worst.of((turns(lying, k, i * 4) - turns(hanging, k, i * 4) - falls) / DEG, `${model.bones[bone]!.name} ${lying[k]![0]}`);
    });
    expect(worst.much, worst.where).toBeLessThan(20);
  });
});

describe('what has gone under with its body', () => {
  it('hangs there as its clip has it, and does not stand up through the ground', () => {
    const id = 'cthulhu'; // (his feelers stood on his face like weeds while he was yet under the sea)
    const model = modelOf(id);
    const { lies } = motionOf(id)!;
    const player = createModelPlayer(model, createLife(model, motionOf(id)!, model.height, 0.3));
    const chains = livingChains(model, 0.3);
    const scratch = createScratch(model.bones.length);
    const mats = new Float32Array(model.bones.length * 12);
    const stand = createStand(model.bones.length);
    const { first, reach, root } = chains.lying!;
    const limb = model.bones.flatMap((b, i) => (lies!.test(b.name) ? [i] : []));
    const worst = new Worst();
    let seen = 0;
    player.act('arrive', 1);
    for (let k = 0; k < model.clips.get('arrive')!.frames; k++) {
      const time = 1 + k * TICK;
      const pose = player.update({ time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, moved: { left: 0, ahead: 0 }, turned: 0, seed: 0.3, stage: 0, quarry: null });
      boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, mats, 0, chains, TICK, time);
      solveStand(model, pose, stand);
      for (const i of limb) {
        if (first[i] || scratch.wp[root[i]! * 3 + 1]! > -reach[root[i]!]!) continue;
        seen++;
        const o = i * 3;
        worst.of(Math.hypot(...[0, 1, 2].map((c) => scratch.wp[o + c]! - stand.p[o + c]!)) / model.height, `${model.bones[i]!.name}@${k}`);
      }
    }
    expect(seen).toBeGreaterThan(1000);
    expect(worst.much, worst.where).toBeLessThan(0.005);
  });
});

/** The skin of `model` that hangs on its trunk, its neck and its head more than on anything else, of its coarsest body: what is not to go into the ground. */
function trunkOf({ model, rig }: Living): readonly Point[] {
  const line = new Set([rig.hips, ...rig.trunk]);
  for (let b = rig.head; b >= 0 && b !== rig.hips; b = model.bones[b]!.parent) line.add(b);
  const { bones, weights, pos, verts } = model.lods[model.lods.length - 1]!;
  return Array.from({ length: verts }, (_, v): Point => ({
    at: [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!],
    on: [0, 1, 2, 3].flatMap((k) => (weights[v * 4 + k] ? [[bones[v * 4 + k]!, weights[v * 4 + k]! / 255] as const] : [])),
  })).filter(({ on }) => line.has([...on].sort((a, b) => b[1] - a[1])[0]![0]));
}

const LEGGED = ADVERSARIES.filter((id) => motionOf(id)?.steps && !motionOf(id)!.serpent && !motionOf(id)!.sole && createOnLegs(modelOf(id), rigOf(modelOf(id), motionOf(id)!), motionOf(id)!, modelOf(id).clips.get('idle')));

describe('what goes on legs', () => {
  it.each(LEGGED)('of %s is not pressed into the ground, nor thrown into it', (id) => {
    const [l, bare] = [living(id), living(id, false)];
    const skin = trunkOf(l);
    const even = new Float32Array(l.model.bones.length * 3).fill(1);
    const low = ({ p, q }: Tick): number => Math.min(0, lowestOf(l.model, skin, { p, q }, even)) / l.model.height;
    const { moves } = toCombatant(resolveCreature(/^(.+?)(?:_(eldritch|boss))?$/.exec(id)![1]!, /_(eldritch|boss)$/.exec(id)?.[1] as Variant | undefined)!);
    const worst = new Worst();
    const see = (name: string, [now, clip]: readonly (readonly Tick[])[], sunk = 0): void => now!.forEach((t, k) => worst.of(Math.min(sunk, low(clip![k]!)) - low(t), `${name}@${k}`));
    for (const [name, { frames, hit }] of Object.entries(moves)) {
      if (!hit || !l.model.clips.has(name)) continue;
      const blow = (f: number): Partial<PlayInput> => ({ kind: 'attack', move: name, frame: f, frames, window: hit.window });
      see(name, [l, bare].map((b) => b.play(frames, blow)));
      const sunk = low(l.play(1)[0]!); // (what its blow took into the ground comes up again with the weight it has)
      bare.play(1);
      see(`after ${name}`, [l, bare].map((b) => b.play(12)), sunk);
    }
    for (const from of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      l.player.wound!(blowOn(l, l.play(1)[0]!, l.rig.hips, from, true));
      see(`struck from ${from}`, [l, bare].map((b) => b.play(90)));
    }
    expect(worst.much, worst.where).toBeLessThan(0.03);
  });
});

describe('a beast that rears', () => {
  it('lets go of the ground with its forepaws, and is not wrenched up off it', () => {
    const l = living('brown_jenkin');
    const { frames, hit } = toCombatant(resolveCreature('brown_jenkin')!).moves.jenkin_gnaw_2!;
    l.play(60);
    const ticks = l.play(frames, (f) => ({ kind: 'attack', move: 'jenkin_gnaw_2', frame: f, frames, window: hit?.window }));
    const fore = l.rig.legs.filter((leg) => leg.fore).flatMap((leg) => [...leg.bones.slice(0, -1)]);
    const worst = sharpest(l, ticks, fore);
    expect(worst.much, `${worst.bone}@${worst.at}`).toBeLessThan(40); // (53, held down until its legs could reach no further)
  });
});

/** The model of `id` as its file has it, read anew. */
function read(id: string): CreatureModel {
  const b = readFileSync(`public/creatures/models/${id}.s7m`);
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
}

/** How much of each point of `lod` hangs on the bones `of`: 0 to 1. */
function hangs(model: CreatureModel, lod: ModelLod, of: RegExp): Float32Array {
  const mine = model.bones.map((b) => of.test(b.name));
  return Float32Array.from({ length: lod.verts }, (_, v) => [0, 1, 2, 3].reduce((sum, k) => sum + (mine[lod.bones[v * 4 + k]!] ? lod.weights[v * 4 + k]! / 255 : 0), 0));
}

/** How far the bones `not` drag point `v` of `lod` about: what of it hangs on them, by how far it is from their joints, of the height. */
function dragged({ bones, height }: CreatureModel, { pos, bones: on, weights }: ModelLod, v: number, not: RegExp): number {
  return [0, 1, 2, 3].reduce((sum, k) => {
    const { name, at } = bones[on[v * 4 + k]!]!;
    return not.test(name) ? sum + ((weights[v * 4 + k]! / 255) * Math.hypot(...at.map((a, c) => pos[v * 3 + c]! - a))) / height : sum;
  }, 0);
}

/** The most that two neighbouring points of `lod` hang apart, the one on the bones `of`, the other on `not`: 2, where a face goes straight from the one to the other. */
function parted(model: CreatureModel, lod: ModelLod, of: RegExp, not: RegExp): number {
  const [mine, others] = [hangs(model, lod, of), hangs(model, lod, not)];
  let most = 0;
  for (let t = 0; t < lod.index.length; t++) {
    const [a, b] = [lod.index[t]!, lod.index[t % 3 === 2 ? t - 2 : t + 1]!];
    most = Math.max(most, Math.abs(mine[a]! - others[a]! - mine[b]! + others[b]!));
  }
  return most;
}

describe('the skin of a great adversary', () => {
  const STRAYS = ADVERSARIES.filter((id) => motionOf(id)?.skin);

  it.each(STRAYS)('of %s is let go by the bones it has nothing to do with', (id) => {
    const [was, now] = [read(id), tidied(read(id))];
    now.lods.forEach((lod, k) => {
      for (let v = 0; v < lod.verts; v++) expect(lod.weights[v * 4]! + lod.weights[v * 4 + 1]! + lod.weights[v * 4 + 2]! + lod.weights[v * 4 + 3]!).toBe(255);
      for (const { of, not, folds } of motionOf(id)!.skin!) {
        const mostly = hangs(now, lod, of);
        if (folds) {
          const [before, after] = [was.lods[k]!, lod].map((l) => parted(now, l, of, not));
          expect(after!, `${of} and ${not}, made as one`).toBeLessThan(0.7 * before!);
          continue;
        }
        const [before, after] = [was.lods[k]!, lod].map((l) => mostly.reduce((sum, m, v) => sum + (m > 0.6 ? dragged(now, l, v, not) : 0), 0));
        expect(after!, `${of} by ${not}`).toBeLessThan(0.5 * before! + 0.4);
      }
    });
  });
});
