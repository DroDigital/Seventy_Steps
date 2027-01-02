/**
 * The pace of the levels (round 60: a playthrough found "minimal level progression": at level 26 a level cost 35 of
 * R'lyeh's foes, and asked for "moderate grinding, sufficient to maintain progression without becoming exhausting or
 * tedious"). At the standing a person has in each ring of the world (tests/balanceModel.ts), the next level costs at most
 * thirty of that ring's own lesser foes on what one of them pays (systems/bounty.ts; forty until 2026-12-28, when the author asked
 * again for less grinding), so a few rounds of the foes about an Elder Sign buy one; each ring explored buys levels of its own; and
 * the most levels are not all bought before the last ring is.
 */
import { describe, expect, it } from 'vitest';
import { ENTITIES } from '../src/data/registry';
import { QUESTS } from '../src/data/quests';
import { ECHOES, LEVELS } from '../src/data/tuning';
import { paidFor } from '../src/systems/bounty';
import { levelPrice, LEVEL_IDS } from '../src/systems/levels';
import { buy, KILLED, lesserFoes, RINGS, standings, type Standing } from './balanceModel';

const bought = (s: Pick<Standing, 'levels'>): number => LEVEL_IDS.reduce((n, id) => n + s.levels[id], 0);
const ringOf = (id: string): number => RINGS.findIndex((r) => ENTITIES.find((e) => e.id === id)!.regions.some((x) => r.includes(x)));
const MOST = LEVEL_IDS.reduce((n, id) => n + LEVELS[id].max, 0);
/** Levels these Echoes buy, as the model's build goes. */
const levelsFor = (echoes: number): number => bought({ levels: buy(echoes) });

describe('the pace of the levels (round 60)', () => {
  const table = standings();
  const rings = RINGS.map((_, k) => table.filter((s) => ringOf(s.id) === k));

  it('a level costs at most thirty (forty-two until 2026-12-28) of the foes of the ring a person stands in', () => {
    for (const [k, list] of rings.entries()) {
      const foes = lesserFoes(RINGS[k]);
      const mean = list.reduce((n, s) => n + bought(s), 0) / list.length;
      const kills = list.reduce((n, s) => n + levelPrice(s.levels), 0) / list.length / ((foes.echoes * ECHOES.foe) / foes.count);
      expect(kills, `ring ${k} (${RINGS[k].join(', ')}): ${kills.toFixed(0)} of its foes a level at ${Math.round(mean)} levels`).toBeLessThanOrEqual(30);
    }
  });

  it('each ring explored buys levels of its own', () => {
    const first = rings.map((list) => Math.min(...list.map(bought)));
    for (let k = 1; k < first.length; k++) expect(first[k] - first[k - 1], `ring ${k}`).toBeGreaterThanOrEqual(3);
  });

  it('the last ring is met short of the most levels, and what the world carries buys the first sixty', () => {
    expect(Math.max(...rings[rings.length - 1].map(bought))).toBeLessThan(MOST - 30);
    const carried = lesserFoes().echoes + ENTITIES.filter((e) => e.bossScript).reduce((n, e) => n + e.drops.echoes, 0);
    expect(levelsFor(carried)).toBeGreaterThanOrEqual(60);
  });

  it('one who comes to the last ring with every favour done and every horror before it slain still has a quarter of the levels to buy', () => { // (2026-12-28; of ninety it had been ten)
    const horrors = ENTITIES.filter((e) => e.bossScript && ringOf(e.id) < RINGS.length - 1).reduce((n, e) => n + paidFor(e), 0);
    const favours = Object.values(QUESTS).reduce((n, q) => n + (q.reward?.echoes ?? 0) + q.stages.reduce((m, s) => m + (s.gift?.echoes ?? 0), 0), 0);
    expect(favours).toBeGreaterThan(100_000);
    expect(levelsFor(KILLED * lesserFoes().echoes * ECHOES.foe + horrors + favours)).toBeLessThan(MOST * 0.75); // the rest is for the Outer Dark, the hunt, whoever is killed for what they carry, and the journeys after
  });
});
