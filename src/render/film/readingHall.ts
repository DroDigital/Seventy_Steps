/**
 * The hall of the reading room (2026-12-26; setReading.ts plays in it): three tall windows in the far wall (-z), cases of books down both sides, long tables with their green lamps; the table that is
 * left when the room is not and the stair that turns down round nothing under it; and the bare elms in the yard beyond the glass. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import { chair, DULL_BRASS, openBook, PAGES_LONG, pagesRise, readingTable, rod, turned, WALNUT } from './furnish';
import { elderPages, lesserPages } from './grimoire';
import { switchedLamp } from './lamps';
import { cases } from './shelves';
import { createKit, pierced, sash, sheet, slab, type Kit, type Opening } from './setKit';
import { procession } from './descent';
import type { Cast } from './filmCast';
import type { FilmLamp } from './filmLight';
import { during } from './filmMotion';
import { ASLEEP } from './sleepers';
import { turningLeaf, type Leaf } from './turningLeaf';
import { deepLight, wellStair, type Well } from './wellStair';

export const WIDE = 14;
export const LONG = 18;
export const HIGH = 7.2;
export const BACK = -9;
const PLASTER: Rgb = [0.5, 0.46, 0.38];
export const DARK: Rgb = [0.3, 0.19, 0.12];
export const WINDOWS: readonly Opening[] = [-4.3, 0, 4.3].map((x) => ({ x, wide: 2.1, sill: 1.15, head: 4.6, arch: true }));
const TABLES = [[-3.7, -4.6], [3.7, -4.6], [-3.9, 3.4], [3.9, 3.4]] as const;
export const LAMPS: readonly (readonly [number, number])[] = TABLES.flatMap(([x, z], i) => [[x - 0.75, z], [x + (i ? 0.75 : 1.02), z]] as const); // (one of his stands farther out: it was between him and the lens)
/** Where Peaslee lies over his table. */
export const PEASLEE = { x: -3.7, z: -5.36 };

/** Bare elms against the sky, in the yard below. */
export function elms(root: THREE.Object3D): Kit {
  const kit = createKit();
  root.add(kit.root);
  const rng = createRng(3);
  const branch = (x: number, y: number, z: number, way: THREE.Vector3, long: number, r: number, n: number): void => {
    const to = new THREE.Vector3(x, y, z).addScaledVector(way, long);
    kit.lay('wood', rod([x, y, z], [to.x, to.y, to.z], r, [0.12, 0.1, 0.1], 5));
    if (n > 0) for (let i = 0; i < 3; i++) branch(to.x, to.y, to.z, way.clone().add(new THREE.Vector3(rng() - 0.5, (rng() - 0.3) * 0.5, rng() - 0.5).multiplyScalar(1.3)).normalize(), long * (0.6 + 0.2 * rng()), r * 0.6, n - 1);
  };
  for (const [x, z] of [[-7.5, -19], [2.6, -24], [9.5, -20]] as const) branch(x, -8, z, new THREE.Vector3(0.05, 1, 0), 6.2, 0.26, 4);
  kit.lay('slab', slab(-90, 90, -9, -8, -120, -12, [0.16, 0.17, 0.14]));
  kit.build();
  return kit;
}

/** The table he was found at, with its lamps, its books and its chairs: what is left when the room is not. */
export function island(root: THREE.Object3D): Kit & { lamps: readonly ((glow: number) => void)[]; aside: THREE.Object3D; leaf: Leaf } {
  const kit = createKit();
  root.add(kit.root);
  const [x, z] = TABLES[0];
  readingTable(kit, { x, z });
  const lamps = LAMPS.slice(0, 2).map(([lx, lz]) => switchedLamp(kit, { x: lx, y: 0.765, z: lz }));
  chair(kit, { x: PEASLEE.x, z: PEASLEE.z - 0.36, scale: [1.14, 1, 1.04] }); // (it is a broad coat; and nobody lies over a table but with the chair pushed back a little)
  chair(kit, { x: x - 0.7, z: z + 0.85, yaw: Math.PI - 0.1 });
  const near = createKit(); // (a lens that looks over it at him has it taken away)
  chair(near, { x: x + 0.8, z: z + 0.9, yaw: Math.PI + 0.12 });
  near.build();
  kit.root.add(near.root);
  openBook(kit, { x: -2.93, y: 0.765, z: -4.2, yaw: Math.PI + 0.25 }, 0.5, lesserPages);
  const read = openBook(kit, { x: PEASLEE.x + 0.09, y: 0.765, z: -4.42, yaw: Math.PI }, 0.5, elderPages);
  const leaf = turningLeaf(read, 0.5, 0.5 * PAGES_LONG, pagesRise); // (under it is the same sign again)
  leaf.root.position.set(PEASLEE.x + 0.09, 0.765, -4.42);
  leaf.root.rotation.y = Math.PI;
  kit.root.add(leaf.root);
  kit.build();
  return { ...kit, lamps, aside: near.root, leaf };
}

