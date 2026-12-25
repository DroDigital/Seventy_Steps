/**
 * The shots of the cast and the conjured, and of what a sorcerer made or kept (round 69; made anew 2026-12-25; data/shotForms.ts): globes and
 * stars and coils of light, stone, earth, ice, a torn page, a flask, a phial, an urn, a handful of salts. Each is in its own frame, flying
 * toward +z, about two units long; what they are built of: render/shotKit.ts. Render only: geometry.
 */

import type * as THREE from 'three';
import { around, ball, block, body, BREATHE, broken, cut, egg, either, FLAP, hoop, lathe, limbOf, mass, own, PAINT, placed, rope, rough, sheet, SNAKE, solid, turned, wire, type Paint, type V3 } from './shotKit';

const { cos, sin, PI } = Math;
/** Bits broken off a thing and flying with it: `n` stones about it, between `r0` and `r1` of its middle. */
const chips = (n: number, r0: number, r1: number, size: number, paint: Paint, seed: number): ReturnType<typeof mass>[] =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.4 + seed, s = Math.sqrt(1 - y * y), d = r0 + (r1 - r0) * own(i, seed), k = size * (0.55 + 0.7 * own(i, seed + 1));
    return mass(broken([cos(a) * s * d, y * d, sin(a) * s * d], [k, k * 0.75, k * 1.1], 11, seed + i, 0.72), paint, 0);
  });
/** What is turned about the upright axis (a jar, an urn): [height, radius]. */
const jar = (profile: readonly (readonly [number, number])[]): ReturnType<typeof turned> => turned(profile, [0, 0, 0], [-PI / 2, 0, 0]);

/** Yog-Sothoth's "congeries of iridescent globes": nine that cling, no two of a size, each a film with a light turning in it. */
export const globes = (): THREE.BufferGeometry =>
  solid(
    ([[0, 0, 0.1, 0.56], [0.7, 0.42, 0.28, 0.37], [-0.66, 0.38, -0.2, 0.4], [0.16, -0.74, 0.34, 0.33], [-0.34, -0.42, -0.62, 0.31], [0.5, -0.28, -0.5, 0.27], [0.02, 0.76, -0.2, 0.26], [-0.62, -0.4, 0.42, 0.24], [0.1, 0.3, 0.78, 0.22]] as const).flatMap(([x, y, z, r], i) => [
      ball(r, PAINT.globe, [x, y, z], [1, 1, 1], BREATHE),
      ball(r * (0.3 + 0.16 * own(i, 2)), PAINT.light, [x + r * 0.2 * cos(i * 2.1), y + r * 0.2 * sin(i * 2.1), z], [1, 1, 1], BREATHE),
    ]),
  );

/** The Elder Thing's star: a five-pointed thing of the "greenish soapstone" they buried under, with the "groups of dots" of their writing cut in it and lit. */
export const pentastar = (): THREE.BufferGeometry => {
  const point = (i: number, r: number, off = 0): V3 => [cos(PI / 2 + ((i + off) * 2 * PI) / 5) * r, sin(PI / 2 + ((i + off) * 2 * PI) / 5) * r, 0];
  const arms = either(...[0, 1, 2, 3, 4].map((i) => limbOf([0, 0, 0], point(i, 1.12), 0.5, 0.1)));
  const flat = placed((x, y, z) => arms(x, y, z * 2.1) / 1.6);
  const dots: V3[] = [0, 1, 2, 3, 4].flatMap((i) => [point(i, 0.5), point(i, 0.7), point(i, 0.89), point(i, 0.36, 0.5)]);
  return body([
    mass(rough(flat, 0.045, 3, 4), PAINT.soapstone, 0),
    cut(hoop([0, 0, 0.27], 0.2, 0.045), PAINT.light, 0),
    ...dots.flatMap(([x, y], i) => [1, -1].map((s) => cut(egg([x, y, s * (0.255 - 0.125 * Math.hypot(x, y))], 0.06 - 0.008 * (i % 4 % 3)), PAINT.light, 0))),
    cut(broken([0.86, -0.72, 0.1], [0.17, 0.15, 0.3], 11, 6), PAINT.soapstone, 0),
  ], { cell: 0.052 });
};

