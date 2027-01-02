/**
 * The other road (docs/OUTSIDENESS.md 8; src/data/standing.ts, src/systems/standing.ts, roads.ts `namesStoodBy`): that it is counted in people, each of them once, and by nothing else; that a
 * step comes at a rest, one at a rest; that the tall man's path pushes it back and nothing of it is lost for good; and that what a step gives and what it takes stands beside the other road's.
 */

import { describe, expect, it } from 'vitest';
import { ASKS } from '../src/data/asks';
import { CARE_IDS } from '../src/data/careFolk/types';
import { DEEDS } from '../src/data/deeds';
import { STAGE_ROWS } from '../src/data/outside';
import { CONFIDED, standingKey } from '../src/data/outsideKeys';
import { REGIONS } from '../src/data/regions';
import { ROADS } from '../src/data/roads';
import { SPEAKERS } from '../src/data/speakers';
import { mostAt, STANDING, STANDING_IDS, STANDING_ROWS, type Standing, type StandingRow } from '../src/data/standing';
import type { Game } from '../src/systems/components';
import { createDeveloperCommands } from '../src/systems/developerCommands';
import { createWorldGame } from '../src/systems/game';
import { claim, deed, outsideStage, standBy, turn } from '../src/systems/outsideness';
import { setStage } from '../src/systems/outsideLever';
import { isVoice, namesStoodBy, voiceOf } from '../src/systems/roads';
import { parseSave, snapshot } from '../src/systems/save';
import { favour, standingAt, standingDue } from '../src/systems/standing';
import { lastStanding, setStanding, standsIn } from '../src/systems/standingLever';
import { landsFallen } from '../src/systems/steps';
import { byLand, dice, type Manner } from './goodLives';
import { record } from './worldHelpers';

const STEPS: readonly Standing[] = [0, 1, 2, 3, 4, 5];
const PEOPLE = [...new Map(SPEAKERS.map((s) => [voiceOf(s.id), s.id])).values()];
const rest = (g: Game): void => g.events.emit('Rested', {} as never);
const fall = (g: Game, lands: number): void => {
  for (const r of REGIONS) if (landsFallen(g).length < lands) for (const id of r.bosses) g.overworld!.slain.add(`boss:${id}`);
};
const told = (g: Game, key: string): void => void g.overworld!.told.add(key);
const begun = (): Game => {
  const g = createWorldGame();
  claim(g);
  return g;
};
/** With so many names, lands and rests, and the truth told. */
function gone(names: number, lands: number, rests = 5): Game {
  const g = begun();
  told(g, CONFIDED);
  for (const who of PEOPLE.slice(0, names)) standBy(g, who);
  fall(g, lands);
  for (let i = 0; i < rests; i++) rest(g);
  return g;
}

describe('what it counts', () => {
  it('whoever he stood by, each of them once, in the order in which it was done; and a favour alone is none', () => {
    const g = begun();
    expect(namesStoodBy(g)).toEqual([]);
    standBy(g, 'zadok');
    standBy(g, 'gilman');
    standBy(g, 'zadok');
    expect(namesStoodBy(g)).toEqual(['zadok', 'gilman']);
    g.overworld!.quests.set('black_book', 99);
    expect(isVoice(g, 'elwood'), 'his favour is done, and that makes him a voice').toBe(true);
    expect(namesStoodBy(g), 'and no name').toEqual(['zadok', 'gilman']);
  });

  it('whoever was wronged is off it, and whoever has had everything put right is on it', () => {
    const g = begun();
    standBy(g, 'gilman');
    deed(g, 'left_gilman');
    expect(namesStoodBy(g)).toEqual([]);
    turn(g, 'left_gilman');
    expect(namesStoodBy(g)).toEqual(['gilman']);
    deed(g, 'kept_leaf');
    expect(namesStoodBy(g)).toEqual(['gilman']);
    turn(g, 'kept_leaf');
    expect(namesStoodBy(g), 'nobody was ever stood by there, and now he is').toEqual(['gilman', DEEDS.kept_leaf!.about]);
    expect(isVoice(g, DEEDS.kept_leaf!.about!)).toBe(true);
  });

  it('two doors of one man are one name', () => {
    const g = begun();
    standBy(g, 'ed');
    standBy(g, 'derby');
    expect(namesStoodBy(g).map(voiceOf)).toEqual(['derby']);
  });

  it('there are names enough for the last step three times over, and more than the way to wake asks for', () => {
    expect(PEOPLE.length).toBeGreaterThanOrEqual(3 * STANDING.names[5]);
    expect(STANDING.names[4]).toBeGreaterThan(ROADS.voices);
  });
});

