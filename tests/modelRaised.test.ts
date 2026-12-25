/**
 * The format's limits raised for every creature (2026-12-12; docs/CREATURE_MODELS.md "The formats" and §13): a bone's own swell
 * (a track of kind `scale`) is played, more than four morphs are read (the fifth and on from a texture), and a body has more than
 * 128 bones (a vertex's index is a byte: 256 at most). Each on a small body made here, so a built model's numbers do not hide it.
 */
import { describe, expect, it } from 'vitest';
import type { CreatureModel, ModelBone, ModelClip, ModelTrack } from '../src/render/models/modelFormat';
import { morphNames, morphOffsets, morphTexels, MORPHS_MOST, MORPHS_OWN } from '../src/render/models/modelMorphs';
import { boneMatrices, createPose, createScratch, sampleClip, skinTexels, swells } from '../src/render/models/modelPose';
import { MORPH_ROW, SKIN_BONE, SKIN_MORPH } from '../src/render/shaders/skin';

const BONES = 140; // past the old horror's 128

/** A chain of BONES bones a decimetre apart up y, one vertex at each joint, `morphs` morphs each lifting one vertex; and `tracks`. */
function body(tracks: ModelTrack[], morphs = 0): CreatureModel {
  const bones: ModelBone[] = Array.from({ length: BONES }, (_, i) => ({ name: `b${i}`, parent: i - 1, at: [0, i * 0.1, 0] as const }));
  const verts = BONES;
  const blob: number[] = []; // little-endian u16 / i16 pairs, written as bytes
  const word = (v: number): void => void blob.push(v & 255, (v >> 8) & 255);
  const raw = Array.from({ length: morphs }, (_, k) => {
    const idx = blob.length;
    word(k); // the vertex it moves
    const d = blob.length;
    for (const c of [0, 32767, 0]) word(c);
    return { name: `m${k}`, lods: [{ n: 1, scale: 0.5, idx, d }] };
  });
  const bytes = new Uint8Array(blob);
  const clip: ModelClip = { name: 'idle', frames: 10, loop: true, stride: 0, markers: {}, tracks };
  return {
    id: 'raised', plan: 'test', height: 14, radius: 1, box: [0, 0, 0, 1, 14, 1], bones, anchors: [], parts: [], chains: [], drapes: [],
    borrows: {}, stages: {}, sever: {}, pages: [], skins: {}, clips: new Map([['idle', clip]]), bytes: bytes.length,
    lods: [{ verts, tris: 0, pos: new Float32Array(verts * 3), nrm: new Int8Array(verts * 4), uv: new Uint16Array(verts * 2), ao: new Uint8Array(verts), bones: new Uint8Array(verts * 4), weights: new Uint8Array(verts * 4), part: new Uint8Array(verts), index: new Uint16Array(0) }],
    meta: { morphs: raw },
    slice: (at: number, n: number) => bytes.slice(at, at + n).buffer,
  } as unknown as CreatureModel;
}

const track = (bone: number, kind: ModelTrack['kind'], values: number[], scale: number, times = [0, 10]): ModelTrack =>
  ({ bone, kind, times: Uint16Array.from(times), values: Int16Array.from(values), scale });

describe('a bone past the 128th', () => {
  it('is named by a vertex (a byte holds 255), posed and carried like any other', () => {
    const m = body([track(BONES - 1, 'rot', [0, 0, 23170, 23170, 0, 0, 23170, 23170], 1)]); // a quarter turn about z, the last bone
    expect(m.bones.length).toBeGreaterThan(128);
    const idx = new Uint8Array(1);
    idx[0] = BONES - 1;
    expect(idx[0]).toBe(BONES - 1);
    const pose = createPose(BONES);
    sampleClip(m.clips.get('idle')!, 5, pose);
    const s = createScratch(BONES);
    const out = new Float32Array(BONES * 12);
    boneMatrices(m, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, out, 0);
    const last = (BONES - 1) * 4;
    expect(Math.abs(s.wq[last + 2])).toBeCloseTo(Math.SQRT1_2, 3);
  });
});

describe('a scale track', () => {
  const swell = [10000, 20000, 10000, 10000, 20000, 10000]; // ×2 across, along the bone and through, ÷ 10000
  const m = body([track(5, 'scale', swell, 2 / 20000 * 32767)]);
  const pose = createPose(BONES);
  sampleClip(m.clips.get('idle')!, 3, pose);

  it('is played: the bone swells about its own joint along its rest axes, and its children are not swollen', () => {
    expect(swells(m)).toBe(true);
    expect(pose.scl[15]).toBeCloseTo(1, 3);
    expect(pose.scl[16]).toBeCloseTo(2, 3);
    expect(pose.scl[18]).toBe(1); // the next bone
    const s = createScratch(BONES);
    const out = new Float32Array(BONES * 12);
    boneMatrices(m, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, out, 0);
    const o = 5 * 12; // a point a decimetre past the joint along y goes two
    const at = [0, 0.6, 0];
    const y = out[o + 4] * at[0] + out[o + 5] * at[1] + out[o + 6] * at[2] + out[o + 7];
    expect(y).toBeCloseTo(0.5 + 0.2, 5);
    const joint = out[o + 5] * 0.5 + out[o + 7];
    expect(joint).toBeCloseTo(0.5, 5); // its joint stays
    const child = 6 * 12;
    expect(out[child + 5]).toBeCloseTo(1, 5);
  });

  it("widens the row: each bone carries its swell and where the swell leaves its joint, for the shader's SKIN_SCALES", () => {
    const s = createScratch(BONES);
    boneMatrices(m, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, new Float32Array(BONES * 12), 0);
    const row = new Float32Array(BONES * SKIN_BONE.swollen * 4);
    skinTexels(m, s, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, row, 0);
    const o = 5 * SKIN_BONE.swollen * 4;
    expect(row[o + 9]).toBeCloseTo(2, 3);
    expect(row[o + 13]).toBeCloseTo((1 - 2) * 0.5, 3); // (1 − s)·joint: the swell about the joint
    expect(swells(body([]))).toBe(false); // a body that swells nothing keeps the narrow row
  });
});

describe('more than four morphs', () => {
  const n = 7;
  const m = body([track(4, 'morph', [0, 32767], 1), track(6, 'morph', [32767, 32767], 0.5)], n);

  it('are named and weighted past the fourth, up to sixteen', () => {
    expect(MORPHS_MOST).toBe(16);
    expect(SKIN_MORPH.most).toBe(MORPHS_MOST);
    expect(morphNames(m)).toHaveLength(n);
    const pose = createPose(BONES);
    sampleClip(m.clips.get('idle')!, 5, pose);
    expect(pose.morph[4]).toBeCloseTo(0.5, 3); // the fifth
    expect(pose.morph[6]).toBeCloseTo(0.5, 3);
  });

  it('lay the fifth and on into a texture of every level, the vertex its own offset', () => {
    const t = morphTexels(m, MORPH_ROW)!;
    expect(t.width).toBe(MORPH_ROW);
    expect(t.verts).toBe(BONES);
    const fifth = morphOffsets(m, 0)[MORPHS_OWN];
    expect(fifth[MORPHS_OWN * 3 + 1]).toBeCloseTo(0.5, 3);
    const texel = (0 * t.verts + t.start[0] + MORPHS_OWN) * 4; // the fifth morph (k = 0 past the four), its own vertex
    expect(t.data[texel + 1]).toBeCloseTo(0.5, 3);
    expect(t.data[texel + 5]).toBe(0); // the next vertex it leaves
    expect(morphTexels(body([], MORPHS_OWN), MORPH_ROW)).toBeNull();
  });
});
