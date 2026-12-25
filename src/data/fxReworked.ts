/**
 * Whether effects are drawn as the rework draws them (docs/FX_FIDELITY.md): `?fx=old` (main.ts) draws every blow, cast and shot as it was
 * before, to compare. The flag and the old drawing go once the author has judged every batch.
 */

import { HORROR_FX, type HorrorFx } from './horrorFx';

/** `old`: every creature and every shot drawn as before. */
export const FX = { old: false };

/** What the blows of roster id `id` are made of, if it is a horror (data/horrorFx.ts): undefined for any other, and while the old drawing is asked for. */
export const horrorFx = (id: string | undefined): HorrorFx | undefined => (FX.old || !id || !Object.hasOwn(HORROR_FX, id) ? undefined : HORROR_FX[id]);
