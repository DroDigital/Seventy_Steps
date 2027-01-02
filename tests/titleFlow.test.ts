/**
 * The way to the menu (ui/titleFlow.ts, 2026-12-28): nothing sounds, and no menu opens, before all is ready and the last of the seventy has landed;
 * the desktop's menu then waits for no sound (1.0.7), and a browser's asks for a key only where it lets nothing sound. What beats behind the menu is told
 * where the theme stands. A choice made, the world is begun once it is dark, and not before.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME } from '../src/data/tuning';
import type { Music } from '../src/render/audio/music';
import type { Shell } from '../src/ui/shell';
import type { TitleOptions } from '../src/ui/titleScreen';

const state = vi.hoisted(() => ({ desktop: undefined as object | undefined }));
const play = vi.hoisted(() => vi.fn());
const show = vi.hoisted(() => vi.fn());
const call = vi.hoisted(() => vi.fn());
const deep = vi.hoisted(() => ({ whole: Promise.resolve() as Promise<void>, sink: vi.fn(), end: vi.fn(), calm: vi.fn(), hear: vi.fn() }));
const pulse = vi.hoisted(() => ({ hear: vi.fn() }));
vi.mock('../src/ui/desktop', () => ({ get desktop() { return state.desktop; } }));
const goes = vi.hoisted(() => vi.fn());
vi.mock('../src/render/audio/music', () => ({ playMenuMusic: play }));
vi.mock('../src/render/audio/journeyAudio', () => ({ createDescent: () => goes }));
vi.mock('../src/ui/deep', () => ({ theDeep: () => deep }));
vi.mock('../src/ui/menuFx', () => ({ reducedMotion: () => false, onReducedMotion: vi.fn() }));
vi.mock('../src/ui/titleCall', () => ({ callOut: call }));
vi.mock('../src/ui/titlePulse', () => ({ titlePulse: pulse }));
vi.mock('../src/ui/titleScreen', () => ({ showTitle: show }));
vi.mock('../src/systems/save', () => ({ activeSlot: () => 1, useSlot: vi.fn() }));
vi.mock('../src/ui/titleSlots', () => ({ slotLines: () => [] }));

import { hold, letGo, still } from '../src/core/jobs';
import { anew, COMES, HOLD, title } from '../src/ui/titleFlow';

const pending = (): Promise<void> => new Promise(() => {});
const music = (sounding = pending(), refused = pending()): Music => ({ sounding, refused, setVolume: vi.fn(), lay: vi.fn(), stands: () => stands, fadeOut: vi.fn() });
const shell = (): Shell => ({ engine: {}, settings: { volume: 1 }, veil: { darken: vi.fn() } } as unknown as Shell);
/** Lets what waits for nothing but its turn have it. */
const settle = (): Promise<unknown> => vi.advanceTimersByTimeAsync(0);
const held = (): Promise<unknown> => vi.advanceTimersByTimeAsync(HOLD * 1000);

let stands: ReturnType<Music['stands']>;
let opened: number;
let options: TitleOptions;
beforeEach(() => {
  vi.useFakeTimers();
  state.desktop = undefined;
  opened = 0;
  stands = null;
  deep.whole = Promise.resolve();
  for (const f of [play, goes, show, call, deep.sink, deep.end, deep.calm, deep.hear, pulse.hear]) f.mockReset();
  call.mockReturnValue(vi.fn());
  play.mockReturnValue(music());
  show.mockImplementation((o: TitleOptions) => {
    options = o;
    void o.byItself.then(() => (opened++, o.open()));
  });
});
afterEach(() => (letGo(), vi.useRealTimers()));

describe('the menu opens when all is ready, and in silence until then', () => {
  it('sounds nothing and opens nothing while the game is made ready, or while the last light is still coming down', async () => {
    state.desktop = {};
    let [ready, whole] = [(): void => undefined, (): void => undefined];
    deep.whole = new Promise((resolve) => (whole = resolve));
    title(shell(), new Promise<void>((resolve) => (ready = resolve)), vi.fn());
    await vi.advanceTimersByTimeAsync(20_000);
    expect(play).not.toHaveBeenCalled();
    ready();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(play).not.toHaveBeenCalled();
    whole();
    await vi.advanceTimersByTimeAsync(HOLD * 1000 - 1);
    expect(play).not.toHaveBeenCalled(); // (a breath's hold: the sign is seen whole)
    await vi.advanceTimersByTimeAsync(1);
    expect([play.mock.calls.length, opened]).toEqual([1, 1]);
  });

  it('opens the desktop menu even when the audio promises never settle', async () => {
    state.desktop = {};
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    expect(opened).toBe(1);
  });

  it('opens the desktop menu when audio was refused, without asking for a key', async () => {
    state.desktop = {};
    play.mockReturnValue(music(pending(), Promise.resolve()));
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    expect(opened).toBe(1);
    expect(call).not.toHaveBeenCalled();
  });

  it('asks for a key where the browser refuses audio, and takes the call back once one is pressed', async () => {
    const hush = vi.fn();
    call.mockReturnValue(hush);
    play.mockReturnValue(music(pending(), Promise.resolve()));
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    await vi.advanceTimersByTimeAsync(THEME.wait * 1000);
    expect(call).toHaveBeenCalledTimes(1);
    expect(opened).toBe(0);
    options.open(); // (the title's own listener heard a key)
    expect(hush).toHaveBeenCalledTimes(1);
  });

  it('asks for none where the title was opened by a key before the refusal came', async () => {
    let refuse = (): void => undefined;
    play.mockReturnValue(music(pending(), new Promise<void>((resolve) => (refuse = resolve))));
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    options.open();
    refuse();
    await settle();
    expect(call).not.toHaveBeenCalled();
  });

  it('opens the web title when its music starts sounding, or has done neither for a while', async () => {
    let sound = (): void => {};
    play.mockReturnValue(music(new Promise<void>((resolve) => (sound = resolve))));
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    expect(opened).toBe(0);
    sound();
    await settle();
    expect(opened).toBe(1);
    play.mockReturnValue(music());
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    await vi.advanceTimersByTimeAsync(THEME.wait * 1000 - 1);
    expect(opened).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(opened).toBe(2);
  });
});

