/**
 * A blow held back is never held still (the author's rule, 2026-12-20: no animation may look stiff; data/heldBlows.ts, modelPlayer.ts `held`): all
 * through the longest hold a horror may take, its body moves half as much again as it does standing idle.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOSS_BAND } from '../src/data/bossPunish';
import { HELD, HOLDS } from '../src/data/heldBlows';
import type { MoveDef } from '../src/data/moves';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { boneMatrices, createScratch, type Pose } from '../src/render/models/modelPose';
import { heldAmong, heldAt, shownFrame, type Held } from '../src/systems/heldBlows';
import { bossGame } from './bossHelpers';

const MODEL_FILES = join(__dirname, '..', 'public', 'creatures', 'models');
const DT = 1 / 60;
const AT = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
const REST: PlayInput = { time: 0, dt: DT, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0 };

function modelOf(id: string): CreatureModel {
  const bytes = readFileSync(join(MODEL_FILES, `${id}.s7m`));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
}

/** Where each joint of `model` is in `pose`. */
function joints(model: CreatureModel, pose: Pose): Float32Array {
  const s = createScratch(model.bones.length);
  boneMatrices(model, pose, AT, s, new Float32Array(model.bones.length * 12), 0);
  return s.wp.slice();
}

/** How far the joints go in all from each frame to the next, over `n` frames of `inputOf`. */
function goes(model: CreatureModel, n: number, inputOf: (i: number) => Partial<PlayInput>): number[] {
  const player = createModelPlayer(model);
  const out: number[] = [];
  let was: Float32Array | null = null;
  for (let i = 0; i < n; i++) {
    const now = joints(model, player.update({ ...REST, time: 10 + i * DT, ...inputOf(i) }));
    if (was) {
      let sum = 0;
      for (let k = 0; k < now.length; k += 3) sum += Math.hypot(now[k] - was[k], now[k + 1] - was[k + 1], now[k + 2] - was[k + 2]);
      out.push(sum / (now.length / 3));
    }
    was = now;
  }
  return out;
}
const mean = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0) / list.length;
/** The least the body goes over any quarter second of it. */
const slowest = (list: readonly number[]): number => Math.min(...list.slice(0, -15).map((_, i) => mean(list.slice(i, i + 15))));

const cases = Object.entries(BOSS_BAND).flatMap(([id, band]) => {
  const by = HOLDS[band];
  if (!by) return [];
  const { g, boss } = bossGame(id);
  const moves = g.ecs.c.actor.get(boss)!.moves;
  return heldAmong(moves).map((move) => ({ id, move, def: moves[move] as MoveDef, most: by.frames[1] }));
});

describe('a blow held back', () => {
  it.each(cases)('$id: $move', ({ id, move, def, most }) => {
    const model = modelOf(id);
    const until = def.hit!.window[0] - HELD.sign;
    const span = until - HELD.from;
    const ticks = span + Math.min(most, Math.floor(span * HELD.most));
    const a: { frame: number; held: Held } = { frame: HELD.from, held: { from: HELD.from, until, ticks, at: 0 } };
    const struck = goes(model, ticks, (i) => {
      a.held.at = i;
      return { kind: 'attack', move, frame: shownFrame(a, 0), frames: def.frames, window: def.hit!.window, held: heldAt(a, 0) };
    });
    const idle = goes(model, 150, () => ({}));
    expect(slowest(struck) / mean(idle)).toBeGreaterThan(1.5); // (2 at the least on 2026-12-25; the Dunwich Horror's ropes hung at 0.43 before the breath was laid over them)
  });
});
