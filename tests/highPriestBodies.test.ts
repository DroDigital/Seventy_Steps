/**
 * The High Priest's two bodies, held to each other and to the game (2026-12-22, Phase 16c; docs/PHASE_CHANGES.md, "A change of body"),
 * as the Whisperer's are (tests/whispererBodies.test.ts). The roster's tests read a creature's first body; its second fights by a script
 * of its own, so its clips, parts and anchors are held to its moves here. And the change: both bodies' clips of it are of one length;
 * the second's carries what is heard; what the first hands over (its mask, its flute) stands on both where one goes and the other
 * comes. Then the lamp, which only its last phase has. (Where it leaves what it sheds: tests/highPriestPhase.test.ts.)
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { OWN_SPECS } from '../src/data/bossMoves';
import { CLIP_SOUNDS } from '../src/data/creatureFoley';
import { FAR_READ } from '../src/data/creatureFx';
import { clipBase, clipStage, staged } from '../src/data/modelStages';
import { getEntity, variantOf } from '../src/data/registry';
import { createModelBatch } from '../src/render/models/modelBatch';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { createModelHusks, HUSK_CLIP } from '../src/render/models/modelHusk';
import { GORE_MARK, SOUND_MARK } from '../src/render/models/modelMarks';
import { clipFrame, createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip, sizeOf } from '../src/render/models/modelPose';
import { toCombatant } from '../src/systems/creatures';

const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const robed = read('high_priest');
const slid = read('high_priest_eldritch');
const def = variantOf(getEntity('high_priest')!, 'eldritch')!;
const phases = def.bossScript!.phases;
const marks = (c: ModelClip, mark: string): string[] => Object.keys(c.markers).filter((k) => k.startsWith(mark)).map((k) => k.slice(mark.length)).sort();
const LAMP = 2; // the phase the lamp is out in
const SWAP = 78; // tools/creatures/creatures/high_priest_change.py: the mask and the flute go from the first body to the second

/** `model`'s bones at `frame` of `clip`, the body standing at nought. */
function posed(model: CreatureModel, clip: ModelClip, frame: number): Float32Array {
  const pose = createPose(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  sampleClip(clip, frame, pose);
  boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(model.bones.length), mats, 0);
  return mats;
}

/** Where `model`'s anchor is at `frame` of `clip`. */
function anchorAt(model: CreatureModel, clip: ModelClip, frame: number, name: string): { x: number; y: number; z: number } {
  const mats = posed(model, clip, frame);
  const a = model.anchors.find((n) => n.name === name)!;
  const at = { x: 0, y: 0, z: 0 };
  pointOn(mats, 0, a.bone, a.at, at);
  return at;
}

describe("the High Priest's second body, held to its own moves", () => {
  it('every move it makes has a clip of its own, on the game\'s frames, performed by a part and from an anchor it has', () => {
    const moves = toCombatant(def).moves;
    expect(Object.keys(moves)).toEqual(expect.arrayContaining(['priest_mask', 'priest_fan', 'priest_veil', 'priest_silk', 'summon', 'priest_incense', 'priest_lamp', 'priest_lamp_2', 'priest_sweep', 'priest_void', 'priest_void_burst', 'priest_slip']));
    for (const [k, move] of Object.entries(moves)) {
      const lent = slid.borrows[k];
      expect(slid.clips.has(k) || (lent !== undefined && slid.clips.has(lent)), `${k} has no clip and borrows none`).toBe(true);
      if (['stagger', 'guardBreak', 'parried', 'death', 'evade'].includes(k)) continue;
      const spec = OWN_SPECS[k];
      if (spec?.by) expect(slid.parts.some((p) => p.name === spec.by) || ['L', 'R'].every((side) => slid.parts.some((p) => p.name === `${spec.by!.replace(/s$/, '')}${side}`)), `${k} is performed by its ${spec.by}`).toBe(true);
      if (spec?.from) expect(slid.anchors.some((n) => n.name === spec.from), `${k} leaves from its ${spec.from}`).toBe(true);
      const own = [...slid.clips].filter(([name]) => clipBase(name) === k);
      expect(own.length, `${k} has a clip of its own`).toBeGreaterThan(0);
      for (const [name, clip] of own) { // (and the same blow with the lamp in its paw, `@2`)
        expect(clip.frames, name).toBe(move.frames);
        if (move.volley) expect(clip.markers.loose, name).toEqual([move.volley.frame]);
        if (!move.hit) continue;
        expect(clip.markers.hit0, name).toEqual([move.hit.window[0]]);
        expect(clip.markers.hit1, name).toEqual([move.hit.window[1]]);
        expect(clipFrame(clip, move.hit.window[0], move.frames, move.hit.window)).toBeCloseTo(move.hit.window[0], 6);
      }
    }
  });

  it('it is carried, hurt and felled by clips of its own, with the flute and, in its last phase, with the lamp', () => {
    for (const name of ['idle', 'walk', 'run', 'turn', 'stagger', 'death', 'hurt_front', 'hurt_back', 'hurt_left', 'hurt_right']) expect(slid.clips.has(name), name).toBe(true);
    for (const name of ['idle', 'walk', 'run', 'death']) expect(staged((n) => slid.clips.get(n), name, LAMP), `${name} with the lamp`).not.toBe(slid.clips.get(name));
    for (const part of ['body', 'head', 'mask', 'robe', 'flute', 'lamp', 'pawL', 'pawR', 'armL', 'armR']) expect(slid.parts.some((p) => p.name === part), part).toBe(true);
    for (const [body, model] of [[getEntity('high_priest')!, robed], [def, slid]] as const) for (const kept of body.model!.keeps!) expect(model.parts.some((p) => p.name === kept), `${body.model!.asset} leaves its ${kept}`).toBe(true);
    expect(getEntity('high_priest')!.model!.husk).toBe(true);
    expect(robed.parts.some((p) => p.name === 'lamp'), 'no lamp on the robed body').toBe(false);
  });
});

