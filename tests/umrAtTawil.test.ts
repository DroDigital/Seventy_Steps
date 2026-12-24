/**
 * 'Umr at-Tawil, held to the game (2026-12-24, Phase 19c; docs/creature_models/umr_at_tawil.md). The roster's tests hold his clips, parts
 * and anchors to his moves; here is what no other body has: a light carried in a sphere of metal, that beats and never repeats itself, and
 * stops (render/models/modelGleam.ts); cloth that closes over a cut; and one body that is three things by turns, a thing with an unlit
 * sphere, a thing with a lit one, and a cloth that has let go of it. And that his arrival is bidden, and his clips heard.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEATHS } from '../src/data/bossDeaths';
import { CLIP_SOUNDS } from '../src/data/creatureFoley';
import { FAR_READ } from '../src/data/creatureFx';
import { arrivalOf } from '../src/data/cutscenesMore';
import { getEntity } from '../src/data/registry';
import { adriftOf } from '../src/render/models/modelAdrift';
import { createModelGore, type GoreBody } from '../src/render/models/modelGore';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { CLOSES, gleamBeat, gleamColour, gleamOf, gleamVerts, layGleam, type Shine } from '../src/render/models/modelGleam';
import { SOUND_MARK } from '../src/render/models/modelMarks';
import { morphBend, morphOffsets } from '../src/render/models/modelMorphs';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip, skinTexels, type Pose } from '../src/render/models/modelPose';
import { SKIN_BONE, SKIN_GLEAM, SKIN_HEADER } from '../src/render/shaders/skin';
import { leavesNone } from '../src/render/traceless';
import { spawnCreature } from '../src/systems/creatures';
import type { Game } from '../src/systems/components';
import { createGame } from '../src/systems/game';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const ID = 'umr_at_tawil';
const model = read(ID);
const def = getEntity(ID)!;
const gleam = gleamOf(model)!;
const N = model.bones.length;
const clip = (name: string): ModelClip => model.clips.get(name)!;
const bone = (name: string): number => model.bones.findIndex((b) => b.name === name);
/** The frame his light leaves the sphere, by the game's own move. */
const LEAVES = ((): number => {
  const g = createGame();
  return g.ecs.c.actor.get(spawnCreature(g, ID, { x: 40, z: 40, yaw: 0 })!)!.moves.umr_light.shot!.frame;
})();
const PLACE = { x: 3, y: 1, z: -2, yaw: 0.7, scale: 1 };

function posed(name: string, frame: number): { pose: Pose; mats: Float32Array; row: Float32Array } {
  const [pose, mats, s] = [createPose(N), new Float32Array(N * 12), createScratch(N)];
  sampleClip(clip(name), frame, pose);
  boneMatrices(model, pose, PLACE, s, mats, 0);
  const row = new Float32Array((SKIN_HEADER + N * SKIN_BONE.swollen) * 4);
  row.set([PLACE.x, PLACE.y, PLACE.z], 12);
  skinTexels(model, s, PLACE, row, SKIN_HEADER * 4);
  return { pose, mats, row };
}
/** The light in him at `frame` of a clip, `time` on the game's clock. */
function shine(name: string, frame: number, time: number): Shine & { row: Float32Array } {
  const { mats, row } = posed(name, frame);
  return { ...layGleam(gleam, mats, row, 0, 1, time, { rgb: [0, 0, 0], level: 0 }), row };
}
/** Where a bone's joint stands from his place, at `frame` of a clip. */
function joint(name: string, frame: number, of: string): number[] {
  const { mats } = posed(name, frame);
  const p = { x: 0, y: 0, z: 0 };
  pointOn(mats, 0, bone(of), model.bones[bone(of)].at, p);
  return [p.x - PLACE.x, p.y - PLACE.y, p.z - PLACE.z];
}

