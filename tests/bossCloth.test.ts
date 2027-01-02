/**
 * What a great adversary wears, and what comes off it (docs/BOSS_MOTION.md; 2027-01-01), drawn as the game draws it: a leg that a wound
 * lifts, as no clip ever lifted it, pushes the cloth before it and does not go through (until 2026-12-31 Zkauba's knee stood out of his
 * coat); cloth that falls in a heap lies on the floor, and not under it; and so does a thing that has fallen off.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import { createLife } from '../src/render/models/life/modelLife';
import { staffsOf } from '../src/render/models/life/rig';
import { livingChains } from '../src/render/models/modelLiving';
import { createModelPlayer, type ModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { ADVERSARIES, blowOn, living, loadedOf, sharpest } from './lifeRig';
import { constant } from './selfHitGate';

const TICK = 1 / 60;
const PRESS = constant('CLOTH_DEPTH') * constant('GRAZE_DEPTH'); // metres: how deep a leg may press cloth (tests/modelDrapeBuilt.test.ts), at a man's size...
const MAN = 1.8; // ...that is so many metres
const BRIEF = constant('BRIEF');

type Point = [number, number, number];
/** One body as it is drawn: `tick` poses it, `at` is where a point of its model is then, `cloth` where the folds and hems of what it wears are. */
interface Body { player: ModelPlayer; tick(told?: Partial<PlayInput>): void; at(bone: number, point: readonly number[]): Point; cloth: Float32Array }

function drawnOf(id: string): Body {
  const model = loadedOf(id);
  const player = createModelPlayer(model, createLife(model, motionOf(id)!, model.height, 0.3));
  const chains = livingChains(model, 0.3);
  const scratch = createScratch(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const to = { x: 0, y: 0, z: 0 };
  let time = 1;
  return {
    player, cloth: chains.drape.p,
    tick(told = {}) {
      time += TICK;
      const pose = player.update({
        time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, moved: { left: 0, ahead: 0 }, turned: 0, seed: 0.3, stage: 0,
        quarry: { left: 0, up: 1.45, ahead: 2 + 0.7 * model.height }, ...told,
      });
      boneMatrices(model, pose, place, scratch, mats, 0, chains, TICK, time);
    },
    at(bone, [x, y, z]) {
      pointOn(mats, 0, bone, [x!, y!, z!], to);
      return [to.x, to.y, to.z];
    },
  };
}

const along = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** How near `p` comes to the segment a-b. */
function near(p: Point, a: Point, b: Point): number {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)));
  return Math.hypot(...along(a, b, t).map((v, i) => v - p[i]!));
}

const ROBED = ADVERSARIES.filter((id) => loadedOf(id).drapes.some((d) => d.legs.length));

