/** The rebalance's bands (docs/REBALANCE.md), held in the everyday check on three horrors, met early, midway and late; every other is an audit's (bandAudit.ts). */
import { describe, expect, it } from 'vitest';
import { getEntity } from '../src/data/registry';
import { encounters, measure, tally, type Tally } from './bandRuns';
import { misses, EACH } from './bands';
import { PERSONAS, personaFight } from './personas';

const FIGHTS = 6;
const SAMPLE = ['the_outsider', 'yig', 'nyarlathotep'];
const of = (r: Partial<Tally>): Tally => ({ id: 'x', who: 'adept', place: 'standing', wins: 1, seconds: 150, ...r }) as Tally;

describe('the three players of the rebalance', () => {
  it.each(SAMPLE)('%s falls to one who dodges, and not to one who never does, however much they have', (id) => {
    const s = encounters().find((x) => x.id === id)!;
    const won = (who: 'masher' | 'adept', place: 'standing' | 'cap'): number => tally(id, who, place, measure(s, who, place, FIGHTS)).wins;
    expect(won('masher', 'standing')).toBe(0);
    expect(won('masher', 'cap')).toBeLessThanOrEqual(1 / 3);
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
    const run = personaFight({ id: 'dr_munoz', kit: { levels: s.levels, reinforced: 0, doses: 0 }, persona: PERSONAS.masher, seed: 1, tried: { health: 0.01, damage: 1 } });
    expect(run.won).toBe(true);
    expect(def.stats).toEqual(was);
  });

  it('are held to their bands: a win too many or too few is told, and a fight too short or too long', () => {
    expect(misses(of({}), EACH)).toEqual([]);
    expect(misses(of({ wins: 0.5 }), EACH)).toHaveLength(1);
    expect(misses(of({ seconds: 20 }), EACH)).toHaveLength(1);
    expect(misses(of({ who: 'masher', wins: 0.5 }), EACH)).toHaveLength(1);
    expect(misses(of({ who: 'masher', wins: 0, seconds: 5 }), EACH)).toEqual([]); // how soon it dies is no matter
  });
});
