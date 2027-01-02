/** What every living wonder of the open land is to the one place that keeps them (render/wonders/index.ts). */

import type { V3 } from '../../core/geom';
import type { Seen } from './medusaLife';

export interface WonderFrame {
  eye: V3;
  ahead: number; // the way the picture looks, radians (0: north)
  dt: number; // seconds since the last
  time: number;
  seen: Seen; // where the investigator is, how long they have stood still, and how much peace there is
  dark: number; // 0 by the light of evening, 1 in the deep of the night
  rain: number; // 0..1: how much of a rain falls (a thunderstorm's too)...
  storm: number; // ...of a thunderstorm there is...
  gale: number; // ...and of a wind that drives (a gale's, and a storm's)
  mind: number; // 0 sane, 1 as far gone as the picture shows (Settings: FX intensity, reduced motion)
  region: string | null;
}

export interface Wonder {
  readonly names: readonly string[]; // what the photographs call it, and what is of it (tools/wonder_shots.mjs)
  /** Whether it is of the land they stand in; where it is not, `update` is told so once and lets go of what it held. */
  readonly regions: readonly string[];
  /** How far off it is seen, metres, if it is of a place and not of whoever stands there: then it is kept for one who looks over the border into its realm, and asks of each spot whose it is. */
  readonly reach?: number;
  update(f: WonderFrame, here: boolean): void;
  places(name: string): readonly V3[];
  /** Whose recordings it may call for (data/creatureSets.ts): fetched while one is in its realm, so that the first of them is heard as itself. */
  readonly heard?: readonly string[];
  /** One that comes but now and then is to come now, or what of it is called `name` (the photographs: tools/wonder_shots.mjs). */
  call?(name: string): void;
}