/** The Yithians' weapon, "tremendous electrical" force out of a tube: a bolt of it wound round and round itself, a straight thread at its heart, forks leaping off the coil. */
export const helix = (): THREE.BufferGeometry => {
  const turn = (t: number, r: number, off: number): V3 => [cos(t * PI * 7 + off) * r * (0.35 + 0.65 * sin(Math.min(1, t * 1.25 + 0.05) * PI * 0.5)), sin(t * PI * 7 + off) * r * (0.35 + 0.65 * sin(Math.min(1, t * 1.25 + 0.05) * PI * 0.5)), 1.35 - 2.5 * t];
  const coil = (r: number, off: number): V3[] => Array.from({ length: 30 }, (_, i) => { const [x, y, z] = turn(i / 29, r, off); return [x + 0.05 * (own(i, off) - 0.5), y + 0.05 * (own(i, off + 1) - 0.5), z]; });
  const core: V3[] = Array.from({ length: 13 }, (_, i) => [0.12 * (own(i, 5) - 0.5), 0.12 * (own(i, 6) - 0.5), 1.5 - i * 0.22]);
  return solid([
    wire(coil(0.56, 0), 0.07, 0.03, PAINT.light, 0, true, 5),
    wire(coil(0.5, PI), 0.04, 0.015, PAINT.light, 0, true, 5),
    wire(core, 0.1, 0.03, PAINT.spark, 0, true, 5),
    ball(0.2, PAINT.spark, [0, 0, 1.42], [0.8, 0.8, 1.7]),
    ...[0.18, 0.34, 0.5, 0.66, 0.82].map((t, i) => {
      const at = turn(t, 0.56, 0), a = Math.atan2(at[1], at[0]);
      return wire([at, [at[0] + 0.16 * cos(a + 0.7), at[1] + 0.16 * sin(a + 0.7), at[2] - 0.1], [at[0] + 0.24 * cos(a - 0.3), at[1] + 0.24 * sin(a - 0.3), at[2] - 0.24], [at[0] + 0.44 * cos(a + 0.2 * i), at[1] + 0.44 * sin(a + 0.2 * i), at[2] - 0.34]], 0.035, 0.006, PAINT.light, 0, true, 4);
    }),
  ]);
};

/** The Yekubian's lightning (2026-12-22, Phase 18a: the cubes' "threads of sapphire lightnings", lent to its box): one jagged thread, white where it
 * runs and blue where it forks and forks again, thinning to nothing behind; it rolls fast about its line, so no two moments of it are alike. */
export const spark = (): THREE.BufferGeometry => {
  const line: V3[] = [[0, 0, 1.45], [0.16, 0.1, 1.14], [-0.05, -0.02, 0.94], [-0.18, -0.08, 0.6], [0.08, -0.05, 0.44], [0.26, -0.2, 0.14], [0.02, 0.04, -0.02], [-0.14, 0.2, -0.3], [0.08, 0.1, -0.48], [0.16, 0.04, -0.76], [-0.08, -0.12, -0.98], [0.02, -0.04, -1.2], [0.05, 0, -1.5]];
  const forks: [number, V3[]][] = [
    [1, [[0.36, 0.16, 0.92], [0.42, 0.34, 0.74], [0.68, 0.36, 0.48]]], [3, [[-0.42, -0.1, 0.4], [-0.46, -0.32, 0.2], [-0.72, -0.34, -0.06]]], [5, [[0.46, -0.4, -0.06], [0.44, -0.6, -0.24], [0.66, -0.74, -0.52]]],
    [7, [[-0.36, 0.38, -0.5], [-0.38, 0.6, -0.62], [-0.6, 0.62, -0.96]]], [9, [[0.4, 0.2, -0.92], [0.4, 0.4, -1.1], [0.58, 0.46, -1.36]]],
  ];
  return solid([
    wire(line, 0.085, 0.02, PAINT.spark, 0, true, 5),
    ...forks.flatMap(([i, way]) => [wire([line[i]!, ...way], 0.045, 0.006, PAINT.light, 0, true, 4), wire([way[1]!, [way[1]![0] * 1.25, way[1]![1] * 0.7, way[1]![2] - 0.2], [way[1]![0] * 1.4, way[1]![1] * 0.9, way[1]![2] - 0.42]], 0.022, 0.004, PAINT.light, 0, true, 4)]),
    ball(0.15, PAINT.spark, line[0], [0.75, 0.75, 1.9]),
  ]);
};

