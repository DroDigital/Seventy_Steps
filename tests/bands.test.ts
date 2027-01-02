/** The rebalance's bands (docs/REBALANCE.md), held in the everyday check on three horrors, met early, midway and late; every other is an audit's (bandAudit.ts). */
import { describe, expect, it } from 'vitest';
import { getEntity } from '../src/data/registry';
import { encounters, measure, tally, type Tally } from './bandRuns';
import { misses, EACH } from './bands';
import { PERSONAS, personaFight, type Tried } from './personas';

const FIGHTS = 6;
/** One of the first hours, one of the deep and one of the last: each with the share one who never dodges may win of it with everything bought. */
const SAMPLE: readonly (readonly [string, readonly [number, number]])[] = [['the_outsider', [0.5, 1]], ['yig', [0, 0.84]], ['nyarlathotep', [0, 0.5]]];
const of = (r: Partial<Tally>): Tally => ({ id: 'x', who: 'adept', place: 'standing', wins: 1, seconds: 150, ...r }) as Tally;

describe('the three players of the rebalance', () => {
  it.each(SAMPLE)('%s falls to one who dodges, and never at its standing to one who does not: only what is bought past it may tell', (id, [least, most]) => {
    const s = encounters().find((x) => x.id === id)!;
    const won = (who: 'masher' | 'adept', place: 'standing' | 'cap'): number => tally(id, who, place, measure(s, who, place, FIGHTS)).wins;
    expect(won('masher', 'standing')).toBe(0);
    const grown = won('masher', 'cap');
    expect(grown).toBeGreaterThanOrEqual(least); // (the first hours' may be outgrown)
    expect(grown).toBeLessThanOrEqual(most); // (the last's hardly)
    expect(won('adept', 'standing')).toBeGreaterThanOrEqual(2 / 3);
  }, 90_000);

  it('fight the same fight again from the same seed', () => {
    const s = encounters()[0];
    const once = () => measure(s, 'learner', 'standing', 1, 3)[0];
    expect(once()).toEqual(once());
  });

  it('try a horror\'s other numbers without changing them', () => {
    const def = getEntity('dr_munoz')!;
    const was = { ...def.stats };
    const s = encounters()[0];
    const run = personaFight({ id: 'dr_munoz', kit: { levels: s.levels, reinforced: 0, doses: 0, draughts: 0 }, persona: PERSONAS.masher, seed: 1, tried: { health: 0.01, damage: 1 } });
    expect(run.won).toBe(true);
    expect(def.stats).toEqual(was);
  });

  it('leave what is not said of a horror as it is: with other health alone it strikes as hard as ever', () => { // (it did no harm at all, and every band told from that was wrong: 2027-01-02)
    const kit = { levels: encounters()[0].levels, reinforced: 0, doses: 0, draughts: 0 };
    const of = (tried?: Tried) => personaFight({ id: 'dr_munoz', kit, persona: PERSONAS.masher, seed: 1, tried });
    expect(of({ health: 1 })).toEqual(of());
    expect(of({ damage: 1 })).toEqual(of());
  });

  it('are held to their bands: a win too many or too few is told, and a fight too short or too long', () => {
    expect(misses(of({}), EACH)).toEqual([]);
    expect(misses(of({ wins: 0.5 }), EACH)).toHaveLength(1);
    expect(misses(of({ seconds: 20 }), EACH)).toHaveLength(1);
    expect(misses(of({ who: 'masher', wins: 0.5 }), EACH)).toHaveLength(1);
    expect(misses(of({ who: 'masher', wins: 0, seconds: 5 }), EACH)).toEqual([]); // how soon it dies is no matter
  });
});