describe('the light in the sphere', () => {
  it('is in the sphere alone, and told to each vertex by its part', () => {
    expect(model.parts[gleam.part].name).toBe('sphere');
    const lod = model.lods[0];
    const verts = gleamVerts(gleam, lod.part);
    expect(verts.some((v) => v === 1)).toBe(true);
    expect(lod.part.some((p, i) => (verts[i] === 1) !== (p === gleam.part))).toBe(false);
    expect(gleamOf(read('zkauba')), 'a body with none').toBeNull();
  });

  it('never beats the same twice, and stands still where no share of it beats', () => {
    const beats = Array.from({ length: 1200 }, (_, i) => gleamBeat(i / 20, 1));
    expect(Math.min(...beats)).toBeGreaterThan(0.45);
    expect(Math.max(...beats)).toBeLessThan(1.55);
    expect(Math.max(...beats) - Math.min(...beats)).toBeGreaterThan(0.5);
    for (let lag = 6; lag < 400; lag++) { // (no stretch of a third of a second to twenty seconds, and it comes round)
      let off = 0;
      for (let i = 0; i < 800; i++) off = Math.max(off, Math.abs(beats[i] - beats[i + lag]));
      expect(off, `after ${lag / 20} s`).toBeGreaterThan(0.1);
    }
    for (const t of [0, 3.3, 71]) {
      expect(gleamBeat(t, 0)).toBe(1);
      expect(gleamColour(t, 0)).toEqual(gleamColour(0, 0));
    }
  });

  it('is of no colour that could be named: near white at every moment, its blue never under its red', () => {
    for (let i = 0; i < 2000; i++) {
      const [r, g, b] = gleamColour(i / 7, 1);
      expect(Math.min(r, g, b)).toBeGreaterThan(0.65);
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0.34);
      expect(b).toBeGreaterThan(r - 0.02);
    }
  });

  it('is out until three fifths of him are left but in a blow, beats in the second phase, and stands in the third', () => {
    for (const t of [0.3, 1.7, 9.1]) {
      for (const name of ['idle', 'walk', 'stagger']) expect(shine(name, 0, t).level, name).toBeCloseTo(0, 3);
      expect(shine('idle@1', 40, t).level).toBeGreaterThan(0.25);
    }
    expect(Math.abs(shine('idle@1', 40, 0.3).level - shine('idle@1', 40, 0.9).level)).toBeGreaterThan(0.02);
    expect(shine('idle@2', 0, 0.3).level).toBeCloseTo(shine('idle@2', 100, 33.9).level, 3);
    expect(shine('idle@2', 0, 0).level).toBeGreaterThan(0.6);
    expect(shine('umr_light', LEAVES, 1).level).toBeGreaterThan(0.8);
    expect(shine('death', clip('death').frames, 1).level).toBeCloseTo(0, 3);
  });

  it('is written where the sphere is, from his place, with its colour at its brightness', () => {
    const got = shine('idle@1', 30, 4);
    const at = SKIN_GLEAM * 4;
    const sphere = joint('idle@1', 30, 'light');
    for (let c = 0; c < 3; c++) {
      expect(got.row[at + c]).toBeCloseTo(got.rgb[c], 4);
      expect(got.row[at + 4 + c]).toBeCloseTo(sphere[c], 3);
    }
    expect(got.row[at + 7]).toBeCloseTo(gleam.round, 4);
    const halos = FAR_READ[ID].halos!;
    const anchor = model.anchors.find((a) => a.name.startsWith(halos.prefix))!;
    expect(anchor.bone).toBe(gleam.light);
  });
});

