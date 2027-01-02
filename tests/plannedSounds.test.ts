import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { TIMBRE } from '../src/data/attackSounds';
import { DOOR_LOOKS } from '../src/data/doors';
import { materialOf } from '../src/data/doorSounds';
import { ACTS, HANDS } from '../src/data/foleySounds';
import { PLANNED } from '../src/data/plannedSounds';
import { PLANNED_SETS, RECORDED_FOR, recipeShare, setOf } from '../src/data/samples';
import { SAMPLE_LEVELS } from '../src/data/sampleLevels';
import { SHUT_INS } from '../src/data/shutIns';
import { takeTrims } from '../src/data/takeTrim';
import { CRASHES, createCompanySound, type Crash } from '../src/render/company/companySound';
import type { GameAudio } from '../src/render/audio/gameAudio';
import { placeSound } from '../src/render/audio/cues';
import { createSampler, setFiles } from '../src/render/audio/sampler';
import type { AudioEngine } from '../src/render/audio/engine';
import { AGAINST } from '../src/systems/againstSong';

const MATERIALS = [...new Set(Object.values(DOOR_LOOKS).map((l) => materialOf(l!)))];

describe('the recordings the game is ready for (data/plannedSounds.ts; round 40)', () => {
  it('each has a distinct set, a distinct file, a prompt in the form Suno Sounds reads, and a length that is a length', () => {
    expect(new Set(PLANNED.map((p) => p.id)).size).toBe(PLANNED.length);
    expect(new Set(PLANNED.map((p) => p.file)).size).toBe(PLANNED.length);
    for (const p of PLANNED) {
      expect(p.takes, p.id).toBeGreaterThanOrEqual(2); // a set of one plays the same take twice running
      expect(p.gain > 0 && p.gain <= 1, p.id).toBe(true);
      const most = p.for.every((k) => k.startsWith('company:')) ? 17 : 5; // (a prayer, a hymn and a street full of cats are as long as they are: 2027-01-02)
      expect(p.seconds[0] > 0 && p.seconds[0] < p.seconds[1] && p.seconds[1] <= most, p.id).toBe(true);
      expect(p.prompt, p.id).toMatch(/perspective/);
      expect(p.prompt, p.id).toMatch(/\d(\.\d)? seconds? duration/);
      expect(p.prompt, p.id).toMatch(/no music/);
      expect(p.prompt.length, p.id).toBeLessThan(300);
    }
  });

  it('answers recipes that exist: every door of every material, open and shut, and the hands, the mist, the acts and the horrors\' blows it names', () => {
    for (const motif of Object.keys(TIMBRE)) for (const what of ['land', 'burst', 'loose']) expect(RECORDED_FOR[`atk:${what}:${motif}`], `atk:${what}:${motif}`).toBeDefined(); // every element's landing, burst and throw is recorded (round 59)
    for (const m of MATERIALS) for (const way of ['open', 'close']) expect(RECORDED_FOR[`door:${m}:${way}`], `door:${m}:${way}`).toBeDefined();
    for (const p of PLANNED) {
      for (const key of p.for) {
        const [kind, name] = key.split(':');
        if (kind === 'hands') expect(name in HANDS, key).toBe(true);
        else if (kind === 'act') expect(name in ACTS, key).toBe(true);
        else if (kind === 'mist') expect(['pass', 'close'], key).toContain(name);
        else if (kind === 'company') expect(key.slice(8) in CRASHES || ['purr', 'purrs', 'purrs:long', 'spit', 'dog', 'stirs', 'prayer', 'prayer:mazurewicz', 'prayer:herrero', 'hymn'].includes(key.slice(8)), key).toBe(true); // (that each is asked for is held below)
        else if (kind === 'mount') expect(key, key).toMatch(/^mount:(grey|automobile):[a-z]+$/); // (that the ride plays each is held by tests/mountAudio.test.ts)
        else if (kind === 'atk') { // a horror's blow, by its element (round 59): a recipe attackAudio.ts plays under that key
          const [, what, motif] = key.split(':');
          expect(['land', 'burst', 'loose'], key).toContain(what);
          expect(Object.keys(TIMBRE), key).toContain(motif);
        } else expect(kind, key).toBe('door');
      }
    }
    expect(Object.keys(RECORDED_FOR).length).toBe(PLANNED.reduce((n, p) => n + p.for.length, 0)); // (no recipe has two recordings)
  });

  it('whatever keeps him company asks for each of its recordings, and for no other: whose door it is says in which tongue is prayed, and how long they are about him how long they purr (2027-01-02)', () => {
    const asked = new Set<string>();
    const far: number[] = []; // how loud each voice behind a door still is at the farthest door it may come from
    const recipe = (key: string, _: unknown, o: { range: number }): boolean => {
      if (/prayer|hymn/.test(key)) far.push(placeSound({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: AGAINST.door, y: 0, z: 0 }, o.range).gain);
      return !!asked.add(key);
    };
    const audio = { recipe, sampleAt: () => true, cry: () => undefined } as unknown as GameAudio;
    const s = createCompanySound(audio);
    const at = { x: 0, y: 0, z: 0 };
    s.cat('purr', at, 0.5);
    s.cat('spit', at, 0.5);
    s.purrs(15.4);
    s.purrs(4.6);
    for (const what of Object.keys(CRASHES)) s.crash(what as Crash, at);
    s.dog(at, 1);
    s.stirs([], at);
    for (const who of ['mazurewicz', 'herrero', 'ammi', null]) for (const what of ['prayer', 'hymn'] as const) s.behindDoor(what, at, who);
    expect([...asked].sort()).toEqual(PLANNED.flatMap((p) => p.for.filter((k) => k.startsWith('company:'))).sort());
    expect(far).toHaveLength(8);
    for (const k of far) expect(k).toBeGreaterThan(0.3); // (within some 10 dB of a voice close by: the words under it say that it is loud)
    for (const who of ['mazurewicz', 'herrero']) expect(SHUT_INS.some((w) => w.id === who), who).toBe(true); // (they are still behind a door)
  });

  it('the frost, star and eye casters each throw and strike with a recording of their own (round 68: they shared the generic throw and the arcane impact)', () => {
    const own = (motif: string): string[] => ['loose', 'land', 'burst'].map((w) => RECORDED_FOR[`atk:${w}:${motif}`]!);
    expect(own('frost')[0]).toBe('atkFrostCast');
    expect(own('star')).toEqual(['atkStarCast', 'atkStarHit', 'atkStarHit']);
    expect(own('eye')).toEqual(['atkEyeCast', 'atkEyeHit', 'atkEyeHit']);
    const casts = ['loose:flame', 'loose:frost', 'loose:star', 'loose:eye', 'loose:glyph'].map((k) => RECORDED_FOR[`atk:${k}`]);
    expect(new Set(casts).size).toBe(casts.length); // no two of these elements are thrown with the same sound
  });

  it('a motion of fixed length is fit to it: every door, and the mist wall', () => {
    for (const p of PLANNED) {
      const timed = p.for.some((k) => k.startsWith('door:') || k === 'mist:pass');
      expect(!!p.fit, p.id).toBe(timed);
    }
  });

  it('every set that is there has all its takes, is levelled in its class\'s window, and has a peak under full scale', () => {
    const windows: Record<string, readonly [number, number]> = { door: [-34, -16], hands: [-38, -18], mist: [-34, -18], act: [-50, -28], mount: [-26, -14], atk: [-34, -14], company: [-42, -15] }; // (company's: from a bell that stirs on a strap to somebody who wants to drown the sky)
    for (const p of PLANNED) {
      const present = Array.from({ length: p.takes }, (_, k) => `${p.file}${k + 1}`).filter((f) => existsSync(`public/audio/sfx/${f}.mp3`));
      if (!present.length) continue;
      expect(present.length, `${p.id} lacks takes`).toBe(p.takes);
      const kind = p.for[0].startsWith('door') ? 'door' : p.for[0].startsWith('mist') ? 'mist' : p.for[0].startsWith('act') ? 'act' : p.for[0].startsWith('mount') ? 'mount' : p.for[0].startsWith('atk') ? 'atk' : p.for[0].startsWith('company') ? 'company' : 'hands';
      const class_ = Math.min(1, p.for.includes('act:gulp') ? 1 : kind === 'mist' ? 0.4 : kind === 'act' ? 0.5 : 1); // (what the recipe's own gain makes of it: gameAudio.ts)
      for (const f of present) {
        const l = SAMPLE_LEVELS[`sfx/${f}`];
        const eff = l.rms + takeTrims(PLANNED_SETS[p.id])[f] + 20 * Math.log10(p.gain * class_); // (as it plays: levelled to its set's mean)
        expect(eff, `${f} (${eff.toFixed(1)} dB)`).toBeGreaterThan(windows[kind][0]);
        expect(eff, `${f} (${eff.toFixed(1)} dB)`).toBeLessThan(windows[kind][1]);
        expect(l.peak + takeTrims(PLANNED_SETS[p.id])[f] + 20 * Math.log10(p.gain), f).toBeLessThanOrEqual(0);
        if (p.fit) expect(l.sec, `${f} is too long to fit its motion (made ${p.seconds[0]}–${p.seconds[1]} s)`).toBeLessThan(p.seconds[1] * 1.7);
      }
    }
  });

  it('a horse\'s voice, a wagon\'s knock, a motor car\'s crank and whoever keeps him company stand alone in front of their recipes, and every other recording keeps a third of its recipe beneath it (round 59)', () => {
    const horse = PLANNED.filter((p) => p.for.every((k) => /^(mount|company):/.test(k))); // (and so do the wagon's and the motor car's: 2026-12-23; and the kitten's, the dog's and the voices' behind a door: 2027-01-02)
    expect(horse.map((p) => p.id).sort()).toEqual(['carBrake', 'carPop', 'carShift', 'carStart', 'carStop', 'companyDog', 'companyHymn', 'companyPail', 'companyPan', 'companyPot', 'companyPrayer', 'companyPrayerPolish', 'companyPrayerSpanish', 'companyPurr', 'companyPurrs', 'companyPurrsLong', 'companySpit', 'companyStirs', 'horseBlow', 'horseHarness', 'horseSnort', 'horseWhicker', 'horseWhinny', 'wagonCreak', 'wagonKnock', 'wagonRattle']);
    for (const p of horse) {
      expect(p.under, p.id).toBe(0);
      expect(recipeShare(p.id, true), p.id).toBe(0); // a synthesised nicker under a real whinny would only muddy it
      expect(recipeShare(p.id, false), p.id).toBe(1); // and where the file has not loaded the recipe plays as before
    }
    for (const p of PLANNED.filter((q) => !horse.includes(q))) expect(recipeShare(p.id, true), p.id).toBeCloseTo(0.33, 9);
    expect(recipeShare(undefined, false)).toBe(1);
    expect(recipeShare(undefined, true)).toBe(1); // (no recording of it: nothing to stand in front of)
  });

  it('plays only the files that are there: a planned set is not asked for before it is recorded', () => {
    const present = PLANNED.filter((p) => existsSync(`public/audio/sfx/${p.file}1.mp3`));
    const asked = setFiles(Object.values(PLANNED_SETS));
    expect(asked.length).toBe(present.reduce((n, p) => n + p.takes, 0) - present.reduce((n, p) => n + Array.from({ length: p.takes }).filter((_, k) => !SAMPLE_LEVELS[`sfx/${p.file}${k + 1}`]).length, 0));
    expect(setFiles([{ files: ['thud1', 'nothing_here'], gain: 0.5, planned: true }])).toEqual(['sfx/thud1']);
    expect(setFiles([{ files: ['thud1', 'nothing_here'], gain: 0.5 }])).toEqual(['sfx/thud1', 'sfx/nothing_here']);
  });

  it('a file that is there is measured and credited (found on Freesound or OpenGameArt as CC0, or made with Suno Sounds with its plan, or on the author\'s ElevenLabs account with what was asked for)', () => {
    const credits = readFileSync('public/audio/CREDITS.md', 'utf8');
    for (const p of PLANNED) for (let k = 1; k <= p.takes; k++) {
      const file = `${p.file}${k}`;
      if (!existsSync(`public/audio/sfx/${file}.mp3`)) continue;
      expect(SAMPLE_LEVELS[`sfx/${file}`], `${file} is not measured: run python3 tools/audio_levels.py`).toBeDefined();
      expect(credits, `${file} is not credited`).toMatch(new RegExp(`\\| \`sfx/${file}\\.mp3\` \\| (Suno Sounds|ElevenLabs (?:sound effects|voice design|music) [^|]*|\\[[^\\]]+\\]\\(https://(freesound\\.org/people|opengameart\\.org/content)/[^)]+\\)) \\|`));
    }
  });

  it('a set is found by its id, whether recorded or planned', () => {
    expect(setOf('thud').files[0]).toBe('thud1');
    expect(setOf('doorOakOpen').planned).toBe(true);
  });
});

