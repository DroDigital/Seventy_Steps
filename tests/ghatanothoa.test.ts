/**
 * Ghatanothoa (2026-12-22, Phase 17b; docs/creature_models/ghatanothoa.md, docs/CREATURE_REVIEWS.md §67): its direct blows warn for as
 * long as a body of twenty metres takes and are chosen no further off than they reach; the lash of its skirt runs once round it; and what
 * it opens in the floor opens inside its own hall. Its model comes up out of the floor of itself and opens its eyes one after another,
 * carries its trunk about its face until half its life is gone and to its whole height after, with its four front tentacles down through
 * the floor, and goes down and rises out of its stoop in the time a body of its weight takes.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bodyOf } from '../src/data/bodies';
import { arrivalOf } from '../src/data/cutscenesMore';
import { DUNGEONS } from '../src/data/dungeons';
import { ENTITIES } from '../src/data/registry';
import { DUNGEON } from '../src/data/tuning';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, MODEL_PLAY, risesOnItsOwn, stoopSeconds, type PlayInput } from '../src/render/models/modelPlayer';
import { loadCreatureModels } from '../src/render/models/modelLoad';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { MODELS } from '../src/render/models/modelSwitch';
import { createModelViews, type ModelDraw } from '../src/render/models/modelViews';
import { hitCentre } from '../src/systems/combat';
import { toCombatant } from '../src/systems/creatures';
import { planSpots } from '../src/systems/strikePlans';
import { layoutDungeon } from '../src/world/dungeonKit';
import { fightSystem } from '../src/systems/bossFight';
import { stooped } from '../src/systems/hurt';
import { startMove } from '../src/systems/actions';
import { bossGame, calm, engage } from './bossHelpers';
import { steps } from './helpers';

const DEF = ENTITIES.find((d) => d.id === 'ghatanothoa')!;
const { moves: MOVES } = toCombatant(DEF);
const { height: H, radius: R } = bodyOf(DEF);
/** Metres from the middle of its hall (the wide room `mu` under R'lyeh) to the face of the nearest wall. */
const HALL = (() => {
  const under = DUNGEONS.find((d) => d.rooms.some((r) => r.boss?.includes(DEF.id)))!;
  const hall = layoutDungeon(under, { x: 0, z: 0 }, 0).rooms.find((r) => r.def.boss?.includes(DEF.id))!;
  return hall.half - DUNGEON.wall;
})();
/** The horrors that come up out of the ground of themselves: Cthulhu, who gropes up through his door, and (2026-12-23) those whose tales or whose rites are of what is under it. */
const RISES_ITSELF = ['ancient_ones', 'azathoth', 'bokrug', 'colossus_pyramids', 'colour_out_of_space', 'cthulhu', 'daemon_pipers', 'ghatanothoa', 'nug', 'the_outsider', 'yeb', 'yig', 'yog_sothoth'];
const DIRECT = ['ghatan_tentacles', 'ghatan_crush'] as const;
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

