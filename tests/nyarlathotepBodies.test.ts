/**
 * Nyarlathotep's two bodies, held to each other and to the game (2026-12-24, Phase 20e; docs/PHASE_CHANGES.md, "A change of body"), as
 * Zkauba's are (tests/zkaubaBodies.test.ts). The roster's tests read a creature's first body; the Crawling Chaos fights by a script of its
 * own, so its clips, parts and anchors are held to its moves here. Then the change, on both bodies at once: the face taken off in the first's
 * hands is in one of the second's when the crown has gone out, where it was. Then what lights the hall: the crown, that only he of the
 * three of him has, and the lamps he puts out. And whatever blow is lent to the last body is struck by a clip it has.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ATTACKS, compileAttack } from '../src/data/attacks';
import { BORROWER, struckAs } from '../src/data/borrowedBlows';
import { OWN_SPECS } from '../src/data/bossMoves';
import { CLIP_SOUNDS } from '../src/data/creatureFoley';
import { st } from '../src/data/entities/kit';
import { getEntity, variantOf } from '../src/data/registry';
import type { AttackId } from '../src/data/schema';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { HUSK_CLIP } from '../src/render/models/modelHusk';
import { GORE_MARK, SOUND_MARK } from '../src/render/models/modelMarks';
import { clipFrame } from '../src/render/models/modelPlayer';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip, sizeOf } from '../src/render/models/modelPose';
import { createPharaohLights, pharaohLit } from '../src/render/pharaohLights';
import { LAMPS_OUT, type LightSpot } from '../src/render/worldLights';
import { toCombatant } from '../src/systems/creatures';
import { bossGame, calm, engage } from './bossHelpers';
import { steps } from './helpers';

const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const pharaoh = read('nyarlathotep');
const chaos = read(BORROWER);
const def = variantOf(getEntity('nyarlathotep')!, 'eldritch')!;
const marks = (c: ModelClip, mark: string): string[] => Object.keys(c.markers).filter((k) => k.startsWith(mark)).map((k) => k.slice(mark.length)).sort();
const DARK = 128; // tools/creatures/creatures/nyarlathotep_beats.py: the crown goes out, and from here on the face is in another hand

/** `model`'s bones at `frame` of `clip`, the body standing at nought. */
function posed(model: CreatureModel, clip: ModelClip, frame: number): Float32Array {
  const pose = createPose(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  sampleClip(clip, frame, pose);
  boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(model.bones.length), mats, 0);
  return mats;
}

/** Where `model`'s bone begins at `frame` of `clip`. */
function jointAt(model: CreatureModel, clip: ModelClip, frame: number, name: string): { x: number; y: number; z: number } {
  const bone = model.bones.findIndex((b) => b.name === name);
  const at = { x: 0, y: 0, z: 0 };
  pointOn(posed(model, clip, frame), 0, bone, model.bones[bone].at, at);
  return at;
}

/** How large `model`'s bone is drawn at `frame` of `clip`. */
const large = (model: CreatureModel, clip: string, frame: number, bone: string): number => sizeOf(posed(model, model.clips.get(clip)!, frame), 0, model.bones.findIndex((b) => b.name === bone));

describe("the Crawling Chaos's body, held to its own moves", () => {
  it('every move it makes has a clip of its own, on the game\'s frames, performed by a part and from an anchor it has', () => {
    const moves = toCombatant(def).moves;
    expect(Object.keys(moves)).toEqual(expect.arrayContaining(['nyar_chaos', 'nyar_grip', 'nyar_howl', 'nyar_maw', 'nyar_maw_burst', 'nyar_stars', 'nyar_fist', 'nyar_unmask']));
    for (const [k, move] of Object.entries(moves)) {
      const lent = chaos.borrows[k];
      expect(chaos.clips.has(k) || (lent !== undefined && chaos.clips.has(lent)), `${k} has no clip and borrows none`).toBe(true);
      if (['stagger', 'guardBreak', 'parried', 'death', 'evade'].includes(k)) continue;
      const spec = OWN_SPECS[k];
      if (spec?.by) expect(chaos.parts.some((p) => p.name === spec.by || p.name === `${spec.by!.replace(/s$/, '')}0`), `${k} is performed by its ${spec.by}`).toBe(true); // ('hands': hand0 to hand9)
      if (spec?.from) expect(chaos.anchors.some((n) => n.name === spec.from), `${k} leaves from its ${spec.from}`).toBe(true);
      const clip = chaos.clips.get(k)!;
      expect(clip.frames, k).toBe(move.frames);
      if (!move.hit) continue;
      expect(clip.markers.hit0, k).toEqual([move.hit.window[0]]);
      expect(clip.markers.hit1, k).toEqual([move.hit.window[1]]);
      expect(clipFrame(clip, move.hit.window[0], move.frames, move.hit.window)).toBeCloseTo(move.hit.window[0], 6);
    }
  });

  it('it is carried, hurt and felled by clips of its own, on ten arms, and there is no head in the hood', () => {
    for (const name of ['idle', 'walk', 'run', 'turn', 'stagger', 'death', 'hurt_front', 'hurt_back', 'hurt_left', 'hurt_right']) expect(chaos.clips.has(name), name).toBe(true);
    for (let k = 0; k < 10; k++) for (const part of [`arm${k}`, `hand${k}`]) expect(chaos.parts.some((p) => p.name === part), part).toBe(true);
    expect(chaos.parts.some((p) => p.name === 'head')).toBe(false);
    expect(getEntity('nyarlathotep')!.model!.husk).toBe(true);
  });

  it('is struck, whatever blow is lent to it, by a clip it has', () => {
    for (const id of Object.keys(ATTACKS) as AttackId[]) {
      const as = struckAs(compileAttack(id, st(500, 50, 20, 3, 1, 5), 1.9));
      expect(chaos.clips.has(as), `${id} is struck as ${as}`).toBe(true);
    }
  });
});

