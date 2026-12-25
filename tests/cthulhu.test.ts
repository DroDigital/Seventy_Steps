/**
 * Cthulhu (2026-12-23, Phase 17c; docs/creature_models/cthulhu.md, docs/CREATURE_REVIEWS.md §68): his direct blows warn for as long as a body of
 * forty metres takes, are brought to the limb that strikes and leave ground outside them in his court; the two star-spawn come out from under him
 * once he has risen off them; and the Alert's ram is a bursting of its own. His model gropes up out of the court, a claw first; opens the
 * wings that hung folded once a third of his life is gone, and lets the two out where there is room for them; stands in the water to his
 * trunk for the last third, and is laid low enough to strike by every blow he brings down.
 */
import { deathMoveAt, deathOf, moveOfDeath } from '../src/data/bossDeaths';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { attackRange } from '../src/data/attacks';
import { bodyOf } from '../src/data/bodies';
import { ENTITIES } from '../src/data/registry';
import { CTHULHU } from '../src/data/tuning';
import { arrivalOf } from '../src/data/cutscenesMore';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, risesOnItsOwn, type PlayInput } from '../src/render/models/modelPlayer';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { toCombatant } from '../src/systems/creatures';
import { bossGame, calm, engage } from './bossHelpers';
import { steps } from './helpers';

const DEF = ENTITIES.find((d) => d.id === 'cthulhu')!;
const { moves: MOVES } = toCombatant(DEF);
const { height: H, radius: R } = bodyOf(DEF);
const RING = 48; // his court's (docs/CREATURE_REVIEWS.md §68)
const OPENS = ['cthulhu_feelers', 'cthulhu_claw', 'cthulhu_seize', 'cthulhu_fall', 'cthulhu_wings'] as const;
const EDGES = { cthulhu_feelers: 23.86, cthulhu_claw: 23.63, cthulhu_claw_2: 23.63, cthulhu_seize: 21.11, cthulhu_fall: 26.61, cthulhu_wings: 36.25 };

describe('Cthulhu\'s blows', () => {
  it('stands forty metres high', () => {
    expect([H, R]).toEqual([40, 12]);
  });

  it('warns of every direct blow for as long as a body of his size takes (docs/BOSS_WEIGHT.md)', () => {
    const least = Math.floor(0.36 * Math.sqrt(H / 1.8) * 60);
    for (const id of OPENS) expect(MOVES[id].hit!.window[0], id).toBeGreaterThanOrEqual(least);
  });

  it('brings each to the limb that strikes it, and leaves ground outside every one of them', () => {
    for (const [id, edge] of Object.entries(EDGES)) {
      const { reach, radius } = MOVES[id].hit!;
      expect(reach + radius, id).toBeCloseTo(edge, 1);
      expect(reach + radius, id).toBeLessThan(RING - 10);
    }
  });

  it('chooses none of them from further off than it reaches', () => {
    for (const id of OPENS) {
      const { reach, radius } = MOVES[id].hit!;
      expect(attackRange(id, H)[1], id).toBeLessThanOrEqual(reach + radius + 0.4);
    }
  });

  it('rakes with the second claw slowly enough to be a claw\'s: no point of it past 47 m/s', () => {
    const { reach, arc, window } = MOVES.cthulhu_claw_2.hit!;
    const metres = reach * Math.abs(arc[1] - arc[0]) * (Math.PI / 180);
    expect(metres / ((window[1] - window[0]) / 60)).toBeLessThan(47.5);
  });
});

describe('Cthulhu\'s two changes', () => {
  it('brings two star-spawn from under him once he has risen off them, and not before', () => {
    const b = bossGame(DEF.id);
    const { g, boss, fight } = b;
    engage(b);
    calm(b);
    const calls = DEF.bossScript!.phases[1].calls!;
    expect(calls).toBeGreaterThan(60);
    g.ecs.c.health.get(boss)!.hp = g.ecs.c.health.get(boss)!.max * 0.6;
    steps(g, 1);
    expect([fight.phase, fight.minions.length]).toEqual([1, 0]);
    const begun = fight.frames;
    while (fight.minions.length === 0 && fight.frames - begun < calls + 10) steps(g, 1);
    expect(fight.frames - begun).toBeGreaterThanOrEqual(calls - 1);
    expect(fight.minions.map((m) => g.ecs.c.model.get(m))).toEqual(['creature:star_spawn', 'creature:star_spawn']);
    steps(g, 5);
    expect(fight.minions).toHaveLength(2);
  });

  it('bursts when the Alert runs him down, for as long as he takes to draw together again', () => {
    const b = bossGame(DEF.id);
    engage(b);
    steps(b.g, 1);
    expect(b.g.ecs.c.actor.get(b.boss)!.moves.burst.frames).toBe(CTHULHU.burst);
  });
});

