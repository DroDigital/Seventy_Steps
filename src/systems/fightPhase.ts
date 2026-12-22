/**
 * A boss's brain for one phase of its script (spec §3E): the archetype's temperament with that
 * phase's weighted attacks, each used inside its distance bracket for the boss's size. Creatures
 * without a script choose evenly among their own attacks (one with blows of its own, data/foeMoves.ts, by systems/foeChoice.ts). Pure: no Three.js.
 */

import { brainOf, type AttackChoice, type BrainDef } from '../data/archetypes';
import { attackRange } from '../data/attacks';
import { isFoeBlow } from '../data/bossMoves';
import { bandOf, PUNISH } from '../data/bossPunish';
import type { AttackId, BossScript, EntityDef } from '../data/schema';
import type { Fight } from './fightTypes';

/** The weighted attacks a creature fights with in `phase` of its script (clamped); without one, its own attacks evenly. */
export function phaseAttacks(def: EntityDef, phase = 0, script = def.bossScript): readonly { id: AttackId; weight: number }[] {
  const phases = script?.phases;
  if (!phases?.length) return def.behavior.attacks.map((id) => ({ id, weight: 1 }));
  return phases[Math.min(phase, phases.length - 1)].attacks;
}

export function phaseBrain(def: EntityDef, phase: number, height: number, extra: readonly AttackChoice[] = [], script = def.bossScript): BrainDef {
  const choices: AttackChoice[] = phaseAttacks(def, phase, script).map((a) => ({ move: a.id, weight: a.weight, range: attackRange(a.id, height) }));
  const own = !(script ?? def.bossScript) && def.behavior.attacks.some(isFoeBlow); // a standard enemy with blows of its own (2026-12-02): foeChoice.ts
  const brain = brainOf(def.behavior.archetype, def.behavior.params, [...choices, ...extra], own);
  const band = (script ?? def.bossScript) && bandOf(def.id); // the first horrors step aside from fewer of the investigator's blows (round 83)
  return band && brain.params.evade ? { ...brain, params: { ...brain.params, evade: brain.params.evade * PUNISH[band].evade } } : brain;
}

/** When the act of a fight's change of phase (its model's `phase` clip) begins, in the fight's `frames`: as it entered the phase; or, where an opening move still holds the body a phase gave it (two phases entered at once), as that ends. */
export const actBegins = (f: Pick<Fight, 'phasedAt' | 'stood'>): number => Math.max(f.phasedAt ?? 0, f.stood ? f.stood.frames + f.stood.opening.frames : 0);

/** The phase a boss at this health fraction has reached: the deepest whose `hpBelow` it has fallen under. */
export function phaseAt(script: BossScript | undefined, fraction: number): number {
  let at = 0;
  script?.phases.forEach((p, i) => {
    if (i > 0 && fraction < p.hpBelow) at = i;
  });
  return at;
}
