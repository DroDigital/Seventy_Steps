/** What is heard of the thing in the night sky (data/claimSound.ts, data/claimSwell.ts, render/audio/claimVoice.ts; docs/SOUND.md, "The voice in the night sky"). */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { BREATH, HUSH, NOTES, STOPS, SUNG } from '../src/data/claimSong';
import { BREATHES, CLAIM_GOES, CLAIM_JOINS, CLAIM_PARTS, CLAIM_PIECES, FIRST_STAR, partAt, swellAt, underAt } from '../src/data/claimSound';
import { CLAIM_SWELL } from '../src/data/claimSwell';
import { createClaimVoice } from '../src/render/audio/claimVoice';
import type { AudioEngine } from '../src/render/audio/engine';
import type { Sampler } from '../src/render/audio/sampler';
import { demoShip } from '../tools/demo/assets';

const DIR = 'public/audio';
const FILES = [...CLAIM_PARTS, ...Object.values(CLAIM_PIECES)].map((p) => p.file);

/** What is told to a level: the last it is to come to, and when. */
class Param {
  value = 1;
  to = 1;
  by = 0;
  cancelScheduledValues(): void {
    this.by = 0;
  }
  setValueAtTime(v: number, at: number): void {
    Object.assign(this, { to: v, by: at });
  }
  linearRampToValueAtTime(v: number, at: number): void {
    Object.assign(this, { to: v, by: at });
  }
  setTargetAtTime(v: number): void {
    this.value = v;
  }
}
class Node {
  gain = new Param();
  pan = new Param();
  frequency = new Param();
  Q = new Param();
  delayTime = new Param();
  playbackRate = new Param();
  threshold = new Param();
  knee = new Param();
  ratio = new Param();
  attack = new Param();
  release = new Param();
  type = '';
  buffer: { file: string; duration: number } | null = null;
  loop = false;
  began: number | null = null;
  from = 0;
  ends = Infinity;
  out: Node | null = null;
  onended: (() => void) | null = null;
  connect(to: Node): Node {
    return (this.out = to);
  }
  disconnect(): void {
    this.out = null;
  }
  start(at: number, from = 0): void {
    [this.began, this.from] = [at, from];
  }
  stop(at: number): void {
    this.ends = at;
  }
}

function sky(o: { loaded?: () => boolean } = {}) {
  const made: Node[] = [];
  const node = (): Node => (made.push(new Node()), made.at(-1)!);
  const ctx = { currentTime: 100, createGain: node, createBiquadFilter: node, createBufferSource: node, createStereoPanner: node, createDynamicsCompressor: node, createDelay: node, createConvolver: node, sampleRate: 200, createBuffer: (_sides: number, length: number) => ({ getChannelData: () => new Float32Array(length) }) };
  const sunk: number[] = [];
  const deep = { node: new Node(), sink: (k: number) => void sunk.push(k) };
  const e = { ctx, deep } as unknown as AudioEngine;
  const sampler = { load: vi.fn(async () => undefined), forget: vi.fn(), buffer: (file: string) => (o.loaded?.() ?? true ? { file, duration: 60 } : null) };
  const voice = createClaimVoice(e, sampler as unknown as Sampler);
  const played = (): Node[] => made.filter((n) => n.began !== null);
  /** Runs the scene's clock from one second to another, a frame at a time, `slow` scene seconds to a real one. */
  const run = (from: number, to: number, slow = 1, frame = 1 / 60): void => {
    for (let s = from; s < to; s += frame * slow) {
      voice.at(s);
      ctx.currentTime += frame;
    }
  };
  /** What still sounds after so many seconds. */
  const sounding = (after = 0): Node[] => played().filter((n) => n.ends > ctx.currentTime + after);
  return { ctx, made, deep, sunk, voice, sampler, played, run, sounding };
}

