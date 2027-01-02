/**
 * What a planted realm's own file holds (render/planting/forms/): its sheet of painted leaves and blossoms, and how each of its plants is put together from it. One line here for a realm (docs/FLORA.md,
 * "Planting a realm"). Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { Rng } from '../../core/rng';
import type { Level } from '../../world/planting';
import type { Brush, RGB, Sheet } from './brush';
import { ARKHAM_FORMS } from './forms/arkham';
import { BEYOND_FORMS } from './forms/beyond';
import { BLACK_WOOD_FORMS } from './forms/black_wood';
import { CLOUD_SUMMIT_FORMS } from './forms/cloud_summit';
import { DREAMLAND_FORMS } from './forms/dreamlands';
import { DUNWICH_FORMS } from './forms/dunwich';
import { HUB_FORMS } from './forms/hub';
import { INNSMOUTH_FORMS } from './forms/innsmouth';
import { KN_YAN_FORMS } from './forms/kn_yan';
import { PROVIDENCE_FORMS } from './forms/providence';
import { RLYEH_FORMS } from './forms/rlyeh';
import { MOUNTAINS_FORMS } from './forms/mountains';
import { COURT_CENTRE_FORMS } from './forms/court_centre';
import { PIPING_DARK_FORMS } from './forms/piping_dark';
import { PALE_LATTICE_FORMS } from './forms/pale_lattice';
import { PNAKOTUS_FORMS } from './forms/pnakotus';
import { SPHERES_FORMS } from './forms/spheres';
import { VERMONT_FORMS } from './forms/vermont';
import { YUGGOTH_FORMS } from './forms/yuggoth';
import type { Sprout } from './sprout';

export interface Form {
  /** Puts one together, one unit high: `level` 0 is seen from a few metres, 1 from some tens, 2 from afar, where it also stands for those beside it that are not drawn. `n` is which of its variants. */
  make(b: Sprout, level: Level, rng: Rng, n: number): void;
  /** What climbs (data/plantings.ts `Climbs.up`) lays one of its stems along `line`, on a face that looks `out` at each of its points, in metres (drape.ts). */
  drape?(b: Sprout, line: readonly V3[], out: readonly V3[], rng: Rng): void;
  /**
   * Whether it is too stiff to be pressed down: a hood, a horn, a cap, a stone, a shrub's wood. Where nothing tall may stand (by a way, before the lens, about a foe and a fight) it stands there as a small
   * one of its kind, its own shape kept; grass, leaves and weed are laid low instead (shaders/planted.ts).
   */
  readonly stiff?: true;
  /** How many variants there are of each drawing. */
  readonly variants: readonly [number, number, number];
  /** Whether it is turned its own way, or with all of its drift (what bows, bows together). */
  readonly bows?: boolean;
  /** Whether the moon throws its shadow. */
  readonly casts?: boolean;
  /** How far its tone may go from the next one's. */
  readonly uneven?: number;
}

export interface Family {
  readonly region: string;
  readonly sheet: Sheet;
  paint(b: Brush): void;
  readonly forms: Readonly<Record<string, Form>>;
  /** What the land does to its leaves, from one end of a slow change over it to the other. */
  readonly tones: readonly [RGB, RGB];
}

export const FAMILIES: Readonly<Partial<Record<string, Family>>> = {
  hub: HUB_FORMS,
  arkham: ARKHAM_FORMS,
  ...(__DEMO__ ? {} : { beyond: BEYOND_FORMS, spheres: SPHERES_FORMS, dreamlands: DREAMLAND_FORMS, dunwich: DUNWICH_FORMS, providence: PROVIDENCE_FORMS, vermont: VERMONT_FORMS, innsmouth: INNSMOUTH_FORMS, kn_yan: KN_YAN_FORMS, yuggoth: YUGGOTH_FORMS, rlyeh: RLYEH_FORMS, black_wood: BLACK_WOOD_FORMS, pnakotus: PNAKOTUS_FORMS, mountains: MOUNTAINS_FORMS, piping_dark: PIPING_DARK_FORMS, court_centre: COURT_CENTRE_FORMS, cloud_summit: CLOUD_SUMMIT_FORMS, pale_lattice: PALE_LATTICE_FORMS }),
};
