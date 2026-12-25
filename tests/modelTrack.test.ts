/**
 * A body held at its post (2026-12-14, raised for every creature; docs/CREATURE_MODELS.md §8): a `posted` recipe is drawn and struck
 * at the yaw it was set down at, whichever way the simulation has it face, and what its model's `track` names comes round to that
 * facing within its arc (render/models/modelTrack.ts). The Whisperer's chair never turns; its head does, its pointing arm through the
 * needle and its lens machine through the scan. The Voice in the Tomb, `rooted`, is as it was.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { getEntity } from '../src/data/registry';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createPose } from '../src/render/models/modelPose';
import { createTracker } from '../src/render/models/modelTrack';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { partsNow } from '../src/systems/hurtParts';

const DIR = fileURLToPath(new URL('../public/creatures/models/', import.meta.url));
const DEG = Math.PI / 180;

function load(id: string): CreatureModel {
  const buf = readFileSync(join(DIR, `${id}.s7m`));
  return parseModel(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
}

/** Each named bone's turn about its parent's up (radians) once `look` has been held `seconds` with `clip` playing. */
function turned(m: CreatureModel, names: string[], look: number, clip: string, seconds = 2): number[] {
  const t = createTracker(m)!;
  const pose = createPose(m.bones.length);
  for (let f = 0; f < seconds * 60; f++) {
    pose.rot.fill(0);
    for (let i = 3; i < pose.rot.length; i += 4) pose.rot[i] = 1;
    t.lay(pose, look, clip, false, 1 / 60);
  }
  return names.map((n) => {
    const o = m.bones.findIndex((b) => b.name === n) * 4;
    return 2 * Math.atan2(pose.rot[o + 1], pose.rot[o + 3]);
  });
}

describe('a body held at its post', () => {
  it('the Whisperer is posted and its model names what comes round, within its arc', () => {
    expect(getEntity('whisperer')?.model?.posted).toBe(true);
    const m = load('whisperer');
    const track = m.meta.track as { arc: number; bones: [number, number, string][] };
    expect(track.arc).toBe(100);
    expect(track.bones.map(([b]) => m.bones[b].name)).toEqual(['neck', 'head', 'upperArmR', 'lens']);
  });

  it('its head and neck come round to its facing, in stiff steps, and hold at the arc past it', () => {
    const m = load('whisperer');
    const [neck, head, arm, lens] = turned(m, ['neck', 'head', 'upperArmR', 'lens'], 60 * DEG, 'idle');
    expect(neck + head).toBeCloseTo(60 * DEG, 4);
    expect(head / (neck + head)).toBeCloseTo(0.65, 4);
    expect([arm, lens]).toEqual([0, 0]); // (the arm and the lens only through their blows)
    const [n2, h2] = turned(m, ['neck', 'head'], 170 * DEG, 'idle');
    expect(n2 + h2).toBeCloseTo(96 * DEG, 4); // (100° in steps of 12: the last whole step within it)
    const [n3, h3] = turned(m, ['neck', 'head'], -50 * DEG, 'idle');
    expect(n3 + h3).toBeCloseTo(-48 * DEG, 4);
  });

  it('the pointing arm through the needle and the lens machine through the scan; all of it back to nought as it dies', () => {
    const m = load('whisperer');
    expect(turned(m, ['upperArmR'], 36 * DEG, 'whisperer_needle')[0]).toBeCloseTo(36 * DEG, 2);
    expect(turned(m, ['lens'], -36 * DEG, 'whisperer_scan')[0]).toBeCloseTo(-36 * DEG, 2);
    expect(turned(m, ['upperArmR'], 36 * DEG, 'whisperer_scan')[0]).toBe(0);
    const [t, pose, head] = [createTracker(m)!, createPose(m.bones.length), m.bones.findIndex((b) => b.name === 'head') * 4];
    for (let f = 0; f < 120; f++) t.lay(createPose(m.bones.length), 80 * DEG, 'idle', false, 1 / 60);
    t.lay(pose, 80 * DEG, 'idle', false, 1 / 60);
    expect(Math.abs(pose.rot[head + 1])).toBeGreaterThan(0.2);
    for (let f = 0; f < 30; f++) t.lay(createPose(m.bones.length), 80 * DEG, 'death', true, 1 / 60);
    const dead = createPose(m.bones.length);
    t.lay(dead, 80 * DEG, 'death', true, 1 / 60);
    expect(dead.rot[head + 1]).toBe(0);
  });

  it('the simulation strikes it at its post, whichever way it faces; a rooted or a free body as before', () => {
    const g = createGame();
    const e = spawnCreature(g, 'whisperer', { x: 10, z: 10, yaw: 0.7 })!;
    expect(g.ecs.c.body.get(e)!.post).toBe(0.7);
    const at = Array.from(partsNow(g, e)!.caps);
    g.ecs.c.transform.get(e)!.yaw = 2.4;
    expect(Array.from(partsNow(g, e)!.caps)).toEqual(at);
    const voice = spawnCreature(g, 'voice_in_the_tomb', { x: 40, z: 10, yaw: 0.7 })!;
    expect(g.ecs.c.body.get(voice)!.post).toBeUndefined();
    const free = spawnCreature(g, 'mi_go', { x: 70, z: 10, yaw: 0.7 })!;
    expect(g.ecs.c.body.get(free)!.post).toBeUndefined();
  });
});
