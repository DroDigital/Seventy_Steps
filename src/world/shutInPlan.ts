/**
 * Where the people shut in are (2026-12-27; data/shutIns.ts, docs/SIDE_QUESTS.md): each has the house nearest the place written for them. Its
 * front is made theirs (`Prop.shutIn`: shutInHouse.ts), what the plan had strewn before the door and the window is taken away so that one can
 * walk up and knock, and what hides their lights from those who come (shutInSight.ts), and no foe keeps its post within a stone's throw of a
 * lit door. Laid last, with no random draw: nothing else moves. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import type { RegionDef } from '../data/regions';
import { SHUT_INS } from '../data/shutIns';
import { SHUT_IN } from '../data/tuning';
import { colliderGap } from './colliders';
import { houseFrame, houseHalf, STEP } from './houseAddons';
import type { SpawnPoint } from './placements';
import { propColliders, type Prop } from './props';
import { LEAF_IN, shutFront, type ShutFront } from './shutInHouse';
import { clearSight } from './shutInSight';
import { surface } from './terrain';
import { toWorld } from './worldMap';

export interface ShutInSpot {
  id: string;
  house: Prop;
  place: { x: number; z: number; yaw: number }; // where they are spoken with, at the front wall between their door and their window; yaw: out into the street
  step: XZ; // where one stands to knock: on the stone, an arm's reach from the wood
  window: { x: number; y: number; z: number }; // the middle of their window's glass
  side: -1 | 1; // which side of the door it is on: 1 the right hand of one who faces the house
}

/** What stands where it is, whoever lives behind it: a house, a model of a scene or a monument. */
const HARD: ReadonlySet<Prop['kind']> = new Set(['house', 'set']);

/** The spots before a front that are walked or looked over, in the house's frame: metres along it, and out from it. */
const before = ({ side, window: { x } }: ShutFront): readonly (readonly [number, number])[] => [[0, 1.6], [0, 3], [0, 4.4], [side * 1.7, 1.2], [side * 1.7, 2.6], [x, 1.2], [x, 2.6], [side * 1.2, 4], [-side, 1.4], [-side, 2.8]]; // (2026-12-28: and before the window itself, which is not always 1.7 m from the door)

/** The region's shut-ins, each in a house of `props`, which it marks as theirs; clears the way to their doors of `props` and `spawns`. */
export function planShutIns(region: RegionDef, props: Prop[], spawns: SpawnPoint[]): ShutInSpot[] {
  const out: ShutInSpot[] = [];
  for (const who of SHUT_INS) {
    if (who.region !== region.id) continue;
    const at = toWorld(region, who.at);
    const off = (p: Prop): number => Math.hypot(p.x - at.x, p.z - at.z);
    const house = props.filter((p) => p.kind === 'house' && !p.shutIn).reduce<Prop | null>((a, b) => (a && off(a) <= off(b) ? a : b), null);
    const front = house && shutFront(house);
    if (!house || !front) continue; // (tests/shutIns.test.ts holds every one of them to a house)
    house.shutIn = who.id;
    const [in_, d] = [houseFrame(house), houseHalf(house)[1]];
    const clear = before(front).map(([x, z]) => in_(x, d + z));
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i]!;
      if (HARD.has(p.kind)) continue;
      const solid = propColliders(p);
      if (clear.some((q) => (solid.length ? solid.some((c) => colliderGap(c, q.x, q.z) < SHUT_IN.clear) : Math.hypot(p.x - q.x, p.z - q.z) < p.w + SHUT_IN.clear))) props.splice(i, 1);
    }
    clearSight(house, front, props); // (2026-12-29: and what hides the lantern and the lit window from those who come to it: a crown is no solid)
    const step = in_(0, d - LEAF_IN[house.style ?? 'clapboard'] + SHUT_IN.arm);
    for (let i = spawns.length - 1; i >= 0; i--) if (Math.hypot(spawns[i]!.at.x - step.x, spawns[i]!.at.z - step.z) < SHUT_IN.peace) spawns.splice(i, 1);
    const edge = [-1, 0, 1].map((k) => in_((k * STEP.w) / 2, d + STEP.z + STEP.d / 2));
    if (house.y + STEP.h - Math.min(...edge.map((q) => surface(q.x, q.z))) > SHUT_IN.stride) house.tread = true;
    const glass = in_(front.window.x, d);
    out.push({
      id: who.id, house, step, side: front.side,
      place: { ...in_(front.window.x / 2, d + 0.2), yaw: house.yaw },
      window: { x: glass.x, y: house.y + front.window.y, z: glass.z },
    });
  }
  return out;
}
