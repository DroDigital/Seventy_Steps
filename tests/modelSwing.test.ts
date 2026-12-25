/**
 * The loose ends of a body as the game swings them (render/models/modelPose.ts `swing`): a spring that is soft, or that goes many bones
 * down a chain, falls so far behind a moving joint that it crumples what its clip keyed, and a picture taken with the time stopped does
 * not show it. Hastur is nearly all loose ends, so his are held to their clips here.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { boneMatrices, createChains, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');
const FPS = 60;
const NEAR = 0.3; // metres: how far, over a whole clip, a loose end may be from where its clip has it
const TOLD = 150; // of 255: a point that is this much a bone's own

const open = (id: string): CreatureModel => {
  const bytes = readFileSync(join(DIR, `${id}.s7m`));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
};

/** The point of the nearest level that is a bone's own and lies farthest from its joint: the end of what it carries. */
function endOf(model: CreatureModel, bone: number): [number, number, number] {
  const lod = model.lods[0];
  const at = model.bones[bone].at;
  let [end, far]: [[number, number, number], number] = [[at[0], at[1], at[2]], 0];
  for (let v = 0; v < lod.pos.length / 3; v++) {
    if (![0, 1, 2, 3].some((k) => lod.bones[v * 4 + k] === bone && lod.weights[v * 4 + k] > TOLD)) continue;
    const p: [number, number, number] = [lod.pos[v * 3], lod.pos[v * 3 + 1], lod.pos[v * 3 + 2]];
    const d = Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]);
    if (d > far) [end, far] = [p, d];
  }
  return end;
}

/** The mean distance, over a clip's second round, between each chain's end as it is swung and as its clip has it. */
function strays(model: CreatureModel, name: string, speed: number, turning: number): number {
  const clip = model.clips.get(name)!;
  const n = model.bones.length;
  const [pose, scratch, chains] = [createPose(n), createScratch(n), createChains(model, 0.3)];
  const [swung, keyed] = [new Float32Array(n * 12), new Float32Array(n * 12)];
  const ends = model.chains.map((c) => c.bones[c.bones.length - 1]).map((bone) => ({ bone, at: endOf(model, bone) }));
  const [a, b] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
  let [sum, count] = [0, 0];
  for (let f = 0; f < clip.frames * 2; f++) {
    const t = f / FPS;
    const place = { x: 0, y: 0, z: speed * t, yaw: turning * t, scale: 1 };
    sampleClip(clip, f % clip.frames, pose);
    boneMatrices(model, pose, place, scratch, swung, 0, chains, 1 / FPS, t);
    boneMatrices(model, pose, place, scratch, keyed, 0);
    if (f < clip.frames) continue;
    for (const e of ends) {
      pointOn(swung, 0, e.bone, e.at, a);
      pointOn(keyed, 0, e.bone, e.at, b);
      sum += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      count++;
    }
  }
  return sum / count;
}

describe('the loose ends of a body, swung', () => {
  const model = open('hastur');
  const ways: [string, number, number][] = [['idle', 0, 0], ['walk', 3, 0], ['turn', 0, 1.6]];
  it.each(['', '@1', '@2'])('keeps Hastur’s tatters by his clips as he stands, goes and turns (%s)', (stage) => {
    const far = ways.map(([name, speed, turning]) => [name + stage, strays(model, name + stage, speed, turning)] as const);
    expect(far.filter(([, d]) => d > NEAR).map(([name, d]) => `${name}: ${d.toFixed(2)} m`)).toEqual([]);
  });
});