/** The glint of the archivist's mirror (2026-12-24, Phase 21d: "The central mirror was circular and convex"): the hard point of a lamp caught in it, the bowed
 * round of its glass, and the long thin rays such a glint throws. */
export const glint = (): THREE.BufferGeometry =>
  solid([
    ball(0.6, PAINT.film, [0, 0, -0.02], [1, 1, 0.3]),
    lathe([[-0.09, 0.6], [-0.05, 0.665], [0.03, 0.675], [0.08, 0.63], [0.05, 0.6]], PAINT.brass, {}, 28),
    ball(0.21, PAINT.spark, [0.06, 0.08, 0.16], [1, 1, 0.7]),
    ...around(8, (a, i) => {
      const far = i % 2 ? 0.62 : i % 4 ? 1.5 : 1.1;
      return wire([[0.06 + cos(a + 0.2) * 0.08, 0.08 + sin(a + 0.2) * 0.08, 0.18], [0.06 + cos(a + 0.2) * far * 0.4, 0.08 + sin(a + 0.2) * far * 0.4, 0.14], [0.06 + cos(a + 0.2) * far, 0.08 + sin(a + 0.2) * far, -0.05]], i % 2 ? 0.03 : 0.055, 0.004, PAINT.light, 0, true, 4);
    }),
  ]);

/** The Great Ones throw the earth's own stone (Ngranek, where their likeness was carved): a crag of it, "long, narrow eyes" cut in it and the sunset burning in its clefts. */
export const crag = (): THREE.BufferGeometry =>
  body([
    mass(rough(broken([0, 0, 0], [0.86, 0.94, 0.78], 18, 3, 0.7), 0.05, 3, 1), PAINT.basalt, 0),
    mass(rough(broken([0.52, -0.42, -0.2], [0.5, 0.48, 0.52], 14, 7, 0.7), 0.05, 3, 5), PAINT.basalt, 0),
    mass(rough(broken([-0.46, -0.5, 0.1], [0.42, 0.4, 0.44], 14, 11, 0.7), 0.05, 3, 9), PAINT.granite, 0),
    mass(rope([[0, 0.42, 0.66], [0, 0.04, 0.84], [0, -0.14, 0.78]], [0.07, 0.115, 0.08]), PAINT.basalt, 0.08), // a nose, thin
    ...[-1, 1].map((s) => cut(rope([[s * 0.13, 0.24, 0.75], [s * 0.5, 0.33, 0.55]], [0.055, 0.035]), PAINT.ember, 0)),
    cut(rope([[-0.2, -0.32, 0.74], [0.2, -0.32, 0.74]], [0.035, 0.035]), PAINT.ember, 0),
    cut(rope([[-0.75, 0.5, 0.1], [-0.5, 0.2, -0.45], [-0.1, 0.3, -0.75], [0.3, -0.05, -0.72]], [0.03, 0.05, 0.04, 0.02]), PAINT.ember, 0),
    cut(rope([[0.72, 0.35, 0.05], [0.66, -0.05, 0.3], [0.3, -0.66, 0.42]], [0.03, 0.045, 0.02]), PAINT.ember, 0),
    ...chips(5, 1.15, 1.35, 0.13, PAINT.basalt, 21),
  ], { cell: 0.06 });

/** A Martense's clod (Phase 11): burrow-loam torn up in a lump, two stones bedded in it, roots hanging, the crumbs of it coming away. */
export const loam = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(broken([0, 0, 0], [0.86, 0.64, 0.8], 16, 5, 0.8), 0.17, 3, 2), PAINT.loam, 0),
      mass(rough(egg([0.35, -0.2, -0.45], [0.44, 0.36, 0.44]), 0.15, 4, 5), PAINT.earth, 0.12),
      mass(broken([0.42, 0.34, 0.36], [0.27, 0.2, 0.25], 13, 13), PAINT.granite, 0.02),
      mass(broken([-0.5, -0.14, 0.42], [0.22, 0.2, 0.24], 13, 17), PAINT.slate, 0.02),
      ...Array.from({ length: 7 }, (_, i) => mass(rough(egg([1.05 * cos(i * 2.4), 0.85 * sin(i * 2.4), 0.5 - i * 0.2], 0.09 + 0.06 * own(i, 3)), 0.09, 6, i), PAINT.loam, 0)),
    ], { cell: 0.06 }),
    ...around(7, (a, i) => wire([[cos(a) * 0.6, sin(a) * 0.44, 0.1], [cos(a) * 0.95, sin(a) * 0.74, -0.15 - 0.2 * own(i)], [cos(a + 0.5) * (0.85 + 0.3 * own(i, 2)), sin(a + 0.5) * 0.9, -0.6 - 0.3 * own(i, 3)]], 0.034, 0.008, PAINT.cord, SNAKE)),
  ]);

