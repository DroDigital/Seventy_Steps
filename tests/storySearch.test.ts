// The main story in every order there is (2027-01-01): endingPaths.test.ts plays it in the orders somebody thought of, this in all of them (tests/storyStates.ts).
// A fault names the shortest way from a new game to it, to be played as it stands. The search is itself held to what it must find: faults are made on
// purpose, of the kinds the game has had or could have, and it must see each.
import { describe, expect, it } from 'vitest';
import { ENDING_IDS } from '../src/data/endings';
import { QUESTS } from '../src/data/quests';
import { SEALS } from '../src/data/tuning';
import { worldLayout } from '../src/world/placements';
import { searchStory, type Found } from './storyStates';

/** What the search finds wrong while `thing` is other than it is. */
function faultsWith<T extends object>(thing: T, change: Partial<T>): string[] {
  const was = Object.getOwnPropertyDescriptors(thing);
  Object.assign(thing, change);
  let found: Found;
  try {
    found = searchStory();
  } finally {
    for (const k of Object.keys(change)) delete (thing as Record<string, unknown>)[k];
    Object.defineProperties(thing, was);
  }
  return found.faults.map((f) => f.what);
}

const ROOMS = worldLayout().dungeons.flatMap((d) => d.layout.def.rooms);

describe('the main story, in every order it can be played', () => {
  it('the next step is always told and can be done, it comes to an ending, no ending is ever shut, and a save changes nothing', () => {
    const r = searchStory();
    expect(r.faults.map((f) => `${f.what} (in ${f.count} situations), first after: ${f.way}`)).toEqual([]);
    expect(r.endings).toEqual(new Set(ENDING_IDS));
    expect(r.situations).toBeGreaterThan(1000); // it went all the way, and did not stop at the first door
  });

  it.each(ENDING_IDS)('the same, with the way out to "%s" made ready before anything else was done', (id) => { // (2026-12-28: the endings are earned, docs/OUTSIDENESS.md 9)
    const r = searchStory(id);
    expect(r.faults.map((f) => `${f.what} (in ${f.count} situations), first after: ${f.way}`)).toEqual([]);
    expect(r.endings).toEqual(new Set(ENDING_IDS));
    expect(r.situations).toBeGreaterThan(1000);
  });
});

describe('the search finds what it is for', () => {
  it('a main line that falls silent before its end (round 70: it stopped at the Threshold)', () => {
    expect(faultsWith(QUESTS.silver_key, { main: false })).toContain('the journal says nothing of the main line');
  });

  it('a way on that only insight shows (round 70: the span to the Guide wanted 3, and insight can be spent)', () => {
    const hall = ROOMS.find((r) => r.boss?.includes('umr_at_tawil'))!;
    const faults = faultsWith(hall, { hidden: { minInsight: 3 } });
    expect(faults).toContain('only insight or a failing mind shows the way on: the fall of umr_at_tawil');
    expect(faults).toContain('doing as the journal says never comes to an ending');
  });

  it('a door that asks for more than the journal does: Kadath\'s, for two seals more', () => {
    const door = ROOMS.find((r) => r.hidden?.minSeals !== undefined)!;
    expect(faultsWith(door, { hidden: { minSeals: SEALS.kadath + 2 } })).toContain('the journal leads to what cannot be done: the sign beyond_threshold');
  });

  it('endings shut for good: two horrors that each sleep until the other has fallen', () => {
    const faults = faultsWith(SEALS, { after: { ...SEALS.after, yog_sothoth: 'azathoth' } });
    expect(faults).toContain('the ending "seal" is shut for good');
    expect(faults).toContain('the ending "herald" is shut for good');
    expect(faults).not.toContain('the ending "silver_key" is shut for good'); // (the Guide asks for neither of them)
  });
});
