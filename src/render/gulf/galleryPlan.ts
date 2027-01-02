/** Where every stone of the roofed stairs lies, and when it goes (2027-01-02; data/gallery.ts): worked out once from the flights themselves. Pure: no drawing. */

import { hash2 } from '../../core/rng';
import { GALLERY, type GalleryDef } from '../../data/gallery';
import type { DungeonLayout } from '../../world/dungeonKit';

export interface LaidStone {
  x: number; y: number; z: number;
  /** Through the wall, up it, along it: metres. */
  size: readonly [number, number, number];
  /** Which way is out: 0 to the right (+x), a quarter turn straight up. */
  roll: number;
  /** Where one stands, in metres from the gallery's head, when it begins to go; over how many more it goes; how far; and a chance of its own. */
  from: number; takes: number; reach: number; seed: number;
  kind: 'wall' | 'vault' | 'rib' | 'grit';
}

export interface GalleryPlan {
  def: GalleryDef;
  /** Its head: the middle of the first step, the floor's height there; how long it is, and how far it falls a metre. */
  x: number; y: number; z: number; long: number; slope: number;
  stones: readonly LaidStone[];
}

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** When a stone goes that is `q` metres on from the head, `high` the share of the way from the foot of the wall to its top (1 and over: the vault). */
export function goesAt(def: GalleryDef, long: number, q: number, kind: LaidStone['kind'], high: number, chance: number): number {
  const { goes } = GALLERY;
  if (q < def.whole) return Infinity;
  const near = Math.min(1, (q - def.whole) / 5); // (close by the rock they hold a little longer)
  const ahead = kind === 'rib' ? goes.rib : high >= 1 ? goes.vault : mix(goes.foot, goes.top, high);
  const sooner = Math.max(0, q / long - def.open[0]) * def.open[1];
  return Math.max(0.2 + chance, q - (ahead + (chance - 0.5) * 2 * goes.own) * near - sooner * (kind === 'rib' ? 0.55 : 1)); // (never before one has set foot on the stair)
}

export function galleryPlan(d: DungeonLayout, def: GalleryDef, salt: number): GalleryPlan {
  const [a, b] = [def.from, def.to].map((id) => d.rooms.findIndex((r) => r.def.id === id)) as [number, number];
  const rooms = d.rooms.slice(a, b + 1);
  const [first, last] = [rooms[0]!, rooms[rooms.length - 1]!];
  const long = rooms.reduce((n, r) => n + r.half * 2, 0);
  const fall = last.level + last.rise - first.level;
  const slope = fall / long;
  const head = { x: first.x, y: first.level, z: first.z - first.half }; // (both go down toward +z)
  const { inner, thick, spring, course, ring, rib, under, takes, reach, grit } = GALLERY;
  const stones: LaidStone[] = [];
  const step = course / Math.abs(slope); // as long as the stair takes to fall by a course
  const rings = Math.floor(long / step);
  const courses = Math.round((spring + under) / course);
  let k = 0;
  const own = (n: number): number => hash2(k, n, salt);
  const lay = (q: number, u: number, h: number, roll: number, size: LaidStone['size'], kind: LaidStone['kind'], high: number): void => {
    k++;
    const from = goesAt(def, long, q, kind, high, own(1));
    stones.push({
      x: head.x + u, y: head.y + slope * q + h, z: head.z + q, size, roll, kind, from,
      takes: mix(takes[0], takes[1], own(2)), reach: mix(reach[0], reach[1], own(3) ** 2.2), seed: own(4),
    });
  };
  for (let i = 0; i <= rings; i++) {
    const q = (i + 0.5) * step;
    if (q > long - 0.2) break;
    const ribbed = i % rib.every === 2;
    const proud = ribbed ? rib.proud : 0;
    const deep = thick + proud, mid = inner + thick / 2 - proud / 2;
    for (const s of [-1, 1]) for (let c = 0; c < courses; c++) {
      const h = -under + (c + 0.5) * course;
      const uneven = ribbed ? 0 : 0.08 * (own(5) - 0.5);
      lay(q + (ribbed ? 0 : 0), s * (mid + uneven), h, s > 0 ? 0 : Math.PI, [deep, course, step], ribbed ? 'rib' : 'wall', Math.max(0, h) / spring);
    }
    for (let c = 0; c < ring; c++) {
      const roll = ((c + 0.5) / ring) * Math.PI;
      const wide = (Math.PI * (mid + deep * 0.1)) / ring;
      const uneven = ribbed ? 0 : 0.1 * (own(5) - 0.5);
      lay(q, Math.cos(roll) * (mid + uneven), spring + Math.sin(roll) * (mid + uneven), roll, [deep, wide, step], ribbed ? 'rib' : 'vault', 1);
    }
  }
  const solid = stones.length;
  for (let i = 0; i < (grit * long) / 64; i++) {
    const by = stones[Math.floor(hash2(i, 1, salt + 7) * solid)]!;
    if (by.from === Infinity) continue;
    k++;
    const big = mix(0.05, 0.2, own(6) ** 3);
    stones.push({ ...by, size: [big, big * mix(0.6, 1, own(7)), big * mix(0.7, 1.4, own(8))], kind: 'grit', x: by.x + (own(9) - 0.5) * 0.3, y: by.y + (own(10) - 0.5) * 0.4, z: by.z + (own(11) - 0.5) * step * 0.8,
      from: Math.max(0.1, by.from - 1 - 3 * own(12)), takes: by.takes * mix(0.5, 1, own(13)), reach: mix(0.6, 14, own(14) ** 2), seed: own(15) });
  }
  return { def, ...head, long, slope, stones };
}

export const galleryPlans = (d: DungeonLayout): GalleryPlan[] => GALLERY.halls.map((h, i) => galleryPlan(d, h, 9200 + i * 31));
