/**
 * Where something small goes to ground (2027-01-01; render/sidleLife.ts): in at the foot of the nearest stone, if there is one it can come to without passing whoever frightened
 * it, or else into the soft of the ground a little way off. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { SIDLE } from '../data/lifeTuning';
import { chunkContent } from './chunks';
import { waterOver } from './herds';
import { standable } from './terrain';
import { wayClear } from './wayClear';
import { chunkOf } from './worldMap';

const STONES: ReadonlySet<string> = new Set(['rock', 'monolith', 'pillar', 'ruin', 'obelisk', 'wall', 'wreck', 'boat', 'log']);

/** Where one at `at` goes, `from` somebody. */
export function nookOf(at: XZ, from: XZ): XZ {
  const away = Math.atan2(at.x - from.x, at.z - from.z);
  let best: { at: XZ; d: number } | null = null;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of chunkContent(chunkOf(at.x) + i, chunkOf(at.z) + j).props) {
    if (!STONES.has(p.kind)) continue;
    const [dx, dz] = [p.x - at.x, p.z - at.z];
    const d = Math.hypot(dx, dz);
    const edge = Math.min(p.w, p.d) * 0.5;
    const far = d - edge;
    if (far > SIDLE.nook || far < 0.1 || (best && far >= best.d)) continue;
    const turn = Math.atan2(dx, dz) - away;
    if (Math.cos(turn) < -0.3) continue; // (not past whoever it runs from)
    const to = { x: at.x + (dx / d) * far, z: at.z + (dz / d) * far };
    if (standable(to.x, to.z)) best = { at: to, d: far };
  }
  if (best) return best.at;
  for (let k = 0; k < 9; k++) {
    const turn = away + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5;
    const to = { x: at.x + Math.sin(turn) * SIDLE.off, z: at.z + Math.cos(turn) * SIDLE.off };
    if (standable(to.x, to.z) && waterOver(to.x, to.z) < 0.15 && wayClear(at.x, at.z, to.x, to.z)) return to;
  }
  return at;
}