const BELOW = [8, 2, 4, 5, 7, 3] as const; // who is seen on it, by their beds at St. Mary's (sleepers.ts; its steps are too deep for a child's)
const AFTER = 24; // and how many come after them, so far down that they are little but their lights
const CANDLE = { range: 2.7, power: 0.95, tone: [1.05, 0.58, 0.22], halo: 0.2, far: { range: 5, power: 1.4, halo: 0.4 } } as const; // what one of them lights: the one who has it, the step they stand on and the wall beside them; metres. And one far down, as much of it as is still to be seen from over the table
const LIGHTS = [0, 1, 2, 3, 4, 5, 8, 11, 15] as const; // whose candles light what is about them, as many as the shaders have room for: all who are near, and one here and there on the turns under them
const DEEP = { down: -30, range: 24, power: 2.6, tone: [0.26, 1.0, 0.78] } as const; // and what is under all of it
/** What is under it then: the stair the sleepers go down (wellStair.ts), wide enough for the table to hang in. There is no light on it but what each of them has in the hand: the table hangs over nothing. */
export function abyss(root: THREE.Object3D, cast: Cast): Kit & { lamps: readonly FilmLamp[]; tick(since: number): void } {
  const kit = createKit();
  root.add(kit.root);
  const well: Well = { inner: 3.1, outer: 5.0, round: 40, rise: 0.16, steps: 250, top: -1.7, high: 10.4, walled: 45, line: 3.72 }; // (its wall goes up past the lens that looks down it: where it ended there was the night about it, and no depth)
  wellStair(kit, createRng(12), well);
  const crowd = procession(cast, kit, well, BELOW.map((i) => ASLEEP[i]!), AFTER, 5, 2, BELOW.map((_, i) => i));
  deepLight(kit, well, -31, 3.2);
  kit.root.position.set(-3.7, 0, -4.7);
  kit.build();
  const deep: FilmLamp = { at: [-3.7, DEEP.down, -4.7], range: DEEP.range, tone: [...DEEP.tone], power: 0 };
  const candles = Array.from({ length: BELOW.length + AFTER }, (_, i): FilmLamp => {
    const near = i < BELOW.length;
    const { range, halo } = near ? CANDLE : CANDLE.far;
    return { at: [0, 0, 0], range, tone: [...CANDLE.tone], power: 0, flicker: 0.12, halo, flame: near ? { tall: 0.066, form: 'wick' } : undefined };
  });
  const at = new THREE.Vector3();
  return {
    ...kit,
    lamps: [deep, ...LIGHTS.map((i) => candles[i]), ...candles.filter((_, i) => !(LIGHTS as readonly number[]).includes(i))], // (the rest are seen, and light nothing)
    tick(since) {
      crowd.tick(since);
      const seen = during(since, 0.2, 1.5); // (out of the light of the table the eye needs a while)
      deep.power = DEEP.power * seen;
      candles.forEach((c, i) => {
        c.at = crowd.light(i, at).add(kit.root.position).toArray();
        c.power = (i < BELOW.length ? CANDLE : CANDLE.far).power * seen;
        if (c.flame) c.flame.at = [at.x, at.y - 0.036, at.z];
      });
    },
  };
}

/** The middle window's own bars, as they are when it is shut. */
export function shutSash(root: THREE.Object3D): Kit {
  const kit = createKit();
  root.add(kit.root);
  kit.put('polish', { z: BACK }, ...sash(WINDOWS[1], 0.34, 3, 5, DARK, 0.05));
  kit.build();
  return kit;
}

