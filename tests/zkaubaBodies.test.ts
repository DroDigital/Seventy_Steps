/**
 * Zkauba's two bodies, held to each other and to the game (2026-12-23, Phase 19a; docs/PHASE_CHANGES.md, "A change of body"), as the High
 * Priest's are (tests/highPriestBodies.test.ts). The roster's tests read a creature's first body; his second fights by a script of its own,
 * so its clips, parts and anchors are held to its moves here. And the change: both bodies' clips of it are of one length; the second's
 * carries what is heard; the claw and the key stand on both where one goes and the other comes. Then the clock, which is in neither body
 * till it is wanted, and stands where the wizard was once he is felled; and his arrival, where his other shape is there behind a flash.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OWN_SPECS } from '../src/data/bossMoves';
import { CLIP_SOUNDS } from '../src/data/creatureFoley';
import { arrivalOf } from '../src/data/cutscenesMore';
import { getEntity, variantOf } from '../src/data/registry';
import type { Look } from '../src/render/creatureLook';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { HUSK_CLIP } from '../src/render/models/modelHusk';
import { loadCreatureModels } from '../src/render/models/modelLoad';
import { GORE_MARK, SOUND_MARK } from '../src/render/models/modelMarks';
import { clipFrame } from '../src/render/models/modelPlayer';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip, sizeOf } from '../src/render/models/modelPose';
import { MODELS } from '../src/render/models/modelSwitch';
import { createModelViews, type ModelDraw } from '../src/render/models/modelViews';
import { toCombatant } from '../src/systems/creatures';
import { bossGame } from './bossHelpers';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const man = read('zkauba');
const wizard = read('zkauba_eldritch');
const def = variantOf(getEntity('zkauba')!, 'eldritch')!;
const marks = (c: ModelClip, mark: string): string[] => Object.keys(c.markers).filter((k) => k.startsWith(mark)).map((k) => k.slice(mark.length)).sort();
const [CLAW, KEY] = [34, 84]; // tools/creatures/creatures/zkauba_change.py MITTEN, OTHER: the left claw, and the key, go from the first body to the second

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

describe("the wizard's body, held to its own moves", () => {
  it('every move it makes has a clip of its own, on the game\'s frames, performed by a part and from an anchor it has', () => {
    const moves = toCombatant(def).moves;
    expect(Object.keys(moves)).toEqual(expect.arrayContaining(['zkauba_rays', 'zkauba_rays_2', 'zkauba_fan', 'zkauba_clock', 'zkauba_hands', 'zkauba_sweep', 'zkauba_suns', 'zkauba_unmask']));
    for (const [k, move] of Object.entries(moves)) {
      const lent = wizard.borrows[k];
      expect(wizard.clips.has(k) || (lent !== undefined && wizard.clips.has(lent)), `${k} has no clip and borrows none`).toBe(true);
      if (['stagger', 'guardBreak', 'parried', 'death', 'evade'].includes(k)) continue;
      const spec = OWN_SPECS[k];
      if (spec?.by) expect(wizard.parts.some((p) => p.name === spec.by) || ['L', 'R'].every((side) => wizard.parts.some((p) => p.name === `${spec.by!.replace(/s$/, '')}${side}`)), `${k} is performed by its ${spec.by}`).toBe(true);
      if (spec?.from) expect(wizard.anchors.some((n) => n.name === spec.from), `${k} leaves from its ${spec.from}`).toBe(true);
      const clip = wizard.clips.get(k)!;
      expect(clip.frames, k).toBe(move.frames);
      if (move.volley) expect(clip.markers.loose, k).toEqual([move.volley.frame]);
      if (!move.hit) continue;
      expect(clip.markers.hit0, k).toEqual([move.hit.window[0]]);
      expect(clip.markers.hit1, k).toEqual([move.hit.window[1]]);
      expect(clipFrame(clip, move.hit.window[0], move.frames, move.hit.window)).toBeCloseTo(move.hit.window[0], 6);
    }
  });

  it('it is carried, hurt and felled by clips of its own, on four arms', () => {
    for (const name of ['idle', 'walk', 'run', 'turn', 'stagger', 'death', 'hurt_front', 'hurt_back', 'hurt_left', 'hurt_right']) expect(wizard.clips.has(name), name).toBe(true);
    for (const part of ['head', 'snout', 'key', 'clock', 'clawL', 'clawR', 'clawLowL', 'clawLowR']) expect(wizard.parts.some((p) => p.name === part), part).toBe(true);
    for (const [body, model] of [[getEntity('zkauba')!, man], [def, wizard]] as const) for (const kept of body.model!.keeps!) expect(model.parts.some((p) => p.name === kept), `${body.model!.asset} leaves its ${kept}`).toBe(true);
    expect(getEntity('zkauba')!.model!.husk).toBe(true);
  });
});

describe('the change, on both bodies at once', () => {
  const opening = def.bossScript!.phases[1].opening!;
  const bared = wizard.clips.get(opening.move)!;
  const shed = man.clips.get(HUSK_CLIP)!;

  it('the two clips are of one length, the opening move\'s', () => {
    expect(bared.frames).toBe(opening.frames);
    expect(shed.frames).toBe(opening.frames);
    expect(opening.untouched).toBeLessThan(opening.frames);
    expect(opening.advance!.window[1]).toBeLessThanOrEqual(opening.frames);
  });

  it('the second body\'s clip carries what is heard, in its order; nothing bleeds, and the first body is silent', () => {
    expect(marks(shed, SOUND_MARK)).toEqual([]);
    for (const c of [bared, shed]) expect(marks(c, GORE_MARK)).toEqual([]);
    const at = (name: string): number => bared.markers[`${SOUND_MARK}${name}`][0];
    for (const [a, b] of [['hush', 'wax'], ['wax', 'reach'], ['reach', 'ribs'], ['ribs', 'seams'], ['seams', 'rattle'], ['rattle', 'mask'], ['mask', 'heap'], ['heap', 'key']]) expect(at(a), `${a}, then ${b}`).toBeLessThan(at(b));
  });

  it('every sound the two are given is marked by one of their clips, and none is marked that they are not given', () => {
    const heard = new Set([man, wizard].flatMap((m) => [...m.clips.values()].flatMap((c) => marks(c, SOUND_MARK))));
    expect([...heard].sort()).toEqual(Object.keys(CLIP_SOUNDS.zkauba).sort());
  });

  it('nothing of the second is to be seen before the first hands over to it, and all of it is there at the end, as it is carried', () => {
    for (const bone of wizard.bones) if (bone.name !== 'root') expect(large(wizard, opening.move, 0, bone.name), `${bone.name} at first`).toBeLessThan(0.05);
    for (const bone of wizard.bones) expect(Math.abs(large(wizard, opening.move, bared.frames, bone.name) - large(wizard, 'idle', 0, bone.name)), `${bone.name} at its end`).toBeLessThan(0.05);
  });

  it('the claw and the key stand on the second body where the first had them, on the frame they go over', () => {
    for (const [name, frame] of [['handL', CLAW], ['handR', KEY], ['key', KEY]] as const) {
      const [a, b] = [jointAt(man, shed, frame, name), jointAt(wizard, bared, frame, name)];
      expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), `${name}: ${JSON.stringify([a, b])}`).toBeLessThan(0.04);
    }
  });
});

describe('the coffin-shaped clock', () => {
  it('is in neither body as it is carried, and both go into it and are felled into it', () => {
    for (const m of [man, wizard]) {
      for (const clip of ['idle', 'walk']) expect(large(m, clip, 0, 'clock'), `${m.id} ${clip}`).toBeLessThan(0.05);
      for (const [clip, frame] of [['zkauba_clock', 26], ['death', 80]] as const) expect(large(m, clip, frame, 'clock'), `${m.id} ${clip}`).toBeGreaterThan(0.9);
    }
  });
});

describe('his arrival', () => {
  afterEach(() => {
    MODELS.all = false;
    vi.unstubAllGlobals();
  });

  it('shows his other shape behind a flash, behind where he stands, and then the man again, his shadow under him', async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(DIR, String(url).split('/').pop()!)))));
    MODELS.all = true;
    await loadCreatureModels(['zkauba', 'zkauba_eldritch']);
    const beat = arrivalOf('zkauba', 'Zkauba', undefined)!.beats.find((b) => b.glimpse)!;
    const { as, seconds, back } = beat.glimpse!;
    expect(as).toBe('eldritch');
    const { g, boss } = bossGame('zkauba');
    const at = g.ecs.c.transform.get(boss)!.pos;
    const look: Look = { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 };
    const draw = { id: boss, cid: 'zkauba', def: getEntity('zkauba')!, look, x: at.x, y: at.y, z: at.z, yaw: 0, alpha: 0, flash: 0, weird: 0, sky: 1, realm: [0.5, 0.5, 0.5], wade: 0, out: 0 } as unknown as ModelDraw;
    const views = createModelViews(new THREE.Scene(), g, () => undefined);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(at.x, at.y + 2, at.z + 8);
    let time = 1;
    const seen = (dt: number): { ids: number[]; z: number } => {
      views.stats.playing.clear();
      views.begin((time += dt), camera);
      expect(views.draw(draw)).toBe(true);
      views.end();
      return { ids: [...views.stats.playing.keys()], z: views.size(boss)!.stands!.z - at.z };
    };
    expect(seen(0.02).z).toBeCloseTo(0, 1);
    g.events.emit('BodyGlimpse', { entity: boss, as, seconds, back: back! });
    const other = seen(0.02);
    expect(other.ids).not.toContain(boss);
    expect(other.z).toBeCloseTo(-back!, 1);
    expect(seen(seconds - 0.05).ids).not.toContain(boss);
    const after = seen(0.05);
    expect(after.ids).toContain(boss);
    expect(after.z).toBeCloseTo(0, 1);
  });
});
