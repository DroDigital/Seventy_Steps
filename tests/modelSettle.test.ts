/**
 * A model whose bones take their own time over a start and a stop (2026-12-18; its maker's `SETTLE`, render/models/modelPlayer.ts):
 * Yig unwinds his coil from under him out to the rattle as he sets off, and winds it back as he stops. Each bone's difference off the
 * new gait decays over its own settle, so a bone further along the coil is still on its way when one nearer the trunk has arrived.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer } from '../src/render/models/modelPlayer';

const DIR = fileURLToPath(new URL('../public/creatures/models/', import.meta.url));

function load(id: string): CreatureModel {
  const buf = readFileSync(join(DIR, `${id}.s7m`));
  return parseModel(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
}

/** Each bone's rotation (x, y, z, w) a time after it sets off from standing, at a walk. */
function setOff(m: CreatureModel, after: number): Float32Array {
  const player = createModelPlayer(m);
  let time = 0;
  const carried = (travelled: number) => player.update({ time: (time += 1 / 60), dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled, turned: 0, seed: 0.2 });
  for (let f = 0; f < 30; f++) carried(0);
  let pose = carried(0.02);
  for (let f = 1; f < Math.round(after * 60); f++) pose = carried(0.02);
  return Float32Array.from(pose.rot);
}

function apart(a: Float32Array, b: Float32Array, bone: number): number {
  const o = bone * 4;
  const dot = Math.abs(a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3]);
  return 2 * Math.acos(Math.min(1, dot));
}

describe('a coil unwinds bone by bone as it sets off', () => {
  const m = load('yig');
  const settle = m.meta.settle as number[];
  const bone = (name: string) => m.bones.findIndex((b) => b.name === name);
  const quick = { ...m, meta: { ...m.meta, settle: undefined } } as CreatureModel;

  it('names a settle for every bone, longer toward the rattle', () => {
    expect(Array.isArray(settle) && settle.length === m.bones.length).toBe(true);
    expect(settle[bone('rattle')]).toBeGreaterThan(settle[bone('coil1')]);
  });

  it('the rattle is still on its way when the plain blend is over, and the coil nearer the trunk has gone further', () => {
    const [slow, plain] = [setOff(m, 0.3), setOff(quick, 0.3)];
    const [near, far] = [apart(slow, plain, bone('coil1')), apart(slow, plain, bone('rattle'))];
    expect(far, 'the rattle has not yet unwound').toBeGreaterThan(0.02);
    expect(far).toBeGreaterThan(near);
  });

  it('all of it has unwound once its slowest bone is over', () => {
    const t = Math.max(...settle) + 0.1;
    const [slow, plain] = [setOff(m, t), setOff(quick, t)];
    for (let b = 0; b < m.bones.length; b++) expect(apart(slow, plain, b), m.bones[b].name).toBeLessThan(1e-3);
  });
});
