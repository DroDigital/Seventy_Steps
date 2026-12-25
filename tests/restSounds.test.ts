/**
 * What a body does of itself is heard as it is seen (2026-12-25, asked for: "fix all the boss sounds that are not synced with their visible
 * motion"): the sounds its clips mark on the loop it stands in, on the one it turns by (either way round), under a stoop and in a wound's
 * flinch are each passed by the game's own player on the frame drawn, once for each time that frame comes round, and at no other time.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AT_REST, CLIP_SOUNDS } from '../src/data/creatureFoley';
import { createCreatureFoley } from '../src/render/audio/creatureFoley';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { layMarks, MODEL_MARKS } from '../src/render/models/modelMarks';
import { createModelPlayer, stoopSeconds, type HurtSide, type PlayInput } from '../src/render/models/modelPlayer';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const MODELS = readdirSync(DIR).filter((f) => f.endsWith('.s7m')).map((f) => {
  const b = readFileSync(join(DIR, f));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
});
const SOUND = /^(snd_|land\d_)/;
const soundsOf = (c: ModelClip | undefined): [name: string, at: number][] => (c ? Object.entries(c.markers).flatMap(([n, at]) => (SOUND.test(n) ? at.map((f): [string, number] => [n, f]) : [])) : []);
const base = (name: string): string => name.split('@')[0];
const stageOf = (name: string): number => Number(name.split('@')[1] ?? 0);
const bearing = (loop: string): { m: CreatureModel; c: ModelClip }[] => MODELS.flatMap((m) => [...m.clips.values()].filter((c) => base(c.name) === loop && soundsOf(c).length).map((c) => ({ m, c })));
const DT = 1 / 60;
const still = (time: number, more: Partial<PlayInput> = {}): PlayInput => ({ time, dt: DT, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0, ...more });

describe('what a body does of itself is heard as it is seen', () => {
  it('standing: each sound its loop marks, on its frame, as often as it comes round, and told to be of its rest', () => {
    const standing = bearing('idle');
    expect(new Set(standing.map(({ m }) => m.id)).size).toBeGreaterThan(30);
    for (const { m, c } of standing) {
      const player = createModelPlayer(m);
      const stage = stageOf(c.name);
      const heard: [string, number][] = [];
      const first = 60;
      for (let f = first; f < first + 60 + c.frames; f++) {
        player.update(still(f / 60, { stage }), (name, _clip, rest) => {
          if (!SOUND.test(name)) return;
          expect(rest, `${m.id} ${name}`).toBe(true);
          if (f >= first + 60) heard.push([name, f % c.frames]);
        });
      }
      const near = (a: number, b: number): boolean => Math.min(Math.abs(a - b), c.frames - Math.abs(a - b)) <= 1.01;
      expect(heard.length, `${m.id} ${c.name}`).toBe(soundsOf(c).length);
      for (const [name, at] of soundsOf(c)) expect(heard.some(([n, f]) => n === name && near(f, at)), `${m.id} ${c.name} ${name} at ${at}`).toBe(true);
    }
  });

  it('turning: each sound of its turn loop once for each round of it, to the left and to the right', () => {
    const turners = bearing('turn');
    expect(turners.length).toBeGreaterThan(25);
    for (const { m, c } of turners) {
      for (const way of [1, -1]) {
        const player = createModelPlayer(m);
        const stage = stageOf(c.name);
        let heard = 0;
        const [steps, rounds] = [240, 2];
        const turned = (way * rounds * (c.stride || 1)) / steps;
        const quick = Math.max(1, 1.2 / (Math.abs(turned) * 60)); // (turned at a rate at which it is seen to turn, whatever the length of its loop)
        for (let f = 0; f < 60 + steps; f++) player.update(still(1 + (f * DT) / quick, { dt: DT / quick, stage, turned }), (name) => f >= 60 && SOUND.test(name) && heard++);
        expect(Math.abs(heard - rounds * soundsOf(c).length), `${m.id} ${c.name}, way ${way}: ${heard}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('still: nothing of its turn; walking: nothing of its rest; and nothing for the time it was not drawn', () => {
    for (const { m } of bearing('turn')) {
      const own = new Set(soundsOf(m.clips.get('turn')).map(([n]) => n));
      for (const [n] of soundsOf(m.clips.get('idle'))) own.delete(n);
      const player = createModelPlayer(m);
      for (let f = 0; f < 240; f++) player.update(still(1 + f / 60), (name) => expect(own.has(name), `${m.id} ${name}`).toBe(false));
    }
    for (const { m, c } of bearing('idle')) {
      if (stageOf(c.name)) continue;
      const player = createModelPlayer(m);
      for (let f = 0; f < 240; f++) player.update(still(1 + f / 60, { travelled: 4 / 60 }), (_name, _clip, rest) => expect(rest ?? false, m.id).toBe(false));
      const away = createModelPlayer(m);
      const passed: string[] = [];
      away.update(still(1), (name) => passed.push(name));
      away.update(still(41.3), (name) => passed.push(name));
      expect(passed, m.id).toEqual([]);
    }
  });

  it('a wound: each sound of its flinch once, as it is thrown back; again for the next wound', () => {
    const flinches = MODELS.flatMap((m) => [...m.clips.values()].filter((c) => base(c.name).startsWith('hurt_') && soundsOf(c).length).map((c) => ({ m, c })));
    expect(flinches.length).toBeGreaterThan(15);
    for (const { m, c } of flinches) {
      const player = createModelPlayer(m);
      const stage = stageOf(c.name);
      const heard: string[] = [];
      for (let f = 0; f < 30; f++) player.update(still(1 + f / 60, { stage }));
      for (const at of [1.5, 3]) {
        player.hurt(base(c.name).slice(5) as HurtSide, at);
        for (let f = 0; f < 40; f++) player.update(still(at + f / 60, { stage }), (name, _clip, rest) => SOUND.test(name) && !rest && heard.push(name));
      }
      expect(heard.sort(), `${m.id} ${c.name}`).toEqual([...soundsOf(c), ...soundsOf(c)].map(([n]) => n).sort());
    }
  });

  it('a colossus stooping: its joint is heard as it comes down, once, and again only the next time', () => {
    const stoopers = bearing('stoop');
    expect(stoopers.length).toBeGreaterThan(0);
    for (const { m, c } of stoopers) {
      const player = createModelPlayer(m);
      const [down, up] = stoopSeconds(c);
      const heard: number[] = [];
      let time = 1;
      const run = (seconds: number, stoop: boolean): void => {
        for (let f = 0; f < seconds * 60; f++) player.update(still((time += DT), { stoop, travelled: 0 }), (name, _clip, rest) => SOUND.test(name) && !rest && heard.push(time));
      };
      run(1.37, false); // (whatever its loop's clock says then)
      const began = time;
      run(down + 0.2, true);
      expect(heard.length, m.id).toBe(soundsOf(c).length);
      expect(heard[0] - began).toBeLessThan(down);
      run(up + 0.5, false);
      run(down + 0.2, true);
      expect(heard.length).toBe(2 * soundsOf(c).length);
    }
  });

  it('what its rest marks is played softer than the same in a blow, and gives way to the blows when the voices are taken', () => {
    const m = MODELS.find((x) => x.id === 'azathoth')!;
    const mats = new Float32Array(m.bones.length * 12);
    const gains: number[] = [];
    let taken = false;
    const foley = createCreatureFoley((_, __, ___, o) => gains.push(o.gain) > 0, () => taken);
    const lay = (time: number, rest: boolean): void => {
      layMarks(m, ['snd_drum'], mats, { id: 3, yaw: 0, scale: 1, time }, undefined, new Set(rest ? ['snd_drum'] : []));
      foley.update(time);
    };
    MODEL_MARKS.last.length = 0;
    lay(10, false);
    lay(11, true);
    const { gain } = CLIP_SOUNDS.azathoth.drum;
    expect(gains).toEqual([gain, gain * AT_REST]);
    taken = true;
    lay(12, true);
    expect(gains.length).toBe(2);
    lay(13, false);
    expect(gains.length).toBe(3);
  });
});
