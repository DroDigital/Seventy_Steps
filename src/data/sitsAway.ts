/**
 * Those with a place of their own by a sign who sit for a while where somebody else waits (2026-12-29; systems/sitsAway.ts keeps them to it): Wingate Peaslee, once he has been
 * given his mother's one glove and has said that he will go over, and need not sit very near. Two rows before her last chair and a little to one side, on a folding chair of the
 * college's, with his book and his back to her: she has him before her eyes, and he need not know it. It is over once somebody has told her what the boy was asked for; from then
 * on she says herself that he has been. He says nothing there. His own chair is where one finds him whenever one looks for him. Data only.
 */

import type { ActKind } from './npcActs';
import { heardKey, laidKey } from './outsideKeys';

export interface SeatAway {
  poi: string;
  spot: readonly [out: number, left: number]; // metres out of the place's front and to its left (data/placePeople/types.ts)
  face: number;
  act: ActKind;
  told: string; // from when on they go there,
  untold: string; // and until when;
  been: string; // what is told once they are home again for good: whoever speaks of the visit as over waits for it
}

/** He has sat before her, and has gone home: from then on she says so (placePeople/alice.ts). */
export const WINGATE_HAS_BEEN = 'been:wingate';

export const SITS_AWAY: Readonly<Record<string, SeatAway>> = {
  peaslee: { poi: 'hub_theatre', spot: [18.45, 1.75], face: Math.PI + 0.06, act: 'read', told: laidKey('left_hand_glove', 'wingate'), untold: heardKey('alice', 'told_of_it'), been: WINGATE_HAS_BEEN },
};

export const AWAY = {
  near: 60, // metres from that chair within which they are met on it, and farther off at home: so that whoever goes to look for them at home has them there
  walk: 60, // seconds at the least from when they say so to when they are seen to sit there
  leap: 12, // metres between two looks: the investigator came by a sign or a load, and has seen nobody go
} as const;
