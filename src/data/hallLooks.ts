/**
 * The looks of the boss halls that have one of their own (2026-12-22, asked: "make the whole boss room look better as well"), in place of
 * their realm's (data/looks.ts): eased to as the camera comes in at the door and away from as it leaves (render/realmLook.ts), the mist
 * with it (render/volumetricFog.ts). By boss. Data only. (2026-12-25: every boss's hall has one: data/hallLooksHouses.ts, hallLooksDeep.ts;
 * the open horrors' courts have theirs in data/courtLooks.ts.)
 */

import type { FogDef } from './fogs';
import { DEEP_LOOKS } from './hallLooksDeep';
import { HOUSE_LOOKS } from './hallLooksHouses';
import { look, type Look } from './looks';

export interface HallLook {
  look: Look;
  dark?: number; // the most of the night's dark it lies in (0..1; 1 unless it is said): a hall open to the sky is as black as the heath in the deep of the night, and a fight has to be read (as DUNGEON_LIGHT.arena has it for the roofed ones)
  floor?: number; // the share of its stone's own paleness its floor keeps (2026-12-27: under the light a fight is read by, Kadath's marble and Yuggoth's fungus outshone what stood on them)
  cloth?: readonly [number, number, number]; // its carpets' colour, where not its kit's (render/floorInlay.ts): the one red lay in nearly every hall, and under a blue light it turned an anomaly's magenta
  air?: true; // what floats in it is its own (as render/yaddithGho/cryptFx.ts makes the crypt's), not its realm's (data/airFields.ts)
  mist?: Partial<Omit<FogDef, 'color'>>; // what is changed of the realm's mist (its colour is the look's)
}

export const HALL_LOOKS: Readonly<Record<string, HallLook>> = __DEMO__ ? HOUSE_LOOKS : { // (the demo's halls are all among the houses')
  // The crypt on Yaddith-Gho: black basalt and grey ash, warm where the fire under the floor falls on it, cold as the sea where it does not.
  ghatanothoa: {
    look: look({
      grade: ['#0a0708', '#3a1e18', '#7c706a', '#f6d8b8'], native: 0.78, accents: ['#c85c26', '#3e7464'], mist: '#50605a',
      sky: ['#6c988a', '#18221f'], ambient: ['#8c9690', 0.95], moon: ['#a8c4bc', 0.65], far: '#1c2220',
    }),
    dark: 0.91,
    air: true,
    mist: { density: 0.045, height: 1.9, haze: 0.004, patchy: 0.7, wind: [0.35, 0.2] },
  },
  ...HOUSE_LOOKS,
  ...DEEP_LOOKS,
};
