/**
 * The Other Gods (2026-12-23, Phase 20a; docs/creature_models/other_gods.md, docs/CREATURE_REVIEWS.md §76): every blow is a step of the
 * dance, warned of for as long as a body of their height takes, and each lesson can be followed: one may stand between the marks of the
 * riven symbol, walk against the pull of the sky, and be missed by the fall where it is chosen.
 */
import { describe, expect, it } from 'vitest';
import { ATTACKS, attackRange } from '../src/data/attacks';
import { bodyOf } from '../src/data/bodies';
import { OWN_SPECS } from '../src/data/bossMoves';
import { ENTITIES } from '../src/data/registry';
import { PLAYER } from '../src/data/tuning';
import { reachOf, toCombatant } from '../src/systems/creatures';
import { planSpots } from '../src/systems/strikePlans';

const DEF = ENTITIES.find((d) => d.id === 'other_gods')!;
const { moves: MOVES } = toCombatant(DEF);
const { height: H, radius: R } = bodyOf(DEF);
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

describe("the Other Gods' blows", () => {
  it('warns of every blow of their own mass for as long as a body of 5.4 m takes (docs/BOSS_WEIGHT.md)', () => {
    expect(H).toBeCloseTo(5.4, 6);
    const least = Math.round(0.36 * Math.sqrt(H / 1.8) * 60);
    for (const id of ['othergods_smite', 'othergods_fall', 'othergods_eclipse']) expect(MOVES[id].hit!.window[0], id).toBeGreaterThanOrEqual(least);
    expect(MOVES.othergods_tremor.wave!.frame).toBeGreaterThanOrEqual(least);
  });

  it('comes down with two paws and stamps with two feet, each a step after the other', () => {
    expect([OWN_SPECS.othergods_smite.by, ATTACKS.othergods_smite.follow, OWN_SPECS.othergods_smite_2.by]).toEqual(['pawR', 'othergods_smite_2', 'pawL']);
    expect([OWN_SPECS.othergods_tremor.by, ATTACKS.othergods_tremor.follow, OWN_SPECS.othergods_tremor_2.by]).toEqual(['footR', 'othergods_tremor_2', 'footL']);
    expect(MOVES.othergods_tremor_2.wave!.speed).toBeGreaterThan(MOVES.othergods_tremor.wave!.speed);
  });

  it('strikes with the second paw as a paw and not as a wall', () => {
    const { reach, radius } = MOVES.othergods_smite_2.hit!;
    expect(reach + radius).toBeCloseTo(7.08, 1);
    expect(reach - radius).toBeLessThan(R + PLAYER.radius + 0.5); // (and no safe place at its feet)
  });

  it('leaves room to stand between the marks of the riven symbol, and by its own feet', () => {
    const m = MOVES.othergods_spokes.marks!;
    const spots = planSpots(m, { x: 3, z: 6 }, { x: 0, z: 0 }, R, seeded(5)).map(({ at }) => at);
    expect(spots).toHaveLength(8);
    for (const a of spots) {
      const near = Math.min(...spots.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.z - b.z)));
      expect(near - 2 * m.radius).toBeGreaterThan(2 * PLAYER.radius + 1);
      expect(Math.hypot(a.x, a.z) - m.radius).toBeGreaterThan(R + 2 * PLAYER.radius);
    }
  });

  it('draws one up after Barzai more slowly than one can walk', () => {
    const { pull } = MOVES.othergods_scream;
    expect(pull!.speed).toBeLessThan(PLAYER.walkSpeed);
    expect(pull!.range).toBeGreaterThan(20);
  });

  it('falls at the pace of a rolling body, and is chosen from where it can land', () => {
    const { hit, motion } = MOVES.othergods_fall;
    const [from, to] = motion!.window;
    expect((motion!.distance / (to - from)) * 60).toBeLessThan(18); // (m/s; docs/BOSS_WEIGHT.md lets a body of this height go at about 17)
    const [near, far] = attackRange('othergods_fall', reachOf(DEF));
    expect(far).toBeLessThan(motion!.distance + hit!.reach + hit!.radius + PLAYER.radius);
    expect(near).toBeGreaterThan(R + 2);
  });
});
