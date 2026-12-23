/** The way into the crypt (2026-12-22): a prism stood on end at either side and two laid over them, and a sill of flags in the thickness of the wall, where neither room's floor lies. */

import type { Rng } from '../../core/rng';
import type { V3 } from '../../core/geom';
import { CRYPT } from '../../data/yaddithGho';
import { DUNGEON } from '../../data/tuning';
import { facing, frameOf, WALL } from './walls';
import { prism, times, toneOf, v, type Stonework } from './mason';

const POST = { r: 0.27, out: 0.31 }; // its breadth, and how far beyond the opening's edge its axis stands
const SILL = { from: -0.02, to: 0.62, stones: 3 }; // metres into the wall's thickness, from its inner face
const { floor } = CRYPT;

/** `half`: from the hall's middle to the wall's middle line. */
export function layDoorway(w: Stonework, half: number, mid: V3, rng: Rng): void {
  const f = frameOf('door', mid);
  const inner = half - WALL.thick / 2;
  const [side, top] = [DUNGEON.door / 2 + POST.out, DUNGEON.lintel];
  for (const deep of [0.16, WALL.thick - 0.2]) {
    for (const s of [-1, 1]) prism(w, f.at(s * side, inner + deep, -0.2), f.at(s * (side + (rng() - 0.5) * 0.05), inner + deep, top + 0.06), POST.r, rng, toneOf(rng), { ends: [false, false], bend: 0.02 });
    prism(w, f.at(-side - 0.75 - rng() * 0.3, inner + deep, top + 0.38), f.at(side + 0.75 + rng() * 0.3, inner + deep, top + 0.36), 0.33, rng, toneOf(rng), { bend: 0.03 });
  }
  const wide = (DUNGEON.door + POST.out * 2 + 0.2) / SILL.stones;
  for (let k = 0; k < SILL.stones; k++) {
    const u0 = (k - SILL.stones / 2) * wide + 0.03;
    const u1 = u0 + wide - 0.06;
    const y = floor.top * (0.35 + 0.4 * rng());
    const flag = [f.at(u0, inner + SILL.from, y), f.at(u1, inner + SILL.from, y), f.at(u1, inner + SILL.to, y), f.at(u0, inner + SILL.to, y)];
    w.face(facing(flag, v(0, 1, 0)), times(toneOf(rng), 1.1));
  }
  const dark = [f.at(-side, inner - 0.05, -floor.deep), f.at(side, inner - 0.05, -floor.deep), f.at(side, inner + SILL.to, -floor.deep), f.at(-side, inner + SILL.to, -floor.deep)];
  w.face(facing(dark, v(0, 1, 0)), [0.05, 0.045, 0.045]);
}