describe('the recordings', () => {
  it('are all there, are no others, and each is credited', () => {
    const credits = readFileSync(`${DIR}/CREDITS.md`, 'utf8');
    for (const file of FILES) {
      expect(existsSync(`${DIR}/${file}.mp3`), file).toBe(true);
      expect(credits, `${file} is not credited`).toMatch(new RegExp(`^\\| \`${file}\\.mp3\` \\| [^|]{10,} \\| [^|]{20,} \\| \\d{4}-\\d{2}-\\d{2} \\|`, 'm'));
    }
    expect(readdirSync(`${DIR}/claim`).map((f) => `claim/${f.replace(/\.mp3$/, '')}`).sort()).toEqual([...new Set(FILES)].sort());
  });

  it('are with the demo as far as it goes: the whole night, its later hours and the first song after it, and nothing of the Court (2027-01-02)', () => {
    const ships = new Set(demoShip('.', new Set()).files.filter((f) => f.startsWith('audio/claim/')).map((f) => f.slice('audio/'.length, -'.mp3'.length)));
    const { near, cricket, letsGo, answer, couplet1, step1 } = CLAIM_PIECES;
    const wanted = [...CLAIM_PARTS, near, cricket, letsGo, answer, couplet1, step1].map((p) => p.file);
    expect([...ships].sort()).toEqual([...new Set(wanted)].sort());
  });

  it('hold every note of the scene whole, and each part runs on past the beginning of the next', () => {
    for (const note of NOTES) {
      const part = partAt(note.at)!;
      expect(part, `the note at ${note.at}`).not.toBeNull();
      expect(part.from).toBeLessThanOrEqual(note.at);
      expect(Math.min(note.at + note.held, STOPS)).toBeLessThanOrEqual(Math.max(part.from + part.lasts, CLAIM_PARTS[CLAIM_PARTS.indexOf(part) + 1]!.from) + 1e-6);
    }
    for (const [i, part] of CLAIM_PARTS.entries()) {
      const next = CLAIM_PARTS[i + 1];
      expect(part.gain).toBeGreaterThan(0);
      if (next && next.from === part.to) expect(part.from + part.lasts, part.file).toBeGreaterThanOrEqual(next.from + 1);
      else expect(part.from + part.lasts, part.file).toBeGreaterThanOrEqual(part.to);
    }
    expect(CLAIM_PARTS.map((p) => p.from)).toEqual([BREATHES, FIRST_STAR, 18, 34, 42, SUNG[4]!.at, BREATH]);
  });

  it('begin with his own breath, which is held before the first star is heard, and not let go in any of them (2027-01-02)', () => {
    const [his, stars] = CLAIM_PARTS as readonly [(typeof CLAIM_PARTS)[number], (typeof CLAIM_PARTS)[number]];
    expect(his.to).toBeLessThan(stars.from); // (so that she begins of herself, and does not rise over it)
    expect(stars.from - his.to).toBeLessThan(0.1);
    expect(CLAIM_PIECES.letsGo.file).not.toBe(his.file);
    expect(CLAIM_PARTS.some((p) => p.file === CLAIM_PIECES.letsGo.file)).toBe(false); // (that is the scene's to say: tests/claimScene.test.ts)
  });

  it('leave the silence empty: no part, no swell, and the world is under', () => {
    for (let s: number = STOPS; s < BREATH; s += 0.05) {
      expect(partAt(s)).toBeNull();
      for (const of of ['song', 'mutter', 'heart'] as const) expect(swellAt(of, s)).toBe(0);
      expect(underAt(s)).toBe(1);
    }
    expect(partAt(HUSH)?.from).toBe(BREATH);
    expect([underAt(0), underAt(75), underAt(90)]).toEqual([0, 0, 0]);
  });

  it('say how they swell, thirty times a second, from nothing to the most they ever are', () => {
    const seconds = STOPS - CLAIM_SWELL.from;
    for (const list of Object.values(CLAIM_SWELL.of)) {
      expect(list).toHaveLength(seconds * CLAIM_SWELL.rate);
      expect([Math.min(...list), Math.max(...list)]).toEqual([0, 100]);
    }
    expect(swellAt('mutter', 30)).toBe(0); // (it says nothing before it stirs)
    expect(swellAt('song', 20)).toBeGreaterThan(0.05);
    expect(swellAt('song', 53)).toBeGreaterThan(swellAt('song', 30));
  });
});

