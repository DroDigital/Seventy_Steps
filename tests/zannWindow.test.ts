/**
 * The window of Erich Zann, held to the game (2026-12-23, Phase 19b; docs/creature_models/zann_window_thing.md). The roster's tests hold its
 * clips, parts and anchors to its moves; here is what no other body has: an opening with a depth past it (render/models/modelBeyond.ts), out of
 * a blade's reach; sheets of music that go their own way on a clock of their own (modelAdrift.ts); and one body with somebody in it from the
 * second phase alone, who is not there before and has gone at the end. And that its arrival is bidden, and its clips heard.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLIP_SOUNDS } from '../src/data/creatureFoley';
import { motionOf } from '../src/data/motion/bossMotion';
import { DEATHS } from '../src/data/bossDeaths';
import { arrivalOf } from '../src/data/cutscenesMore';
import { getEntity } from '../src/data/registry';
import { ADRIFT, adriftOf, createAdrift } from '../src/render/models/modelAdrift';
import { BEYOND, beyondOf, beyondVerts, pastSill } from '../src/render/models/modelBeyond';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { SOUND_MARK } from '../src/render/models/modelMarks';
import { boneMatrices, createPose, createScratch, sampleClip, sizeOf, type Pose } from '../src/render/models/modelPose';
import { HURT_DATA } from '../src/data/hurt';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const ID = 'zann_window_thing';
const model = read(ID);
const def = getEntity(ID)!;
const bone = (name: string): number => model.bones.findIndex((b) => b.name === name);
const clip = (name: string): ModelClip => model.clips.get(name)!;

/** How large `name`'s bone is drawn at `frame` of `of`. */
function large(of: string, frame: number, name: string): number {
  const pose = createPose(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  sampleClip(clip(of), frame, pose);
  boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(model.bones.length), mats, 0);
  return sizeOf(mats, 0, bone(name));
}

describe('the opening', () => {
  const opening = beyondOf(model)!;

  it('is on a bone of its own in the frame, its outline within it, and every part is told what it is to it', () => {
    expect(model.bones[opening.frame].name).toBe('pane');
    expect(model.bones[model.bones[opening.frame].parent].name).toBe('frame');
    const [x0, y0, x1, y1] = opening.outline;
    expect(x1 - x0).toBeGreaterThan(0.8);
    expect(y1).toBeLessThan(model.height);
    expect(y0).toBeGreaterThan(0);
    const kind = (part: string): number => opening.parts[model.parts.findIndex((p) => p.name === part)];
    expect(kind('dark')).toBe(BEYOND.pane);
    expect(kind('boards')).toBe(BEYOND.boards);
    expect(kind('strings')).toBe(BEYOND.through);
    expect(kind('curtainL')).toBe(BEYOND.lit);
    expect(kind('shutter')).toBe(BEYOND.outside);
    expect(kind('frame')).toBe(0); // (of the room)
    expect(beyondOf(read('zkauba')), 'a body with none').toBeNull();
  });

  it('is told to each vertex by its part', () => {
    const lod = model.lods[0];
    const verts = beyondVerts(opening, lod.part);
    expect(verts.length).toBe(lod.part.length);
    lod.part.forEach((p, i) => { if (verts[i] !== opening.parts[p]) expect(verts[i], `vertex ${i}`).toBe(opening.parts[p]); });
  });

  it('keeps what is past its sill out of a blade’s reach, and nothing that hangs in the room', () => {
    expect(pastSill(opening, BEYOND.through, opening.at - 1)).toBe(true);
    expect(pastSill(opening, BEYOND.through, opening.at + 0.05)).toBe(false);
    expect(pastSill(opening, BEYOND.outside, opening.at - 1)).toBe(false); // (the shutter, on the house wall)
    expect(HURT_DATA[ID], 'baked').toBeDefined();
  });
});

