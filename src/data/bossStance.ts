/**
 * A horror's stance (docs/REBALANCE.md, rule 3): what its poise is and what wears it down. It breaks under four to six well-placed heavy blows
 * (one of the sword-cane's weighs 34), never under light ones alone, and mends when it is let be. Broken, the horror is held open as after a
 * parry, for one critical blow. Pure data.
 */

import type { PunishBand } from './bossPunish';

/** The poise of every horror that fights by a script, by its band (data/entities; tests/bossStance.test.ts). */
export const STANCE_POISE: Readonly<Record<PunishBand, number>> = { first: 130, middle: 150, deep: 170, last: 190 };

export const STANCE = {
  light: 0.35, // a light blow's or a shot's share of its poise damage...
  floor: 1, // ...and what it leaves of the stance at the least: only a heavy blow breaks one
  recovery: 1.35, // how much more a blow weighs that lands once the horror's own has been struck: the punish well placed
  mend: 420, // frames without a blow before the stance is whole again (a common foe's: COMBAT.poiseReset)
  critical: 1.8, // what the first blow into a broken stance weighs (one into a parried wind-up: BOSS.riposte)
};