describe('the change, on both bodies at once', () => {
  const opening = phases[1].opening!;
  const slip = slid.clips.get(opening.move)!;
  const shed = robed.clips.get(HUSK_CLIP)!;

  it('the two clips are of one length, the opening move\'s', () => {
    expect(slip.frames).toBe(opening.frames);
    expect(shed.frames).toBe(opening.frames);
    expect(opening.untouched).toBeLessThan(opening.frames);
    expect(opening.advance!.window[1]).toBeLessThanOrEqual(opening.frames);
  });

  it('the second body\'s clips carry what is heard, the change and the lamp between them, each sound the priest\'s own; nothing bleeds, and the first body is silent', () => {
    const lamp = slid.clips.get('phase@2')!;
    expect([...marks(slip, SOUND_MARK), ...marks(lamp, SOUND_MARK)].sort()).toEqual(Object.keys(CLIP_SOUNDS.high_priest).sort());
    expect(marks(lamp, SOUND_MARK)).toEqual(['grope', 'lamp']);
    expect(marks(shed, SOUND_MARK)).toEqual([]);
    for (const c of [slip, shed, lamp]) expect(marks(c, GORE_MARK)).toEqual([]);
    const at = (name: string): number => slip.markers[`${SOUND_MARK}${name}`][0];
    for (const [a, b] of [['strain', 'bare'], ['bare', 'slide'], ['slide', 'heave'], ['heave', 'paws']]) expect(at(a), `${a}, then ${b}`).toBeLessThan(at(b));
  });

  it('nothing of the second is to be seen before the first hands over to it, and all of it is there at the end, as it is carried', () => {
    const [pose, idle] = [createPose(slid.bones.length), createPose(slid.bones.length)];
    const size = (p: typeof pose, i: number): number => Math.max(p.scl[i * 3], p.scl[i * 3 + 1], p.scl[i * 3 + 2]);
    for (const frame of [0, SWAP - 1]) {
      sampleClip(slip, frame, pose);
      for (const [i, bone] of slid.bones.entries()) if (bone.name !== 'root') expect(size(pose, i), `${bone.name} at frame ${frame}`).toBeLessThan(0.05);
    }
    sampleClip(slip, slip.frames, pose);
    sampleClip(slid.clips.get('idle')!, 0, idle);
    for (const [i, bone] of slid.bones.entries()) expect(Math.abs(size(pose, i) - size(idle, i)), `${bone.name} at its end`).toBeLessThan(0.05); // (a breath's swell: the clips are blended)
  });

  it('the first body is empty silk, so its insides are drawn; the second has flesh behind its cloth', () => {
    const scene = new THREE.Scene();
    for (const [model, both] of [[robed, true], [slid, false]] as const) {
      createModelBatch(scene, model, 'base', 1, 'nearest');
      const m = (scene.getObjectByName(`creature:${model.id}:base`) as THREE.Mesh).material as THREE.ShaderMaterial;
      expect(m.side === THREE.DoubleSide, model.id).toBe(both);
      expect('SKIN_LINED' in m.defines, model.id).toBe(both);
    }
  });

  it('the mask and the flute stand on the second body where the first had them, on the frame they go over', () => {
    for (const name of ['mask', 'flute']) {
      const [a, b] = [anchorAt(robed, shed, SWAP, name), anchorAt(slid, slip, SWAP, name)];
      expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), `${name}: ${JSON.stringify([a, b])}`).toBeLessThan(0.04);
    }
  });

  it('what it sheds plays the first body\'s clip once and is held at its end', () => {
    const husks = createModelHusks();
    let last: Float32Array | undefined;
    for (let f = 0; f <= shed.frames + 60; f++) {
      const h = husks.step(7, robed, f, () => undefined)!;
      if (f === shed.frames) last = Float32Array.from(h.pose.rot);
      if (f > shed.frames) expect(Array.from(h.pose.rot), `held at frame ${f}`).toEqual(Array.from(last!));
    }
  });
});