describe('what he is by turns', () => {
  it('has the sphere at his breast, then put forward over a man’s head, then lets it go and it stays', () => {
    const [first, second, third] = ['idle', 'idle@1', 'idle@2'].map((n) => joint(n, 0, 'sphere'));
    expect(second[1]).toBeGreaterThan(first[1] + 0.25);
    expect(second[1]).toBeGreaterThan(1.8);
    const end = (name: string, s: string): number => {
      const [fold, ball] = [joint(name, 0, `fold${s}7`), joint(name, 0, 'sphere')];
      return Math.hypot(...fold.map((v, i) => v - ball[i]));
    };
    for (const s of ['L', 'R']) {
      expect(end('idle', s), `fold ${s}, holding it`).toBeLessThan(0.5);
      expect(end('idle@1', s), `fold ${s}, holding it`).toBeLessThan(0.5);
      expect(end('idle@2', s), `fold ${s}, let go`).toBeGreaterThan(0.9);
    }
    expect(third[1]).toBeGreaterThan(1.6);
  });

  it('is not still while he lives, but in the last of his phases, where all but nothing moves', () => {
    const most = (name: string): number => {
      let off = 0;
      for (const b of ['k004', 'k064', 'foldL5', 'sp7']) for (const f of [20, 60, 100, 140]) off = Math.max(off, Math.hypot(...joint(name, f, b).map((v, i) => v - joint(name, 0, b)[i])));
      return off;
    };
    expect(most('idle')).toBeGreaterThan(0.025);
    expect(most('idle@1')).toBeGreaterThan(0.05);
    expect(most('idle@2')).toBeLessThan(0.012);
  });

  it('shapes come and go under the cloth on a clock of their own, which no blow of the first two phases has', () => {
    const own = adriftOf(model)!;
    const shapes = own.bones.map((b) => model.bones[b].name).sort();
    expect(shapes).toEqual(['sh0', 'sh1', 'sh2', 'sh3', 'sh4', 'sh5']);
    const who = [...model.clips.values()].filter((c) => c !== own.loop && c.tracks.some((t) => own.bones.includes(t.bone))).map((c) => c.name);
    for (const name of who) expect(name === 'arrive' || name === 'phase@2' || name === 'death' || name === 'umr_yield' || name.endsWith('@2'), name).toBe(true);
  });
});

describe('what is seen and heard of him', () => {
  it('his scene bids his arrival, and it is over before the scene is', () => {
    const scene = arrivalOf(ID, def.name, undefined)!;
    const bid = scene.beats.find((c) => c.does === 'arrive')!;
    expect(bid).toBeDefined();
    expect(bid.at + clip('arrive').frames / 60).toBeLessThan(scene.shots.reduce((sum, s) => sum + s.dur, 0));
  });

  it('every sound marked in a clip is one he has, and each he has is heard', () => {
    const marked = new Set([...model.clips.values()].flatMap((c) => Object.keys(c.markers).filter((k) => k.startsWith(SOUND_MARK)).map((k) => k.slice(SOUND_MARK.length))));
    expect([...marked].sort()).toEqual(Object.keys(CLIP_SOUNDS[ID]).sort());
  });

  it('lies on the floor before any of him goes, and there is no sphere among the folds', () => {
    const fall = clip('death');
    const goes = DEATHS[ID].modelFrom! * fall.frames;
    expect(joint('death', goes, 'sp7')[1]).toBeLessThan(0.4);
    const { pose } = posed('death', goes);
    expect(pose.scl[bone('sphere') * 3]).toBeLessThan(0.01);
  });
});

describe('the face under the cloth', () => {
  const bent = (lod: number) => morphBend(model, lod)!;
  it('turns the cloth it presses, so the light finds it, and no other of it', () => {
    model.lods.forEach((level, lod) => {
      const [moved, turned] = [morphOffsets(model, lod)[bent(lod).morph], bent(lod).turns];
      let most = 0;
      for (let v = 0; v < level.verts; v++) most = Math.max(most, Math.hypot(...turned.subarray(v * 3, v * 3 + 3)));
      expect(most, `level ${lod}`).toBeGreaterThan(0.35); // a nose and a brow, not a dent: twenty degrees and more
      const far = Array.from({ length: level.verts }, (_, v) => v).filter((v) => level.pos[v * 3 + 1] < 2.0);
      expect(far.every((v) => turned[v * 3] === 0 && turned[v * 3 + 1] === 0 && turned[v * 3 + 2] === 0)).toBe(true);
      expect(far.every((v) => moved[v * 3 + 2] === 0)).toBe(true);
    });
  });
  it('opens no seam: a point the page cuts in two is turned as one', () => {
    const level = model.lods[0];
    const { turns } = bent(0);
    const at = new Map<string, string>();
    for (let v = 0; v < level.verts; v++) {
      const key = level.pos.subarray(v * 3, v * 3 + 3).join();
      const turn = turns.subarray(v * 3, v * 3 + 3).join();
      expect(at.get(key) ?? turn).toBe(turn);
      at.set(key, turn);
    }
  });
});

