/**
 * The salts that colour a flask of lamp oil (2026-12-23, asked: Dr. Morgan has long muttered that "lamp oil burns blue if you add the right
 * salts. Don't ask me which", and nothing came of it). Three, sold by the paper and by what they look like, and each burns the colour of its
 * crystals, as these three truly do: muriate of copper blue, verdigris green, permanganate of potash violet. The colour is plain; what each
 * fire does is learnt by burning it (systems/salts.ts), and a paper goes into the next flask thrown.
 * The blue flame counts as light, which some foes cannot abide though fire is nothing to them; the green runs wide and burns long and low;
 * the violet goes up all at once. Data only.
 */

import type { Carried } from './afflictions';
import type { PoolDef } from './moves';

export type SaltId = 'copper' | 'verdigris' | 'potash';
export const SALT_IDS: readonly SaltId[] = ['copper', 'verdigris', 'potash'];
export const isSalt = (id: unknown): id is SaltId => (SALT_IDS as readonly unknown[]).includes(id);

/** What a flask's fire is to those it burns, by the bestiary's words for what hurts them (data/schema.ts `weak`). */
export type FlameKind = 'fire' | 'light';

export interface SaltDef {
  hue: 'cold' | 'sickly' | 'violet'; // the flame's (render/flameRamp.ts `FLAME_HUES`)
  crystal: string; // the salt's own colour, dry in its paper (CSS): what the HUD shows until it has been burnt...
  flame: string; // ...and its flame's, after
  kind: FlameKind;
  pool?: PoolDef; // what it leaves burning, where that is not what plain oil does (data/moves.ts `throw`)
  burst?: { radius: number; damage: number; poise: number; carries: Carried }; // it goes up all at once: a blow to every foe this near where it breaks, and its flash in their gauge of burning
}

export const SALTS: Readonly<Record<SaltId, SaltDef>> = {
  copper: { hue: 'cold', crystal: '#5c93b8', flame: '#6fb2ff', kind: 'light' },
  verdigris: { hue: 'sickly', crystal: '#5fa67e', flame: '#8fe070', kind: 'fire', pool: { radius: 3.1, life: 780, tick: 30, damage: 8, fire: true, carries: { kind: 'burn', load: 12 } } },
  potash: { hue: 'violet', crystal: '#a27bb8', flame: '#c08cff', kind: 'fire', burst: { radius: 2.8, damage: 46, poise: 40, carries: { kind: 'burn', load: 34 } }, pool: { radius: 1.5, life: 90, tick: 20, damage: 9, fire: true, carries: { kind: 'burn', load: 14 } } },
};

/** What a flask's fire weighs on a foe the bestiary says is hurt by its kind. Plain oil is fire as well; what fears light meets it seldom, and fears it more. */
export const FLAME_WEAK: Readonly<Record<FlameKind, number>> = { fire: 1.25, light: 1.6 };

/** The most papers of each salt carried: one for every flask the pockets hold (data/playTuning.ts `OIL`). */
export const SALT_CARRY = 5;

/** What the save holds once a salt has been seen to burn: `salt:<id>`. */
export const SALT_KNOWN = 'salt:';
