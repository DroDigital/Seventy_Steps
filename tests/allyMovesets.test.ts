/**
 * The allies' own blows (2026-12-24, Phase 21; data/allyMoves.ts). tests/bossMovesets.test.ts holds them to what is asked of every moveset
 * that is its creature's own; this holds what is an ally's alone: it never stands before a foe with nothing to do, from a hand's breadth to
 * as far as it throws; it picks no blow from further than the blow comes; and nothing it does touches the investigator's mind.
 */
import { describe, expect, it } from 'vitest';
import { ALLY_MOVES } from '../src/data/allyMoves';
import { ATTACKS, attackRange, compileAttack } from '../src/data/attacks';
import { bodyOf } from '../src/data/bodies';
import { blowOf } from '../src/data/foeBlows';
import { getEntity } from '../src/data/registry';
import type { AttackId } from '../src/data/schema';
import { tipOf } from '../src/systems/deathNotes';

const PERSON = 0.35; // the radius of the smallest it fights, metres
const THROWS_NOTHING: Readonly<Record<string, number>> = { cats_of_ulthar: 9 }; // a cat has no blow to throw, only the clan's call: as far as he is heard, metres (docs/creature_models/cats_of_ulthar.md)
const allies = Object.keys(ALLY_MOVES).map((id) => ({ id, def: getEntity(id)! }));

describe('an ally with blows of its own', () => {
  it('is an ally, and strikes nothing else', () => {
    for (const { id, def } of allies) {
      expect(def.tier, id).toBe('ally');
      for (const a of def.behavior.attacks) expect(Object.keys(ALLY_MOVES[id as keyof typeof ALLY_MOVES]), `${id} strikes ${a}`).toContain(a);
    }
  });

  it('has a blow for every distance from its own skin to sixteen metres (a cat, to nine), and two to choose between wherever a blade would reach it', () => {
    for (const { id, def } of allies) {
      const { height, radius } = bodyOf(def);
      const picks = def.behavior.attacks.map((a) => attackRange(a as AttackId, height));
      for (let d = radius + PERSON; d <= (THROWS_NOTHING[id] ?? 16); d += 0.1) {
        const fit = picks.filter(([lo, hi]) => d >= lo && d <= hi).length;
        expect(fit, `${id} at ${d.toFixed(1)} m`).toBeGreaterThanOrEqual(d <= radius + PERSON + 1.2 ? 2 : 1);
      }
    }
  });

  it('picks a blow only from where the blow comes to', () => {
    for (const { id, def } of allies) {
      const { height } = bodyOf(def);
      for (const a of def.behavior.attacks as readonly AttackId[]) {
        const m = compileAttack(a, def.stats, height);
        if (m.marks || ATTACKS[a].effect === 'teleport') continue; // laid about its foe, wherever it stands; or it goes there
        const [, far] = attackRange(a, height);
        const comes = m.hit ? m.hit.reach + m.hit.radius + (m.motion?.distance ?? 0) + PERSON : m.wave ? m.wave.reach : (m.shot?.range ?? m.volley!.range);
        expect(far, `${id}'s ${a} comes to ${comes.toFixed(2)} m`).toBeLessThanOrEqual(comes);
      }
    }
  });

  it('touches no mind, and every blow has its tell, its mark and its matter, and says what it does', () => {
    for (const { id, def } of allies) {
      for (const a of Object.keys(ALLY_MOVES[id as keyof typeof ALLY_MOVES]) as AttackId[]) {
        expect(ATTACKS[a].sanity, `${id}'s ${a}`).toBeUndefined();
        expect(ATTACKS[a].effect, `${id}'s ${a}`).toBe(a === 'nasht_step' ? 'teleport' : undefined); // (the flame that carries the two priests: docs/creature_models/nasht_kaman_thah.md)
        expect(blowOf(id, a), `${id}'s ${a}`).toBeDefined();
        expect(tipOf(a), `${id}'s ${a}`).toBeTruthy();
      }
      expect(def.stats.sanityDamage, id).toBe(0);
    }
  });
});
