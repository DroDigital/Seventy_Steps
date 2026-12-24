/**
 * How the Crawling Chaos strikes with a blow that was somebody else's (2026-12-24, Phase 20e; docs/creature_models/nyarlathotep.md: "They
 * are struck with these hands, from this hollow"; systems/signatures/nyarlathotep.ts `borrowed`). Its last phase takes the blows of the
 * horrors slain before it, and its body has none of their clips: each is told by what it is made of, and plays the one of its own six
 * that does the same thing, timed through the borrowed blow's own strike (render/models/modelPlayer.ts `clipFrame`). Pure: no Three.js.
 */

import type { MoveDef } from './moves';

/** The body that borrows: its model's name, and whose moves are its own. */
export const BORROWER = 'nyarlathotep_eldritch';

/**
 * Its own blow that a borrowed one is struck as: what draws in, by the maw; what lands all about it, by the hands thrown out as the maw breaks; what
 * comes down from over it, by the fist; what takes hold or goes straight at one, by the grip; what sweeps, by the hands going round; what is let loose, looked or
 * cried, from the hollow with the howl; and what comes up or down on marked ground, by the hands lifted as for its stars.
 */
export function struckAs(m: MoveDef): string {
  if (m.pull) return 'nyar_maw';
  if (m.hit) {
    const { reach, radius, arc: [from, to], unblockable } = m.hit;
    if (reach < radius) return 'nyar_maw_burst';
    if (unblockable) return 'nyar_grip';
    if (Math.abs(to - from) >= 60) return 'nyar_chaos';
    return m.motion ? 'nyar_grip' : 'nyar_fist';
  }
  if (m.marks || m.cloud || m.pool || m.wave) return 'nyar_stars';
  return 'nyar_howl';
}
