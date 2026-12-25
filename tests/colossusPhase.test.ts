import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseModel } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';

const file = readFileSync('public/creatures/models/colossus_pyramids.s7m');
const god = parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const bone = (name: string) => god.bones.findIndex((b) => b.name === name);

describe('the god behind the five-headed hands', () => {
  it('raises the great head and keeps it raised without tearing the hide', () => {
    const change = god.clips.get('phase')!;
    expect(change.frames).toBe(96);
    expect(god.stages.phase).toEqual([0, 1]);
    expect(Object.keys(change.markers).some((key) => key.startsWith('gore_'))).toBe(false);
    expect(change.markers.snd_sandstrain[0]).toBeLessThan(change.markers.snd_hookclack[0]);
    expect(change.markers.snd_pitbellow).toEqual(change.markers.cry);
    expect(change.markers.snd_sandshed[0]).toBeGreaterThan(change.markers.cry[0]);
    const pitch = (name: string, f: number) => {
      const pose = createPose(god.bones.length);
      sampleClip(god.clips.get(name)!, f, pose);
      return pose.rot[4 * bone('head')];
    };
    expect(pitch('phase', 0) - pitch('phase', 96)).toBeGreaterThan(0.1);
    expect(pitch('stagger@1', 0)).toBeCloseTo(pitch('phase', 96), 3);
  });

  it.each(['idle', 'idle@1'])('keeps all ten mouths and their hooks moving during %s', (name) => {
    const clip = god.clips.get(name)!;
    const poses = Array.from({ length: clip.frames }, (_, f) => {
      const pose = createPose(god.bones.length);
      sampleClip(clip, f, pose);
      return pose;
    });
    for (const side of ['L', 'R']) for (let k = 0; k < 5; k++) {
      const head = bone(`paw${side}_h${k}`);
      const hook = bone(`paw${side}_t${k}a`);
      const second = bone(`paw${side}_t${k}b`);
      const pitches = poses.map((p) => p.rot[4 * head]);
      const reach = poses.map((p) => p.scl[3 * hook]);
      expect(Math.max(...pitches) - Math.min(...pitches)).toBeGreaterThan(.04);
      expect(poses.some((p) => Math.abs(p.scl[3 * hook] - p.scl[3 * second]) > .3)).toBe(true);
      expect(Math.max(...reach) - Math.min(...reach)).toBeGreaterThan(.4);
    }
  });
});

/** Posed anchor in metres, including every joint above the anchor. */
function positions(name: string, anchor: string) {
  const clip = god.clips.get(name)!;
  const { at, bone } = god.anchors.find((a) => a.name === anchor)!;
  const pose = createPose(god.bones.length);
  const scratch = createScratch(god.bones.length);
  const matrices = new Float32Array(12 * god.bones.length);
  const origin = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const point = { x: 0, y: 0, z: 0 };
  return Array.from({ length: clip.frames + 1 }, (_, f) => {
    sampleClip(clip, f, pose);
    boneMatrices(god, pose, origin, scratch, matrices, 0);
    pointOn(matrices, 0, bone, at, point);
    return { ...point };
  });
}

describe('the weight of the Colossus', () => {
  it('folds both elbows behind the shoulder-to-wrist line throughout every clip', () => {
    const pose = createPose(god.bones.length);
    const scratch = createScratch(god.bones.length);
    const matrices = new Float32Array(12 * god.bones.length);
    const origin = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
    const arms = ['L', 'R'].map((side) => ['arm', 'fore', 'paw'].map((part) => 3 * bone(part + side)));
    const p = scratch.wp;
    for (const clip of god.clips.values()) {
      let least = Infinity;
      for (let f = 0; f <= clip.frames; f++) {
        sampleClip(clip, f, pose);
        boneMatrices(god, pose, origin, scratch, matrices, 0);
        for (const [s, e, w] of arms) {
          // Signed distance in profile. Positive means the elbow points back toward the ribs.
          const down = p[s + 1] - p[w + 1];
          const forward = p[w + 2] - p[s + 2];
          const bend = (p[s + 2] - p[e + 2]) * down + (p[s + 1] - p[e + 1]) * forward;
          least = Math.min(least, bend / Math.hypot(down, forward));
        }
      }
      expect(least, clip.name).toBeGreaterThan(0);
    }
  });

  it.each(['walk', 'walk@1', 'run', 'run@1'])('shifts its hips and lands four separate steps in %s', (name) => {
    const clip = god.clips.get(name)!;
    const pose = createPose(god.bones.length);
    const pelvis = 3 * bone('pelvis');
    const hips = Array.from({ length: clip.frames }, (_, f) => {
      sampleClip(clip, f, pose);
      return [pose.pos[pelvis], pose.pos[pelvis + 1]];
    });
    for (const axis of [0, 1]) {
      const travel = hips.map((p) => p[axis]);
      expect(Math.max(...travel) - Math.min(...travel)).toBeGreaterThan(.12);
    }
    const contacts = ['palmL', 'palmR', 'footL', 'footR'].map((anchor) => {
      const points = positions(name, anchor);
      const f = clip.markers[anchor][0];
      expect(points[(f + clip.frames - 8) % clip.frames].y).toBeGreaterThan(.1);
      const stance = name.startsWith('walk') ? 70 : 26;
      let slide = 0;
      let lift = 0;
      for (let t = 0; t <= stance; t++) {
        const at = points[(f + t) % clip.frames];
        slide = Math.max(slide, Math.hypot(at.x - points[f].x, at.z - points[f].z + clip.stride * t / clip.frames));
        lift = Math.max(lift, Math.abs(at.y));
      }
      expect(lift, anchor).toBeLessThan(.03);
      expect(slide, anchor).toBeLessThan(.02);
      return f;
    });
    expect(new Set(contacts).size).toBe(4);
  });

  it.each(['turn', 'turn@1'])('replants the hind feet separately in %s', (name) => {
    const left = positions(name, 'footL');
    const right = positions(name, 'footR');
    expect(left.some((p, f) => p.y > .25 && right[f].y < .03)).toBe(true);
    expect(right.some((p, f) => p.y > .25 && left[f].y < .03)).toBe(true);
  });

  it.each(['palmL', 'palmR'])('accelerates %s into the hammer hit instead of braking above it', (anchor) => {
    const clip = god.clips.get('colossus_hammer')!;
    const impact = clip.markers.hit0[0];
    const y = positions(clip.name, anchor).map((p) => p.y);
    expect(y[impact - 12]).toBeGreaterThan(2.2); // (2.5 before its weight, 2026-12-24: it is let down from as high, over longer)
    expect(Math.abs(y[impact])).toBeLessThan(.04);
    expect(y[impact - 3] - y[impact]).toBeGreaterThan(y[impact - 12] - y[impact - 9]);
    for (let f = impact - 14; f < impact; f++) expect(y[f] - y[f + 1]).toBeLessThan(.6);
  });
});