/** A Gnoph-keh's ice (Phase 13a): a slab wrenched from the crust, clear blue where it broke, white where the frost lay, splinters standing off it. */
export const ice = (): THREE.BufferGeometry =>
  body([
    mass(broken([0, 0, 0], [0.62, 0.46, 1.02], 15, 19, 0.68), PAINT.ice, 0),
    mass(broken([0.34, 0.24, 0.42], [0.2, 0.2, 0.78], 12, 4, 0.68), PAINT.ice, 0),
    mass(broken([-0.36, -0.12, -0.3], [0.24, 0.2, 0.74], 12, 9, 0.68), PAINT.ice, 0),
    mass(placed(broken([0, 0, 0], [0.12, 0.12, 0.62], 11, 23, 0.68), [-0.3, 0.34, 0.35], [-0.5, -0.4, 0]), PAINT.ice, 0),
    mass(placed(broken([0, 0, 0], [0.12, 0.1, 0.52], 11, 27, 0.68), [0.4, -0.3, -0.3], [0.5, 0.7, 0]), PAINT.ice, 0),
    mass(rough(egg([0.02, 0.36, -0.2], [0.5, 0.13, 0.66]), 0.09, 5, 3), PAINT.rime, 0.04),
    ...chips(7, 0.95, 1.2, 0.1, PAINT.ice, 31),
  ], { cell: 0.055 });

/** A Nameless City block (Phase 14a): the corner of a low passage, its bands of old sand, "crude curving" lines cut in the one face left whole, coming to grit. */
export const sandstone = (): THREE.BufferGeometry =>
  body([
    mass(rough(block([0, 0, 0], [0.6, 0.42, 0.74], 0.06, [0.15, -0.25, 0.2]), 0.07, 3, 2), PAINT.sand, 0),
    cut(broken([0.62, 0.42, 0.7], [0.5, 0.42, 0.56], 13, 29), PAINT.sandDark, 0),
    cut(broken([-0.66, -0.4, -0.72], [0.42, 0.42, 0.46], 13, 31), PAINT.sandDark, 0),
    ...[0, 1, 2].map((i) => cut(rope([[-0.44 + i * 0.05, 0.48, -0.5 + i * 0.3], [-0.12, 0.47, -0.36 + i * 0.3], [0.2, 0.42, -0.5 + i * 0.3]], [0.04, 0.05, 0.035]), PAINT.sandDark, 0.01)),
    ...chips(9, 0.95, 1.25, 0.12, PAINT.sand, 41),
  ], { cell: 0.055 });

/** A Hybrid Mummy's offering jar (Phase 14a): a canopic vessel, the jackal's head its stopper, bands of old blue, a crack running down it and the dust of what it held coming out. */
export const canopic = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(jar([[-0.95, 0.36], [-0.86, 0.42], [-0.35, 0.56], [0.1, 0.6], [0.36, 0.5], [0.46, 0.4]]), PAINT.plaster, 0.04),
      ...[-0.42, 0.08].map((y) => mass(hoop([0, y, 0], y < 0 ? 0.55 : 0.6, 0.04, [PI / 2, 0, 0]), PAINT.lapis, 0.01)),
      mass(jar([[0.46, 0.37], [0.56, 0.4], [0.62, 0.36]]), PAINT.clay, 0.02),
      mass(egg([0, 0.78, 0], [0.31, 0.27, 0.33]), PAINT.clay, 0.08),
      mass(rope([[0, 0.76, 0.18], [0, 0.7, 0.62]], [0.19, 0.09]), PAINT.clay, 0.08), // the jackal's snout
      ...[-1, 1].map((s) => mass(rope([[s * 0.17, 0.92, -0.06], [s * 0.21, 1.3, -0.1]], [0.12, 0.02]), PAINT.clay, 0.04)),
      ...[-1, 1].map((s) => cut(egg([s * 0.17, 0.84, 0.27], [0.055, 0.04, 0.06]), PAINT.ink, 0.01)),
      cut(rope([[0.2, 0.4, 0.45], [0.3, 0.12, 0.54], [0.16, -0.16, 0.58], [0.32, -0.45, 0.47]], [0.02, 0.05, 0.035, 0.02]), PAINT.ink, 0),
      cut(broken([-0.52, 0.32, 0.24], [0.17, 0.19, 0.2], 11, 3), PAINT.ink, 0),
    ], { cell: 0.052 }),
    ...Array.from({ length: 9 }, (_, i) => ball(0.05 + 0.04 * own(i, 2), PAINT.sand, [0.3 + 0.35 * own(i, 3), -0.2 - 0.9 * own(i, 4), 0.55 + 0.4 * own(i, 5)])),
  ]);