describe('how a step comes', () => {
  it('at a rest and not before; the first of them as soon as somebody has been told', () => {
    const g = begun();
    const taken = record(g, 'Stands');
    rest(g);
    expect([standingAt(g), standingDue(g)]).toEqual([0, null]);
    told(g, CONFIDED);
    expect([standingAt(g), standingDue(g)]).toEqual([0, 1]);
    rest(g);
    expect([standingAt(g), standingDue(g)]).toEqual([1, null]);
    expect(taken).toEqual([{ step: 1, first: true }]);
  });

  it('by the names and the lands it asks for, and by nothing less', () => {
    for (const n of [2, 3, 4, 5] as const) {
      const [names, lands] = [STANDING.names[n], STANDING.lands[n]];
      expect(standingAt(gone(names, lands)), `step ${n}`).toBe(n);
      expect(standingAt(gone(names - 1, lands)), `step ${n}, a name short`).toBeLessThan(n);
      if (lands) expect(standingAt(gone(names, lands - 1)), `step ${n}, a land short`).toBeLessThan(n);
    }
  });

  it('nobody stands on any of them who has told nobody', () => {
    const g = begun();
    for (const who of PEOPLE) standBy(g, who);
    fall(g, 12);
    for (let i = 0; i < 6; i++) rest(g);
    expect(standingAt(g)).toBe(0);
  });

  it('one at a rest, so that each has its own morning, whatever had been done before', () => {
    const g = gone(STANDING.names[5], STANDING.lands[5], 0);
    const at: number[] = [];
    for (let i = 0; i < 7; i++) {
      rest(g);
      at.push(standingAt(g));
    }
    expect(at).toEqual([1, 2, 3, 4, 5, 5, 5]);
  });

  it('is what it was after a save, and in an old save comes at the next rests', () => {
    const g = gone(STANDING.names[4], STANDING.lands[4]);
    const again = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect([standingAt(g), standingAt(again), namesStoodBy(again)]).toEqual([4, 4, namesStoodBy(g)]);
    for (const n of STEPS) again.overworld!.told.delete(standingKey(n));
    const old = createWorldGame({ save: parseSave(JSON.stringify(snapshot(again)))! });
    expect(standingAt(old)).toBe(0);
    for (let i = 0; i < 4; i++) rest(old);
    expect(standingAt(old)).toBe(4);
  });
});