describe('what a great adversary wears', () => {
  it('is on more than a dozen of them, and one of them wears a coat that his maker did not say was cloth', () => {
    expect(ROBED.length).toBeGreaterThan(12);
    expect(ROBED).toContain('zkauba');
  });

  it.each(ROBED)('of %s lets no leg through that a wound lifts', (id) => {
    const { player, tick, at, cloth } = drawnOf(id);
    const l = living(id);
    const { model } = l;
    const still = l.play(30).at(-1)!;
    const deep = (PRESS * model.height) / MAN;
    let first = 0;
    const worn = model.drapes.map((d) => {
      const caps = model.parts.flatMap((p) => p.capsules).filter((c) => d.legs.includes(c[0]));
      const from = first;
      first += d.columns.length * 2;
      return { d, from, caps };
    });
    /** How deep a leg is in the cloth now, and which. */
    const through = (): { much: number; bone: number } => {
      let worst = { much: 0, bone: -1 };
      for (const { d, from, caps } of worn) {
        const legs = caps.map((c) => ({ bone: c[0], a: at(c[0], c.slice(1, 4)), b: at(c[0], c.slice(4, 7)), r: c[7] }));
        d.columns.forEach(([upper], k) => {
          const o = (from + k * 2) * 3;
          const [top, fold, hem] = [at(upper, model.bones[upper]!.at), [...cloth.subarray(o, o + 3)] as Point, [...cloth.subarray(o + 3, o + 6)] as Point];
          for (const p of [0.5, 0.75, 1].map((t) => along(top, fold, t)).concat([0.25, 0.5, 0.75, 1].map((t) => along(fold, hem, t)))) for (const { bone, a, b, r } of legs) {
            const much = r - near(p, a, b);
            if (much > worst.much) worst = { much, bone };
          }
        });
      }
      return worst;
    };
    for (let k = 0; k < 60; k++) tick();
    const stood = through().much; // (as it stands: cloth may lie closer on it than its volumes are round)
    const limbs = model.parts.filter((p) => p.capsules.some((c) => worn.some(({ d }) => d.legs.includes(c[0]))));
    for (const part of limbs) for (const from of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
      player.wound?.({ ...blowOn(l, still, part.capsules[0]![0], from, true), part: part.name });
      let past = 0;
      let worst = { much: 0, bone: -1, k: 0 };
      for (let k = 0; k < 60; k++) {
        tick();
        const now = through();
        if (now.much > Math.max(deep, stood + deep / 2)) past++;
        if (now.much > worst.much) worst = { ...now, k };
      }
      expect(past, `${part.name} from ${from}: ${model.bones[worst.bone]?.name} ${worst.much.toFixed(3)} deep @${worst.k}, ${stood.toFixed(3)} as it stands`).toBeLessThanOrEqual(BRIEF);
      for (let k = 0; k < 60; k++) tick();
    }
  });
});

/** What a body does once in which things come off it, and it falls: its changes of phase and its death. */
const ENDS = /^(phase|death)(@\d)?$/;

/** Every tick of each of those of `id`, by its name. */
function* ends(id: string, body: Body): Generator<[string, number]> {
  for (const [name, clip] of loadedOf(id).clips) {
    if (!ENDS.test(name)) continue;
    const [what, stage = 0] = name.split('@').map((w, i) => (i ? Number(w) : w)) as [string, number?];
    for (let k = 0; k < 60; k++) body.tick({ stage: what === 'phase' ? Math.max(0, stage - 1) : stage });
    if (what === 'phase') body.player.act(what, 0, stage);
    for (let k = 0; k < clip.frames; k++) {
      body.tick(what === 'phase' ? { stage: Math.max(0, stage - 1) } : { stage, kind: 'death', move: 'death', frame: k, frames: clip.frames });
      yield [name, k];
    }
  }
}

/** The points of the skin of `id` that hang on `bone` alone, or all but. */
function skinOf(id: string, bone: number): number[][] {
  const { pos, bones, weights, verts } = loadedOf(id).lods[0]!;
  const hangs = (v: number): boolean => [0, 1, 2, 3].some((k) => bones[v * 4 + k] === bone && weights[v * 4 + k]! > 200);
  return Array.from({ length: verts }, (_, v) => v).filter(hangs).map((v) => [...pos.subarray(v * 3, v * 3 + 3)]);
}

const FALLS = ADVERSARIES.filter((id) => motionOf(id)!.falls);

