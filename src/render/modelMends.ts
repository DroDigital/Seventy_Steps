/**
 * What the bakers left amiss in a model, put right as its pack is read (2026-12-22; render/modelKit.ts `decode`). `MENDS`: a part that hung in
 * the air, since the bakers' thinning took what bore it or the model never had it: moved to what bears it, or let go.
 * `MATTER`: a kit's painted colours read as the wrong stuff (tools/models/bake_models.py goes by the colour: Kenney's iron is green and was
 * drawn as leaves, his wax, canvas, pewter and sandstone are brown and were drawn as planks): each class of its faces that is another.
 * `GROWN_ON`: of a thing baked as a light whole, the faces that are the stone it grew on.
 */

/** The class of a face, by its number in the packs (modelKit.ts `KIND`). */
const [STONE, WOOD, LEAF, ROCK, CLOTH, METAL, BONE, WAX] = [0, 1, 2, 4, 8, 9, 10, 15];

/** Of a model's faces lying whole within `of` (a box of the model at its own size) and, where told, of the class `kind`: their points, those over `above` where told, are moved by `by`; or the faces are let go. */
interface Mend { of: readonly [number, number, number, number, number, number]; kind?: number; above?: number; by?: readonly [number, number, number]; drop?: true }

const MENDS: Readonly<Record<string, readonly Mend[]>> = {
  ph_compressor: [{ of: [-0.3, 0, -0.36, 0.3, 0.46, -0.06], above: 0.3, by: [0, 0.1, 0] }], // it stood a hand's breadth over its own front legs
  px_derrick: [{ of: [-0.2, 2.2, 2.6, 0.2, 2.6, 3.1], by: [0, 0.27, 0] }], // the weight, up to its rope's end
  px_chimes: [{ of: [-2, 2, -0.2, 2, 6, 0.2], kind: BONE, by: [0, 0.11, 0] }], // the pipes, up to their strings
  px_hull: [{ of: [-3, 0, -1.4, -2.7, 3, -0.1], drop: true }, { of: [3.5, 0, -1.4, 3.75, 3, -0.1], drop: true }], // two half ribs that held to no plank
  rowboat: [{ of: [-2.4, 0, -0.7, -0.8, 1.6, 0.1], by: [0.32, 0, 0] }, { of: [0.8, 0, -0.7, 2.4, 1.6, 0.1], by: [-0.32, 0, 0] }], // the oars, in to its sides
  wk_tree_spikes: [{ of: [-1, 3.4, -1.4, 0.8, 6.2, 0], by: [0, -0.16, 0] }, { of: [-1.1, 5.5, -1.3, -0.4, 6.5, -0.4], drop: true }, { of: [-0.3, 6.3, -1.1, 0.2, 7.1, -0.5], drop: true }], // the crown down to its trunk; two tips of it with nothing between
  candles: [{ of: [-0.2, 0.355, -0.05, -0.04, 0.46, 0.1], drop: true }, { of: [0.09, 0.3, -0.21, 0.2, 0.39, -0.11], drop: true }, { of: [0.09, 0.19, 0.12, 0.18, 0.28, 0.21], drop: true }], // the cones of wax its flames were modelled as: a lit one has its flame, a burnt one none
  fg_dance_b: [{ of: [0.45, 2.1, -0.25, 0.56, 2.3, -0.1], drop: true }],
};

const MATTER: Readonly<Record<string, Readonly<Record<number, number>>>> = {
  iron_fence: { [STONE]: METAL, [LEAF]: METAL }, iron_fence_broken: { [STONE]: METAL, [LEAF]: METAL }, iron_gate: { [STONE]: METAL, [LEAF]: METAL },
  lantern: { [STONE]: METAL, [LEAF]: METAL, [WOOD]: WAX }, lightpost: { [STONE]: METAL, [LEAF]: METAL }, candles: { [WOOD]: WAX },
  chalice: { [WOOD]: METAL }, bowl: { [WOOD]: METAL }, cannon: { [STONE]: METAL },
  tent: { [WOOD]: CLOTH }, bedroll: { [WOOD]: CLOTH }, log: { [STONE]: WOOD },
  rocks_sand_a: { [WOOD]: ROCK }, rocks_sand_b: { [WOOD]: ROCK }, rock_tall: { [WOOD]: ROCK },
};

/** By the colour they were painted (2026-12-23: Kenney's rocks with crystals in them shone all over, a lit block with chips stuck to it). */
const GROWN_ON: Readonly<Record<string, (r: number, g: number, b: number) => boolean>> = {
  wk_crystals: (r, g) => r > g, // the rock is rose, its crystals green
  wk_crystal: (r, g, b) => g > r && g > b, // the stones about its foot are green, its crystals violet
};

/** A model as its pack has it, mended: the points moved in place, and the faces that are kept. */
export function mended<M extends { points: Float32Array; faces: Uint16Array; kind: Uint8Array; both: Uint8Array; colour: Uint8Array }>(id: string, m: M): M {
  const matter = MATTER[id];
  if (matter) for (let t = 0; t < m.kind.length; t++) m.kind[t] = matter[m.kind[t]!] ?? m.kind[t]!;
  const stone = GROWN_ON[id];
  if (stone) for (let t = 0; t < m.kind.length; t++) if (stone(m.colour[t * 3]!, m.colour[t * 3 + 1]!, m.colour[t * 3 + 2]!)) m.kind[t] = ROCK;
  const list = MENDS[id];
  if (!list) return m;
  const { points, faces, kind } = m;
  const kept = new Uint8Array(kind.length).fill(1);
  const moves = new Map<number, readonly [number, number, number]>();
  for (const { of, kind: only, above = -Infinity, by, drop } of list) {
    const within = (i: number): boolean => [0, 1, 2].every((k) => points[i * 3 + k]! >= of[k]! && points[i * 3 + k]! <= of[k + 3]!);
    for (let t = 0; t < kind.length; t++) {
      const corners = [faces[t * 3]!, faces[t * 3 + 1]!, faces[t * 3 + 2]!];
      if ((only !== undefined && kind[t] !== only) || !kept[t] || !corners.every(within)) continue;
      if (drop) kept[t] = 0;
      else if (by) for (const i of corners) if (points[i * 3 + 1]! > above) moves.set(i, by);
    }
  }
  for (const [i, by] of moves) for (let k = 0; k < 3; k++) points[i * 3 + k]! += by[k]!;
  if (kept.every((k) => k)) return m;
  const live = [...kept.keys()].filter((t) => kept[t]);
  return { ...m, faces: Uint16Array.from(live.flatMap((t) => [faces[t * 3]!, faces[t * 3 + 1]!, faces[t * 3 + 2]!])), kind: Uint8Array.from(live, (t) => kind[t]!), both: Uint8Array.from(live, (t) => m.both[t]!), colour: Uint8Array.from(live.flatMap((t) => [m.colour[t * 3]!, m.colour[t * 3 + 1]!, m.colour[t * 3 + 2]!])) };
}
