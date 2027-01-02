/**
 * What the land's planners lay apart, kept apart (2026-11-27, asked of two screenshots of Benefit Street: "find other logic errors"). Each
 * planner keeps its own props off the occupancy, but the occupancy is a coarse disc: a house's wing runs past it, and a tree, stump or log
 * of one stream is laid where another stream's headstone, hedge, fence or trunk already stands. A scan of every realm found a house's wing
 * through its neighbour in Arkham, and trunks through trunks, headstones, crosses, fences and the courts' hedges in eleven realms. Run once
 * every house's wings are known, before the traders' lamps. Pure: no Three.js.
 */

import { propsMeet } from './footprints';
import { beforeMouth } from './moundHill';
import type { DoorLayout } from './dungeonKit';
import { colliderReach, LAMP_APART, type Prop } from './props';

/** What stands on a trunk: a tree, a conifer, a stump, a fallen log. Two of them in one place, or one through anything built, is no growth. */
const TRUNKS: ReadonlySet<Prop['kind']> = new Set(['tree', 'pine', 'stump', 'log']);
const CELL = 8; // metres: props are filed by cells this wide, so each is tried only against those near it
const MARGIN = -0.05; // metres: a touch is allowed, a trunk inside another solid is not

/** The props near each, filed by cell over what their colliders reach. */
function nearby(props: readonly Prop[]): (p: Prop) => Prop[] {
  const cells = new Map<string, Prop[]>();
  const reach = new Map<Prop, number>();
  for (const p of props) {
    const r = colliderReach(p) * 1.5; // (a turned box's corner lies past half its bounds)
    reach.set(p, r);
    if (!r) continue;
    for (let i = Math.floor((p.x - r) / CELL); i <= Math.floor((p.x + r) / CELL); i++) {
      for (let j = Math.floor((p.z - r) / CELL); j <= Math.floor((p.z + r) / CELL); j++) {
        const k = `${i},${j}`;
        (cells.get(k) ?? cells.set(k, []).get(k)!).push(p);
      }
    }
  }
  return (p) => {
    const r = reach.get(p) ?? colliderReach(p) * 1.5;
    const out = new Set<Prop>();
    for (let i = Math.floor((p.x - r) / CELL); i <= Math.floor((p.x + r) / CELL); i++) {
      for (let j = Math.floor((p.z - r) / CELL); j <= Math.floor((p.z + r) / CELL); j++) for (const q of cells.get(`${i},${j}`) ?? []) if (q !== p) out.add(q);
    }
    return [...out];
  };
}

/** Two houses whose walls or wings meet: the later is laid without its wing, and if they still meet, the earlier too. Mutates (`noWing`). */
export function apartHouses(props: readonly Prop[]): void {
  const houses = props.filter((p) => p.kind === 'house');
  const near = nearby(houses);
  houses.forEach((h, i) => {
    for (const o of near(h)) {
      if (houses.indexOf(o) > i || !propsMeet(h, o, MARGIN)) continue;
      h.noWing = true;
      if (propsMeet(h, o, MARGIN)) o.noWing = true;
    }
  });
}

/** Takes up every trunk standing through another solid (the later of two trunks), in place. */
export function clearTrunks(props: Prop[]): void {
  const near = nearby(props);
  const gone = new Set<Prop>();
  for (let i = props.length - 1; i >= 0; i--) {
    const p = props[i]!;
    if (TRUNKS.has(p.kind) && near(p).some((q) => !gone.has(q) && propsMeet(p, q, MARGIN))) gone.add(p);
  }
  for (let i = props.length - 1; i >= 0; i--) if (gone.has(props[i]!)) props.splice(i, 1);
}

/** What marks a way: it stands in no rock (the rock goes), and no lamp of one stream stands within LAMP_APART of an earlier one (2026-11-28: the country's roads come into a town at its street ends, where a wayside lamp met the street's). In place. */
export function apartMarks(props: Prop[]): void {
  const marks = new Set<Prop['kind']>(['lamp', 'cross', 'obelisk']);
  const near = nearby(props);
  const gone = new Set<Prop>();
  const lamps: Prop[] = [];
  for (const p of props) {
    if (p.kind !== 'lamp') continue;
    if (lamps.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < LAMP_APART)) gone.add(p);
    else lamps.push(p);
  }
  for (const p of props) if (p.kind === 'rock' && near(p).some((q) => marks.has(q.kind) && !gone.has(q) && propsMeet(p, q, MARGIN))) gone.add(p);
  for (let i = props.length - 1; i >= 0; i--) if (gone.has(props[i]!)) props.splice(i, 1);
}

/** What the land scatters, and may be taken up from before a dungeon's way in; nothing planned (a grave, a lamp, a monument's stone) is. */
const SCATTER: ReadonlySet<Prop['kind']> = new Set(['tree', 'pine', 'bush', 'rock', 'stump', 'log', 'ruin']);
const APPROACH = { out: 15, wide: 3.2 } as const; // metres before a dungeon's door kept open, and to each side of its middle

/** Whether something that is `r` metres about (x, z) stands across the way into one of these. */
export const beforeDoors = (doors: readonly DoorLayout[], x: number, z: number, r: number): boolean => doors.some((o) => {
  const m = beforeMouth(o, x, z);
  return m.o > 0 && m.o < APPROACH.out + r && Math.abs(m.a) < APPROACH.wide + r;
});

/** How far about its middle a thing hides a front: a crown from farther off than its trunk stands in the way. */
export const hides = (p: Prop): number => (p.kind === 'tree' || p.kind === 'pine' ? 2.6 : Math.max(p.w, p.d));

/** Takes up what the land scattered before the dungeons' doors, in place (2026-12-23: a ruin's wall stood across the vaults' arch in Red Hook, a boulder in the archives' way). */
export function clearDoors(props: Prop[], doors: readonly DoorLayout[]): void {
  for (let i = props.length - 1; i >= 0; i--) {
    const p = props[i]!;
    if (SCATTER.has(p.kind) && beforeDoors(doors, p.x, p.z, hides(p))) props.splice(i, 1);
  }
}

/** Takes up what the land scattered where a dungeon's hill has risen past its root, in place: `over` is the hills' rise (world/moundHill.ts `hillOver`). */
export function clearHills(props: Prop[], over: (x: number, z: number) => number): void {
  for (let i = props.length - 1; i >= 0; i--) if (SCATTER.has(props[i]!.kind) && over(props[i]!.x, props[i]!.z) > ROOT) props.splice(i, 1);
}
const ROOT = 0.6; // metres of earth a trunk may stand in