const MODEL_FILES = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(MODEL_FILES, `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const MODEL = read('cthulhu');

/** Where each named anchor is (metres; y over the stones, z before him) at `frame` of `clip`. */
function places(clip: string, frame: number, names: readonly string[]): { x: number; y: number; z: number }[] {
  const bones = MODEL.bones.length;
  const [pose, mats] = [createPose(bones), new Float32Array(bones * 12)];
  sampleClip(MODEL.clips.get(clip)!, frame, pose);
  boneMatrices(MODEL, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(bones), mats, 0);
  return names.map((name) => {
    const at = { x: 0, y: 0, z: 0 };
    const a = MODEL.anchors.find((n) => n.name === name)!;
    pointOn(mats, 0, a.bone, a.at, at);
    return at;
  });
}
const high = (clip: string, frame: number, name: string): number => places(clip, frame, [name])[0].y;
/** How far apart his two wings' ends are, the widest of their four fingers. */
const span = (clip: string, frame: number): number => Math.max(...[1, 2, 3, 4].map((i) => {
  const [l, r] = places(clip, frame, [`web${i}L`, `web${i}R`]);
  return Math.abs(l.x - r.x);
}));

describe('Cthulhu on his model', () => {
  it('has six eyes, twelve feelers, the parts a colossus stands on, and rags of weed', () => {
    expect(MODEL.anchors.filter((a) => /^eye/.test(a.name))).toHaveLength(6);
    expect(MODEL.anchors.filter((a) => /^feeler.*_tip$/.test(a.name))).toHaveLength(12);
    for (const part of ['stalk', 'shinL', 'shinR', 'footL', 'footR', 'pawL', 'pawR', 'weedL', 'weedR']) expect(MODEL.parts.map((p) => p.name)).toContain(part);
  });

  it('comes up out of the court of himself: a claw over the edge, then the other, the feelers, and his head after them; and stands to his height as he is named', () => {
    const scene = arrivalOf('cthulhu', DEF.name, undefined)!;
    expect(scene.beats.find((b) => b.does === 'arrive')!.at).toBe(0);
    expect(risesOnItsOwn(MODEL, { clip: 'arrive', frame: 30 })).toBe(true);
    const all = MODEL.anchors.map((a) => a.name);
    expect(Math.max(...places('arrive', 24, all).map((p) => p.y)), 'none of him is seen as it opens').toBeLessThan(0);
    const out = (names: readonly string[]): number => {
      for (let f = 24; f <= 480; f += 2) if (Math.max(...places('arrive', f, names).map((p) => p.y)) > 0.5) return f;
      return Infinity;
    };
    const claws = (s: string): string[] => [0, 1, 2, 3, 4].map((i) => `claw${i}${s}`);
    const order = [out(claws('L')), out(claws('R')), out(all.filter((n) => /^feeler.*_tip$/.test(n))), out(['brow'])];
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(new Set(order).size).toBe(4);
    const named = Math.round(scene.beats.find((b) => b.title)!.at * 60);
    expect(high('arrive', named + 90, 'crown')).toBeGreaterThan(high('arrive', named, 'crown') + 3);
  });

  /** How high his crown stands on each of `frames` drawn frames, his arrival bid on the first of them; `input` says what else he does then. */
  const risen = (frames: number, input: (f: number) => Partial<PlayInput> = () => ({})): number[] => {
    const player = createModelPlayer(MODEL);
    const crown = MODEL.anchors.find((a) => a.name === 'crown')!;
    const [mats, at] = [new Float32Array(MODEL.bones.length * 12), { x: 0, y: 0, z: 0 }];
    player.act('arrive', 1 / 60);
    return Array.from({ length: frames }, (_, f) => {
      const pose = player.update({ time: (f + 1) / 60, dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0.3, ...input(f) });
      boneMatrices(MODEL, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(MODEL.bones.length), mats, 0);
      pointOn(mats, 0, crown.bone, crown.at, at);
      return at.y;
    });
  };
  const steepest = (ys: readonly number[], way: 1 | -1): number => Math.max(...ys.slice(1).map((y, i) => way * (y - ys[i])));

  it('is drawn coming up once, and stays up: he neither sinks nor starts as his arrival gives way to his idling', () => {
    const ys = risen(560);
    expect(ys[0], 'he begins under the stones').toBeLessThan(0);
    expect(steepest(ys.slice(400), -1), 'metres down in a frame, from when he stands').toBeLessThan(0.15);
    expect(steepest(ys, 1), 'metres up in a frame').toBeLessThan(1);
    expect(ys[559]).toBeGreaterThan(24);
  });

  it('strikes from where he has got to if his scene is cut short, and is up in half a second', () => {
    const ys = risen(300, (f) => (f < 200 ? {} : { kind: 'attack', move: 'cthulhu_feelers', frame: f - 200, frames: MOVES.cthulhu_feelers.frames, window: MOVES.cthulhu_feelers.hit!.window }));
    expect(ys[199]).toBeLessThan(18);
    expect(Math.max(...ys), 'never thrown up into the air').toBeLessThan(36);
    expect(ys[232]).toBeGreaterThan(22);
  });

  it('carries his wings folded until a third of his life is gone, and open after', () => {
    for (const clip of ['idle', 'walk', 'run', 'turn']) expect(span(`${clip}@1`, 0), clip).toBeGreaterThan(span(clip, 0) + 6);
    const change = MODEL.clips.get('phase')!;
    expect(span('phase', change.frames)).toBeGreaterThan(span('phase', 0) + 6);
  });

  it('has let the two out from between his feet: when they come there is room there for a star-spawn', () => {
    const [calls, spawn] = [DEF.bossScript!.phases[1].calls!, bodyOf(ENTITIES.find((d) => d.id === 'star_spawn')!)];
    const [l, r, belly] = places('phase', calls, ['ballL', 'ballR', 'belly']);
    expect(l.x - r.x).toBeGreaterThan(4 * spawn.radius);
    expect(belly.y).toBeGreaterThan(spawn.height);
  });

  it('goes down through the court for the last third, to his trunk, and is carried so', () => {
    const change = MODEL.clips.get('phase@2')!;
    expect(high('phase@2', 0, 'ballL')).toBeGreaterThan(-0.2);
    expect(high('phase@2', change.frames, 'ballL')).toBeLessThan(-6);
    for (const clip of ['idle@2', 'walk@2', 'run@2', 'turn@2', 'burst', 'death']) {
      expect(high(clip, 0, 'ballL'), clip).toBeLessThan(-6);
      expect(high(clip, 0, 'breast'), clip).toBeGreaterThan(2); // (his breast clear of the stones; he bears on his claws as he goes)
    }
  });

  it('is drawn under slowly, most of the way by his own clip', () => {
    const [death, end] = [deathOf('cthulhu')!, MODEL.clips.get('death')!.frames];
    const crown = (f: number): number => high('death', f, 'mantle') + H * deathMoveAt(moveOfDeath(death, true), f / end, 0).lift;
    expect(crown(end / 2), 'half through it he is still to be seen').toBeGreaterThan(5);
    expect(crown(end), 'at the end of it he is not').toBeLessThan(-4);
    expect(moveOfDeath(death, false)).toBe(death.move);
    const dagon = deathOf('father_dagon')!;
    expect(moveOfDeath(dagon, true), 'every other goes as it did').toBe(dagon.move);
  });

  it('comes down with every blow he brings down, and in his stoop his mouth is where a blade reaches', () => {
    for (const k of ['', '@1', '@2']) expect(high(`stoop${k}`, 60, 'mouth'), k).toBeLessThan(2.5);
    for (const id of OPENS) {
      for (const k of ['', '@1', '@2']) {
        const clip = MODEL.clips.get(id + k);
        if (!clip) continue;
        const over = MOVES[id].open ?? MOVES[id].hit!.window[1];
        const down = Array.from({ length: clip.frames + 1 - over }, (_, i) => high(id + k, over + i, 'mouth') < 9);
        expect(down.indexOf(true), `${id + k}: how long till he is down`).toBeLessThanOrEqual(24); // (he comes down at his weight's pace, docs/BOSS_WEIGHT.md)
        expect(down.lastIndexOf(true) - down.indexOf(true), `${id + k}: and for how long`).toBeGreaterThanOrEqual(Math.min(24, clip.frames - over - down.indexOf(true))); // (the first claw runs on into the second)
      }
    }
  });

  it('is burst by the bows for as long as the game holds him so, and is whole again at the end of it', () => {
    const clip = MODEL.clips.get('burst')!;
    expect(clip.frames).toBe(CTHULHU.burst);
    const crown = (f: number): number => high('burst', f, 'mantle');
    const least = Math.min(...Array.from({ length: 30 }, (_, i) => crown(i * 5)));
    expect(crown(0) - least, 'he is flung down').toBeGreaterThan(2);
  });
});
