/**
 * A creature's own marked sounds and blood (2026-12-19, asked for: a boss's change of phase "smooth but visceral", with "specialized sound
 * design" and "lore-appropriate blood and gore"; render/models/modelMarks.ts, data/creatureFoley.ts): every `snd_` marker a model's clips
 * carry has its sound and every `gore_` marker names one of its bones; an act's markers are heard on its own frames, as a blow's are; and
 * what is marked goes where it should, the sound to the ear's feed, the blood out of the bone.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLIP_SOUNDS } from '../src/data/creatureFoley';
import { assetOwner } from '../src/data/modelAssets';
import { ROSTER_IDS } from '../src/data/roster';
import { SAMPLE_SETS } from '../src/data/samples';
import type { Blood } from '../src/render/blood';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { GORE_MARK, layMarks, markReader, SEEP_MARK, SOUND_MARK } from '../src/render/models/modelMarks';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (asset: string): CreatureModel => {
  const b = readFileSync(join(DIR, `${asset}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const assets = readdirSync(DIR).filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4));

describe("a creature's own marked sounds and blood", () => {
  it('every sound a clip marks is one of its creature\'s, and every blood it marks comes out of one of its bones', () => {
    for (const asset of assets) {
      const m = read(asset);
      for (const c of m.clips.values()) for (const name of Object.keys(c.markers)) {
        if (name.startsWith(SOUND_MARK)) expect(CLIP_SOUNDS[assetOwner(asset)]?.[name.slice(SOUND_MARK.length)], `${asset} ${c.name}: ${name}`).toBeDefined();
        if (name.startsWith(GORE_MARK)) expect(m.bones.some((b) => b.name === name.slice(GORE_MARK.length)), `${asset} ${c.name}: ${name}`).toBe(true);
        if (name.startsWith(SEEP_MARK)) expect(m.bones.some((b) => b.name === name.slice(SEEP_MARK.length)), `${asset} ${c.name}: ${name}`).toBe(true);
      }
    }
  });

  it("every creature's sounds are a roster creature's, of recordings that are there", () => {
    for (const [id, sounds] of Object.entries(CLIP_SOUNDS)) {
      expect(ROSTER_IDS.includes(id), id).toBe(true);
      for (const [name, s] of Object.entries(sounds)) {
        expect(s.gain, `${id} ${name}`).toBeGreaterThan(0);
        expect(s.gain, `${id} ${name}`).toBeLessThanOrEqual(1.5);
        expect(s.range, `${id} ${name}`).toBeGreaterThan(5);
        for (const f of SAMPLE_SETS[s.set].files) expect(existsSync(join(__dirname, '..', 'public', 'audio', 'sfx', `${f}.mp3`)), f).toBe(true);
      }
    }
  });

  it("an act's markers are heard on its own frames, each once", () => {
    const m = read('wilbur_whateley');
    const act = m.clips.get('phase')!;
    const player = createModelPlayer(m);
    const at = (time: number): PlayInput => ({ time, dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0.2 });
    let time = 0;
    for (let f = 0; f < 10; f++) player.update(at((time += 1 / 60)));
    player.act('phase', time);
    const heard: string[] = [];
    for (let f = 0; f <= act.frames + 5; f++) player.update(at((time += 1 / 60)), (name) => heard.push(name));
    const marked = Object.entries(act.markers).flatMap(([name, frames]) => frames.filter((k) => k < act.frames - 1).map(() => name));
    expect(marked.length).toBeGreaterThan(0);
    expect(heard.sort()).toEqual(marked.sort());
  });

  it('a sound marked is fed to the ear where the body is, and a blood marked comes out of its bone, out from the body', () => {
    const m = read('wilbur_whateley');
    const mats = new Float32Array(m.bones.length * 12);
    for (let b = 0; b < m.bones.length; b++) [mats[b * 12], mats[b * 12 + 5], mats[b * 12 + 10], mats[b * 12 + 3]] = [1, 1, 1, 10]; // (each bone where it rests, moved 10 m along x)
    const spilt: { at: { x: number; y: number; z: number }; dir: { x: number; z: number } }[] = [];
    const blood = {
      kindOf: () => 'yellow',
      gush: (at: { x: number; y: number; z: number }, dir: { x: number; z: number }) => void spilt.push({ at: { ...at }, dir }),
      spray: () => undefined,
      pool: () => undefined,
    } as unknown as Blood;
    const ear = markReader();
    const thigh = m.bones.findIndex((b) => b.name === 'thighL');
    layMarks(m, ['snd_burst', 'gore_thighL', 'gore_nothing', 'cry', 'footL'], mats, { id: 7, yaw: 0, scale: 1, time: 3 }, blood);
    const heard = ear(3.1);
    expect(heard.map((h) => [h.id, h.owner, h.name])).toEqual([[7, 'wilbur_whateley', 'burst']]);
    expect(heard[0].x).toBeCloseTo(m.bones[0].at[0] + 10, 5);
    expect(spilt).toHaveLength(1);
    expect(spilt[0].at.x).toBeCloseTo(m.bones[thigh].at[0] + 10, 5);
    expect(spilt[0].dir.x, 'the left thigh spurts to his left').toBeGreaterThan(0);
    expect(spilt[0].dir.z, 'and ahead').toBeGreaterThan(0);
    expect(ear(3.2), 'heard once').toEqual([]);
  });

  it('a blood marked to seep is let fall from its bone, a few slow drops and a small pool, and never gushes', () => {
    const m = read('wilbur_whateley');
    const mats = new Float32Array(m.bones.length * 12);
    for (let b = 0; b < m.bones.length; b++) [mats[b * 12], mats[b * 12 + 5], mats[b * 12 + 10], mats[b * 12 + 3]] = [1, 1, 1, 10];
    const gushed: unknown[] = [];
    const sprays: { at: { x: number }; drops: number; speed: number }[] = [];
    const pools: { size: number }[] = [];
    const blood = {
      kindOf: () => 'dark',
      gush: () => void gushed.push(1),
      spray: (at: { x: number; y: number; z: number }, _dir: unknown, _kind: unknown, drops: number, speed: number) => void sprays.push({ at: { ...at }, drops, speed }),
      pool: (_x: number, _z: number, _kind: unknown, size: number) => void pools.push({ size }),
    } as unknown as Blood;
    const thigh = m.bones.findIndex((b) => b.name === 'thighL');
    layMarks(m, ['seep_thighL', 'seep_nothing'], mats, { id: 8, yaw: 0, scale: 1, time: 4 }, blood);
    expect(gushed).toHaveLength(0);
    expect(sprays).toHaveLength(1);
    expect(sprays[0].at.x).toBeCloseTo(m.bones[thigh].at[0] + 10, 5);
    expect(sprays[0].drops).toBeLessThan(6);
    expect(sprays[0].speed).toBeLessThan(1);
    expect(pools).toHaveLength(1);
    expect(pools[0].size).toBeLessThan(0.5);
  });
});