describe('the scene is heard by its own clock', () => {
  it('each part once, at its beginning, and nothing in the silence', () => {
    const { run, played, sounding } = sky();
    run(0, 55);
    expect(sounding()).toHaveLength(0);
    run(55, 75);
    expect(played().map((n) => n.buffer!.file)).toEqual(CLAIM_PARTS.map((p) => p.file));
    for (const n of played()) expect(n.from).toBeLessThan(0.02);
    expect(sounding()).toHaveLength(0);
  });

  it('stops within fifteen thousandths of a second of the moment they stop, by a quick machine and a slow one', () => {
    for (const frame of [1 / 144, 1 / 60, 1 / 20]) {
      const { ctx, run, played } = sky();
      run(50, STOPS + 0.2, 1, frame);
      const began = 100;
      const last = played().at(-1)!;
      expect(last.out!.gain.to).toBe(0);
      expect(Math.abs(last.out!.gain.by - (began + STOPS - 50))).toBeLessThan(0.015);
      expect(ctx.currentTime).toBeGreaterThan(last.ends - 1);
    }
  });

  it('goes into the midst of a part when the clock has leapt, and plays none of those between', () => {
    const { run, played } = sky();
    run(8, 9);
    run(37, 38);
    expect(played().map((n) => n.buffer!.file)).toEqual(['claim/stars', 'claim/nearer']);
    expect(played()[1]!.from).toBeCloseTo(3, 1);
    expect(played()[0]!.out!.gain.to).toBe(0);
  });

  it('is set right within a part that has got out of step, and not for a trifle', () => {
    const trifle = sky();
    trifle.run(18, 30, 0.98);
    expect(trifle.played()).toHaveLength(1);
    const slow = sky();
    slow.run(18, 30, 0.9);
    expect(slow.played().length).toBeGreaterThan(1);
    expect(slow.played().length).toBeLessThan(6);
    expect(slow.sounding(CLAIM_JOINS.mends + 0.05)).toHaveLength(1);
  });

  it('is heard from where the scene is when a recording comes late', () => {
    let there = false;
    const { run, played } = sky({ loaded: () => there });
    run(18, 21);
    expect(played()).toHaveLength(0);
    there = true;
    run(21, 22);
    expect(played()).toHaveLength(1);
    expect(played()[0]!.from).toBeCloseTo(3, 1);
  });

  it('holds its breath while the clock stands, and goes on from there', () => {
    const { ctx, voice, run, played, sounding } = sky();
    run(20, 22);
    for (let i = 0; i < 60; i++) {
      voice.at(22);
      ctx.currentTime += 1 / 60;
    }
    expect(sounding()).toHaveLength(0);
    run(22, 23);
    expect(played()).toHaveLength(2);
    expect(played()[1]!.from).toBeCloseTo(4, 1);
  });

  it('is let go of by whoever looks away, all of it within 0.4 s, and comes back only with the scene from its beginning', () => {
    const { ctx, voice, run, played, sounding, sunk } = sky();
    run(30, 35);
    voice.away();
    expect(CLAIM_GOES.away).toBeLessThan(0.4);
    expect(sounding(0.4)).toHaveLength(0);
    for (const n of played()) expect([n.out!.gain.to, n.out!.gain.by <= ctx.currentTime + 0.4]).toEqual([0, true]);
    expect([voice.under, sunk.at(-1)]).toEqual([0, 0]);
    const before = played().length;
    run(35, 40);
    expect(played()).toHaveLength(before);
    expect(voice.under).toBe(0);
    run(0, 8);
    expect(played()).toHaveLength(before + 2); // (his breath, and the stars)
  });
});

