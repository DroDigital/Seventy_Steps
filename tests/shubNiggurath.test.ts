/**
 * Shub-Niggurath (2026-12-24, Phase 20b; docs/creature_models/shub_niggurath.md, docs/CREATURE_REVIEWS.md §77): a cloud on goats' legs, with
 * no eye and no front, whose blows are of her own parts. Each is warned of for as long as a body of eighteen metres takes, reaches past her
 * rim and not across her ring, and leaves what its lesson says it leaves.
 */
import { describe, expect, it } from 'vitest';
import { ATTACKS, attackRange } from '../src/data/attacks';
import { bodyOf } from '../src/data/bodies';
import { OWN_SPECS } from '../src/data/bossMoves';
import { ENTITIES } from '../src/data/registry';
import { PLAYER } from '../src/data/tuning';
import { reachOf, toCombatant } from '../src/systems/creatures';

const DEF = ENTITIES.find((d) => d.id === 'shub_niggurath')!;
const { moves: MOVES } = toCombatant(DEF);
const { height: H, radius: R } = bodyOf(DEF);
const RING = 32; // metres: the Black Wood's

describe("Shub-Niggurath's blows", () => {
  it('has no eyes', () => expect(DEF.assembly!.eyes).toBeUndefined());

  it('warns of every blow of her own mass for as long as a body of 18 m takes (docs/BOSS_WEIGHT.md)', () => {
    const least = Math.round(0.36 * Math.sqrt(H / 1.8) * 60);
    expect(least).toBe(68);
    for (const id of ['shub_ropes', 'shub_stampede', 'shub_hoof']) expect(MOVES[id].hit!.window[0], id).toBeGreaterThanOrEqual(least);
  });

  it('strikes each with the part of her it is named for', () => {
    const by = Object.fromEntries(['shub_ropes', 'shub_stampede', 'shub_birth', 'shub_musk', 'shub_hoof', 'shub_womb', 'shub_womb_burst'].map((id) => [id, OWN_SPECS[id].by]));
    expect(by).toEqual({ shub_ropes: 'ropes', shub_stampede: 'cloud', shub_birth: 'belly', shub_musk: 'mouths', shub_hoof: 'hoof_1', shub_womb: 'womb', shub_womb_burst: 'womb' });
  });

  it('reaches past her rim, and leaves half of her ring to stand in', () => {
    for (const id of ['shub_ropes', 'shub_hoof', 'shub_womb_burst']) {
      const { reach = 0, radius } = MOVES[id].hit!;
      expect(reach + radius, id).toBeGreaterThan(R + 2 * PLAYER.radius);
      expect(reach + radius, id).toBeLessThan(RING * 0.75);
    }
  });

  it('tramples at the pace of so great a body, from where the charge can arrive', () => {
    const { hit, motion } = MOVES.shub_stampede;
    const [from, to] = motion!.window;
    expect((motion!.distance / (to - from)) * 60).toBeLessThan(32);
    expect(attackRange('shub_stampede', reachOf(DEF))[1]).toBeLessThanOrEqual(motion!.distance + hit!.reach + hit!.radius + PLAYER.radius);
  });

  it('draws one in more slowly than one can run, and then breaks', () => {
    expect(MOVES.shub_womb.pull!.speed).toBeLessThan(PLAYER.walkSpeed);
    expect(ATTACKS.shub_womb.follow).toBe('shub_womb_burst');
  });

  it('holds her next blow while the cloud comes down', () => {
    expect(DEF.bossScript!.phases[1]).toMatchObject({ settles: 156, breaksOff: true });
  });
});
