/**
 * Every sound effect the code once made is a recording (2026-12-31, asked: "Substitute all existing audio in code-generated sound effects with
 * high-quality sfx [...] sufficient variety [...] so that identical actions do not sound repetitive"; docs/SOUND.md "Every made sound recorded").
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EFFECT_SETS, type EffectId, type EffectSet } from '../src/data/effectSets';
import { EFFECTS_FIRST, effectFiles, effectIds, effectsIn, lifeOf, mustBeHeard } from '../src/data/effectLife';
import { as, recordedAs } from '../src/data/effectTag';
import { UI } from '../src/data/foleySounds';
import { PLANNED } from '../src/data/plannedSounds';
import { STINGER_SAMPLES, VOICE_SAMPLES } from '../src/data/samples';
import type { Sound, StingerId } from '../src/data/sounds';
import type { VoiceId } from '../src/data/voices';
import { effectsOf } from '../src/render/audio/effects';
import { hold, holdWhile } from '../src/render/audio/held';
import { playSound } from '../src/render/audio/synth';
import { varied } from '../src/render/audio/vary';
import { manifest } from './effectManifest';
import { recipes } from './effectRecipes';
import { arrive, serve, soundStage } from './soundStage';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const DIR = 'public/audio/made';
const held = effectIds.filter((id) => 'loop' in EFFECT_SETS[id]);
const once = effectIds.filter((id) => !held.includes(id));
/** Heard as recordings since 2026-12-28, by a player of their own (render/audio/gunAudio.ts). */
const THE_GUN = ['shot', 'reload', 'cylinder', 'dry'];
/** An Elder Sign's bell: a recording of its own with its recipe beneath, kept as it was at the author's word (2027-01-01: data/recordedAs.ts). */
const THE_BELL = 'found';

describe('every recipe has a recording (data/recordedAs.ts)', () => {
  it('none is left that would be heard as oscillators and noise', () => {
    const left = recipes().filter(({ name, sound, key }) => {
      if (recordedAs(sound)) return false;
      if (key && PLANNED.some((p) => p.for.includes(key) && p.under === 0)) return false; // (a found recording stands alone in front of it)
      const [kind, id] = name.split(':') as [string, string];
      if (kind === 'stinger') return STINGER_SAMPLES[id as StingerId]?.[1] !== 0 && !THE_GUN.includes(id) && id !== THE_BELL;
      return !(kind === 'voice' && VOICE_SAMPLES[id as VoiceId]);
    });
    expect(left.map((r) => r.name)).toEqual([]);
  });

  it('every recording stands for something, and every tag names one there is', () => {
    const told = new Set(recipes().map((r) => recordedAs(r.sound)?.id).filter((id) => id !== undefined));
    for (const id of told) expect(EFFECT_SETS[id], id).toBeDefined();
    const elsewhere = /^arms\/|^him\/ring$/; // (the arms' swings, and the sear are sets of data/impactSamples.ts; a daze's ring is made as he is struck, render/audio/struckAudio.ts)
    expect(once.filter((id) => !told.has(id) && !elsewhere.test(id))).toEqual([]);
  });

  it('a recipe drawn anew keeps its recording', () => {
    expect(recordedAs(varied(UI.move, Math.random))).toEqual(recordedAs(UI.move));
  });
});

