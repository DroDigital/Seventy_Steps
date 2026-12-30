/**
 * What is read under UNMADE is held to the simulation (2026-12-29): every blow with a hint of its own, and every blow of the library, is struck
 * at somebody who does what its hint tells the reader to do, near, midway and far of where its owner strikes it from. The hints had been
 * written by reading the blows, and one in five sent a player into them: they told them to walk aside from what turns with them, to
 * stand in a fan's gap where it has none yet, to cut short a cry that nothing can.
 *
 * `hintWords.ts` finds the advice in the English (a new hint keeps to its phrases, or gets a line there), `hintLab.ts` does it. A failure
 * prints what was tried and what each of it cost; `ANSWERS` in hintWords.ts lists what else there is to advise.
 */
import { describe, expect, it } from 'vitest';
import { ALLY_MOVES } from '../src/data/allyMoves';
import { OWN_SPECS, OWNER, ownTip } from '../src/data/bossMoves';
import { TIPS } from '../src/data/deathLines';
import { getEntity } from '../src/data/registry';
import { blowOf, distancesOf, DOERS, lend, trial, type Blow, type DoerId, type Took } from './hintLab';
import { harms, judge, read } from './hintWords';

const CLOSE = [0.8, 2, 4]; // metres: tried where a blow harms nobody who stands where it is struck from (it goes off elsewhere, or comes back)

/** The blows no trial here can hold a hint to, and why. Each is checked to be one still. */
const UNMEASURED: Readonly<Record<string, string>> = {
  munoz_thaw: 'runs round the walls: harms nobody who faces him in the middle of the room',
  haunter_eclipse: 'runs round the walls, as above',
  hastur_king: 'runs round the walls, as above',
  closing_walls: 'runs round the walls, as above',
  hypnos_hours: 'breaks the floor in parts, and he stands on one that is spared',
  quartering: 'breaks the floor in parts, as above',
  umr_yield: 'a step away: it strikes nobody',
  tsathian_fade: 'a step away: it strikes nobody',
  teleport: 'a step to another place: what follows it strikes',
  darkness: 'puts the lights out: it strikes nobody',
  order_call: 'calls another up, and what wounds is that one',
  summon: 'calls others up, and what wounds is those',
  brother_burning: 'a friend of the player strikes with it',
};

const allies = new Set(Object.values(ALLY_MOVES).flatMap((moves) => Object.keys(moves)));
const OWN = Object.keys(OWN_SPECS).filter((id) => OWN_SPECS[id].tip && !allies.has(id) && getEntity(OWNER[id]));
const LIBRARY = Object.keys(TIPS).filter((id) => !OWN_SPECS[id]);

const tipOf = (id: string): string => TIPS[id as keyof typeof TIPS] ?? ownTip(id)!;
/** A library blow as Azathoth strikes it, who has blows of no other's; as a man-sized body would, where he does not. */
const blow = (id: string): Blow => blowOf(id, OWNER[id] ?? 'azathoth') ?? lend(id);

const cost = (took: Took | undefined): string => (took ? (took.hp ? `${Math.round(took.hp)} hp` : `${took.mind.toFixed(1)} of the mind`) : '-');

/** What is wrong with a blow's hint, for whoever mends it; undefined where nothing is. */
function wrongWith(id: string): string | undefined {
  const b = blow(id);
  const seen = new Map<string, Took | undefined>();
  const struck = (gap: number, who: DoerId): Took | undefined => {
    const key = `${gap} ${who}`;
    if (!seen.has(key)) seen.set(key, trial(b, gap, who));
    return seen.get(key);
  };
  let gaps = distancesOf(b);
  if (!gaps.some((gap) => harms(struck(gap, 'stand')!))) gaps = CLOSE;
  const { idle, faults } = judge(tipOf(id), gaps, struck);
  if (id in UNMEASURED) return idle || id === 'order_call' || id === 'summon' ? undefined : `${id} can be measured now: take it out of UNMEASURED`;
  if (idle) return `${id} harms nobody who stands: put it into UNMEASURED, with the reason, or see why it does not`;
  if (!faults.length) return undefined;
  const tried = gaps.map((gap) => `    ${gap} m: ${(Object.keys(DOERS) as DoerId[]).filter((who) => seen.has(`${gap} ${who}`)).map((who) => `${who} ${cost(seen.get(`${gap} ${who}`))}`).join(', ')}`);
  return `${id} (${b.who}): ${tipOf(id)}\n  ${faults.join('; ')}\n${tried.join('\n')}`;
}

const PART = 60; // blows to a test, so that one slow machine is not one long silence
const parts = (ids: readonly string[]): string[][] => Array.from({ length: Math.ceil(ids.length / PART) }, (_, k) => ids.slice(k * PART, (k + 1) * PART));

describe('the hints read under UNMADE', () => {
  it('say what to do in words the reader of tests/hintWords.ts knows', () => {
    const unread = [...OWN, ...LIBRARY].filter((id) => !(id in UNMEASURED) && !read(tipOf(id)).length);
    expect(unread.map((id) => `${id}: ${tipOf(id)}`)).toEqual([]);
  });

  it('are measured but for blows that are still there', () => {
    expect(Object.keys(UNMEASURED).filter((id) => !OWN.includes(id) && !LIBRARY.includes(id))).toEqual([]);
  });

  parts(OWN).forEach((ids, k) => {
    it(`hold for whoever does as they say: the creatures' own, ${k + 1}`, { timeout: 300_000 }, () => {
      expect(ids.map(wrongWith).filter(Boolean).join('\n')).toBe('');
    });
  });

  parts(LIBRARY).forEach((ids, k) => {
    it(`hold for whoever does as they say: the library's, ${k + 1}`, { timeout: 300_000 }, () => {
      expect(ids.map(wrongWith).filter(Boolean).join('\n')).toBe('');
    });
  });
});