describe('Ghatanothoa\'s blows', () => {
  it('stands twenty metres high in a hall of twenty-three', () => {
    expect([H, R, HALL]).toEqual([20, 6, 23]);
  });

  it('warns of every direct blow for as long as a body of its size takes (docs/BOSS_WEIGHT.md)', () => {
    const least = Math.floor(0.36 * Math.sqrt(H / 1.8) * 60);
    for (const id of DIRECT) expect(MOVES[id].hit!.window[0], id).toBeGreaterThanOrEqual(least);
    expect(Object.entries(MOVES).filter(([id, m]) => id.startsWith('ghatan_') && m.hit).map(([id]) => id)).toEqual([...DIRECT]);
  });

  it('strikes with them inside its hall, clear of the wall, and all the ground about its body', () => {
    for (const id of DIRECT) {
      const { reach, radius } = MOVES[id].hit!;
      expect(reach + radius, id).toBeLessThan(HALL - 8); // (the ring of stones and the way round it stay open)
      expect(reach - radius, id).toBeLessThan(R + 0.5); // (no safe place between its body and its blow)
    }
  });

  it('runs its lash once round it, from behind and past its right, so that each stands in it for a part of the way', () => {
    const { hit } = MOVES.ghatan_tentacles;
    const at = Array.from({ length: 25 }, (_, i) => hitCentre({ x: 0, y: 0, z: 0 }, 0, hit!, i / 24));
    expect(at[0].z).toBeLessThan(-10);
    expect(at[6].x, 'its right (a body that faces +z has its left at +x)').toBeLessThan(-10);
    expect(at[12].z).toBeGreaterThan(10);
    expect(at[18].x).toBeGreaterThan(10);
    for (let side = 0; side < 16; side++) {
      const a = (side / 16) * Math.PI * 2;
      const p = { x: Math.sin(a) * (R + 2), z: Math.cos(a) * (R + 2) };
      const struck = at.filter((c) => Math.hypot(c.x - p.x, c.z - p.z) < hit!.radius).length;
      expect(struck, `side ${side}`).toBeGreaterThan(0);
      expect(struck, `side ${side}`).toBeLessThan(6);
    }
  });

  it('opens all twelve fires of its lava inside the hall, in two rings', () => {
    const m = MOVES.ghatan_lava.marks!;
    const spots = planSpots(m, { x: 3, z: 14 }, { x: 0, z: 0 }, R, seeded(5), HALL - m.radius - 0.5);
    const far = spots.map(({ at }) => Math.hypot(at.x, at.z));
    expect(spots.length).toBe(12);
    expect(new Set(far.map((d) => d.toFixed(2))).size).toBe(2);
    for (const d of far) expect(d + m.radius).toBeLessThan(HALL - 0.5);
  });

  it('opens its vents about you and not past the wall while you stand within the ring of stones', () => {
    const m = MOVES.ghatan_vents.marks!;
    let over = 0;
    let all = 0;
    for (let s = 1; s <= 300; s++) {
      for (const { at } of planSpots(m, { x: 0, z: 8 }, { x: 0, z: 0 }, R, seeded(s))) {
        all += 1;
        over += Math.hypot(at.x, at.z) > HALL - 0.8 ? 1 : 0;
      }
    }
    expect(over / all).toBeLessThan(0.02);
  });

  it('breaks off the blow it is in as its second phase begins, and stands up out of its stoop to rear; a blow that leaves it above the half does neither', () => {
    const b = bossGame(DEF.id);
    const { g, boss, fight } = b;
    engage(b);
    calm(b);
    const [a, h] = [g.ecs.c.actor.get(boss)!, g.ecs.c.health.get(boss)!];
    const begun = (): void => {
      startMove(a, 'ghatan_crush');
      for (let i = 0; i < 200 && a.frame < MOVES.ghatan_crush.open! + 2; i++) steps(g, 1); // (it lands on the way, and a blow that lands is held a moment)
    };
    h.hp = h.max * 0.6;
    begun();
    expect([a.move, stooped(g, boss)]).toEqual(['ghatan_crush', true]);
    h.hp = h.max * 0.49;
    fightSystem(g);
    expect([fight.phase, a.move, a.frame, stooped(g, boss)]).toEqual([1, null, 0, false]);
    expect(g.ecs.c.brain.get(boss)!.cooldown).toBeGreaterThanOrEqual(DEF.bossScript!.phases[1].settles!);
    begun();
    expect(a.move, 'and what it begins after is struck to its end').toBe('ghatan_crush');
  });
});

