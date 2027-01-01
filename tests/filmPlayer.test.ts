/**
 * How a film is played (ui/filmPlayer.ts), with nothing drawn and nothing heard: out of the title's water and back into it, the whole of it passed over at any time (while it is still being made, above all), and not to be drawn
 * at all; what it was told is written down.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Film } from '../src/data/film';
import type { Pipeline } from '../src/render/pipeline';
import type { AudioEngine } from '../src/render/audio/engine';
import type { Page } from '../src/ui/menuKit';

const told: string[] = [];
const say = (what: string) => (): void => void told.push(what);
const studio = vi.hoisted(() => ({ page: null as Page | null, made: (): void => undefined, fails: (_: Error): void => undefined }));

vi.mock('../src/ui/cinemaUi', () => ({
  createCinemaUi: () => ({
    bars: (on: boolean, s: number) => told.push(`bars ${on ? 'on' : 'off'} ${s}`),
    fade: (to: string, s: number) => told.push(`fade ${to} ${s}`),
    gather: (at: number[], s: number) => told.push(`gather ${at[0]} ${s}`),
    caption: (text: string) => told.push(`caption ${text}`),
    hush: () => undefined,
    holdCaption: () => undefined,
    wipe: () => told.push('wipe'),
  }),
}));
vi.mock('../src/ui/menuKit', () => {
  const node = (): object => ({ style: {}, dataset: {}, getAnimations: () => [], animate: () => undefined, addEventListener: () => undefined });
  return {
    createScreen: () => ({
      show: (page: Page) => {
        studio.page = page;
        page.build!(node() as HTMLElement);
      },
      close: () => void (studio.page = null),
    }),
    el: node,
    muteMenus: (on: boolean) => told.push(on ? 'menus mute' : 'menus heard'),
  };
});
vi.mock('../src/ui/cornerPrompt', () => ({ cornerPrompt: () => undefined }));
vi.mock('../src/ui/glyphs', () => ({ glyph: () => '' }));
vi.mock('../src/render/film/sets', () => ({ SETS: {} }));
vi.mock('../src/render/film/filmStage', () => ({
  bringFilm: async () => undefined,
  createFilmStage: () => ({
    prepare: (_: Film, made: (share: number) => Promise<void>) =>
      new Promise<void>((done, no) => {
        studio.fails = no;
        studio.made = () => void made(1).then(done, no);
      }),
    draw: (s: { id: string }, t: number) => told.push(`draws ${s.id} ${t.toFixed(1)}`),
    finely: () => undefined,
    beacon: () => [0.3, 0.2],
    end: () => told.push('sets gone'),
  }),
}));
vi.mock('../src/render/audio/filmTrack', () => ({ createFilmTrack: () => ({ load: async () => undefined, play: () => undefined, follow: () => undefined, hold: () => undefined }) }));
vi.mock('../src/render/audio/speech', () => ({ createSpeech: () => ({ ahead: () => undefined, say: () => undefined, stop: () => undefined, hold: () => undefined, speaking: false }) }));

const { createFilmPlayer } = await import('../src/ui/filmPlayer');

const shot = { dur: 2, eye: [0, 1, 2], at: [0, 1, 0], fov: 40 };
const FILM = { id: 'intro', scenes: [{ id: 'one', set: 'train', words: [], shots: [shot] }, { id: 'two', set: 'ward', words: [], shots: [shot], beats: [{ at: 1, fade: 'white', secs: 0.9 }] }] } as unknown as Film;

let clock = 0;
beforeEach(() => {
  vi.useFakeTimers();
  clock = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  told.length = 0;
  vi.stubGlobal('document', { hidden: false, addEventListener: () => undefined, removeEventListener: () => undefined });
  vi.stubGlobal('window', { setTimeout });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const waters = () => ({ made: vi.fn((share: number) => void told.push(`made ${share}`)), settled: () => Promise.resolve(), gives: vi.fn(say('water gives')), takes: vi.fn(say('water takes')) });
const lay = vi.fn();
function player(calm = false) {
  lay.mockClear();
  const engine = { setAside: (on: boolean) => told.push(on ? 'world put aside' : 'world heard') } as unknown as AudioEngine;
  const canvas = { animate: say('picture comes up') };
  return createFilmPlayer({ pipeline: { renderer: { domElement: canvas } } as unknown as Pipeline, engine, theme: () => ({ lay }) as never, calm: () => calm });
}
/** Everything that waits on what is done already comes to its turn. */
const flushed = async (): Promise<void> => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
/** Runs it on by so many seconds, thirty pictures in each. */
function roll(p: ReturnType<typeof player>, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * 30); i++) {
    clock += 1000 / 30;
    p.draw();
  }
}