describe('what beats behind the menu', () => {
  it('is told where the theme stands, in the water and on the page alike, from the opening until a choice is made', async () => {
    state.desktop = {};
    deep.sink.mockReturnValue(pending());
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    await vi.advanceTimersByTimeAsync(1000);
    for (const told of [deep.hear, pulse.hear]) {
      expect(told.mock.calls.length).toBeGreaterThan(1);
      expect(told).toHaveBeenLastCalledWith(null, 0); // (nothing sounds yet: it beats by itself)
    }
    stands = { at: 7.25, pass: 205 };
    await vi.advanceTimersByTimeAsync(1000);
    for (const told of [deep.hear, pulse.hear]) expect(told).toHaveBeenLastCalledWith(7.25, 205);
    options.start(true, vi.fn(), 'deep');
    const before = deep.hear.mock.calls.length;
    await vi.advanceTimersByTimeAsync(5000);
    expect(deep.hear).toHaveBeenCalledTimes(before);
  });
});

describe('what was not ready in time stands still, and goes on', () => {
  beforeEach(hold); // (as ui/ready.ts does when the way is open for the menu)

  it('behind the menu, once its lines have come', async () => {
    state.desktop = {};
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    expect(opened).toBe(1);
    await vi.advanceTimersByTimeAsync(COMES * 1000 - 1);
    expect(still()).toBeDefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(still()).toBeUndefined();
  });

  it('while a key is waited for: nobody knows how long that will be', async () => {
    play.mockReturnValue(music(pending(), Promise.resolve()));
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    expect([call.mock.calls.length, opened]).toEqual([1, 0]);
    expect(still()).toBeUndefined();
  });

  it('as soon as a dream is begun, for the world waits for some of it: from the menu, and anew from an ending', async () => {
    state.desktop = {};
    deep.sink.mockReturnValue(pending());
    title(shell(), Promise.resolve(), vi.fn());
    await held();
    options.start(true, vi.fn(), 'deep');
    expect(still()).toBeUndefined();
    hold();
    anew(shell(), Promise.resolve(), vi.fn());
    await held();
    expect(still()).toBeUndefined();
  });
});

describe('the dream begins once it is dark', () => {
  it('sinks at a choice, and makes the world only when the last of the light is gone, under the veil', async () => {
    state.desktop = {};
    let dark = (): void => undefined;
    deep.sink.mockReturnValue(new Promise<void>((resolve) => (dark = resolve)));
    const [s, start, close] = [shell(), vi.fn(), vi.fn()];
    title(s, Promise.resolve(), start);
    await held();
    expect(goes).not.toHaveBeenCalled();
    options.start(true, close, 'deep');
    expect(goes).toHaveBeenCalledTimes(1); // (heard with the choice, not once it is dark)
    await settle();
    expect(deep.sink).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
    dark();
    await settle();
    expect(start).toHaveBeenCalledWith(true, 'deep');
    expect(vi.mocked(s.veil.darken).mock.invocationCallOrder[0]).toBeLessThan(start.mock.invocationCallOrder[0]!);
    expect(close.mock.invocationCallOrder[0]).toBeLessThan(start.mock.invocationCallOrder[0]!);
    expect(deep.end).not.toHaveBeenCalled(); // (the water stays: it is the veil's from there on, and its own to let go of)
  });

  it('begun anew from an ending, it goes the same way down with no menu between, and with the theme for its opening to be played over', async () => {
    deep.sink.mockResolvedValue(undefined);
    const [s, start] = [shell(), vi.fn()];
    anew(s, Promise.resolve(), start);
    expect(play).not.toHaveBeenCalled(); // (nothing sounds while the seventy come)
    await held();
    expect(start).toHaveBeenCalledTimes(1);
    expect(show).not.toHaveBeenCalled();
    expect(play).toHaveBeenCalledTimes(1);
    expect(s.music).toBeDefined(); // (the world's reveal sinks it: main.ts)
  });
});