describe('the two roads', () => {
  it('nobody has both: each stage of the other holds it at its step, and as the hand comes free it is there again, without a rest', () => {
    const g = gone(STANDING.names[5], STANDING.lands[5]);
    expect(standingAt(g)).toBe(5);
    for (const stage of [1, 2, 3, 4, 5] as const) {
      setStage(g, stage);
      told(g, CONFIDED);
      expect([outsideStage(g), standingAt(g)], `stage ${stage}`).toEqual([stage, Math.min(standingAt(g), mostAt(stage))]);
    }
    setStage(g, 1);
    told(g, CONFIDED);
    for (const who of PEOPLE) if (!namesStoodBy(g).includes(who)) standBy(g, who);
    expect(standingAt(g)).toBe(5);
    expect(STANDING.most.map((n, i) => i === 0 || n <= STANDING.most[i - 1]!)).not.toContain(false);
    expect([mostAt(0), mostAt(4), mostAt(5)]).toEqual([5, 0, 0]);
  });

  it('whoever wrongs one of those names may fall back on the spot, and is where he was when it is put right', () => {
    const g = gone(0, 1, 0);
    for (const who of ['gilman', 'zadok', 'peaslee', 'morgan', 'herrero']) standBy(g, who);
    for (let i = 0; i < 3; i++) rest(g);
    expect(standingAt(g)).toBe(3);
    deed(g, 'left_gilman');
    expect(standingAt(g)).toBe(2);
    turn(g, 'left_gilman');
    expect(standingAt(g)).toBe(3);
  });

  it('every step has all that the ones before it have, and a gift and a price of its own', () => {
    /** Whether a value of this kind is a gift (1), a price (-1) or nothing. */
    const side: { [K in keyof StandingRow]: (v: StandingRow[K]) => number } = {
      rest: (v) => Math.sign(v - 1),
      knack: (v) => (v ? 0 : -1),
      kitten: (v) => v,
      seen: (v) => -Math.sign(v - 1),
      lamp: (v) => Math.sign(v - 1),
      edge: (v) => Math.sign(v),
      dread: (v) => -Math.sign(v - 1),
      prices: (v) => -Math.sign(v - 1),
      putBy: Number,
      waited: (v) => -Number(v),
      home: Number,
      coat: (v) => -Number(v),
      throat: (v) => -Number(v),
    };
    const marks = (n: Standing): Record<string, number> => Object.fromEntries(Object.entries(STANDING_ROWS[n]).map(([k, v]) => [k, (side[k as keyof StandingRow] as (v: unknown) => number)(v)]));
    for (const n of [2, 3, 4, 5] as const) {
      const [now, before] = [marks(n), marks((n - 1) as Standing)];
      const more = Object.keys(now).filter((k) => now[k] !== before[k]);
      expect(more.some((k) => now[k]! > 0), `step ${n} gives something`).toBe(true);
      expect(more.some((k) => now[k]! < 0), `step ${n} takes something`).toBe(true);
      for (const k of Object.keys(now)) expect(Math.abs(now[k]!), `step ${n} keeps ${k}`).toBeGreaterThanOrEqual(Math.abs(before[k]!));
    }
    expect(Object.values(marks(0)).filter(Boolean)).toEqual([]);
    expect([STANDING_ROWS[0].rest, STANDING_ROWS[1].rest, STANDING_ROWS[1].knack], 'the first gives back what the night took, and takes the note that it gave').toEqual([1, 1, false]);
  });

  it('whoever finds as much as another comes to each step in the same land as the other comes to his', () => {
    /** In the median of so many lives, the land in which each step is first stood on: six things in ten are found, and one answer in ten is mistaken. */
    const lands = (his: boolean): number[] => {
      const at: number[][] = [[], [], [], [], []];
      for (let seed = 1; seed <= 15; seed++) {
        const g = begun();
        const roll = dice(seed * 7919);
        const manner: Manner = () => (roll() > 0.6 ? 'none' : roll() < 0.1 === his ? 'good' : 'his');
        const legs = byLand(g, manner, { signs: his, right: () => (!his && roll() < 0.6 ? 1 : 0), rests: 3 });
        for (const [i, x] of at.entries()) {
          const n = legs.findIndex((l) => (his ? l.stage : l.stands) > i);
          x.push(n < 0 ? 99 : n);
        }
      }
      return at.map((x) => x.sort((a, b) => a - b)[7]!);
    };
    const [good, evil] = [lands(false), lands(true)];
    for (const [i, n] of good.entries()) expect(Math.abs(n - evil[i]!), `step ${i + 1}: ${good.join(' ')} against ${evil.join(' ')}`).toBeLessThanOrEqual(1);
    expect(Math.abs(good.reduce((a, b) => a + b) - evil.reduce((a, b) => a + b)), `${good.join(' ')} against ${evil.join(' ')}`).toBeLessThanOrEqual(1);
  }, 60000);

  it('whoever has told nobody can still tell it to whom he told nothing, and none of those can be lost', () => {
    const asked = Object.entries(ASKS).filter(([, a]) => a.questions.some((q) => q.replies.some((r) => r.deed === 'nothing_seen')));
    expect(asked.length).toBeGreaterThan(8);
    for (const [who, a] of asked) {
      expect(a.inquiries.some((q) => q.turn === 'nothing_seen' && q.keeps === CONFIDED), `${who} can be told after all`).toBe(true);
      expect((CARE_IDS as readonly string[]).includes(who), `${who} is always there`).toBe(false);
    }
  });

  it('what each gives has its counterpart on the other, of one size', () => {
    const [us, them] = [STANDING_ROWS, STAGE_ROWS];
    expect(us[2].seen, 'seen as much farther as the other is heard').toBe(them[2].heard);
    expect(us[3].lamp - 1, 'lamplight mends as much faster as it does slower').toBe(1 - them[3].lamp);
    expect([us[4].prices, them[4].prices], 'a fifth off, and a fifth on').toEqual([0.8, 1.2]);
    expect([us[1].knack, them[1].knack > 0], 'the low note is the one\'s and not the other\'s').toEqual([false, true]);
  });
});

describe('what is asked of it', () => {
  it('is the row of the step he is on', () => {
    const g = gone(STANDING.names[3], STANDING.lands[3]);
    expect(standingAt(g)).toBe(3);
    for (const k of Object.keys(STANDING_ROWS[3]) as (keyof StandingRow)[]) expect(favour(g, k)).toBe(STANDING_ROWS[3][k]);
    expect(STANDING_IDS).toHaveLength(STEPS.length);
  });

  it('by hand: every step can be stood on at once, from wherever he was', () => {
    const g = createWorldGame();
    const { execute } = createDeveloperCommands(g, { setFlight: () => undefined, flightEnabled: () => false });
    for (const n of [5, 2, 4, 1, 3, 0] as const) {
      expect(execute(`stands ${n}`)).toMatch(new RegExp(`^Step ${n} `));
      expect(standingAt(g)).toBe(n);
      expect(standingDue(g)).toBe(null);
    }
    setStage(g, 5);
    setStanding(g, 5);
    expect([outsideStage(g), standingAt(g)]).toEqual([1, 5]);
    expect(lastStanding(g)).toBe(5);
    expect([standsIn('3'), standsIn('6'), standsIn(''), standsIn(null)]).toEqual([3, null, null, null]);
  });
});
