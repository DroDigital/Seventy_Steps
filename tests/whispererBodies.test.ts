/**
 * The Whisperer's two bodies, held to each other and to the game (2026-12-20, rework 3; docs/PHASE_CHANGES.md, "A change of body").
 * The roster's tests read a creature's first body; his second fights by a script of its own, so its clips, parts and anchors are held
 * to its moves here as every first body's are (tests/creatureModels.test.ts). And the change: both bodies' clips of it are of one
 * length, the Mi-Go's carries what is heard, and the body left in the chair plays its own to the end and is held there.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OWN_SPECS } from '../src/data/bossMoves';
import { CLIP_SOUNDS } from '../src/data/creatureFoley';
import { motionOf } from '../src/data/motion/bossMotion';
import { getEntity, variantOf } from '../src/data/registry';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelHusks, HUSK_CLIP } from '../src/render/models/modelHusk';
import { GORE_MARK, SOUND_MARK } from '../src/render/models/modelMarks';
import { clipFrame } from '../src/render/models/modelPlayer';
import { createPose, sampleClip } from '../src/render/models/modelPose';
import { toCombatant } from '../src/systems/creatures';

const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const man = read('whisperer');
const thing = read('whisperer_eldritch');
const def = variantOf(getEntity('whisperer')!, 'eldritch')!;

describe("the Whisperer's second body, held to its own moves", () => {
  it('every move it makes has a clip of its own, on the game\'s frames, performed by a part and from an anchor it has', () => {
    const moves = toCombatant(def).moves;
    expect(Object.keys(moves)).toEqual(expect.arrayContaining(['whisperer_buzz', 'whisperer_shear', 'whisperer_seize', 'whisperer_stoop', 'summon', 'whisperer_unfold']));
    for (const [k, move] of Object.entries(moves)) {
      const lent = thing.borrows[k];
      expect(thing.clips.has(k) || (lent !== undefined && thing.clips.has(lent)), `${k} has no clip and borrows none`).toBe(true);
      if (['stagger', 'guardBreak', 'parried', 'death', 'evade'].includes(k)) continue;
      const clip = thing.clips.get(k);
      expect(clip, `${k} has a clip of its own`).toBeDefined();
      expect(clip!.frames, k).toBe(move.frames);
      const spec = OWN_SPECS[k];
      if (spec?.by) expect(thing.parts.some((p) => p.name === spec.by) || ['L', 'R'].every((side) => thing.parts.some((p) => p.name === `${spec.by!.replace(/s$/, '')}${side}`)), `${k} is performed by its ${spec.by}`).toBe(true);
      if (spec?.from) expect(thing.anchors.some((n) => n.name === spec.from), `${k} leaves from its ${spec.from}`).toBe(true);
      if (!move.hit) continue;
      expect(clip!.markers.hit0, k).toEqual([move.hit.window[0]]);
      expect(clip!.markers.hit1, k).toEqual([move.hit.window[1]]);
      expect(clipFrame(clip!, move.hit.window[0], move.frames, move.hit.window)).toBeCloseTo(move.hit.window[0], 6);
    }
  });

  it('it is carried, flown, hurt and felled by clips of its own, and nothing of it is left: what stays in the chair is the first body', () => {
    for (const name of ['idle', 'fly', 'stagger', 'death', 'hurt_front', 'hurt_back', 'hurt_left', 'hurt_right']) expect(thing.clips.has(name), name).toBe(true);
    expect(def.model?.keeps ?? []).toEqual([]);
    expect(getEntity('whisperer')!.model?.husk).toBe(true);
    for (const part of ['body', 'head', 'tail', 'wingL', 'wingR', 'nipperL', 'nipperR', 'limbL', 'limbR', 'hindL', 'hindR']) expect(thing.parts.some((p) => p.name === part), part).toBe(true);
    expect(thing.parts.some((p) => p.name === 'chair'), 'no chair on the Mi-Go').toBe(false);
  });
});

describe("the change, on both bodies at once", () => {
  const opening = def.bossScript!.phases[1].opening!;
  const unfold = thing.clips.get(opening.move)!;
  const torn = man.clips.get(HUSK_CLIP)!;

  it('the two clips are of one length, the opening move\'s', () => {
    expect(unfold.frames).toBe(opening.frames);
    expect(torn.frames).toBe(opening.frames);
    expect(opening.untouched).toBeLessThan(opening.frames);
    expect(opening.advance!.window[1]).toBeLessThanOrEqual(opening.frames);
  });

  it("the Mi-Go's clip carries what is heard, each sound the Whisperer's own; the first body's bleeds and is silent", () => {
    const sounds = Object.keys(unfold.markers).filter((k) => k.startsWith(SOUND_MARK)).map((k) => k.slice(SOUND_MARK.length));
    const chair = motionOf('whisperer')!.place!.stands!.knock!.slice(SOUND_MARK.length); // (2026-12-28: and the first body's chair, set down again on its fore feet)
    expect([...sounds, chair].sort()).toEqual(Object.keys(CLIP_SOUNDS.whisperer).filter((k) => k !== 'flap').sort());
    for (const loop of ['idle', 'fly']) expect(thing.clips.get(loop)!.markers[`${SOUND_MARK}flap`]?.length, `its wings beat in its ${loop}`).toBeGreaterThan(1); // (2026-12-25: and once it is out, each beat of them)
    expect(Object.keys(unfold.markers).filter((k) => k.startsWith(GORE_MARK)).length).toBeGreaterThanOrEqual(8);
    expect(Object.keys(torn.markers).filter((k) => k.startsWith(SOUND_MARK))).toEqual([]);
    expect(Object.keys(torn.markers).filter((k) => k.startsWith(GORE_MARK)).length).toBeGreaterThanOrEqual(4);
    const tear = unfold.markers[`${SOUND_MARK}tear`][0];
    const wings = unfold.markers[`${SOUND_MARK}wings`][0];
    expect(unfold.markers[`${SOUND_MARK}strain`][0]).toBeLessThan(tear);
    expect(tear).toBeLessThan(unfold.markers[`${SOUND_MARK}limbs`][0]);
    expect(unfold.markers[`${SOUND_MARK}limbs`][0]).toBeLessThan(wings);
    expect(wings).toBeLessThan(unfold.markers[`${SOUND_MARK}buzz`][0]);
  });

  it('nothing of the Mi-Go is to be seen when its clip begins: every bone it has is swollen from nought, and whole at its end', () => {
    const pose = createPose(thing.bones.length);
    sampleClip(unfold, 0, pose);
    for (const [i, bone] of thing.bones.entries()) if (bone.name !== 'root') expect(Math.max(pose.scl[i * 3], pose.scl[i * 3 + 1], pose.scl[i * 3 + 2]), `${bone.name} at frame 0`).toBeLessThan(0.05);
    sampleClip(unfold, unfold.frames, pose);
    for (const [i, bone] of thing.bones.entries()) expect(Math.min(pose.scl[i * 3], pose.scl[i * 3 + 1], pose.scl[i * 3 + 2]), `${bone.name} at its end`).toBeCloseTo(1, 2);
  });

  it('the body left in the chair plays its own clip once, bleeds each marked blood once, and is held at its end', () => {
    const husks = createModelHusks();
    const heard: string[] = [];
    let last: Float32Array | undefined;
    for (let f = 0; f <= torn.frames + 60; f++) {
      const h = husks.step(7, man, f, (name) => heard.push(name))!;
      if (f === torn.frames) last = Float32Array.from(h.pose.rot);
      if (f > torn.frames) expect(Array.from(h.pose.rot), `held at frame ${f}`).toEqual(Array.from(last!));
    }
    const marked = Object.entries(torn.markers).flatMap(([name, frames]) => frames.map(() => name));
    expect(heard.sort()).toEqual(marked.sort());
    const again: string[] = [];
    husks.step(7, man, 3, (name) => again.push(name)); // (its fight given up and its change begun again)
    for (let f = 4; f <= torn.frames; f++) husks.step(7, man, f, (name) => again.push(name));
    expect(again.sort(), 'begun again, it bleeds again').toEqual(marked.sort());
    expect(createModelHusks().step(7, thing, 0, () => undefined), 'a body with no `phase` clip leaves nothing').toBeUndefined();
  });
});
