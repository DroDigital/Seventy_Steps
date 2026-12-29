/**
 * What is seen to happen in an open court, told as it happens, so that it can be heard where and when it does (2026-12-28; docs/PLACE_SOUND.md,
 * "What is seen is heard"): each step of a chase of lights and each leap of an arc (render/signalFx.ts), and each of the slow beats of Azathoth's
 * drums (render/courtPlays.ts). The pictures tell it and render/audio/atm/places.ts takes it, a frame later at the most; what nobody takes is
 * soon forgotten. Render only.
 */

import type { V3 } from '../core/geom';

export interface SeenPlay {
  what: 'signal' | 'drum';
  at: V3;
  share: number; // how far along its run it is: 0 a chase's first step, 1 its last; for a drum, how hard it is struck
}

const KEPT = 32; // no more than these wait to be heard: with the sound off nobody takes them
const plays: SeenPlay[] = [];

export function tellSeen(what: SeenPlay['what'], at: V3, share: number): void {
  if (plays.length >= KEPT) plays.shift();
  plays.push({ what, at: { x: at.x, y: at.y, z: at.z }, share });
}

/** What has happened since it was last asked. */
export const takeSeen = (): SeenPlay[] => plays.splice(0);