describe('the change, on both bodies at once', () => {
  const opening = def.bossScript!.phases[2].opening!;
  const bared = chaos.clips.get(opening.move)!;
  const shed = pharaoh.clips.get(HUSK_CLIP)!;

  it('the two clips are of one length, the opening move\'s', () => {
    expect(bared.frames).toBe(opening.frames);
    expect(shed.frames).toBe(opening.frames);
    expect(opening.untouched).toBeLessThan(opening.frames);
  });

  it('nothing bleeds; and every sound the two are given is marked by one of their clips, and none that they are not given', () => {
    for (const m of [pharaoh, chaos]) for (const c of m.clips.values()) if (c === shed || c === bared || c.name.startsWith('phase')) expect(marks(c, GORE_MARK), c.name).toEqual([]);
    const heard = new Set([pharaoh, chaos].flatMap((m) => [...m.clips.values()].flatMap((c) => marks(c, SOUND_MARK))));
    expect([...heard].sort()).toEqual(Object.keys(CLIP_SOUNDS.nyarlathotep).sort());
  });

  it('nothing of the second is to be seen at first, and all of it is there at the end, as it is carried', () => {
    for (const bone of chaos.bones) if (bone.name !== 'root') expect(large(chaos, opening.move, 0, bone.name), `${bone.name} at first`).toBeLessThan(0.05);
    for (const bone of chaos.bones) expect(Math.abs(large(chaos, opening.move, bared.frames, bone.name) - large(chaos, 'idle', 0, bone.name)), `${bone.name} at its end`).toBeLessThan(0.05);
  });

  it('the face is in the second body\'s hand where the first held it, on the frame it goes over', () => {
    const [a, b] = [jointAt(pharaoh, shed, DARK - 1, 'pshent'), jointAt(chaos, bared, DARK, 'pshent')]; // (the crown on its brow: the two bodies' `mask` begin in different places of it)
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), JSON.stringify([a, b])).toBeLessThan(0.06);
    const seat = (frame: number): number => { const [m, c] = [jointAt(pharaoh, shed, frame, 'mask'), jointAt(pharaoh, shed, frame, 'pshent')]; return Math.hypot(m.x - c.x, m.y - c.y, m.z - c.z); };
    for (const f of [60, 100, 120, DARK - 1]) expect(Math.abs(seat(f) - seat(0)), `the crown sits on the brow at ${f}`).toBeLessThan(0.01);
    expect(large(pharaoh, HUSK_CLIP, DARK, 'mask')).toBeLessThan(0.05);
    expect(large(chaos, opening.move, DARK - 1, 'mask')).toBeLessThan(0.05);
    expect(large(chaos, opening.move, DARK + 1, 'mask')).toBeGreaterThan(0.9);
  });
});

describe('what is lit in his hall', () => {
  it('the lamps go out as he raises his hand and are lit again; the crown goes out for good as he takes off his face', () => {
    expect(pharaohLit(0, 5000)).toEqual({ crown: 1, lamps: 1 });
    expect(pharaohLit(1, 0)).toEqual({ crown: 1, lamps: 1 });
    expect(pharaohLit(1, 120)).toEqual({ crown: 1, lamps: 0 });
    expect(pharaohLit(1, pharaoh.clips.get('phase@1')!.frames + 60)).toEqual({ crown: 1, lamps: 1 });
    expect(pharaohLit(2, 0).crown).toBe(1);
    expect(pharaohLit(2, DARK)).toEqual({ crown: 0, lamps: 1 });
  });

  it('of the three of him only he throws a light, and it is taken away with him', () => {
    const b = bossGame('nyarlathotep');
    engage(b);
    calm(b);
    const [added, removed]: LightSpot[][] = [[], []];
    const lights = createPharaohLights(b.g, { add: (_key: number, spots: LightSpot[]) => void added.push(...spots), remove: () => void removed.push(added[0]) } as unknown as Parameters<typeof createPharaohLights>[1]);
    steps(b.g, 5);
    lights.update(0);
    lights.update(0.5);
    expect(added).toHaveLength(1);
    const at = b.g.ecs.c.transform.get(b.boss)!.pos;
    expect(Math.hypot(added[0].x - at.x, added[0].z - at.z)).toBeLessThan(0.1);
    expect(LAMPS_OUT.left).toBe(1);
    b.g.ecs.c.dead.set(b.boss, true);
    lights.update(0);
    expect(removed).toHaveLength(1);
  });

  it('his doubles are gone when he takes off his face', () => {
    const b = bossGame('nyarlathotep');
    engage(b);
    const doubles = (): number => b.fight.minions.filter((m) => b.g.ecs.c.phantom.get(m)?.decoy).length;
    steps(b.g, 2);
    expect(doubles()).toBeGreaterThan(0);
    const health = b.g.ecs.c.health.get(b.boss)!;
    for (const share of [0.55, 0.25]) {
      health.hp = health.max * share;
      steps(b.g, 400);
      if (share > 0.3) b.fight.decoyIn = 1;
      steps(b.g, 2);
      if (share > 0.3) expect(doubles(), 'at six tenths he has them still').toBeGreaterThan(0);
    }
    expect(b.fight.phase).toBe(2);
    expect(doubles()).toBe(0);
  });
});