/** A K'n-yan Dweller's thought (Phase 15a): a narrow lozenge of their gold, cut as the robe's trim, the light of the mind in the slot of it, two lesser ones attending. */
export const lozenge = (): THREE.BufferGeometry => {
  const cutGem = (at: V3, w: number, h: number, l: number): ReturnType<typeof placed> => placed((x, y, z) => (Math.abs(x) / w + Math.abs(y) / h + Math.abs(z) / l - 1) * Math.min(w, h) * 0.8, at);
  return solid([
    body([
      mass(cutGem([0, 0, 0], 0.44, 0.24, 1.42), PAINT.gold, 0),
      cut(cutGem([0, 0.2, 0], 0.2, 0.22, 0.85), PAINT.light, 0),
      cut(cutGem([0, -0.2, 0], 0.2, 0.22, 0.85), PAINT.light, 0),
      ...[-1, 1].map((s) => mass(cutGem([s * 0.56, 0, -0.42], 0.14, 0.1, 0.5), PAINT.gold, 0)),
      ...[-1, 1].map((s) => mass(limbOf([s * 0.18, 0, -0.42], [s * 0.5, 0, -0.42], 0.03, 0.03), PAINT.gold, 0)),
    ], { cell: 0.045 }),
    ball(0.12, PAINT.spark, [0, 0, 1.36], [0.6, 0.6, 1.6]),
  ]);
};

/** A Y'm-bhi's throw (Phase 15a): a flag of Tsath's paving, its upper face worn by feet, a border cut round it, one corner gone. */
export const paving = (): THREE.BufferGeometry =>
  body([
    mass(rough(block([0, 0, 0], [0.86, 0.17, 0.72], 0.05), 0.045, 4, 1), PAINT.slate, 0),
    cut(egg([0.1, 0.62, 0], [0.9, 0.5, 0.7]), PAINT.granite, 0.02),
    ...[-1, 1].flatMap((s) => [cut(limbOf([s * 0.68, 0.18, -0.55], [s * 0.68, 0.18, 0.55], 0.035, 0.035), PAINT.earth, 0), cut(limbOf([-0.68, 0.18, s * 0.55], [0.68, 0.18, s * 0.55], 0.035, 0.035), PAINT.earth, 0)]),
    cut(broken([0.82, 0, -0.72], [0.52, 0.5, 0.42], 13, 37), PAINT.basalt, 0),
    mass(rough(egg([-0.3, -0.2, 0.2], [0.44, 0.1, 0.36]), 0.08, 5, 3), PAINT.earth, 0.03),
    ...chips(6, 0.95, 1.2, 0.11, PAINT.slate, 43),
  ], { cell: 0.052 });

/** A night-gaunt's dropped stone (2026-12-21, Phase 16a): a fieldstone, weathered round, lichen on its crown, the earth it was pulled from under it. */
export const fieldstone = (): THREE.BufferGeometry =>
  body([
    mass(rough(broken([0, 0, 0], [0.88, 0.7, 0.92], 22, 53, 0.86), 0.09, 2.6, 4), PAINT.granite, 0),
    mass(rough(egg([0.16, 0.52, 0.12], [0.5, 0.16, 0.44]), 0.09, 5, 6), PAINT.lichen, 0.02),
    mass(rough(egg([-0.44, 0.28, -0.4], [0.26, 0.2, 0.24]), 0.09, 6, 9), PAINT.lichen, 0.02),
    mass(rough(egg([0, -0.5, 0], [0.6, 0.17, 0.6]), 0.12, 5, 12), PAINT.earth, 0.02),
    cut(broken([0.78, 0.02, 0.62], [0.3, 0.34, 0.3], 11, 61), PAINT.broken, 0),
  ], { cell: 0.058 });

