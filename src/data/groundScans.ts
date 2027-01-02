/**
 * The open land's grounds that are photographed ground (2026-12-31; docs/GROUNDS.md): each a tile of four metres made of real scans laid together and
 * brought to its realm's own colours (tools/ground/bake.py), a picture and its height in public/ground/<name>.webp. By each, the painted ground that is
 * worn in its place where no file can be read (the tests), or until it has come. Names only: how they are read is render/groundScans.ts.
 */
import type { PaintedKind } from '../render/textures';

interface ScanDef {
  /** The painted ground that stands in for it. */
  like: PaintedKind;
  /** How far its slopes turn the light (data/surfaceRelief.ts `strength`), the metres from its lowest to its highest, and how readily water stands on it. */
  relief: readonly [strength: number, deep: number, pool: number];
}
const DEFS = {
  // Miskatonic
  sod: { like: 'grass', relief: [0.7, 0.035, 0.35] },
  drift: { like: 'leaves', relief: [0.8, 0.035, 0.3] },
  tread: { like: 'dirt', relief: [0.7, 0.03, 0.6] },
  // Arkham and the heath
  wither: { like: 'grass', relief: [0.65, 0.03, 0.2] },
  ash: { like: 'dirt', relief: [0.6, 0.03, 0.15] },
  char: { like: 'dirt', relief: [0.75, 0.035, 0.4] },
  // Dunwich
  rank: { like: 'grass', relief: [0.8, 0.045, 0.35] },
  stony: { like: 'gravel', relief: [0.8, 0.055, 0.4] },
  ledge: { like: 'crag', relief: [0.85, 0.075, 0.5] },
  // Innsmouth
  ooze: { like: 'mud', relief: [0.7, 0.045, 1] },
  weed: { like: 'gravel', relief: [0.8, 0.045, 0.8] },
  shells: { like: 'sand', relief: [0.65, 0.03, 0.8] },
  // Providence
  lawn: { like: 'grass', relief: [0.65, 0.03, 0.3] },
  litter: { like: 'leaves', relief: [0.8, 0.035, 0.35] },
  moss: { like: 'grass', relief: [0.85, 0.045, 0.25] },
  // Vermont
  mould: { like: 'leaves', relief: [0.8, 0.04, 0.35] },
  tor: { like: 'crag', relief: [0.9, 0.08, 0.4] },
  // Pnakotus
  dune: { like: 'sand', relief: [0.7, 0.03, 0.1] },
  gibber: { like: 'gravel', relief: [0.85, 0.05, 0.1] },
  claypan: { like: 'sand', relief: [0.75, 0.03, 0.4] },
  // K'n-yan
  pave: { like: 'flag', relief: [0.85, 0.07, 0.5] },
  veld: { like: 'grass', relief: [0.7, 0.04, 0.3] },
  scree: { like: 'gravel', relief: [0.9, 0.05, 0.3] },
  // the Dreamlands
  meadow: { like: 'grass', relief: [0.65, 0.035, 0.3] },
  petals: { like: 'leaves', relief: [0.6, 0.03, 0.3] },
  loam: { like: 'dirt', relief: [0.6, 0.025, 0.4] },
  // R'lyeh
  titan: { like: 'cyclops', relief: [0.9, 0.08, 0.9] },
  slime: { like: 'rot', relief: [0.75, 0.05, 1] },
  barnacle: { like: 'crag', relief: [0.85, 0.045, 0.7] },
  // Yuggoth
  spawn: { like: 'fungus', relief: [0.8, 0.045, 0.3] },
  caps: { like: 'fungus', relief: [0.9, 0.085, 0.2] },
  jet: { like: 'crag', relief: [0.85, 0.06, 0.5] },
  // outside
  nacre: { like: 'mere', relief: [0.7, 0.04, 0.8] },
  shoal: { like: 'mere', relief: [0.7, 0.03, 0.7] },
  pall: { like: 'leaves', relief: [0.85, 0.05, 0.3] },
  cells: { like: 'lattice', relief: [0.8, 0.05, 0.3] },
  clinker: { like: 'gravel', relief: [0.85, 0.05, 0.2] },
  slag: { like: 'lava', relief: [0.8, 0.06, 0.2] },
  // roads and shores, for whichever realm has them
  ruts: { like: 'mud', relief: [0.7, 0.04, 1] },
  cobbles: { like: 'cobble', relief: [0.85, 0.05, 0.7] },
  blocks: { like: 'slab', relief: [0.85, 0.07, 0.6] },
  pebbles: { like: 'gravel', relief: [0.85, 0.045, 0.5] },
  sands: { like: 'sand', relief: [0.65, 0.03, 0.5] },
  silt: { like: 'mud', relief: [0.65, 0.035, 1] },
  scarp: { like: 'rock', relief: [0.9, 0.09, 0.2] },
} as const satisfies Readonly<Record<string, ScanDef>>;
export const SCANS: Readonly<Record<keyof typeof DEFS, ScanDef>> = DEFS;

export type ScanKind = keyof typeof DEFS;
/** Those that hands laid, or something's hands, and a cliff's beds: their courses repeat as they lie, and are never turned about to hide it. */
export const LAID_SCANS: ReadonlySet<ScanKind> = new Set<ScanKind>(['pave', 'titan', 'cobbles', 'blocks', 'cells', 'scarp']);
export const SCAN_KINDS = Object.keys(SCANS) as readonly ScanKind[];
/** Texels a side of a scan's tile, four millimetres each: four times the painted grounds', and read smoothly, never as squares (2027-01-01, asked: "don't decimate them into that retro style"). */
export const SCAN_SIZE = 1024;
/** How many samples along a glancing look a scan's texture is read by (the graphics card's own anisotropic filter): a road running off to the horizon keeps its stones. */
export const SCAN_ANISOTROPY = 4;
export const isScan = (kind: string): kind is ScanKind => kind in SCANS;

/** Those the wind, a tide or their own flow has combed one way: what hides their repeats never lays them across themselves (shaders/displace.ts `bombed`). */
const COMBED: ReadonlySet<string> = new Set<ScanKind>(['dune', 'nacre', 'shells', 'sands', 'silt', 'ooze']);
export const isCombed = (kind: string | undefined): boolean => kind !== undefined && COMBED.has(kind);