const VELVET: Rgb = [0.24, 0.3, 0.2];
/** What hangs at a window: a rod with its rings, and a heavy curtain drawn back to either side and tied. */
function drapes(kit: Kit, o: Opening): void {
  const [top, tied, z] = [o.head + o.wide / 2 + 0.34, 1.62, BACK + 0.13];
  kit.lay('metal', rod([o.x - 1.62, top, z], [o.x + 1.62, top, z], 0.03, DULL_BRASS, 14));
  for (const s of [-1, 1]) {
    kit.put('metal', { x: o.x + s * 1.66, y: top, z }, turned([[0, -0.05], [0.036, -0.04], [0.05, 0], [0.036, 0.04], [0.014, 0.06], [0.022, 0.075], [0, 0.09]], DULL_BRASS, 14).rotateZ(-s * (Math.PI / 2)));
    const [inner, outer] = o === WINDOWS[1] ? [o.x + s * 1.12, o.x + s * 1.68] : [o.x + s * 0.86, o.x + s * 1.54]; // (the middle one's leaves must be able to open)
    const waist = (y: number): number => { // how much of its breadth is left where it is tied, and how it falls out again
      const d = y - tied;
      return d > 0 ? 0.36 + 0.64 * Math.min(1, d / 2.6) ** 0.62 : 0.36 + 0.34 * Math.min(1, -d / 1.4) ** 0.7;
    };
    const at = (u: number, v: number): readonly [number, number, number] => {
      const y = top - 0.05 - v * (top - 0.07);
      const w = waist(y);
      const fold = Math.sin(u * 40 + 1.3 * Math.sin(v * 3 + s) + o.x);
      const deep = 0.05 * (0.6 + 0.4 * w) + 0.02 * Math.sin(u * 17 + v * 5);
      return [outer + (inner - outer) * (1 - u) * w + 0.012 * Math.cos(u * 40 + v * 2), y, z + 0.02 + deep * fold * 0.8 + 0.06 * (1 - w)];
    };
    for (const [back, turned] of [[0, s > 0], [0.007, s < 0]] as const) { // (its face and its lining: from the side a fold shows both)
      kit.lay('plush', sheet(88, 60, (u, v) => { const [x, y, deep] = at(turned ? 1 - u : u, v); return [x, y, deep - back]; }, VELVET));
    }
    const held = Math.abs(inner - outer) * 0.36; // (the cord it is tied with)
    kit.put('wool', { x: outer - s * held * 0.5, y: tied, z: z + 0.055 }, tint(new THREE.TorusGeometry(1, 0.012 / 0.1, 10, 32).scale(held * 0.5 + 0.018, 0.1, 0.1).rotateX(Math.PI / 2 - 0.2), [0.42, 0.33, 0.16]));
    for (let k = 0; k < 9; k++) kit.put('metal', { x: outer + ((inner - outer) * (k + 0.5)) / 9, y: top, z }, tint(new THREE.TorusGeometry(0.043, 0.006, 8, 22).rotateY(Math.PI / 2), DULL_BRASS));
  }
}