/** A stone of the circles the gugs once reared (2026-12-21, Phase 16b; the throw invented, fitting): tall, leaning, its crown broken, "the sign of Koth" cut in its face, the turf it was torn from on its foot. */
export const menhir = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(broken([0, 0.05, 0], [0.56, 1.36, 0.42], 20, 79, 0.76), 0.07, 2.4, 5), PAINT.granite, 0),
      cut(broken([0.36, 1.3, 0.12], [0.36, 0.4, 0.42], 11, 83), PAINT.broken, 0),
      cut(hoop([0, 0.42, 0.38], 0.2, 0.045), PAINT.ink, 0),
      cut(rope([[0, 0.22, 0.4], [0.02, -0.12, 0.4], [-0.16, -0.32, 0.38]], [0.045, 0.045]), PAINT.ink, 0),
      cut(rope([[-0.18, 0, 0.4], [0.2, 0.04, 0.4]], [0.04, 0.04]), PAINT.ink, 0),
      mass(rough(egg([-0.12, 0.7, 0.24], [0.3, 0.26, 0.16]), 0.07, 5, 3), PAINT.lichen, 0.02),
      mass(rough(egg([0, -1.14, 0], [0.62, 0.32, 0.5]), 0.17, 4, 7), PAINT.earth, 0.05),
    ], { cell: 0.06 }),
    ...around(8, (a, i) => wire([[cos(a) * 0.4, -1.2, sin(a) * 0.32], [cos(a) * 0.66, -1.42, sin(a) * 0.5], [cos(a + 0.3) * 0.6, -1.62 - 0.12 * own(i), sin(a + 0.3) * 0.56]], 0.035, 0.008, PAINT.cord)),
  ]);

/** The rime and nitre off a shantak's wing (2026-12-21, Phase 16b; the throw invented, fitting): a curl of crust with a meadow of needles grown on both its faces. */
export const nitre = (): THREE.BufferGeometry =>
  body([
    mass(rough(placed((x, y, z) => egg([0, 0, 0], [0.66, 0.12, 0.95])(x, y - 0.24 * x * x + 0.1 * z * z, z), [0, 0, 0]), 0.07, 4, 2), PAINT.rime, 0),
    ...Array.from({ length: 13 }, (_, i) => {
      const s = i % 3 === 2 ? -1 : 1, x = (own(i, 3) - 0.5) * 0.95, z = 0.72 - 1.45 * (i / 12), long = 0.34 + 0.38 * own(i, 5);
      return mass(placed(broken([0, 0, long * 0.7], [0.085, 0.085, long], 11, i, 0.72), [x, 0.1 * x * x, z], undefined, [x * 0.9 + 0.5 * (own(i, 6) - 0.5), s, 0.7 * (own(i, 7) - 0.6)]), PAINT.salt, 0.01);
    }),
  ], { cell: 0.05 });

/** The uncouth flame of an Ib platter (2026-12-21, Phase 16b), or of the pillar in the cavern: a tongue of fire tipped out whole, its heart ahead, points of it torn off behind. Fire through and
 * through, wreathed in the book's flames as whatever burns is (render/shotFire.ts). */
export const flame = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(egg([0, 0, 0.5], [0.46, 0.44, 0.58]), PAINT.light, 0, BREATHE),
      mass(rope([[0.1, 0.1, 0.4], [0.22, 0.3, -0.3], [0.1, 0.34, -1.1]], [0.36, 0.22, 0.02]), PAINT.light, 0.16, BREATHE),
      mass(rope([[-0.12, 0, 0.3], [-0.3, 0.1, -0.3], [-0.2, 0.2, -0.95]], [0.34, 0.18, 0.02]), PAINT.light, 0.16, BREATHE),
      mass(rope([[0, -0.12, 0.2], [0.05, -0.24, -0.4], [-0.04, -0.1, -1.25]], [0.32, 0.17, 0.02]), PAINT.light, 0.16, BREATHE),
    ]),
    ...[0, 1, 2].map((i) => ball(0.05 + 0.02 * i, PAINT.char, [0.24 - 0.2 * i, 0.4 - 0.22 * i, -1.2 - 0.14 * i])),
  ]);

