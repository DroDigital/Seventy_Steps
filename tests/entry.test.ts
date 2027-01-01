/** What the page was opened for (ui/entry.ts): read by boot.ts, which has the water up before the game is loaded, and by main.ts. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { entryOf, flagged, underWater } from '../src/ui/entry';

const entry = (search: string, anew = false): string => entryOf(new URLSearchParams(search), anew);

describe('what the page was opened for', () => {
  it('is the title, or the dream begun anew after an ending: both begin under water', () => {
    expect(entry('')).toBe('title');
    expect(entry('?debug&perf')).toBe('title');
    expect(entry('', true)).toBe('anew');
    expect((['title', 'anew'] as const).map(underWater)).toEqual([true, true]);
  });

  it('is the world at once by a developer\'s flag, whatever an ending left, and the galleries by theirs: no water for either', () => {
    for (const flag of ['?fresh', '?arena', '?spawn=ghoul', '?fresh&demo']) expect(entry(flag, true), flag).toBe('world');
    expect(['?bestiary', '?look', '?mounts'].map((s) => entry(s))).toEqual(['bestiary', 'look', 'mounts']);
    expect((['world', 'bestiary', 'look', 'mounts'] as const).some(underWater)).toBe(false);
  });
});

describe('a flag left before a reload', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is seen by both, and taken by the one that acts on it', () => {
    const held = new Map([['new-game', '1']]);
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => held.get(k) ?? null, removeItem: (k: string) => held.delete(k) });
    expect(flagged('new-game')).toBe(true);
    expect(flagged('new-game', true)).toBe(true);
    expect(flagged('new-game')).toBe(false);
  });

  it('is none where the browser keeps nothing', () => {
    vi.stubGlobal('sessionStorage', { getItem: () => { throw new Error('denied'); } });
    expect(flagged('new-game', true)).toBe(false);
  });
});