describe('what comes off a great adversary', () => {
  it.each(FALLS)('of %s lies on the floor where it fell, whatever becomes of the limb that bore it', (id) => {
    const body = drawnOf(id);
    const model = loadedOf(id);
    const things = model.bones.flatMap((b, i) => (motionOf(id)!.falls!.test(b.name) ? [i] : []));
    expect(things.length).toBeGreaterThan(0);
    const skins = things.map((b) => skinOf(id, b));
    const clip = createPose(model.bones.length);
    let fell = 0;
    for (const [name, k] of ends(id, body)) {
      sampleClip(model.clips.get(name)!, k, clip);
      things.forEach((b, i) => {
        if (Math.hypot(...clip.pos.subarray(b * 3, b * 3 + 3)) < 0.1 * model.height || clip.scl[b * 3]! < 0.5) return;
        fell++;
        const low = Math.min(...skins[i]!.map((v) => body.at(b, v)[1]));
        expect(low / model.height, `${model.bones[b]!.name} ${name}@${k}`).toBeGreaterThan(-0.006);
      });
    }
    expect(fell).toBeGreaterThan(20);
  });

  /** The bones of what `id` holds stiffly in its hand, or leans on. */
  const heldBy = (id: string): number[] => {
    const { model, rig, motion } = living(id);
    return [...new Set([...model.bones.flatMap((b, i) => (motion.wields?.test(b.name) ? [i] : [])), ...staffsOf(rig).map(({ bones }) => bones[bones.length - 1]!)])];
  };

  it.each(ADVERSARIES.filter((id) => heldBy(id).length))('of %s and is stiff in its hand goes into no floor, wherever it is struck and as it dies', (id) => {
    const body = drawnOf(id);
    const l = living(id);
    const still = l.play(30).at(-1)!;
    const { model } = l;
    const held = heldBy(id).map((bone) => ({ bone, skin: skinOf(id, bone) }));
    let worst = { low: 0, where: '' };
    const look = (where: string): void => held.forEach(({ bone, skin }) => skin.forEach((v) => {
      const low = body.at(bone, v)[1] / model.height;
      if (low < worst.low) worst = { low, where: `${model.bones[bone]!.name} ${where}` };
    }));
    for (const part of model.parts.filter((q) => q.capsules.length)) for (const from of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
      body.player.wound?.({ ...blowOn(l, still, part.capsules[0]![0], from, true), part: part.name });
      for (let k = 0; k < 90; k++) {
        body.tick();
        look(`${part.name} from ${from}@${k}`);
      }
    }
    for (const [name, k] of ends(id, body)) look(`${name}@${k}`);
    expect(held.length).toBeGreaterThan(0);
    expect(worst.low, worst.where).toBeGreaterThan(-0.006);
  });

  it('of the High Priest is not turned over to his other side in one picture as it is kept off the floor', () => {
    const l = living('high_priest_eldritch');
    const { model } = l;
    const still = l.play(30).at(-1)!;
    const robe = model.parts.find((part) => part.name === 'robe')!;
    l.player.wound?.({ ...blowOn(l, still, robe.capsules[0]![0], [0, -1], true), part: robe.name });
    const { much, at } = sharpest(l, l.play(90), heldBy('high_priest_eldritch'));
    expect(much, `@${at}`).toBeLessThan(35);
  });

  it('of the Terrible Old Man is leant on as he dies, and stands where he put it', () => {
    const body = drawnOf('terrible_old_man');
    const { bones, height } = loadedOf('terrible_old_man');
    const cane = bones.findIndex((b) => b.name === 'cane');
    const foot = skinOf('terrible_old_man', cane).reduce((low, v) => (v[1]! < low[1]! ? v : low));
    const stood: number[][] = [];
    for (const [name] of ends('terrible_old_man', body)) if (name === 'death') stood.push(body.at(cane, foot));
    const SET = 26; // (he has lifted it once more, and now has it down, and both hands come upon it)
    const [x, , z] = stood[SET]!;
    const off = stood.slice(SET).map((at) => Math.hypot(at[0]! - x!, at[2]! - z!) / height);
    expect(Math.max(...off), `@${SET + off.indexOf(Math.max(...off))}`).toBeLessThan(0.05);
  });

  it.each(ROBED)('no cloth of %s goes under the floor as it changes or dies', (id) => {
    const body = drawnOf(id);
    const { drapes, height } = loadedOf(id);
    const many = drapes.reduce((sum, d) => sum + d.columns.length * 2, 0);
    let worst = { low: 0, where: '' };
    for (const [name, k] of ends(id, body)) for (let i = 0; i < many; i++) {
      const low = body.cloth[i * 3 + 1]! / height;
      if (low < worst.low) worst = { low, where: `${i} ${name}@${k}` };
    }
    expect(worst.low, worst.where).toBeGreaterThan(-0.004);
  });
});