/** A Flying Polyp's wind (Phase 14b: "control and military use of great winds"): a screw of air wound tight enough to see, open at its head, sucking grit into itself. */
export const squall = (): THREE.BufferGeometry => {
  const vane = (off: number, r0: number) => (u: number, v: number): V3 => {
    const a = off + u * PI * 3.1 + v * 0.75, r = (r0 + 0.24 * v) * (1 - 0.72 * u);
    return [cos(a) * r, sin(a) * r, 1.05 - 2.5 * u - 0.34 * v];
  };
  return solid([
    ...around(4, (a) => sheet(vane(a, 0.68), 34, 4, PAINT.breath)),
    ...around(2, (a) => sheet(vane(a + 0.6, 0.34), 30, 3, PAINT.chill)),
    ...Array.from({ length: 14 }, (_, i) => { const u = i / 14, a = u * PI * 6; return ball(0.035 + 0.035 * own(i, 2), PAINT.ash, [cos(a) * 0.8 * (1 - 0.6 * u), sin(a) * 0.8 * (1 - 0.6 * u), 0.9 - 2.2 * u]); }),
  ]);
};

/** A leaf torn from the Necronomicon: browned, ragged down its torn edge, black with close writing, curling as it comes. */
export const page = (): THREE.BufferGeometry =>
  solid([
    sheet((u, v): V3 => {
      const x = (u - 0.5) * 1.9, y = (v - 0.5) * 2.3;
      return [x, y, 0.26 * sin(x * 2.2 + 0.5) + 0.17 * y * y - 0.12 * x * y + 0.32 * Math.max(0, x - 0.4) ** 2 * (1 + y)];
    }, 16, 18, PAINT.paper, FLAP),
    ...[0, 1, 2, 3, 4].map((i) => sheet((u, v): V3 => [-0.95 - 0.35 * own(i, 2) + (u - 0.5) * 0.2, -0.8 + i * 0.42 + (v - 0.5) * 0.16, -0.3 - 0.5 * own(i, 4) + 0.1 * u * v], 2, 2, PAINT.char, FLAP)),
  ]);

/** Curwen's alembic: a round-bellied flask of thick old glass, the "Essential Saltes" heaped glowing in it, a cork wired down in its neck. */
export const flask = (): THREE.BufferGeometry =>
  solid([
    lathe([[-1.02, 0.02], [-1.0, 0.3], [-0.9, 0.5], [-0.66, 0.66], [-0.38, 0.7], [-0.1, 0.62], [0.12, 0.44], [0.26, 0.27], [0.42, 0.2], [0.86, 0.19], [0.92, 0.26], [1.0, 0.26], [1.02, 0.19]], PAINT.glass, { rot: [-PI / 2, 0, 0] }, 22),
    body([
      mass(rough(egg([0, -0.56, 0], [0.56, 0.4, 0.56]), 0.1, 6, 3), PAINT.ember, 0),
      cut(rough(egg([0.1, 0.2, 0], [0.7, 0.62, 0.7]), 0.08, 7, 5), PAINT.salt, 0),
      mass(rough(egg([-0.2, -0.42, 0.16], [0.26, 0.17, 0.24]), 0.08, 8, 8), PAINT.salt, 0.02),
    ], { cell: 0.055 }),
    lathe([[0.72, 0.165], [1.02, 0.19], [1.06, 0.23], [1.24, 0.22], [1.27, 0.02]], PAINT.cork, { rot: [-PI / 2, 0, 0] }, 12),
    ...[0, PI / 2].map((a) => wire([[cos(a) * 0.24, 0.84, sin(a) * 0.24], [cos(a) * 0.25, 1.2, sin(a) * 0.25], [0, 1.3, 0], [-cos(a) * 0.25, 1.2, -sin(a) * 0.25], [-cos(a) * 0.24, 0.84, -sin(a) * 0.24]], 0.018, 0.018, PAINT.iron, 0, false, 4)),
    lathe([[0.8, 0.2], [0.8, 0.235], [0.84, 0.235], [0.84, 0.2]], PAINT.iron, { rot: [-PI / 2, 0, 0] }, 14),
  ]);

/** Charles le Sorcier's "phial of colourless liquid" (2026-12-04, The Alchemist): a slender tube of glass, round at the foot, the liquid slopped up one side of it as it turns, a lip, a stopper bound
 * with thread. Nothing on it the tale does not give. */
