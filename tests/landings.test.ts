/**
 * A great body's weight coming down (2026-12-24, the weight pass; docs/BOSS_WEIGHT.md): the marks its clips carry (`land<k>_<bone>`) are
 * handed on once to what answers them, in the place it comes down on; the heavier the body and the harder it comes down, the more the ground
 * shakes, the deeper and louder the thump and the further each carries; the thump is heard under the body's own sound; what a body does of
 * itself gives way to the blows and cries; and what the ground throws up is what that ground is made of.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bulkOf, LAND_FLESH, LAND_VOICE, shakeOf, thrownBy, THROWN, thumpOf, voiceGain } from '../src/data/landings';
import { ROSTER_IDS } from '../src/data/roster';
import { SAMPLE_SETS } from '../src/data/samples';
import { createCreatureFoley } from '../src/render/audio/creatureFoley';
import { createLandings } from '../src/render/landings';
import { parseModel } from '../src/render/models/modelFormat';
import { landReader, layMarks, MODEL_MARKS } from '../src/render/models/modelMarks';
import type { Particles } from '../src/render/particles';
import { createGame } from '../src/systems/game';
import * as THREE from 'three';

const model = (asset: string) => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
/** Each bone where it rests, the body moved `x` metres along. */
const resting = (bones: number, x = 0): Float32Array => {
  const mats = new Float32Array(bones * 12);
  for (let b = 0; b < bones; b++) [mats[b * 12], mats[b * 12 + 5], mats[b * 12 + 10], mats[b * 12 + 3]] = [1, 1, 1, x];
  return mats;
};

describe("a great body's weight coming down", () => {
  it('shakes the ground more, and further, the heavier the body and the harder it falls; and not at all for a man', () => {
    expect(bulkOf(1.8)).toBe(0);
    for (const [small, great] of [[3, 6], [6, 14]]) {
      expect(shakeOf(great, 0.5).strength).toBeGreaterThan(shakeOf(small, 0.5).strength);
      expect(shakeOf(great, 0.5).reach).toBeGreaterThan(shakeOf(small, 0.5).reach);
      expect(thumpOf(great, 0.5).pitch).toBeLessThan(thumpOf(small, 0.5).pitch);
      expect(thumpOf(great, 0.5).gain).toBeGreaterThan(thumpOf(small, 0.5).gain);
    }
    expect(shakeOf(9, 0.9).strength).toBeGreaterThan(shakeOf(9, 0.2).strength);
    expect(thumpOf(9, 0.9).gain).toBeGreaterThan(thumpOf(9, 0.2).gain);
    expect(shakeOf(40, 0.9).strength, 'and is bounded').toBeLessThan(0.4);
    expect(voiceGain(0.1), 'too soft to be told from a step').toBe(0);
    expect(thrownBy(9, 0.8, 0)).toEqual({ ring: 0, clods: 0 });
  });

  it('gives each body a voice of its own to land in, of recordings there are', () => {
    for (const [id, voice] of Object.entries(LAND_VOICE)) {
      expect(ROSTER_IDS.includes(id), id).toBe(true);
      if (voice) expect(SAMPLE_SETS[voice.set].files.length, id).toBeGreaterThan(0);
    }
    expect(SAMPLE_SETS[LAND_FLESH.set].files.length).toBeGreaterThan(0);
  });

  it('is handed on once, from the bone it comes down on, and heard as a thump under the body\'s own sound', () => {
    const m = model('father_dagon');
    const bone = m.bones.findIndex((b) => b.name === 'handL');
    const heard: { id: string; at: { x: number }; gain: number }[] = [];
    const read = landReader();
    const foley = createCreatureFoley((id, at, _range, o) => (heard.push({ id, at: { ...at }, gain: o.gain }), true));
    layMarks(m, ['land7_handL', 'land9_nothing', 'footL'], resting(m.bones.length, 20), { id: 5, yaw: 0, scale: 1, time: 2 });
    const [l, ...rest] = read(2.05);
    expect(rest).toEqual([]);
    expect(l).toMatchObject({ id: 5, owner: 'father_dagon', hard: 0.7 });
    expect(l.x).toBeCloseTo(m.bones[bone].at[0] + 20, 4);
    expect(read(2.1), 'once').toEqual([]);
    foley.update(2.05);
    expect(heard.map((h) => h.id)).toEqual(['greatThump', LAND_VOICE.father_dagon!.set]);
    expect(heard[0].at.x).toBeCloseTo(l.x, 6);
    foley.update(2.1);
    expect(heard).toHaveLength(2);
  });

  it('lets what a body does of itself give way when the voices are taken, and is not heard twice in its gap', () => {
    const m = model('father_dagon');
    let taken = true;
    const heard: string[] = [];
    const foley = createCreatureFoley((id) => (heard.push(id), true), () => taken);
    const breathe = (time: number): void => {
      layMarks(m, ['snd_breath'], resting(m.bones.length), { id: 5, yaw: 0, scale: 1, time });
      foley.update(time);
    };
    breathe(10);
    expect(MODEL_MARKS.last.at(-1)).toMatchObject({ name: 'breath', owner: 'father_dagon' });
    expect(heard).toEqual([]);
    taken = false;
    breathe(11);
    expect(heard).toEqual(['greatBreath']);
    breathe(11.5);
    expect(heard, 'another is not drawn on top of it').toHaveLength(1);
    breathe(15);
    expect(heard).toHaveLength(2);
  });

  it('throws up what the ground is made of, round where it came down, and jolts the eye from there', () => {
    const g = createGame();
    const m = model('gug');
    const thrown: { x: number; z: number; color: unknown }[] = [];
    const felt: { x: number; strength: number; reach: number }[] = [];
    const fx = createLandings(g, { spawn: (p: { x: number; z: number; color: unknown }) => void thrown.push(p) } as unknown as Particles, (p, strength, reach) => void felt.push({ x: p.x, strength, reach }));
    layMarks(m, ['land8_hips'], resting(m.bones.length, 6), { id: 9, yaw: 0, scale: 1, time: 30 });
    fx.update(new THREE.Vector3(0, 2, 0), 30.02);
    expect(felt).toHaveLength(1);
    expect(felt[0].strength).toBeCloseTo(shakeOf(m.height, 0.8).strength, 6);
    expect(thrown.length).toBeGreaterThan(10);
    for (const p of thrown) expect(Math.hypot(p.x - felt[0].x, p.z), 'round it').toBeLessThan(m.height * 0.2);
    const colours = Object.values(THROWN).flatMap((t) => [t.dust, t.clod]);
    for (const p of thrown) expect(colours).toContain(p.color);
    const n = thrown.length;
    layMarks(m, ['land8_hips'], resting(m.bones.length, 400), { id: 9, yaw: 0, scale: 1, time: 31 });
    fx.update(new THREE.Vector3(0, 2, 0), 31.02);
    expect(thrown, 'nothing is thrown up out of sight').toHaveLength(n);
  });
});