describe('a film out of the water', () => {
  it('comes up where its lights run together, and ends as the flame in the sign’s root', async () => {
    const [p, water] = [player(), waters()];
    let shown = '';
    void p.play(FILM, water).then((how) => (shown = how));
    expect(p.open).toBe(true);
    await flushed();
    p.draw();
    expect(told.some((x) => x.startsWith('draws'))).toBe(false); // (nothing is made yet: the water is seen)
    expect(told).not.toContain('world put aside');
    expect(told.some((x) => /^(bars|fade)/.test(x))).toBe(false); // (and no black before it)
    studio.made();
    await flushed();
    p.draw();
    expect(water.gives).toHaveBeenCalledWith([0.3, 0.2], expect.any(Number));
    expect(told.indexOf('draws one 0.0')).toBeLessThan(told.indexOf('picture comes up')); // (the picture stands before it is shown)
    expect(told).toContain('world put aside');
    roll(p, 4.1);
    expect(told).toContain('fade white 0.9');
    expect(water.takes).toHaveBeenCalledOnce();
    expect(told.slice(told.indexOf('water takes')).some((x) => x.startsWith('gather 0.5'))).toBe(true);
    expect(shown).toBe('');
    await vi.advanceTimersByTimeAsync(2000);
    expect(shown).toBe('seen');
    expect([p.open, told.includes('sets gone'), told.includes('world heard'), told.includes('menus heard')]).toEqual([false, true, true, true]);
    expect(lay).not.toHaveBeenCalled(); // (the last scene has left the theme as it goes on)
  });

  it('is passed over while it is still being made, at once, and the water has never gone', async () => {
    const [p, water] = [player(), waters()];
    let shown = '';
    void p.play(FILM, water).then((how) => (shown = how));
    await flushed();
    studio.page!.back!();
    await flushed();
    expect(water.made).toHaveBeenLastCalledWith(1); // (the last of the lights come: it was heard)
    expect(shown).toBe('skipped');
    expect([water.gives.mock.calls.length, water.takes.mock.calls.length, p.open]).toEqual([0, 0, false]);
    expect(told).toContain('sets gone');
    studio.made(); // (what is made after all finds nobody waiting)
    await flushed();
    p.draw();
    expect(told.some((x) => x.startsWith('draws'))).toBe(false);
    expect(lay).toHaveBeenCalledOnce();
  });

  it('passed over on its way goes into the dark, and the dark off the water; and the theme comes back up', async () => {
    const [p, water] = [player(), waters()];
    let shown = '';
    void p.play(FILM, water).then((how) => (shown = how));
    studio.made();
    await flushed();
    roll(p, 1);
    studio.page!.back!();
    studio.page!.back!(); // (twice is once)
    roll(p, 1);
    expect(told.filter((x) => x.startsWith('fade black'))).toHaveLength(1);
    expect(water.takes).toHaveBeenCalledOnce();
    expect(told.some((x) => x.startsWith('gather'))).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(shown).toBe('skipped');
    expect(lay).toHaveBeenCalledOnce();
  });

  it('that cannot be drawn says so, and leaves the water to what stands in for it', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const [p, water] = [player(), waters()];
    let shown = '';
    void p.play(FILM, water).then((how) => (shown = how));
    await flushed();
    studio.fails(new Error('no such program'));
    await flushed();
    expect(shown).toBe('failed');
    expect([water.gives.mock.calls.length, water.takes.mock.calls.length]).toEqual([0, 0]);
    expect(quiet).toHaveBeenCalled();
  });

  it('moves nothing where nothing is to move: its last light goes, and does not run together', async () => {
    const [p, water] = [player(true), waters()];
    void p.play(FILM, water);
    studio.made();
    await flushed();
    roll(p, 4.1);
    expect(water.takes).toHaveBeenCalledOnce();
    expect(told.some((x) => x.startsWith('gather'))).toBe(false);
    expect(told.at(-1)).toBeDefined();
    expect(told.slice(told.indexOf('water takes'))).toContain('fade clear 1.7');
  });
});

describe('a film of an ending', () => {
  it('begins and ends in the black of the scene before it, which goes when it is lifted', async () => {
    const p = player();
    let shown = '';
    void p.play(FILM).then((how) => (shown = how));
    expect(told.slice(0, 3)).toEqual(['bars on 0', 'fade black 0', 'world put aside']);
    studio.made();
    await flushed();
    roll(p, 4.1);
    await flushed();
    expect(shown).toBe('seen');
    told.length = 0;
    p.lift(0.5);
    expect(told).toEqual(['fade clear 0.5']);
    vi.advanceTimersByTime(700);
    expect(told).toContain('wipe');
  });

  it('goes on to the next scene at a key, and one key is one scene', async () => {
    const p = player();
    void p.play(FILM);
    studio.made();
    await flushed();
    roll(p, 0.5);
    studio.page!.keys!({ type: 'keydown', code: 'Enter' } as KeyboardEvent);
    studio.page!.keys!({ type: 'keydown', code: 'Enter' } as KeyboardEvent);
    roll(p, 0.8);
    expect(told.some((x) => x.startsWith('draws two'))).toBe(true);
    expect(p.open).toBe(true);
  });
});
