/** Every piece built for the secrets' scenes, by id (`sc_*`; their sizes in data/sceneKits.ts). */

import type { ShapeFn } from './kit';
import { SHAPES as COLD } from './cold';
import { SHAPES as COUNTRY } from './country';
import { SHAPES as DOORS } from './doors';
import { SHAPES as DREAM } from './dream';
import { SHAPES as GRAVES } from './graves';
import { SHAPES as MASONRY } from './masonry';
import { SHAPES as OVERGROWTH } from './overgrowth';
import { SHAPES as STONE } from './stone';

export const SCENE_SHAPES: Readonly<Record<string, ShapeFn>> = { ...GRAVES, ...MASONRY, ...DOORS, ...COUNTRY, ...COLD, ...DREAM, ...STONE, ...OVERGROWTH };