export function hall(kit: Kit): readonly ((glow: number) => void)[] {
  const [w, l] = [WIDE / 2, LONG / 2];
  kit.lay('parquet', slab(-w - 0.4, w + 0.4, -0.2, 0, -l - 0.5, l + 0.4, [0.5, 0.42, 0.33]));
  kit.lay('runner', slab(-1.55, 1.55, 0, 0.012, -7.4, 7.6, [0.6, 0.52, 0.47]));
  kit.put('plaster', { z: BACK }, pierced(WIDE + 0.8, HIGH, 0.55, WINDOWS, PLASTER));
  for (const o of WINDOWS) {
    if (o !== WINDOWS[1]) kit.put('polish', { z: BACK }, ...sash(o, 0.34, 3, 5, DARK, 0.05)); // (the middle one is shut in the world and open in the dream: `shutSash`, dreamWindow.ts)
    kit.put('polish', { z: BACK }, slab(o.x - 1.2, o.x + 1.2, o.sill - 0.07, o.sill, -0.3, 0.16, WALNUT)); // the sill
    for (const s of [-1, 1]) kit.put('polish', { z: BACK }, slab(o.x + s * 1.14 - 0.09, o.x + s * 1.14 + 0.09, o.sill, o.head, 0, 0.06, WALNUT));
    drapes(kit, o);
  }
  kit.put('polish', { z: BACK }, slab(-w, w, 0, 1.0, 0, 0.05, WALNUT), slab(-w, w, 1.0, 1.06, 0, 0.09, DARK), slab(-w, w, 0, 0.16, 0, 0.08, DARK));
  for (const s of [-1, 1]) {
    kit.lay('plaster', slab(s > 0 ? w : -w - 0.4, s > 0 ? w + 0.4 : -w, 0, HIGH, -l - 0.5, l + 0.4, PLASTER));
    cases(kit, { x: s * w, z: -0.1, yaw: -s * (Math.PI / 2) }, 8, 3.7, s > 0 ? 11 : 200, WALNUT);
    kit.lay('polish', slab(s > 0 ? w - 0.5 : -w, s > 0 ? w : -w + 0.5, 3.7, 3.86, -l, l, WALNUT), slab(s > 0 ? w - 0.56 : -w, s > 0 ? w : -w + 0.56, 3.86, 3.92, -l, l, DARK));
  }
  kit.lay('plaster', slab(-w - 0.4, w + 0.4, 0, HIGH, l, l + 0.4, PLASTER));
  kit.lay('plaster', slab(-w - 0.4, w + 0.4, HIGH, HIGH + 0.3, -l - 0.5, l + 0.4, [0.4, 0.37, 0.31]));
  kit.lay('polish', slab(-w, w, 0, 1.0, l - 0.05, l, WALNUT), slab(-w, w, 1.0, 1.06, l - 0.09, l, DARK), slab(-w, w, 0, 0.16, l - 0.08, l, DARK));
  for (const x of [-3.05, -2.05]) kit.lay('polish', slab(x - 0.48, x + 0.48, 0.02, 2.5, l - 0.1, l, WALNUT), slab(x - 0.34, x + 0.34, 0.3, 1.0, l - 0.12, l, DARK), slab(x - 0.34, x + 0.34, 1.25, 2.3, l - 0.12, l, DARK)); // the doors
  kit.lay('polish', slab(-3.72, -3.55, 0, 2.7, l - 0.14, l, DARK), slab(-1.55, -1.38, 0, 2.7, l - 0.14, l, DARK), slab(-3.78, -1.32, 2.55, 2.78, l - 0.16, l, DARK));
  for (let z = -7.5; z <= 7.5; z += 3) kit.lay('polish', slab(-w, w, HIGH - 0.42, HIGH, z - 0.17, z + 0.17, WALNUT));
  for (const x of [-3.5, 3.5]) kit.lay('polish', slab(x - 0.1, x + 0.1, HIGH - 0.24, HIGH, -l, l, DARK));
  for (const [x, z] of TABLES.slice(1)) {
    readingTable(kit, { x, z });
    for (const dx of [-0.75, 0.75]) for (const s of [-1, 1]) chair(kit, { x: x + dx + 0.05 * s, z: z + s * 0.85, yaw: s > 0 ? Math.PI + 0.1 * dx : 0.12 * dx });
  }
  const lamps = LAMPS.slice(2).map(([x, z]) => switchedLamp(kit, { x, y: 0.765, z }));
  openBook(kit, { x: 3.3, y: 0.765, z: -4.35, yaw: 0.3 }, 0.42);
  const rng = createRng(8);
  for (const [x, z] of [[4.7, -4.4], [3.1, -4.9], [-3.4, 3.3], [4.5, 3.5]] as const) {
    let y = 0.765;
    for (let i = 0; i < 2 + Math.floor(rng() * 3); i++) {
      const h = 0.035 + 0.03 * rng();
      const c: Rgb = ([[0.34, 0.12, 0.1], [0.16, 0.2, 0.28], [0.22, 0.26, 0.15], [0.4, 0.3, 0.16]] as const)[Math.floor(rng() * 4)];
      kit.put('leather', { x: x + 0.03 * rng(), z: z + 0.03 * rng(), yaw: rng() * 0.8, y }, slab(-0.13, 0.13, 0, h, -0.095, 0.095, c), slab(-0.122, 0.134, 0.006, h - 0.006, -0.089, 0.089, [0.8, 0.74, 0.6]));
      y += h;
    }
  }
  return lamps;
}
