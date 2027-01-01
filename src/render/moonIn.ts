/**
 * How much of the moon comes in at the windows of a house, from one moment to the next (2026-12-31): the clouds go by out there and the panes on
 * the floor pale and brighten with them, a roof of rain cloud leaves a grey rest of it, and each stroke of lightning throws the whole window across the room,
 * white, with whatever stands in the way. Told by the sky (render/overcast.ts, render/lightning.ts), read by the lights (render/worldLights.ts) and by the
 * beams in the air (render/paneShafts.ts). Render only.
 */

import { MOON_PANE } from '../data/moonlight';

/** What comes in now: 1 is a clear moon. */
export const MOON_IN = { now: 1 };

/** Lightning's light at this moment, whether or not one stands under the sky to see it (0..1). */
export const STRIKE = { light: 0 };

/** The share of the moon that comes in with so much of her light coming `direct` (render/moonOut.ts: it was a swell of its own, 2026-12-31, whatever the sky did), under a sky shut by `over` (0..1), with `strike` of lightning. */
export function moonIn(direct: number, over: number, strike: number): number {
  return (MOON_PANE.veiled + (1 - MOON_PANE.veiled) * direct) * (1 - MOON_PANE.storm * over) + MOON_PANE.flash * strike;
}
