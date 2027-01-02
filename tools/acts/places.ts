/**
 * What the light table (tools/act_sheet.mjs) has to know of the world, measured once and kept: where everybody who waits stands, and the fifteen at their
 * signs; how the place of each looks and lies; the ground about them; and what stands within a few metres of them, as plain blocks. Making the
 * whole world takes some ten seconds, and nothing of an act changes it, so tools/acts/bundle.mjs runs this alone and only when src/world (or where somebody stands) has changed.
 * Writes JSON to the path given. Development only.
 */

import { writeFileSync } from 'node:fs';
import { NPCS } from '../../src/data/npcs';
import { everybody } from '../../src/data/placeFolk';
import { REGIONS } from '../../src/data/regions';
import { sinkOf } from '../../src/render/snowPrints';
import { createGame } from '../../src/systems/game';
import { createOverworld } from '../../src/systems/overworld';
import { npcPlace } from '../../src/systems/npcs';
import type { PersonSpot } from '../../src/world/placePeople';
import { poiSite } from '../../src/world/poiSites';
import type { Prop } from '../../src/world/props';
import { regionPlan } from '../../src/world/regionPlan';
import { createWorldCollision } from '../../src/world/worldCollision';
import { hillSpot } from '../../src/world/tallManAt';

/** The ground's height on a square grid about a point: `n` by `n`, `step` metres apart, rows along z. */
export interface Patch {
  x: number; // its corner
  z: number;
  n: number;
  step: number;
  y: number[];
}

/** Something that stands there, as a block: its middle, foot, size and turn. */
export interface Block {
  kind: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
}

export interface Stand {
  spot: { x: number; z: number; yaw: number };
  near: Patch;
  wide: Patch;
  blocks: Block[];
  sink: number; // metres they stand in snow
}

export interface Places {
  people: Record<string, PersonSpot[]>; // by region
  pois: Record<string, { id: string; x: number; z: number; yaw: number; r: number; floor: number }[]>;
  stands: Record<string, Stand>; // by `id:n`
  signs: Record<string, { x: number; z: number; yaw: number }>; // the fifteen
  at: Record<string, string>; // whose data this was made of, to see when it is out of date
}

const NEAR = 4.5; // metres about somebody within which what stands there is kept

const world = createWorldCollision();
const game = createGame({ bare: true });
game.world = world;
game.overworld = createOverworld('hub_quad');
const round = (x: number, by = 1000): number => Math.round(x * by) / by;

function patch(x: number, z: number, half: number, step: number): Patch {
  const n = Math.round((half * 2) / step) + 1;
  const [x0, z0] = [x - half, z - half];
  return { x: x0, z: z0, n, step, y: Array.from({ length: n * n }, (_, i) => round(world.ground(x0 + (i % n) * step, z0 + Math.floor(i / n) * step), 10000)) };
}

function standAt(spot: { x: number; z: number; yaw: number }, props: Iterable<readonly Prop[]>): Stand {
  const blocks: Block[] = [];
  for (const some of props)
    for (const p of some) {
      if (Math.hypot(p.x - spot.x, p.z - spot.z) > NEAR + Math.max(p.w, p.d) / 2 || Math.max(p.w, p.d) > 14) continue;
      blocks.push({ kind: p.set ? p.set.id : p.kind, x: round(p.x), y: round(p.y), z: round(p.z), w: round(p.w), h: round(p.h), d: round(p.d), yaw: round(p.yaw) });
    }
  return { spot: { x: spot.x, z: spot.z, yaw: spot.yaw }, near: patch(spot.x, spot.z, 3, 0.15), wide: patch(spot.x, spot.z, 26, 2), blocks, sink: sinkOf(game, spot.x, spot.z, 0) };
}

const out: Places = { people: {}, pois: {}, stands: {}, signs: {}, at: {} };
for (const { who } of everybody()) out.at[who.id] = JSON.stringify(who.at);
for (const region of new Set(everybody().map((e) => e.region))) {
  const def = REGIONS.find((r) => r.id === region);
  if (!def) continue;
  const plan = regionPlan(def);
  out.people[region] = plan.people;
  const wanted = new Set(plan.people.map((s) => s.poi));
  out.pois[region] = [...wanted].map(poiSite).filter((s) => s !== undefined).map((s) => ({ id: s.def.id, x: s.x, z: s.z, yaw: s.yaw, r: s.r, floor: world.ground(s.x, s.z) }));
  for (const s of plan.people) out.stands[`${s.id}:${s.n}`] = standAt(s, plan.props.values());
}
for (const n of NPCS) {
  const at = n.creature ? undefined : npcPlace(n);
  if (!at) continue;
  out.signs[n.id] = at;
  out.stands[`${n.id}:0`] = standAt(at, []);
}
const hill = hillSpot(world); // the tall man, by the stone on Meadow Hill (systems/tallMan.ts sets him down)
if (hill) {
  out.signs.tall_man = hill;
  out.stands['tall_man:0'] = standAt(hill, []);
}
writeFileSync(process.argv[2]!, JSON.stringify(out));
