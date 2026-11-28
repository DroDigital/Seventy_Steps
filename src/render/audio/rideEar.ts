/**
 * The ear settling into a long ride (2026-11-28; data/rideTuning.ts `RIDE_EAR`, the footsteps' round 124 settle made for a ride): `busy`
 * seconds of steady riding, grown while the ride keeps one pace on one ground and given back faster once it does not; and the share of
 * its level each part of the ride keeps for it. Pure.
 */

import { RIDE_EAR } from '../../data/rideTuning';

/** `busy` after `dt` seconds more, steady or not: held under the point where the ease is whole, so a change is soon heard whole. */
export function settleRide(busy: number, dt: number, steady: boolean): number {
  const s = RIDE_EAR;
  return steady ? Math.min(s.after + s.over, busy + dt) : Math.max(0, busy - dt * s.recover);
}

/** The share of its level a part of the ride keeps after `busy` seconds: whole for the first `after`, then easing (smoothly) to `floor` over `over`. */
export function settleShare(busy: number, floor: number): number {
  const u = Math.min(1, Math.max(0, (busy - RIDE_EAR.after) / RIDE_EAR.over));
  return 1 - (1 - floor) * u * u * (3 - 2 * u);
}

/** A change of gait or ground is heard whole again: the settling goes back to where the ease begins. */
export const settleAfresh = (busy: number): number => Math.min(busy, RIDE_EAR.after);
