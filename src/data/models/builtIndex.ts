/** The models built in code that are named among the baked ones (render/boats/builtModels.ts makes them): what the simulation reads of each. */

import type { ModelInfo } from './index';

/** The rowing boat, metres: stem to stern, half her breadth, keel to gunwale amidships. */
export const ROWBOAT = { long: 4.5, beam: 0.82, deep: 0.62 } as const;

export const BUILT_INFO: Readonly<Record<string, ModelInfo>> = {
  rowboat: { kit: 'built', x0: -2.3, x1: 2.3, y0: 0, y1: 1.1, z0: -0.95, z1: 0.95, round: false, tris: 3000 },
  rowboat_afloat: { kit: 'built', x0: -2.3, x1: 2.3, y0: 0, y1: 0.9, z0: -0.86, z1: 0.86, round: false, tris: 3000 },
};