describe('the lamp, "the one light in the dark"', () => {
  it('is brought out by the act of the last phase, and every clip with it is that phase\'s', () => {
    expect(slid.clips.has('phase')).toBe(false); // (the first change is the opening move's)
    expect(staged((n) => slid.clips.get(n), 'phase', LAMP)).toBe(slid.clips.get('phase@2'));
    for (const name of slid.clips.keys()) expect([0, LAMP], name).toContain(clipStage(name));
    expect(phases[LAMP].attacks.map((a) => a.id)).toEqual(expect.arrayContaining(['priest_lamp', 'priest_sweep']));
    for (const p of phases.slice(0, LAMP)) expect(p.attacks.some((a) => /lamp|sweep/.test(a.id))).toBe(false);
    expect(phases[LAMP].settles, 'no blow begins before it is lit').toBeGreaterThan(slid.clips.get('phase@2')!.markers[`${SOUND_MARK}lamp`][0]);
  });

  it('burns once it is lit and not before: its flame, and the light the game draws about it, stand at nothing until then', () => {
    const { prefix } = FAR_READ.high_priest_eldritch.halos!;
    const flames = slid.anchors.filter((n) => n.name.startsWith(prefix));
    expect(flames.map((n) => n.name)).toEqual([prefix]);
    const tall = (name: string, frame: number): number => sizeOf(posed(slid, slid.clips.get(name)!, frame), 0, flames[0].bone);
    const out = slid.clips.get('phase@2')!;
    for (let f = 0; f <= slid.clips.get('idle')!.frames; f += 10) expect(tall('idle', f), `idle, frame ${f}`).toBeLessThan(0.05);
    for (const f of [0, out.markers[`${SOUND_MARK}grope`][0]]) expect(tall('phase@2', f), `phase@2, frame ${f}`).toBeLessThan(0.05);
    expect(tall('phase@2', out.frames)).toBeGreaterThan(0.6);
    for (let f = 0; f <= slid.clips.get('idle@2')!.frames; f += 10) expect(tall('idle@2', f), `idle@2, frame ${f}`).toBeGreaterThan(0.6);
  });

  it('is brought out once its silk has slipped, where a fight taken up again enters both phases at once', () => {
    const opening = phases[1].opening!;
    const player = createModelPlayer(slid);
    player.act('phase', opening.frames / 60, LAMP); // (render/models/modelViews.ts `actsAt`: as the opening move ends)
    const heard: string[] = [];
    const lamp = slid.anchors.find((n) => n.name === 'lamp')!.bone;
    let lit = -1;
    for (let f = 1; f <= opening.frames + 140; f++) {
      const slipping = f < opening.frames;
      const input: PlayInput = { time: f / 60, dt: 1 / 60, kind: slipping ? 'attack' : 'carried', move: slipping ? opening.move : null, frame: slipping ? f : 0, frames: slipping ? opening.frames : 1, travelled: 0, turned: 0, seed: 0.3, stage: LAMP };
      const pose = player.update(input, (name) => heard.push(name));
      if (slipping) expect(player.state.act, `frame ${f}`).toBeNull();
      if (lit < 0 && pose.scl[lamp * 3] > 0.9) lit = f;
    }
    expect(lit).toBeGreaterThan(opening.frames);
    expect(heard.filter((n) => n.startsWith(SOUND_MARK)).map((n) => n.slice(SOUND_MARK.length))).toEqual(['strain', 'bare', 'slide', 'heave', 'paws', 'grope', 'lamp']);
  });
});
