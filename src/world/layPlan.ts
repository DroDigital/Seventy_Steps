/**
 * The doors a thing can be put under (2026-12-28; data/quests.ts `LayAtDoor`, docs/THOSE_WHO_WAIT.md): each is the front door of the house nearest
 * the point written for it, or of one of a town's named buildings, and never of a house somebody is shut up in, whose door is knocked at for
 * another reason (shutInPlan.ts). What the land strewed on the way up to it is taken away, no post of the land is kept within a stone's throw, and
 * where the house stands on a slope with its door over one's head, a flight of steps is built up to it. Laid after everything else in the region's
 * plan (regionPlan.ts), with no draw of chance: nothing that stood in the world moves. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { QUESTS, type LayAtDoor } from '../data/quests';
import type { RegionDef } from '../data/regions';
import { SHUT_IN } from '../data/tuning';
import type { CivicSite } from './civics';
import { colliderGap } from './colliders';
import { houseFrame, houseHalf, STEP } from './houseAddons';
import type { SpawnPoint } from './placements';
import { landsOwn } from './placePeople';
import { propColliders, type Prop } from './props';
import { PROP_DROP } from './propDrop';
import { LEAF_IN } from './shutInHouse';
import { layStoop } from './stoops';
import { surface } from './terrain';
import { toWorld } from './worldMap';

/** Such a door, in the world's own coordinates. */
export interface LayDoorSpot {
  quest: string; // whose errand it is of
  thing: string; // what is put under it
  id: string; // the spot's, in the errand's data
  region: string;
  house: Prop;
  step: XZ; // where one stands to knock: on the stone, an arm's reach from the wood
  wood: XZ; // the foot of the door
  yaw: number; // the way the house looks: whoever knocks faces the other way
}

/** The stairs up to a door that hangs over the land before it. Their steps are the monuments' own (`work_stair`: render/workShapesWalls.ts), so these three are that builder's. */
const STAIR = {
  from: 0.5, // metres from the land to the stone at the door, past which a stair is built: under it, the lower stone does (`TREAD`)
  rise: 0.19, // metres a step rises at the least
  run: 0.36, // metres from one step to the next
  wide: 1, // half its breadth: a hand more than the stone's at each side
  proud: 0.05, // metres each tread stands over its plan
} as const;

/** The spots on the way up to a door, metres out from the front wall, that are kept clear. */
const WAY = [1.6, 3, 4.4] as const;

/** What stands where it is, whoever lives behind it. */
const HARD: ReadonlySet<Prop['kind']> = new Set(['house', 'set']);

const PLANNED = new Map<string, readonly LayDoorSpot[]>();
/** The doors of a realm, as they were last laid; undefined where its plan has not laid them. */
export const laidDoors = (region: string): readonly LayDoorSpot[] | undefined => PLANNED.get(region);

type Door = LayAtDoor & { id: string };

/** Every door a thing can be put under in `region`, with its errand. */
const doorsIn = (region: string): { quest: string; thing: string; at: Door }[] =>
  Object.entries(QUESTS).flatMap(([quest, q]) =>
    q.stages.flatMap(({ goal }) => (goal.kind === 'lay' ? goal.at.flatMap((l) => (l.kind === 'door' && l.region === region ? [{ quest, thing: goal.thing, at: l }] : [])) : [])),
  );

/** The house a door is of. */
function houseOf(region: RegionDef, at: Door, props: readonly Prop[], civics: readonly CivicSite[]): Prop | null {
  const site = at.civic === undefined ? undefined : civics.find((c) => c.def.id === at.civic);
  if (at.civic !== undefined && !site) return null;
  const point = site ?? toWorld(region, at.at);
  const off = (p: Prop): number => Math.hypot(p.x - point.x, p.z - point.z);
  return props.filter((p) => p.kind === 'house' && !p.shutIn && (!site || off(p) < site.r)).reduce<Prop | null>((a, b) => (a && off(a) <= off(b) ? a : b), null);
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** A flight from the stone before `house`'s door down to the land, and its treads laid as ground. */
function stairTo(house: Prop): Prop {
  const [in_, d] = [houseFrame(house), houseHalf(house)[1]];
  const edge = d + STEP.z + STEP.d / 2;
  const top = house.y - PROP_DROP + STEP.h; // (as the stone is drawn: world/propDrop.ts)
  let [run, foot, tall] = [2, 0, 0];
  for (let k = 0; k < 6; k++) { // (the land falls on under it: the longer it is, the lower its foot)
    const at = in_(0, edge + run);
    foot = surface(at.x, at.z);
    tall = top - foot - STAIR.rise - STAIR.proud; // its highest tread is a step under the stone
    run = Math.max(3, Math.ceil(tall / STAIR.rise)) * STAIR.run;
  }
  const at = in_(0, edge + run / 2);
  const n = Math.max(3, Math.ceil(tall / STAIR.rise));
  for (let k = 0; k < n; k++) {
    const y = foot + tall * (1 - smooth(k / n)) + STAIR.proud;
    layStoop({ ...house, style: 'stone', d: edge + ((k + 1) * run) / n - STEP.z - STEP.d / 2, y: y - STEP.h, tread: undefined });
  }
  return { kind: 'set', x: at.x, y: foot, z: at.z, w: STAIR.wide, d: run / 2, h: tall, yaw: house.yaw, seed: house.seed, laid: true, set: { id: 'work_stair', walk: true } };
}

/** Finds the doors of `region` among `props`, clears the way to them of `props` and `spawns`, and builds what they need to be come to. */
export function planLayDoors(region: RegionDef, props: Prop[], spawns: SpawnPoint[], civics: readonly CivicSite[]): LayDoorSpot[] {
  const out: LayDoorSpot[] = [];
  const ready = new Set<Prop>(); // (two things may be put under one door)
  for (const { quest, thing, at } of doorsIn(region.id)) {
    const house = houseOf(region, at, props, civics);
    if (!house) continue; // (tests/placeQuests.test.ts holds every one of them to a house)
    const [in_, d] = [houseFrame(house), houseHalf(house)[1]];
    const leaf = d - LEAF_IN[house.style ?? 'clapboard'];
    const step = in_(0, leaf + SHUT_IN.arm);
    out.push({ quest, thing, id: at.id, region: region.id, house, step, wood: in_(0, leaf), yaw: house.yaw });
    if (ready.has(house)) continue;
    ready.add(house);
    const clear = WAY.map((z) => in_(0, d + z));
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i]!;
      if (HARD.has(p.kind)) continue;
      const solid = propColliders(p);
      if (clear.some((q) => (solid.length ? solid.some((c) => colliderGap(c, q.x, q.z) < SHUT_IN.clear) : Math.hypot(p.x - q.x, p.z - q.z) < p.w + SHUT_IN.clear))) props.splice(i, 1);
    }
    for (let i = spawns.length - 1; i >= 0; i--) if (Math.hypot(spawns[i]!.at.x - step.x, spawns[i]!.at.z - step.z) < SHUT_IN.peace && landsOwn(spawns[i]!)) spawns.splice(i, 1);
    const edge = [-1, 0, 1].map((k) => in_((k * STEP.w) / 2, d + STEP.z + STEP.d / 2));
    const over = house.y + STEP.h - Math.min(...edge.map((q) => surface(q.x, q.z)));
    if (over > STAIR.from) props.push(stairTo(house));
    else if (over > SHUT_IN.stride) house.tread = true;
    layStoop(house);
  }
  PLANNED.set(region.id, out);
  return out;
}
