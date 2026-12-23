/**
 * 2026-12-23, what the open land is drawn with where that is not the texture its biome is named for (render/terrainMesh.ts `groundMaterial`).
 * A realm's ground in data/regions.ts says what is underfoot: what it sounds like, what it prints, what grows. Where that name is a floor's or a
 * wall's (slab, stone), a body's (flesh) or the sea's (water), the land wears a ground painted for it (render/textureGroundFar.ts); the towns'
 * cobbles wear the finer setts. The rooms, the houses and the creatures keep the old ones. Render only.
 */

import type { TextureKind } from './textures';

/** What every realm's roads and arenas' floors are drawn with. */
const LAID: Readonly<Partial<Record<TextureKind, TextureKind>>> = { cobble: 'setts', slab: 'flag', rock: 'crag' };

const REALM: Readonly<Record<string, Readonly<Partial<Record<TextureKind, TextureKind>>>>> = {
  kn_yan: { slab: 'flag' }, // the paved plains under the blue light, older than the people on them
  rlyeh: { stone: 'cyclops' },
  yuggoth: { flesh: 'fungus' }, // its fungous gardens
  beyond: { water: 'mere' },
  cloud_summit: { stone: 'crag' },
  black_wood: { flesh: 'sinew' },
  pale_lattice: { slab: 'lattice' },
  piping_dark: { slab: 'flag' },
  spheres: { water: 'mere' },
  court_centre: { slab: 'lava' },
};

/** What `kind` of `region`'s own ground (its texture or its patch) is drawn with. */
export const groundFace = (region: string | null | undefined, kind: TextureKind): TextureKind => REALM[region ?? '']?.[kind] ?? kind;
/** What a road or an arena's floor of `kind` is drawn with. */
export const laidFace = (kind: TextureKind): TextureKind => LAID[kind] ?? kind;
/** What a strand of `kind` is drawn with (data/coasts.ts): a shore of slab is bare rock the sea has worn, and nothing anyone laid. */
export const strandFace = (region: string, kind: TextureKind): TextureKind => (kind === 'slab' ? (REALM[region]?.slab === 'lattice' ? 'lattice' : 'crag') : kind);