export const phial = (): THREE.BufferGeometry =>
  solid([
    lathe([[-1.06, 0.01], [-1.04, 0.13], [-0.94, 0.23], [-0.8, 0.27], [0.36, 0.27], [0.52, 0.2], [0.62, 0.155], [0.74, 0.155], [0.78, 0.215], [0.84, 0.215], [0.86, 0.15]], PAINT.glass, {}, 16),
    body([mass(limbOf([0, 0, -0.78], [0, 0, 0.2], 0.225, 0.225), PAINT.water, 0), cut(placed((_x, y, z) => -(z * 0.9 - y * 0.75 - 0.02), [0, 0, 0]), PAINT.foam, 0)], { cell: 0.05 }),
    lathe([[0.62, 0.13], [0.86, 0.15], [0.92, 0.18], [1.06, 0.16], [1.1, 0.02]], PAINT.cork, {}, 10),
    ...[0.6, 0.64, 0.68].map((z) => lathe([[z, 0.155], [z + 0.012, 0.178], [z + 0.03, 0.155]], PAINT.cord, {}, 10)),
  ]);

/** Orne's urn: lead-coloured clay out of a robbed grave, two handles, one broken, a lid tied down, and what it holds shining through the crack in it. */
export const urn = (): THREE.BufferGeometry =>
  body([
    mass(jar([[-1.02, 0.36], [-0.94, 0.4], [-0.86, 0.3], [-0.55, 0.52], [-0.08, 0.7], [0.3, 0.63], [0.56, 0.4], [0.72, 0.32], [0.84, 0.42]]), PAINT.clayDark, 0.05),
    mass(jar([[0.84, 0.44], [0.93, 0.43], [1.06, 0.2], [1.14, 0.1], [1.26, 0.1]]), PAINT.clayDark, 0.02),
    ...[-0.24, 0.12].map((y) => mass(hoop([0, y, 0], y < 0 ? 0.655 : 0.685, 0.04, [PI / 2, 0, 0]), PAINT.clay, 0.01)),
    mass(rope([[0.4, 0.62, 0], [0.8, 0.66, 0], [0.96, 0.36, 0], [0.64, 0.12, 0]], [0.08, 0.075, 0.08]), PAINT.clayDark, 0.05),
    mass(rope([[-0.4, 0.62, 0], [-0.72, 0.7, 0]], [0.08, 0.075]), PAINT.clayDark, 0.05),
    mass(rope([[-0.64, 0.12, 0], [-0.84, 0.2, 0]], [0.08, 0.07]), PAINT.clayDark, 0.05),
    cut(rope([[0.06, 0.52, 0.46], [0.18, 0.22, 0.66], [-0.04, -0.02, 0.7], [0.12, -0.34, 0.62], [0, -0.6, 0.48]], [0.025, 0.055, 0.045, 0.05, 0.02]), PAINT.ember, 0),
    cut(rope([[-0.04, -0.02, 0.7], [-0.34, 0.1, 0.61], [-0.5, -0.08, 0.5]], [0.04, 0.035, 0.015]), PAINT.ember, 0),
  ], { cell: 0.054 });

/** Orne's salts (2026-12-07: his fan re-staged, "the Saltes"): a handful of them flung, coarse bluish-grey crystals and the dust they shed, each with a spark in it. */
export const salts = (): THREE.BufferGeometry =>
  solid([
    body(Array.from({ length: 17 }, (_, i) => {
      const t = i / 16, a = i * 2.4, d = 0.12 + 0.46 * Math.sqrt(own(i, 3)) * (0.5 + 0.7 * t), k = 0.2 - 0.09 * t + 0.05 * own(i, 4);
      return mass(placed(broken([0, 0, 0], [k, k * 0.8, k * 1.25], 11, i, 0.72), [cos(a) * d, sin(a) * d, 1.05 - 2.35 * t], [i, i * 1.7, 0]), PAINT.salt, 0);
    }), { cell: 0.05 }),
    ...Array.from({ length: 11 }, (_, i) => ball(0.045, PAINT.spark, [0.5 * cos(i * 1.7) * own(i, 6), 0.5 * sin(i * 1.7) * own(i, 6), 1 - 0.2 * i])),
  ]);
