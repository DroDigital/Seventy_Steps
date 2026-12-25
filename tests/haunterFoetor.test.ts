/**
 * The Haunter's foetor (2026-12-07, decided: docs/CREATURE_REVIEWS.md §15, "an utterly unbearable foetor welled forth from the unseen
 * heights, choking and sickening the trembling watchers"): it replaces the storm, which was never its doing. A
 * bank of poisoned air over its maker (`over`), grey (`look: 'miasma'`: the tale gives it no colour), forty frames' warning, eight small
 * hurts that together are one blow of its own, and time to walk out of it.
 */
import { describe, expect, it } from 'vitest';
import { ENTITIES } from '../src/data/registry';
import { PLAYER } from '../src/data/tuning';
import { toCombatant } from '../src/systems/creatures';

const HAUNTER = ENTITIES.find((d) => d.id === 'haunter_of_the_dark')!;
const MOVES = toCombatant(HAUNTER).moves;

describe("the Haunter's foetor", () => {
  it('is its blow in the storm\'s place, and the storm is gone', () => {
    expect(MOVES.haunter_foetor).toBeDefined();
    expect((MOVES as Record<string, unknown>).haunter_storm).toBeUndefined();
  });

  it('wells over its maker, grey, and all of it together weighs no more than one whole blow', () => {
    const c = MOVES.haunter_foetor.cloud!;
    expect([c.over, c.look, c.kind]).toEqual([true, 'miasma', 'toxic']);
    expect(c.frame).toBe(40);
    expect(Math.floor(c.life / c.tick)).toBe(8);
    expect(8 * c.damage).toBeLessThanOrEqual(HAUNTER.stats.damage); // (2026-12-25, the rebalance: eight hurts of nine; of five before it)
  });

  it('can be walked out of from its middle within its warning, with time to spare', () => {
    const c = MOVES.haunter_foetor.cloud!;
    const out = Math.ceil((c.radius / PLAYER.walkSpeed) * 60);
    expect(out).toBeLessThanOrEqual(c.frame);
    expect(c.frame + c.tick - out).toBeGreaterThanOrEqual(30); // and half a second to spare before its first hurt
  });
});
