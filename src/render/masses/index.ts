/** The pieces that the masses of the planted lands beyond the earth are built of, gathered (2027-01-02; world/massForms.ts stands them; data/massKits.ts has their sizes). Render only. */

import type { ShapeFn } from '../lore/types';
import { LATTICE_SHAPES } from './lattice';
import { SUMMIT_SHAPES } from './summit';

export const MASS_SHAPES: Readonly<Record<string, ShapeFn>> = { ...SUMMIT_SHAPES, ...LATTICE_SHAPES };
