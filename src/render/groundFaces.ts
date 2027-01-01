/**
 * 2026-12-23, what the open land is drawn with where that is not the texture its biome is named for (render/terrainMesh.ts `groundMaterial`).
 * A realm's ground in data/regions.ts says what is underfoot: what it sounds like, what it prints, what grows. Where that name is a floor's or a
 * wall's (slab, stone), a body's (flesh) or the sea's (water), the land wears a ground painted for it (render/textureGroundFar.ts); the towns'
 * cobbles wear the finer setts. The rooms, the houses and the creatures keep the old ones. Render only.
 * 2026-12-31 (docs/GROUNDS.md): every realm has grounds of its own, photographed (data/groundScans.ts), three to a realm: the land's, and two that lie
 * over it, the second of them on its slopes.
 */

import type { ScanKind } from '../data/groundScans';
import type { RegionDef } from '../data/regions';
import type { TextureKind } from './textures';

/** What lies over the land in patches: one ground, or two (`first+second`: shaders/patches.ts). */
export type PatchKind = TextureKind | `${ScanKind}+${ScanKind}`;
/** The grounds a patch is of. */
export const pairOf = (kind: PatchKind | undefined): readonly [first?: TextureKind, second?: TextureKind] => (kind ? (kind.split('+') as [TextureKind, TextureKind?]) : []);

/** What every realm's roads and arenas' floors are drawn with. */
const LAID: Readonly<Partial<Record<TextureKind, TextureKind>>> = { cobble: 'setts', slab: 'flag', rock: 'crag' };

interface Land { ground: TextureKind; patch?: PatchKind; road?: TextureKind; strand?: TextureKind }
const LANDS: Readonly<Record<string, Land>> = {
  hub: { ground: 'sod', patch: 'drift+tread', road: 'cobbles', strand: 'pebbles' },
  arkham: { ground: 'wither', patch: 'ash+char', road: 'cobbles', strand: 'silt' },
  dunwich: { ground: 'rank', patch: 'stony+ledge', road: 'ruts', strand: 'pebbles' },
  innsmouth: { ground: 'ooze', patch: 'weed+shells', road: 'cobbles', strand: 'shells' },
  providence: { ground: 'lawn', patch: 'litter+moss', road: 'cobbles', strand: 'pebbles' },
  vermont: { ground: 'mould', patch: 'moss+tor', road: 'ruts', strand: 'pebbles' },
  mountains: { ground: 'snow', strand: 'pebbles' },
  pnakotus: { ground: 'dune', patch: 'claypan+gibber', road: 'blocks', strand: 'sands' },
  kn_yan: { ground: 'pave', patch: 'veld+scree', road: 'blocks', strand: 'pebbles' }, // the paved plains under the blue light, older than the people on them
  dreamlands: { ground: 'meadow', patch: 'petals+loam', road: 'cobbles', strand: 'sands' },
  rlyeh: { ground: 'titan', patch: 'slime+barnacle', road: 'blocks', strand: 'silt' },
  yuggoth: { ground: 'spawn', patch: 'caps+jet', road: 'blocks', strand: 'jet' }, // its fungous gardens
  beyond: { ground: 'nacre', patch: 'shoal', strand: 'nacre' },
  black_wood: { ground: 'pall', patch: 'sinew', road: 'ruts', strand: 'silt' },
  pale_lattice: { ground: 'cells', road: 'cells', strand: 'cells' },
  piping_dark: { ground: 'clinker', patch: 'blocks', strand: 'clinker' }, // (and the great blocks of some floor under the cinders)
  spheres: { ground: 'shoal', patch: 'nacre', strand: 'shoal' }, // (the shore beyond turned about: there ribs with the hard pan between them, here the pan itself, in plates, and ribs laid on it)
  court_centre: { ground: 'slag', strand: 'slag' },
  // the demo's edge land (data/regions.ts EDGE), which is bare and unnamed: of the grounds the demo has already, those of the realm it goes on from
  d_edge: { ground: 'sod', patch: 'drift+tread', road: 'cobbles', strand: 'pebbles' },
  i_edge: { ground: 'silt', patch: 'pebbles', road: 'cobbles', strand: 'silt' },
  p_edge: { ground: 'sod', patch: 'drift+tread', road: 'cobbles', strand: 'pebbles' },
  v_edge: { ground: 'sod', patch: 'drift+tread', road: 'cobbles', strand: 'pebbles' },
  full_game: { ground: 'ash', strand: 'silt' },
};
/** What the cliffs of every realm are cut in, each in its own stone's colours (render/terrainMesh.ts, render/localStone.ts). */
export const CLIFF_FACE = 'scarp' satisfies ScanKind;
/** Every ground that a realm has of its own, and the cliffs' (the demo ships those of its realms: tools/demo/rules/keep.ts). */
export const groundsOf = (region: string): readonly TextureKind[] => {
  const land = LANDS[region];
  return land ? [...new Set([land.ground, ...pairOf(land.patch), land.road, land.strand, CLIFF_FACE].filter((k): k is TextureKind => k !== undefined))] : [CLIFF_FACE];
};

type Realm = Pick<RegionDef, 'id' | 'biome'>;
/** What a realm's open land is drawn with. */
export const landFaceOf = (r: Realm): TextureKind => LANDS[r.id]?.ground ?? r.biome.texture;
/** What lies over it in patches. */
export const patchFaceOf = (r: Realm): PatchKind | undefined => LANDS[r.id]?.patch ?? r.biome.patch;
/** What a road or an arena's floor of `kind` is drawn with. */
export const laidFace = (kind: TextureKind): TextureKind => LAID[kind] ?? kind;
/** What a realm's roads are, laid with `kind`. */
export const roadFaceOf = (region: string, kind: TextureKind): TextureKind => LANDS[region]?.road ?? laidFace(kind);
/** What a strand of `kind` is drawn with (data/coasts.ts): a shore of slab is bare rock the sea has worn, and nothing anyone laid. */
export const strandFace = (region: string, kind: TextureKind): TextureKind => LANDS[region]?.strand ?? (kind === 'slab' ? 'crag' : kind);