describe('what is sung outside the scene', () => {
  it('is heard once by its name, past the world that is under; a flute goes round until it is let go', () => {
    const { ctx, deep, voice, played } = sky();
    voice.sing('couplet3', { gain: 0.5, pan: -2 });
    const still = voice.sing('fluteThree', { lowpass: 2000 });
    const [couplet, flute] = played();
    expect([couplet!.buffer!.file, couplet!.loop]).toEqual(['claim/couplet3', false]);
    expect(couplet!.out!.gain.value).toBeCloseTo(CLAIM_PIECES.couplet3.gain / 2);
    expect(couplet!.out!.out!.pan.value).toBe(-1);
    expect(couplet!.out!.out!.out).toBe(deep.node);
    expect([flute!.loop, flute!.ends]).toEqual([true, Infinity]);
    still(1);
    expect(flute!.ends).toBeCloseTo(ctx.currentTime + 1, 1);
  });

  it('is heard from where it stands now, and duller from behind him', () => {
    const { voice, played } = sky();
    const song = voice.sing('couplet1', { pan: 0.5, lowpass: 18000 });
    const dull = played()[0]!.out!;
    const side = dull.out!.out!;
    expect([side.pan.value, dull.frequency.value]).toEqual([0.5, 18000]);
    song.from(-0.25, 5000);
    expect([side.pan.value, dull.frequency.value]).toEqual([-0.25, 5000]);
  });

  it('is as loud as it is from there, and keeps what it is not told anew (2027-01-02)', () => {
    const { voice, played } = sky();
    const flute = voice.sing('fluteA', { gain: 0.4, pan: 0, lowpass: 4000 });
    const dull = played()[0]!.out!;
    const level = dull.out!;
    flute.from(0.3, undefined, 0.8);
    expect(level.gain.value).toBeCloseTo(CLAIM_PIECES.fluteA.gain * 0.8);
    expect([level.out!.pan.value, dull.frequency.value]).toEqual([0.3, 4000]);
    flute.from(0.3);
    expect(level.gain.value).toBeCloseTo(CLAIM_PIECES.fluteA.gain * 0.8);
    flute(1);
    flute.from(-1, 500, 0.1); // (it has been let go: nothing of it is moved any more)
    expect(level.out!.pan.value).toBe(0.3);
  });

  it('runs down when whoever it was piped for sleeps: deeper and deeper, still heard while it does so, and then it is over (2027-01-02)', () => {
    const { ctx, voice, played } = sky();
    const three = voice.sing('fluteThree');
    const src = played()[0]!;
    const told: [what: string, to: number, by: number][] = [];
    const level = src.out!;
    for (const [what, p] of [['loud', level.gain], ['pitch', src.playbackRate]] as const) {
      const ramp = p.linearRampToValueAtTime.bind(p);
      p.linearRampToValueAtTime = (v, at) => (told.push([what, v, at - ctx.currentTime]), ramp(v, at));
    }
    const full = level.gain.value;
    three(3.2, 0.7);
    expect(told.filter(([what]) => what === 'pitch').map(([, to, by]) => [to, Number(by.toFixed(2))])).toEqual([[0.7, 3.2]]);
    const loud = told.filter(([what]) => what === 'loud');
    expect(loud).toHaveLength(2);
    expect(loud[0]![1]).toBeGreaterThan(full * 0.6); // (past the middle of it one still hears it sink)
    expect(loud[0]![2]).toBeGreaterThan(1.6);
    expect([loud[1]![1], Number(loud[1]![2].toFixed(2))]).toEqual([0, 3.2]);
    expect(src.ends - ctx.currentTime).toBeCloseTo(3.2, 1);
  });

  it('whoever is only let go keeps the pitch they had', () => {
    const { voice, played } = sky();
    const song = voice.sing('couplet1');
    const ramps = vi.spyOn(played()[0]!.playbackRate, 'linearRampToValueAtTime');
    song(0.3);
    expect(ramps).not.toHaveBeenCalled();
  });

  it('goes on from where the song is by then, if its recording comes late; and is not heard at all once that is over', async () => {
    let there = false;
    let since = 0;
    const { voice, played } = sky({ loaded: () => there });
    voice.sing('couplet2', { since: () => since });
    [there, since] = [true, 1.5];
    await Promise.resolve();
    await Promise.resolve();
    expect(played().map((n) => n.from)).toEqual([1.5]);
    voice.sing('couplet2', { since: () => 61 });
    expect(played()).toHaveLength(1);
  });

  it('is fetched first if it is not there yet, and not heard at all if it was let go meanwhile', async () => {
    let there = false;
    const { voice, sampler, played } = sky({ loaded: () => there });
    voice.sing('step2');
    voice.sing('step3')();
    there = true;
    await Promise.resolve();
    await Promise.resolve();
    expect(sampler.load).toHaveBeenCalledWith(['claim/step2']);
    expect(played().map((n) => n.buffer!.file)).toEqual(['claim/step2']);
  });
});
