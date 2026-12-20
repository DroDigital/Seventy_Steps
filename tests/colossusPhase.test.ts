import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseModel } from '../src/render/models/modelFormat';
import { createPose, sampleClip } from '../src/render/models/modelPose';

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