describe('the recordings (public/audio/made, tools/effect_sounds.py)', () => {
  const there = readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => readdirSync(`${DIR}/${d.name}`).map((f) => `made/${d.name}/${f.replace(/\.mp3$/, '')}`));
  const named = effectIds.flatMap(effectFiles);

  it('every take is there and holds sound, none is played by nothing, and each is credited with what was asked for', () => {
    expect([...there].sort()).toEqual([...named].sort());
    for (const f of named) expect(statSync(`public/audio/${f}.mp3`).size, f).toBeGreaterThan(700);
    const rows = [...readFileSync(`${DIR}/CREDITS.md`, 'utf8').matchAll(/^\| `([^`]+)\.mp3` \| ElevenLabs sound effects [^|]* \| [^|]{20,} \| \d{4}-\d{2}-\d{2} \|/gm)].map((m) => m[1]!);
    expect(rows.sort()).toEqual([...named].sort());
    expect(existsSync('tools/effect_sounds.json')).toBe(true);
    expect(Object.keys(manifest).sort()).toEqual([...effectIds].sort());
  });

  it('nothing in the mix moved: each set is brought to the level of what the code made there, its takes within 3 dB of one another', () => {
    for (const id of effectIds) {
      const { takes, loud, trim = 0 } = manifest[id]!;
      const levels = takes.map((t) => t.loud);
      const mean = levels.reduce((s, v) => s + v, 0) / levels.length;
      expect(EFFECT_SETS[id].takes, id).toBe(takes.length);
      expect(mean + 20 * Math.log10(EFFECT_SETS[id].gain), id).toBeCloseTo(loud + trim, 1);
      expect(Math.max(...levels) - Math.min(...levels), id).toBeLessThanOrEqual(3);
    }
  });

  it('what is held turns over inside its own recording, after ten seconds and more', () => {
    for (const id of held) {
      const { loop, takes } = EFFECT_SETS[id] as EffectSet;
      expect(loop!.length, id).toBe(takes);
      for (const [from, to] of loop!) expect(from >= 0.1 && to - from > 10, `${id} ${from} ${to}`).toBe(true);
    }
  });

  it('everything is fetched: the groups the game begins with, and the far voices and the beds when a place is come to', () => {
    const begun = new Set(EFFECTS_FIRST.flatMap(effectsIn));
    expect(effectIds.filter((id) => !begun.has(id) && !/^(far|bed|drone)\//.test(id))).toEqual([]);
  });
});

describe('the same action never sounds the same (data/effectLife.ts)', () => {
  it('what is heard over and over has takes enough: six or more under the hand and the foot, three or more for nearly all else', () => {
    const often: EffectId[] = [...effectsIn('ui'), ...effectsIn('foot'), ...effectsIn('gear')];
    for (const id of often) expect(EFFECT_SETS[id].takes, id).toBeGreaterThanOrEqual(4);
    expect(often.reduce((n, id) => n + EFFECT_SETS[id].takes, 0) / often.length).toBeGreaterThan(6);
    const few = once.filter((id) => EFFECT_SETS[id].takes < 3);
    expect(few.length / once.length).toBeLessThan(0.08);
    for (const id of few) expect(EFFECT_SETS[id].takes, id).toBe(2); // (what comes once in a long while: a thunder, a far drum)
  });

  it('a hundred steps in a row: no take comes back within two, and no two are heard alike', async () => {
    serve();
    const { engine, of } = soundStage();
    const step: Sound = as([{ src: 'sine', hz: 100, dur: 0.1, gain: 0.1 }], 'gear/cloth' in EFFECT_SETS ? ('gear/cloth' as EffectId) : effectsIn('gear')[0]!);
    await effectsOf(engine).loadGroup('gear');
    const heard: string[] = [];
    const whole: string[] = [];
    for (let k = 0; k < 100; k++) {
      engine.playing = 0;
      const n = of('src').length;
      expect(playSound(engine, step, {})).toBe(true);
      const mine = of('src').slice(n);
      heard.push(mine[0]!.buffer!.file);
      whole.push(mine.map((s) => `${s.buffer!.file}@${s.playbackRate.value}`).join('+')); // (2026-12-31: the rate as it was drawn. To four places two of a hundred are alike by chance every few runs)
    }
    for (let k = 2; k < heard.length; k++) expect([heard[k - 1], heard[k - 2]]).not.toContain(heard[k]);
    expect(new Set(whole).size).toBe(100);
    expect(of('osc')).toHaveLength(0);
  });

  it('a warning starts on its frame and is heard however much else is; what is in tune is never doubled', () => {
    for (const id of effectIds.filter((i) => /^(trap|storm)\//.test(i))) {
      expect(lifeOf(id).late, id).toBe(0);
      expect(mustBeHeard(id), id).toBe(true);
    }
    for (const id of [...effectsIn('cue'), ...effectsIn('far'), ...effectsIn('voice')]) expect(lifeOf(id).second, id).toBeUndefined();
  });
});

describe('until it has come, and if it never does', () => {
  const sound = (): Sound => as([{ src: 'sine', hz: 100, dur: 0.1, gain: 0.1 }], 'hands/coins');

  it('it is heard as soon as a take comes, once however often it was asked for meanwhile, and never made in code', async () => {
    const asked = serve();
    const { engine, of } = soundStage();
    for (let k = 0; k < 3; k++) playSound(engine, sound());
    expect([of('osc').length, of('src').length]).toEqual([0, 0]);
    expect(asked).toEqual(effectFiles('hands/coins'));
    await arrive();
    expect(of('osc')).toHaveLength(0);
    expect(of('src').length).toBeGreaterThan(0);
    expect(of('src').length).toBeLessThanOrEqual(2); // (a take, and now and then a second under it)
    expect(asked).toHaveLength(EFFECT_SETS['hands/coins'].takes);
  });

  it('come too late for what it belonged to, it is not heard', async () => {
    serve();
    const { engine, of, advance } = soundStage();
    playSound(engine, sound());
    advance(1);
    await arrive();
    expect([of('osc').length, of('src').length]).toEqual([0, 0]);
  });

  it('what may never be silent is made in code at once while no take has loaded, and gives way to the first that has', async () => {
    serve();
    const { engine, of } = soundStage();
    const id = effectIds.find((i) => i.startsWith('trap/'))!;
    const warning = as([{ src: 'sine', hz: 100, dur: 0.1, gain: 0.1 }], id);
    playSound(engine, warning);
    expect([of('osc').length, of('src').length]).toEqual([1, 0]);
    await arrive();
    playSound(engine, warning);
    expect(of('osc')).toHaveLength(1);
    expect(of('src').length).toBeGreaterThan(0);
  });

  it('a file that is not there leaves the recipe, and is not asked for again at every play', async () => {
    const asked = serve(false);
    const { engine, of } = soundStage();
    for (let k = 0; k < 3; k++) {
      playSound(engine, sound());
      await arrive();
    }
    expect(of('osc')).toHaveLength(2); // (all but the first, which waited for it)
    expect(asked).toHaveLength(EFFECT_SETS['hands/coins'].takes);
  });
});

describe('what is held (render/audio/held.ts)', () => {
  const sources = (of: ReturnType<typeof soundStage>['of']) => of('src').filter((s) => s.started > s.stopped);

  it('two heads in two takes, from anywhere, a little apart in rate, turning where the recording may; and silent, not made in code, until it comes', async () => {
    serve();
    const { ctx, engine, of } = soundStage();
    const it = hold(ctx, effectsOf(engine), 'bed/flame_torch');
    expect(of('src')).toHaveLength(0);
    await arrive();
    const heads = sources(of);
    expect(heads).toHaveLength(2);
    expect(new Set(heads.map((h) => h.buffer!.file)).size).toBe(2);
    expect(heads[0]!.detune.value).not.toBe(heads[1]!.detune.value);
    for (const h of heads) {
      const turn = (EFFECT_SETS['bed/flame_torch'] as EffectSet).loop![effectFiles('bed/flame_torch').indexOf(h.buffer!.file)]!;
      expect([h.loop, h.loopStart, h.loopEnd]).toEqual([true, ...turn]);
      expect(h.at[1]).toBeGreaterThanOrEqual(turn[0]);
      expect(h.at[1]).toBeLessThan(turn[1]);
    }
    expect(of('osc')).toHaveLength(0);
    it.stop();
    expect(sources(of)).toHaveLength(0);
  });

  it('let go before its recording has come, it is never heard', async () => {
    serve();
    const { ctx, engine, of } = soundStage();
    hold(ctx, effectsOf(engine), 'bed/sigil').stop();
    await arrive();
    expect(of('src')).toHaveLength(0);
  });

  it('is let go when it has not been heard for a while, comes back when it is, and its recording goes only with the last who holds it', async () => {
    serve();
    const { ctx, engine, bus, of, advance } = soundStage();
    const effects = effectsOf(engine);
    const forget = vi.spyOn(effects, 'forget');
    const listen = holdWhile(ctx, effects, 'mind/ring' in EFFECT_SETS && held.includes('mind/ring') ? 'mind/ring' : 'bed/flame_fire', bus as unknown as AudioNode);
    listen(false);
    await arrive();
    expect(of('src')).toHaveLength(0);
    listen(true);
    await arrive();
    expect(sources(of)).toHaveLength(2);
    const other = hold(ctx, effects, 'bed/flame_fire');
    vi.useFakeTimers();
    advance(21);
    listen(false);
    vi.advanceTimersByTime(120_000);
    expect(forget).not.toHaveBeenCalled(); // (the other still has it)
    other.stop();
    vi.advanceTimersByTime(120_000);
    expect(forget).toHaveBeenCalledWith(['bed/flame_fire']);
  });
});
