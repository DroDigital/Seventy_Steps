/**
 * A model that shuffles its feet round as a blow turns it (2026-12-13; its maker's `TURN_STEPS`, render/models/modelPlayer.ts): the
 * game turns a body through a blow's wind-up at its `track`'s rate (systems/movement.ts), and a body whose blow keeps its feet planted
 * would have them swept round over the ground with it. Its legs take its turn loop's shuffle instead, so a planted foot stays put.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { boneMatrices, createScratch, pointOn } from '../src/render/models/modelPose';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';

const DIR = fileURLToPath(new URL('../public/creatures/models/', import.meta.url));
const STEPPED = ['wilbur_whateley', 'dunwich_horror'];

function load(id: string): CreatureModel {
  const buf = readFileSync(join(DIR, `${id}.s7m`));
  return parseModel(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
}

/** Metres its planted heels (or soles) slide over the ground while `move` is played turning, its first `turning` frames. */
function slide(m: CreatureModel, move: string, frames: number, window: readonly [number, number] | undefined, turning: number, rate: number): number {
  const player = createModelPlayer(m);
  const [scratch, mats] = [createScratch(m.bones.length), new Float32Array(m.bones.length * 12)];
  const heels = m.anchors.some((a) => a.name === 'heelL') ? ['heelL', 'heelR'].map((n) => m.anchors.find((a) => a.name === n)!) : m.anchors.filter((a) => /^sole\d+$/.test(a.name)); // (a man's heels; a many-legged body's soles)
  let [time, yaw, total] = [0, 0, 0];
  const last = heels.map(() => ({ x: 0, y: 0, z: 0 }));
  const now = heels.map(() => ({ x: 0, y: 0, z: 0 }));
  for (let f = 0; f < 20; f++) player.update({ time: (time += 1 / 60), dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0.2 });
  for (let f = 0; f < turning; f++) {
    const turned = rate / 60;
    yaw += turned;
    const input: PlayInput = { time: (time += 1 / 60), dt: 1 / 60, kind: 'attack', move, frame: f, frames, window, travelled: 0, turned, seed: 0.2 };
    boneMatrices(m, player.update(input), { x: 0, y: 0, z: 0, yaw, scale: 1 }, scratch, mats, 0);
    heels.forEach((h, i) => {
      pointOn(mats, 0, h.bone, h.at as [number, number, number], now[i]);
      if (f > 0 && Math.max(now[i].y, last[i].y) < 0.015) total += Math.hypot(now[i].x - last[i].x, now[i].z - last[i].z); // (a heel on the ground: one lifted, even the turn loop's 5 cm, is stepping)
      Object.assign(last[i], now[i]);
    });
  }
  return total;
}

describe('a body turned through a blow shuffles its feet round', () => {
  it.each(STEPPED)('%s: its planted heels stay where they are as the game turns it in a wind-up', (id) => {
    const m = load(id);
    expect(Array.isArray(m.meta.steps) && (m.meta.steps as number[]).length > 0, `${id} names the bones that step`).toBe(true);
    const planted = { ...m, meta: { ...m.meta, steps: undefined } } as CreatureModel;
    const g = createGame();
    const actor = g.ecs.c.actor.get(spawnCreature(g, id, { x: 0, z: 0, yaw: 0 })!)!;
    const blows = Object.entries(actor.moves).filter(([name, def]) => def.track && m.clips.has(name));
    expect(blows.length, `${id} has blows that turn it`).toBeGreaterThan(2);
    for (const [name, def] of blows) {
      const turning = Math.min(def.track!.window[1], def.hit?.window[0] ?? def.frames, 30);
      if (turning < 12) continue;
      const [stepped, swept] = [slide(m, name, def.frames, def.hit?.window, turning, def.track!.rate), slide(planted, name, def.frames, def.hit?.window, turning, def.track!.rate)];
      expect(swept, `${name}: turned with its feet planted, they would sweep over the ground`).toBeGreaterThan(0.1);
      expect(stepped, `${name}: its heels slide ${stepped.toFixed(3)} m stepping round, ${swept.toFixed(3)} m planted`).toBeLessThan(0.35 * swept);
    }
  });
});
