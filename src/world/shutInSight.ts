/**
 * What grows between a lit door and those who come to it (2026-12-29; data/shutIns.ts, docs/SIDE_QUESTS.md). A player finds the door by the
 * lantern beside it and by the one lit window, and has to see them from as far as the mist lets a light be seen. A crown has no solid, so a way
 * that is clear to walk may still lead up to a house nobody sees: the great tree before Munroe's stood hard by his window, and hid it and the
 * door from a third of the land before it. The places one comes over are gone through here, in the open before the front, and what hides
 * the lights from too many of them is taken away, the worst first, until they are seen from nearly everywhere; a tree beside the house, or one
 * that is walked past in three steps, stays. The houses, the columns and the lie of the land are what they are, and a place they hide the door
 * from is not counted. No draw is made. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { hasLineOfSight, type Collider, type CollisionWorld } from './colliders';
import { houseFrame, houseHalf } from './houseAddons';
import { propColliders, type Prop } from './props';
import type { ShutFront } from './shutInHouse';
import { surface } from './terrain';

export const SHUT_SIGHT = {
  from: [6, 9, 12, 15, 18, 21, 24], // metres from the door it is looked at from: to the farther side of the broadest street or lawn there is before one
  aside: [-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60], // and degrees to either side of straight before it
  eye: 1.7, // metres over the ground: the investigator's own eyes
  hidden: 0.2, // the share of the looks from there at the lantern and at the window that what grows may hide: a tree at the edge of the yard hides up to a sixth, from places one is out of again in a few steps; the two that stood right before a front hid a third
} as const;

/** What grows, and may be taken away for a light to be seen; nothing that was built or laid is. */
const GROWS: ReadonlySet<Prop['kind']> = new Set(['tree', 'pine', 'bush']);

/** What a plant hides, as the solid it has not: about as broad and as low as its boughs are drawn (render/floraKit.ts; most hang to a man's knee or his belt). */
function boughs(p: Prop): Collider {
  const [radius, from, to] = p.kind === 'tree' ? [p.h * 0.34, 0.14, 1] : p.kind === 'pine' ? [p.h * 0.2, 0.08, 1] : [p.w, 0, 1.15];
  return { kind: 'cylinder', x: p.x, z: p.z, radius, y0: p.y + p.h * from, y1: p.y + p.h * to };
}

/** A look from a place before the house at one of its two lights. */
export interface Look {
  from: XZ;
  at: 'lantern' | 'window';
}

/** The looks at a house's lantern and at its lit window that would find them if nothing grew before it, and those of them that each plant hides. */
export function looksAt(house: Prop, front: ShutFront, props: readonly Prop[]): { looks: Look[]; hides: Map<Prop, Set<Look>> } {
  const [in_, d] = [houseFrame(house), houseHalf(house)[1]];
  const reach = Math.max(...SHUT_SIGHT.from) + d + 2;
  const about = props.filter((p) => Math.hypot(p.x - house.x, p.z - house.z) < reach + Math.hypot(p.w, p.d));
  const world: CollisionWorld = { colliders: about.filter((p) => !GROWS.has(p.kind)).flatMap((p) => propColliders(p)), off: new Set(), ground: surface, contain() {} };
  const { lamp, window: glass } = front;
  const lights = [
    { at: 'lantern' as const, ...in_(lamp.x, d + lamp.z), y: house.y + lamp.y },
    { at: 'window' as const, ...in_(glass.x, d + 0.15), y: house.y + glass.y },
  ];
  const plants = about.filter((p) => GROWS.has(p.kind)).map((p) => ({ p, air: { ...world, colliders: [boughs(p)], ground: () => -Infinity }, hidden: new Set<Look>() }));
  const looks: Look[] = [];
  for (const degrees of SHUT_SIGHT.aside) for (const m of SHUT_SIGHT.from) {
    const a = (degrees * Math.PI) / 180;
    const from = in_(Math.sin(a) * m, d + Math.cos(a) * m);
    const eye = { ...from, y: surface(from.x, from.z) + SHUT_SIGHT.eye };
    for (const light of lights) {
      if (!hasLineOfSight(world, eye, light)) continue;
      const look: Look = { from, at: light.at };
      looks.push(look);
      for (const q of plants) if (!hasLineOfSight(q.air, eye, light)) q.hidden.add(look);
    }
  }
  return { looks, hides: new Map(plants.map((q) => [q.p, q.hidden])) };
}

/** How many of the looks something hides. */
export const hiddenBy = (hides: ReadonlyMap<Prop, ReadonlySet<Look>>): number => new Set([...hides.values()].flatMap((s) => [...s])).size;

/** Takes out of `props`, in place, what grows before a lit door and hides its lights: no more than has to go. Where `of` is given, only what is in it. */
export function clearSight(house: Prop, front: ShutFront, props: Prop[], of?: ReadonlySet<Prop>): void {
  const { looks, hides } = looksAt(house, front, props);
  while (hiddenBy(hides) > SHUT_SIGHT.hidden * looks.length) {
    const may = [...hides].filter(([p]) => !of || of.has(p));
    if (!may.length) return;
    const [worst] = may.reduce((a, b) => (b[1].size > a[1].size ? b : a));
    hides.delete(worst);
    props.splice(props.indexOf(worst), 1);
  }
}