const MODEL_FILES = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(MODEL_FILES, `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const MODEL = read('ghatanothoa');
const EYES = ['L', 'R', 'M'] as const;

/** How high each named anchor stands (metres over the floor) at `frame` of `clip`. */
function heights(clip: string, frame: number, names: readonly string[]): number[] {
  const bones = MODEL.bones.length;
  const [pose, mats, at] = [createPose(bones), new Float32Array(bones * 12), { x: 0, y: 0, z: 0 }];
  sampleClip(MODEL.clips.get(clip)!, frame, pose);
  boneMatrices(MODEL, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(bones), mats, 0);
  return names.map((name) => {
    const a = MODEL.anchors.find((n) => n.name === name)!;
    pointOn(mats, 0, a.bone, a.at, at);
    return at.y;
  });
}

/** How far each eye's upper lid is drawn back past where `idle` begins with it (radians about its hinge, below nothing where it is shut further; its left's, its right's, its middle one's) at `frame` of `clip`. */
function lids(clip: string, frame: number): number[] {
  const [now, home] = [createPose(MODEL.bones.length), createPose(MODEL.bones.length)];
  sampleClip(MODEL.clips.get(clip)!, frame, now);
  sampleClip(MODEL.clips.get('idle')!, 0, home);
  return EYES.map((s) => {
    const b = MODEL.bones.findIndex((n) => n.name === `lid${s}`) * 4;
    const [n, h] = [now.rot.subarray(b, b + 4), home.rot.subarray(b, b + 4)];
    const hinge = h[3] * n[0] - h[0] * n[3] - h[1] * n[2] + h[2] * n[1];
    const w = h[0] * n[0] + h[1] * n[1] + h[2] * n[2] + h[3] * n[3];
    return -2 * Math.atan2(hinge * Math.sign(w), Math.abs(w));
  });
}

describe('Ghatanothoa on its model', () => {
  afterEach(() => {
    MODELS.all = false;
    vi.unstubAllGlobals();
  });

  it('is a hill on a skirt of sixteen tentacles, and has nothing that is named for a leg', () => {
    expect(MODEL.parts.filter((p) => /^(root|skirt)[LR]\d$/.test(p.name))).toHaveLength(16);
    expect(MODEL.parts.filter((p) => /leg|shin|foot|paw|stalk/.test(p.name))).toEqual([]);
  });

  it('comes up out of the floor of itself, in the dark of its scene, its eyes shut', () => {
    const scene = arrivalOf('ghatanothoa', DEF.name, undefined)!;
    const clear = scene.beats.find((b) => b.fade === 'clear')!;
    expect(scene.dark, 'it opens on black').toBe(true);
    expect(scene.beats.find((b) => b.does === 'arrive')!.at).toBe(0);
    const [crown] = heights('arrive', Math.round(clear.at * 60) + 1, ['crown']);
    expect(crown, 'all of it is under the floor as the picture clears').toBeLessThan(0);
    expect(heights('arrive', 260, ['crown'])[0], 'and it has risen by the time it sits').toBeGreaterThan(9);
    expect(risesOnItsOwn(MODEL, { clip: 'arrive', frame: 60 })).toBe(true);
    expect(risesOnItsOwn(MODEL, { clip: 'phase', frame: 60 })).toBe(false);
    expect(risesOnItsOwn(MODEL, null)).toBe(false);
    const own = ENTITIES.filter((d) => d.model && read(d.model.asset).clips.has('arrive')).filter((d) => risesOnItsOwn(read(d.model!.asset), { clip: 'arrive', frame: 60 })).map((d) => d.id).sort();
    expect(own, 'the rest are brought up by the picture (render/bossArrival.ts)').toEqual(RISES_ITSELF);
  });

  it('comes up so however late its body is made: what a scene bids it on its first frame waits for it to be drawn', async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(MODEL_FILES, String(url).split('/').pop()!)))));
    MODELS.all = true;
    await loadCreatureModels([DEF.id]);
    const { g, boss } = bossGame(DEF.id);
    const { x, y, z } = g.ecs.c.transform.get(boss)!.pos;
    const draw: ModelDraw = { id: boss, cid: DEF.id, variant: undefined, def: DEF, look: { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 }, x, y, z, yaw: 0, alpha: 0, flash: 0, weird: 0, sky: 1, realm: [0.5, 0.5, 0.5], out: 0, wade: 0 };
    const [views, camera] = [createModelViews(new THREE.Scene(), g, () => undefined), new THREE.PerspectiveCamera()];
    camera.position.set(x, y + 4, z + 30);
    const act = (time: number): { clip: string; frame: number } | null => {
      views.begin(time, camera);
      expect(views.draw(draw)).toBe(true);
      views.end();
      return views.stats.playing.get(boss)!.act;
    };
    views.begin(20, camera);
    g.events.emit('BodyAct', { entity: boss, act: 'arrive' }); // (its scene opens before it has been drawn at all)
    const first = act(20.4)!;
    expect(first.clip).toBe('arrive');
    expect(first.frame, 'and it is as far up as the scene is on').toBeCloseTo(24, 3);
    expect(act(20.4 + MODEL.clips.get('arrive')!.frames / 60), 'once').toBeNull();
  });

  it('draws its lids back one after another as it comes, and again as it stares, before anything is felt of it', () => {
    const opened = (clip: string, from: number, to: number, wide: number): number[] => EYES.map((_, k) => {
      for (let f = from; f <= to; f++) if (lids(clip, f)[k] > wide) return f;
      return Infinity;
    });
    expect(Math.max(...lids('arrive', 60)), 'it comes up blind').toBeLessThan(-0.2);
    const come = opened('arrive', 41, 440, 0);
    expect(Math.max(...come)).toBeLessThan(6.9 * 60); // (the white flash of its look)
    for (const [a, b] of [[0, 1], [1, 2]]) expect(come[b] - come[a], `eye ${b} after eye ${a}`).toBeGreaterThan(12);
    for (const clip of ['ghatan_stare', 'ghatan_stare@1']) {
      const [left, right, middle] = opened(clip, 0, MOVES.ghatan_stare.frames, 0.3);
      expect(Math.max(...lids(clip, 12)), `${clip}: they sink first`).toBeLessThan(-0.2);
      expect(right - left, clip).toBeGreaterThan(5);
      expect(middle - right, clip).toBeGreaterThan(5);
      expect(middle, clip).toBeLessThan(MOVES.ghatan_stare.sanity!.window[0]);
    }
  });

  it('carries its trunk about its face until half its life is gone, and then to its whole height, its four front tentacles down through the floor', () => {
    const fronts = ['rootL1', 'rootR1', 'rootL2', 'rootR2'].map((a) => `${a}_tip`);
    for (const clip of ['idle', 'walk', 'run', 'turn']) {
      expect(heights(clip, 0, ['mouth'])[0], clip).toBeLessThan(6);
      expect(heights(`${clip}@1`, 0, ['mouth'])[0], `${clip}@1`).toBeGreaterThan(12);
      expect(Math.min(...heights(clip, 0, fronts)), clip).toBeGreaterThan(-0.2);
    }
    for (const clip of ['idle@1', 'walk@1', 'run@1', 'turn@1']) { // (as it goes each is drawn up its own hole, over, and in again: most of the time it is down)
      const all = Array.from({ length: 24 }, (_, i) => heights(clip, (i * MODEL.clips.get(clip)!.frames) / 24, fronts));
      fronts.forEach((name, k) => expect(all.filter((h) => h[k] < 0).length, `${clip}: ${name}`).toBeGreaterThan(clip === 'idle@1' ? 23 : 12));
    }
    const change = MODEL.clips.get('phase')!;
    expect(heights('phase', 0, ['mouth'])[0]).toBeLessThan(6);
    expect(heights('phase', change.frames, ['mouth'])[0]).toBeGreaterThan(12);
    expect(Math.max(...heights('phase', change.frames, fronts))).toBeLessThan(-1);
  });

  it('goes down into its stoop and rises out of it more slowly than a lighter body, by its own loop', () => {
    const lighter = read('mother_hydra');
    expect(stoopSeconds(lighter.clips.get('stoop')!)).toEqual([...MODEL_PLAY.stoop]);
    const [down, up] = stoopSeconds(MODEL.clips.get('stoop')!);
    expect(down).toBeCloseTo(0.7);
    expect(up).toBeCloseTo(1);
    const at = (time: number, stoop: boolean): PlayInput => ({ time, dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0.3, stoop });
    const [low, still] = [createModelPlayer(MODEL), createModelPlayer(MODEL)];
    const apart = (a: Float32Array, b: Float32Array): number => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    let [time, most] = [0, 0];
    const run = (frames: number, stoop: boolean): void => {
      for (let f = 0; f < frames; f++) { time += 1 / 60; most = apart(low.update(at(time, stoop)).rot, still.update(at(time, false)).rot); }
    };
    run(45, true);
    expect(most, 'it is down').toBeGreaterThan(0.1);
    run(Math.ceil(MODEL_PLAY.stoop[1] * 60) + 2, false);
    expect(most, 'it is not yet up where another would be').toBeGreaterThan(0.005);
    run(30, false);
    expect(most, 'and then it is').toBeLessThan(1e-4);
  });
});