describe('a recording let go while it was still being fetched (render/audio/sampler.ts)', () => {
  it('is not kept, and is fetched anew when it is asked for again', async () => {
    const arrived: (() => void)[] = [];
    const fetched = vi.fn(() => new Promise((res) => arrived.push(() => res({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }))));
    vi.stubGlobal('fetch', fetched);
    const ctx = { decodeAudioData: async () => ({ duration: 1 }) };
    const sampler = createSampler({ ctx, onStart: (f: (c: unknown) => void) => f(ctx) } as unknown as AudioEngine, '');
    const first = sampler.load(['places/x']);
    sampler.forget(['places/x']);
    arrived[0]!();
    await first;
    expect(sampler.settled('places/x')).toBe(false);
    const second = sampler.load(['places/x']);
    arrived[1]!();
    await second;
    expect(fetched).toHaveBeenCalledTimes(2);
    expect(sampler.buffer('places/x')).not.toBeNull();
    vi.unstubAllGlobals();
  });
});

describe('a recording fit to a motion (render/audio/sampler.ts)', () => {
  function engine(duration: number): { e: AudioEngine; rates: number[] } {
    const rates: number[] = [];
    const node = () => ({ connect: (x: unknown) => x, disconnect: vi.fn() });
    const ctx = {
      currentTime: 0,
      createBufferSource: () => {
        const s = { ...node(), buffer: null as unknown, playbackRate: { set value(v: number) { rates.push(v); } }, detune: { value: 0 }, start: vi.fn(), onended: null };
        return s;
      },
      createGain: () => ({ ...node(), gain: { value: 1 } }),
      createStereoPanner: () => ({ ...node(), pan: { value: 0 } }),
      createBiquadFilter: () => ({ ...node(), type: '', frequency: { value: 0 } }),
      decodeAudioData: async () => ({ duration }),
    };
    return { e: { ctx, sfx: node(), playing: 0, detune: 0, onStart: (fn: (c: unknown) => void) => fn(ctx) } as unknown as AudioEngine, rates };
  }
  const play = async (duration: number, fit?: number): Promise<number> => {
    vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) }));
    const { e, rates } = engine(duration);
    const sampler = createSampler(e, '');
    const set = { files: ['x1'], gain: 1, pitch: [1, 1] as const };
    await sampler.load(['sfx/x1']);
    expect(sampler.play(set, { fit })).toBe(true);
    vi.unstubAllGlobals();
    return rates.at(-1)!;
  };

  it('is played faster to be shorter and slower to be longer, to last as long as its motion, within a third either way', async () => {
    expect(await play(1, 0.8)).toBeCloseTo(1.25, 5);
    expect(await play(1, 1.25)).toBeCloseTo(0.8, 5);
    expect(await play(1, 1)).toBeCloseTo(1, 5);
    expect(await play(1, 0.1)).toBeCloseTo(1.33, 5); // (a motion far shorter is not made a chipmunk of it)
    expect(await play(1, 9)).toBeCloseTo(0.75, 5);
    expect(await play(1)).toBeCloseTo(1, 5); // no motion to fit: as it is
  });
});