it('glides with no step: nothing of him is heard on the floor or left in it, though his picture is a robed man\'s', () => {
  const g = createGame();
  const him = spawnCreature(g, ID, { x: 40, z: 40, yaw: 0 })!;
  const other = spawnCreature(g, 'ancient_ones', { x: 44, z: 40, yaw: 0 })!;
  g.ecs.c.actor.get(him)!.move = g.ecs.c.actor.get(other)!.move = null;
  for (const e of [him, other]) Object.assign(g.ecs.c.brain.get(e)!, { state: 'engage' });
  expect(leavesNone(g, him)).toBe(true);
  expect(leavesNone(g, other)).toBe(false);
});

describe('a blade through the cloth', () => {
  const none = { events: { on: () => () => undefined }, ecs: { c: {} }, world: { ground: () => 0 }, player: { id: 0 } } as unknown as Game;
  const gore = createModelGore(none, undefined, () => true);
  /** What he bears `after` seconds after a cane's cut on the point before a bone. */
  function cut(id: number, of: string, before: number, after: number): GoreBody {
    const { mats, row } = posed('idle', 0);
    const [x, y, z] = joint('idle', 0, of);
    const at = [x + PLACE.x + Math.sin(PLACE.yaw) * before, y + PLACE.y, z + PLACE.z + Math.cos(PLACE.yaw) * before];
    const body = gore.body(id, model);
    const settle = (time: number): void => gore.settle(body, { id, model, skin: 'base', key: ID, mats, scale: 1, rows: row, o: 0, time, dissolve: 0 });
    body.blows.push({ kind: 'cut', points: at, dx: 0, dy: -1, dz: 0, ax: -Math.sin(PLACE.yaw), az: -Math.cos(PLACE.yaw), heavy: false, cuts: true, kill: false, weight: 0.5 });
    settle(1);
    settle(1 + after);
    return body;
  }

  it('opens it, and it closes', () => {
    expect(cut(1, 'sp3', 0.4, CLOSES.seconds * 0.5).wounds[3]).toBeGreaterThan(0);
    expect(cut(2, 'sp3', 0.4, CLOSES.seconds * 1.1).wounds[3]).toBe(0);
  });

  it('opens it where the cloth is, not where his capsules say it is', () => {
    const [{ pos, verts }] = model.lods;
    for (const [k, [of, before]] of ([['sp1', 0.5], ['sp3', 0.4], ['sp5', 0.3], ['foldL3', 0.2]] as const).entries()) {
      const [x, y, z] = cut(10 + k, of, before, 0.1).wounds;
      let near = Infinity;
      for (let v = 0; v < verts; v++) near = Math.min(near, Math.hypot(pos[v * 3] - x, pos[v * 3 + 1] - y, pos[v * 3 + 2] - z));
      expect(near, `${of}: metres from the cut to the cloth`).toBeLessThan(0.03);
    }
  });

  it('strikes the ball of metal he holds, and is marked in the cloth beside it: metal has nothing to close', () => {
    expect(model.parts[gleam.part].capsules.length).toBe(1);
    const body = cut(3, 'sphere', gleam.round, 0.1);
    expect(body.wounds[3]).toBeGreaterThan(0);
    expect(model.parts[gleam.part].bones).not.toContain(body.kick.bone);
  });
});
