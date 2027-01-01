/**
 * A body that walks a laid dungeon of chambers, for the tests (2027-01-01): the investigator's breadth and height, moved in short steps, pushed out of the true colliders by the game's own
 * `resolveCapsule` and set down on the layout's own floors, as the game moves its bodies. It knows nothing of chambers or walls: where it can get to is what the colliders and the floors let it.
 */

import type { V3, XZ } from '../src/core/geom';
import { gathered, type DungeonPlan } from '../src/data/chamberRooms';
import { CHAMBER, type ChamberDef, type WayDef } from '../src/data/chambers';
import { navOf, type Nav } from '../src/world/chambers/nav';
import { inside } from '../src/world/chambers/outline';
import { solidsOf, worldOf, type Solids } from '../src/world/chambers/solids';
import { floorsAt, highest, inThroat } from '../src/world/chambers/surfaces';
import { resolveCapsule, type CollisionWorld } from '../src/world/colliders';
import { layoutDungeon, type DungeonLayout } from '../src/world/dungeonKit';

export const { r: R, h: H } = CHAMBER.body;
const PACE = 0.12; // metres a step: what a runner covers in a sixtieth of a second, and a little
const FALL = 0.3;

/** A small plan about what a test asks: its chambers, its ways, and nothing else. */
export const plan = (chambers: readonly ChamberDef[], ways: readonly WayDef[], more: Partial<DungeonPlan> = {}): DungeonPlan => ({ id: 'test', name: 'Test', region: 'arkham', chambers, ways, ...more });

/** A chamber in few words: a stone hall 4 m high, unless it says otherwise. */
export const room = (id: string, at: ChamberDef['at'], more: Partial<ChamberDef> = {}): ChamberDef => ({ id, kind: 'hall', at, shape: { kind: 'rect', wide: 8, long: 8 }, high: 4, skin: 'castle', ...more });

/** The entrance's hall, its doorway at the plan's 0, 0, its far wall at z -8.5. */
export const porch = (more: Partial<ChamberDef> = {}): ChamberDef => room('porch', [0, 0, -4.5], more);
export const OUT: WayDef = { a: 'porch', b: null, at: [0, 0] };

export const lay = (p: DungeonPlan, door: XZ = { x: 0, z: 0 }, base = 0): DungeonLayout => layoutDungeon(gathered(p), door, base);

export interface Place {
  d: DungeonLayout;
  solids: Solids;
  world: CollisionWorld;
  nav: Nav;
}

export function placeOf(d: DungeonLayout): Place {
  const solids = solidsOf(d);
  return { d, solids, world: worldOf(d, solids), nav: navOf(d, solids) };
}

/** The floor under feet at a height, or NaN where the plan has none: the solid. */
export const under = (d: DungeonLayout, p: V3): number => highest(floorsAt(d, p.x, p.z), p.y);

/** Whether a point of the plan is in some chamber or some passage that is walked. */
export const held = (d: DungeonLayout, x: number, z: number): boolean => d.chambers!.list.some((c) => inside(c.outline, x, z)) || d.chambers!.ways.some((w) => w.walked && w.kind !== 'hatch' && inThroat(w, x, z));

/** One step of a body by (dx, dz). False when it has gone where there is no floor at all. `over`: an edge is walked over, as the investigator does and no foe. */
export function step(p: Place, at: V3, dx: number, dz: number, over: boolean): boolean {
  at.x += dx;
  at.z += dz;
  resolveCapsule(p.world, at, R, H, over);
  const y = under(p.d, at);
  if (Number.isNaN(y)) return false;
  if (y > at.y + CHAMBER.step + 1e-3) return false; // (it stands under every floor there is: in the solid)
  at.y = at.y - y > CHAMBER.step ? Math.max(y, at.y - FALL) : y;
  return true;
}

/** Walks a body straight to a place; how near it came. `fall`: it may fall on its way, and goes on once it has landed. */
export function walkTo(p: Place, at: V3, to: XZ, over: boolean, near = 0.12): number {
  let off = Math.hypot(to.x - at.x, to.z - at.z);
  let stuck = 0;
  while (off > near && stuck < 14) {
    const by = Math.min(PACE, off) / off;
    if (!step(p, at, (to.x - at.x) * by, (to.z - at.z) * by, over)) return Infinity;
    const now = Math.hypot(to.x - at.x, to.z - at.z);
    stuck = now > off - PACE * 0.1 ? stuck + 1 : 0;
    off = now;
  }
  return off;
}

/** Lets a body fall to whatever is beneath it. */
export function settle(p: Place, at: V3): boolean {
  for (let k = 0; k < 400; k++) {
    const y = at.y;
    if (!step(p, at, 0, 0, true)) return false;
    if (Math.abs(at.y - y) < 1e-6) return true;
  }
  return false;
}
