/**
 * The Daemon Pipers (2026-12-24, Phase 20c; docs/creature_models/daemon_pipers.md, docs/CREATURE_REVIEWS.md §79): two players out of one mass, who play
 * and never strike. The second has a part of his own, and it falls in the gaps of the first's.
 */
import { describe, expect, it } from 'vitest';
import { ATTACKS } from '../src/data/attacks';
import { OWN_SPECS } from '../src/data/bossMoves';
import { ENTITIES } from '../src/data/registry';
import { toCombatant } from '../src/systems/creatures';

const DEF = ENTITIES.find((d) => d.id === 'daemon_pipers')!;
const { moves: MOVES } = toCombatant(DEF);
/** Where a fan's bolts go, in degrees off its middle. */
const fan = ({ count = 1, spread = 0 }: { count?: number; spread?: number }): number[] => Array.from({ length: count }, (_, i) => (count > 1 ? (i / (count - 1) - 0.5) * spread : 0));

describe("the Daemon Pipers' tune", () => {
  it('goes from flute to flute, the second late', () => {
    expect(['pipers_phrase', 'pipers_phrase_2', 'pipers_phrase_3'].map((id) => OWN_SPECS[id].by)).toEqual(['flute_a', 'flute_b', 'flute_a']);
    expect((['pipers_phrase', 'pipers_phrase_2'] as const).map((id) => ATTACKS[id].follow)).toEqual(['pipers_phrase_2', 'pipers_phrase_3']);
  });

  it('answers a chord of six with five, each in a gap of the first', () => {
    expect(ATTACKS.pipers_chord.follow).toBe('pipers_chord_2');
    const [first, second] = [fan(MOVES.pipers_chord.volley!), fan(MOVES.pipers_chord_2.volley!)];
    expect([first.length, second.length]).toEqual([6, 5]);
    second.forEach((way, i) => expect(way).toBeCloseTo((first[i] + first[i + 1]) / 2, 5));
  });

  it('is heard at their feet: neither the phrase nor the chord is picked only from afar', () => {
    for (const id of ['pipers_phrase', 'pipers_chord']) expect(MOVES[id].hit ?? null, id).toBeNull();
    for (const id of ['pipers_phrase', 'pipers_chord'] as const) expect(ATTACKS[id].range[0], id).toBe(0);
  });

  it('strikes nobody with its body', () => {
    for (const id of DEF.bossScript!.phases.flatMap((p) => p.attacks.map((a) => a.id))) expect(['flute_a', 'flute_b', 'flutes'], id).toContain(OWN_SPECS[id].by);
  });

  it('holds the next note while the second catches the first up', () => expect(DEF.bossScript!.phases[1]).toMatchObject({ settles: 144, breaksOff: true }));
});