describe('the sheets of his music', () => {
  const { loop, bones: sheets, rates } = adriftOf(model)!;
  const at = (p: Pose, b: number): number[] => [...p.pos.slice(b * 3, b * 3 + 3)];
  const apart = (p: number[], q: number[]): number => Math.hypot(...p.map((v, i) => v - q[i]));

  it('no blow moves them: they go on round it as if it were not', () => {
    const [through, alone] = [createAdrift(model)!, createAdrift(model)!];
    const [out, want] = [createPose(model.bones.length), createPose(model.bones.length)];
    const notes = clip('zann_notes');
    for (let f = 0; f < 240; f++) {
      const frame = f - 60;
      through.lay(out, null, frame >= 0 && frame <= notes.frames ? { clip: notes, frame } : null, 1 / 60);
      alone.lay(want, null, null, 1 / 60);
      for (const b of sheets) expect(apart(at(out, b), at(want, b)), `${model.bones[b].name} at ${f}`).toBeLessThan(1e-4);
    }
    expect(sheets.length).toBe(16);
  });

  it('a gust hurries them, and puts none of them anywhere else', () => {
    const gale = clip('zann_gale');
    expect(rates[gale.name]).toBeGreaterThan(1);
    /** The farthest a sheet that is seen goes in a frame, over 400 frames: one that is gone is laid at its beginning again, unseen. */
    const farthest = (blow: ModelClip | null): number => {
      const adrift = createAdrift(model)!;
      const [a, b] = [createPose(model.bones.length), createPose(model.bones.length)];
      let most = 0;
      for (let f = 0; f < 480; f++) {
        const [now, was] = f % 2 ? [a, b] : [b, a];
        const frame = f - 60;
        adrift.lay(now, null, blow && frame >= 0 && frame <= blow.frames ? { clip: blow, frame } : null, 1 / 60);
        if (f) for (const s of sheets) if (Math.min(now.scl[s * 3], was.scl[s * 3]) > 0.05) most = Math.max(most, apart(at(now, s), at(was, s)));
      }
      return most;
    };
    expect(farthest(gale)).toBeLessThan(farthest(null) * rates[gale.name] * 1.02);
  });

  it('a clip that keys them has them, and the loop takes them up again from its beginning', () => {
    const adrift = createAdrift(model)!;
    const [out, want] = [createPose(model.bones.length), createPose(model.bones.length)];
    const death = clip('death');
    expect(death.tracks.some((t) => sheets.includes(t.bone))).toBe(true);
    adrift.lay(out, null, { clip: death, frame: 30 }, 1 / 60);
    sampleClip(death, 30, want);
    for (const b of sheets) expect(apart(at(out, b), at(want, b))).toBeLessThan(1e-3);
    for (let f = 0; f < 60; f++) adrift.lay(out, null, null, 1 / 60); // (a second on: the hand-over is done)
    sampleClip(loop, 60, want);
    expect(1).toBeGreaterThan(ADRIFT.blend);
    for (const b of sheets) expect(apart(at(out, b), at(want, b))).toBeLessThan(0.05);
  });

  it('go only in the loop, the arrival and the fall', () => {
    const who = [...model.clips.values()].filter((c) => c.tracks.some((t) => sheets.includes(t.bone))).map((c) => c.name).sort();
    expect(who).toEqual(['arrive', 'death', loop.name].sort());
  });
});

describe('Erich Zann', () => {
  it('is nowhere in the first half, comes in the change, and plays from then on', () => {
    for (const name of ['idle', 'walk', 'zann_gale', 'arrive', 'stagger']) expect(large(name, 0, 'chest'), name).toBeLessThan(0.01);
    expect(large('phase', 0, 'chest')).toBeLessThan(0.01);
    for (const name of ['idle@1', 'walk@1', 'zann_gale@1', 'zann_music', 'zann_bow', 'death']) expect(large(name, 0, 'chest'), name).toBeCloseTo(1, 1);
    expect(large('phase', clip('phase').frames, 'chest')).toBeCloseTo(1, 1);
  });

  it('every clip of either half that both have is keyed for each', () => {
    for (const move of ['zann_gale', 'zann_shriek', 'zann_notes']) expect(model.clips.has(`${move}@1`), move).toBe(true);
    for (const move of ['zann_music', 'zann_frenzy', 'zann_bow']) expect(model.clips.has(`${move}@1`), move).toBe(false);
  });
});

describe('what is seen and heard of it', () => {
  it('its scene bids its arrival', () => {
    const scene = arrivalOf(ID, def.name, undefined)!;
    expect(scene.beats.some((c) => c.does === 'arrive')).toBe(true);
    const seconds = scene.shots.reduce((sum, s) => sum + s.dur, 0);
    expect(clip('arrive').frames / 60).toBeLessThan(seconds); // (it is over before the scene is)
  });

  it('every sound marked in a clip, or told as it is set down on its corners, is one it has, and each it has is heard', () => {
    const marked = new Set([...model.clips.values()].flatMap((c) => Object.keys(c.markers).filter((k) => k.startsWith(SOUND_MARK)).map((k) => k.slice(SOUND_MARK.length))));
    const { walks, stands } = motionOf(ID)!.place!; // (2026-12-28: it is walked round, and rocked)
    for (const knock of [walks!.knock, stands!.knock!]) marked.add(knock.slice(SOUND_MARK.length));
    expect([...marked].sort()).toEqual(Object.keys(CLIP_SOUNDS[ID]).sort());
  });
});

describe('the fall', () => {
  it('is over before any of it goes: he is not there, and the leaves are shut on the boards', () => {
    const fall = clip('death');
    const goes = DEATHS[ID].modelFrom! * fall.frames;
    expect(large('death', goes, 'chest')).toBeLessThan(0.01);
    const turned = (name: string, from: number, to: number): number => {
      const [a, b] = [createPose(model.bones.length), createPose(model.bones.length)];
      sampleClip(fall, from, a);
      sampleClip(fall, to, b);
      const i = bone(name) * 4;
      const dot = Math.abs(a.rot[i] * b.rot[i] + a.rot[i + 1] * b.rot[i + 1] + a.rot[i + 2] * b.rot[i + 2] + a.rot[i + 3] * b.rot[i + 3]);
      return (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI;
    };
    for (const leaf of ['caseL', 'caseR']) {
      expect(turned(leaf, goes, fall.frames), `${leaf}, still by then`).toBeLessThan(8);
      expect(turned(leaf, 0, goes), `${leaf}, and it was open`).toBeGreaterThan(90);
    }
  });
});
