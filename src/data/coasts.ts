/**
 * Each realm's coast (2026-12-22, asked for: the land ended along a ruler's line, and went down to the water in one smooth even slope everywhere): how
 * far the land goes on past its border, what of it falls as cliffs and what lies down as beaches, how its cliffs are cut, and what they and the
 * beaches are made of. `world/coast.ts` shapes the land by it, `render/terrainMesh.ts` and `render/cliffMesh.ts` draw it, `world/coastPlan.ts` strews it.
 */

import type { GroundTexture } from './regions';

type Rgb = readonly [number, number, number];

export interface Coast {
  /** Metres the land goes on past its border before it meets the water: at the heads of its coves, and at the points of its headlands. */
  reach: readonly [cove: number, head: number];
  /** How much of it falls as a cliff, in its coves and at its headlands: 0 a beach, 1 a wall. */
  cliff: readonly [cove: number, head: number];
  /** Metres from a cliff's brink to its foot: at its sheerest and its easiest. */
  fall: readonly [number, number];
  /** How deep its beds are cut back into ledges (0: an even face; 1: stairs), and how tall each is, in metres. */
  ledge: number;
  step: number;
  /** How far its face is broken along its joints into blocks, each with a top of its own (0..1); and how much of that is slabs, twice as wide as a block (0..1). */
  broken: number;
  slabs: number;
  /** What lies at the water's edge, and its tint, as a realm's own ground has one (doubled as it is laid: half is the texture's own colour). Not much paler than that ground: by the lantern's light it would burn out white. */
  beach: GroundTexture;
  sand: Rgb;
  /** The tint of the rock its cliffs are cut in, dry (doubled too); and how strongly its beds are drawn across it (0..1). */
  rock: Rgb;
  beds: number;
  /** Of every hundred metres of headland, about how many stacks stand off it; and of its shore, how many boulders lie along it. */
  stacks: number;
  boulders: number;
  /** What the storms leave along its strand: how thick the weed lies there (0..1), and how many trunks of driftwood in a hundred metres. */
  weed: number;
  timber: number;
}

const GRANITE: Rgb = [0.72, 0.72, 0.69];
const SHINGLE: Rgb = [0.54, 0.55, 0.54];

/** The waking shores first, by their own country: New England's low granite ledges and shingle, Innsmouth's marsh and long white beaches, Vermont's wooded bluffs. */
export const COASTS: Readonly<Record<string, Coast>> = {
  hub: { reach: [9, 34], cliff: [0, 0.95], fall: [2.5, 5.5], ledge: 0.35, step: 1.9, broken: 0.8, slabs: 0, beach: 'gravel', sand: SHINGLE, rock: GRANITE, beds: 0.35, stacks: 1.6, boulders: 9, weed: 0.5, timber: 2 },
  arkham: { reach: [10, 36], cliff: [0, 0.8], fall: [2.5, 6], ledge: 0.3, step: 2, broken: 0.7, slabs: 0, beach: 'mud', sand: [0.9, 0.9, 0.86], rock: [0.68, 0.69, 0.66], beds: 0.3, stacks: 0.8, boulders: 8, weed: 0.6, timber: 3 },
  dunwich: { reach: [8, 36], cliff: [0.25, 1], fall: [3.5, 7.5], ledge: 0.45, step: 2.8, broken: 0.85, slabs: 0.5, beach: 'gravel', sand: SHINGLE, rock: [0.67, 0.69, 0.67], beds: 0.5, stacks: 1.4, boulders: 12, weed: 0.3, timber: 2 },
  innsmouth: { reach: [16, 44], cliff: [0, 0.45], fall: [2, 5], ledge: 0.3, step: 1.4, broken: 0.7, slabs: 0, beach: 'sand', sand: [0.35, 0.385, 0.47], rock: [0.52, 0.55, 0.55], beds: 0.25, stacks: 2.6, boulders: 10, weed: 1, timber: 4 },
  providence: { reach: [8, 32], cliff: [0, 0.95], fall: [2.5, 6], ledge: 0.35, step: 2, broken: 0.8, slabs: 0, beach: 'gravel', sand: SHINGLE, rock: GRANITE, beds: 0.35, stacks: 1.2, boulders: 9, weed: 0.5, timber: 2 },
  vermont: { reach: [10, 40], cliff: [0.35, 1], fall: [4, 8.5], ledge: 0.5, step: 3.2, broken: 0.85, slabs: 0.2, beach: 'gravel', sand: [0.46, 0.48, 0.46], rock: [0.62, 0.66, 0.62], beds: 0.6, stacks: 1.4, boulders: 13, weed: 0.3, timber: 4 },
  mountains: { reach: [8, 38], cliff: [0.55, 1], fall: [3.5, 8], ledge: 0.3, step: 4.2, broken: 0.75, slabs: 0.6, beach: 'gravel', sand: [0.52, 0.55, 0.6], rock: [0.6, 0.66, 0.76], beds: 0.55, stacks: 2, boulders: 10, weed: 0, timber: 0 },
  pnakotus: { reach: [10, 40], cliff: [0, 0.95], fall: [2, 5], ledge: 0.9, step: 1.6, broken: 0.45, slabs: 0.4, beach: 'sand', sand: [0.56, 0.54, 0.5], rock: [0.93, 0.78, 0.6], beds: 0.9, stacks: 1.6, boulders: 6, weed: 0, timber: 0 },
  kn_yan: { reach: [8, 34], cliff: [0.2, 1], fall: [2, 5], ledge: 0.75, step: 1.5, broken: 0.6, slabs: 0.1, beach: 'gravel', sand: [0.66, 0.72, 0.8], rock: [0.62, 0.7, 0.82], beds: 0.7, stacks: 2, boulders: 8, weed: 0, timber: 0 },
  dreamlands: { reach: [9, 40], cliff: [0, 1], fall: [2.5, 6], ledge: 0.4, step: 2.4, broken: 0.7, slabs: 0.2, beach: 'sand', sand: [0.46, 0.46, 0.46], rock: [0.82, 0.79, 0.71], beds: 0.5, stacks: 1.8, boulders: 7, weed: 0.5, timber: 3 },
  rlyeh: { reach: [9, 36], cliff: [0.3, 1], fall: [2.5, 6.5], ledge: 0.5, step: 2.2, broken: 1, slabs: 1, beach: 'mud', sand: [0.62, 0.74, 0.64], rock: [0.52, 0.66, 0.56], beds: 0.4, stacks: 3, boulders: 10, weed: 1, timber: 0 },
  yuggoth: { reach: [8, 34], cliff: [0.1, 1], fall: [2, 5.5], ledge: 0.3, step: 2.4, broken: 0.6, slabs: 0.1, beach: 'rot', sand: [0.6, 0.54, 0.56], rock: [0.5, 0.46, 0.52], beds: 0.45, stacks: 2.4, boulders: 9, weed: 0, timber: 0 },
  beyond: { reach: [6, 30], cliff: [0.6, 1], fall: [1.5, 3.5], ledge: 0.6, step: 1.5, broken: 0.9, slabs: 0, beach: 'slab', sand: [0.39, 0.4, 0.45], rock: [0.6, 0.62, 0.74], beds: 0.6, stacks: 2.2, boulders: 5, weed: 0, timber: 0 },
  cloud_summit: { reach: [6, 34], cliff: [0.5, 1], fall: [2.5, 6], ledge: 0.35, step: 2.6, broken: 0.7, slabs: 0.5, beach: 'snow', sand: [0.58, 0.6, 0.64], rock: [0.74, 0.78, 0.88], beds: 0.5, stacks: 2, boulders: 8, weed: 0, timber: 0 },
  black_wood: { reach: [10, 38], cliff: [0, 0.85], fall: [2, 5], ledge: 0.3, step: 1.6, broken: 0.7, slabs: 0, beach: 'mud', sand: [0.56, 0.54, 0.5], rock: [0.46, 0.45, 0.44], beds: 0.35, stacks: 1.4, boulders: 9, weed: 0.4, timber: 4 },
  pale_lattice: { reach: [6, 28], cliff: [0.7, 1], fall: [1.5, 3.5], ledge: 0.6, step: 1.3, broken: 1, slabs: 0.4, beach: 'slab', sand: [0.67, 0.69, 0.74], rock: [0.92, 0.95, 1.02], beds: 0.8, stacks: 2.6, boulders: 5, weed: 0, timber: 0 },
  piping_dark: { reach: [7, 32], cliff: [0.3, 1], fall: [2, 5], ledge: 0.35, step: 1.9, broken: 0.8, slabs: 0, beach: 'gravel', sand: [0.39, 0.38, 0.44], rock: [0.48, 0.46, 0.56], beds: 0.45, stacks: 2.2, boulders: 8, weed: 0, timber: 0 },
  spheres: { reach: [6, 28], cliff: [0.6, 1], fall: [1.5, 3.5], ledge: 0.55, step: 1.5, broken: 0.8, slabs: 0.2, beach: 'slab', sand: [0.39, 0.4, 0.47], rock: [0.62, 0.64, 0.8], beds: 0.6, stacks: 2.4, boulders: 5, weed: 0, timber: 0 },
  court_centre: { reach: [6, 30], cliff: [0.5, 1], fall: [1.5, 4.5], ledge: 0.35, step: 1.6, broken: 0.9, slabs: 0, beach: 'gravel', sand: [0.33, 0.31, 0.37], rock: [0.42, 0.4, 0.5], beds: 0.5, stacks: 2.6, boulders: 7, weed: 0, timber: 0 },
  slumber_stairs: { reach: [4, 14], cliff: [1, 1], fall: [2, 4.5], ledge: 0.5, step: 2, broken: 0.9, slabs: 0.3, beach: 'slab', sand: [0.28, 0.28, 0.31], rock: [0.5, 0.5, 0.6], beds: 0.6, stacks: 0, boulders: 0, weed: 0, timber: 0 },
};

/** The shape every coast is made by, in metres (world/coast.ts). */
export const COAST = {
  head: 86, // a headland and the cove beside it
  cape: 31, // the capes and nooks in them
  rag: 11, // and what the sea has bitten out of those
  bite: [4.5, 1.4] as const, // how far the two smallest go in and out
  block: 2.3, // a block of a cliff's face, and a slab
  slab: 4.9,
  apart: 15, // the lattice its stacks stand on, one to a cell at the most, and how far across they are from their middles
  stack: [2.2, 4.6] as const, // (2026-12-23: the least was 1.7, which may hold the middle of one block alone, and that stood in the water as a post)
  shoulder: 0.45, // where a beach's bank may begin, of the way to the water at the most
  brink: 2.6, // metres before a cliff's brink that the turf rounds over
  foot: [2.4, 4.4] as const, // metres of water a cliff stands in: all that falls from it falls in the sea
  bank: [0.85, 1.3] as const, // how steep a beach's bank may be (metres up to a metre along): past the first it begins to be a cliff, at the second it is one
  wall: 0.35, // from this share of a cliff on, its face holds no foot
  lip: 1, // metres a cliff falls at once at its brink: the blocks along it are flush with the land, or gone
  dry: 0.55, // metres above the sea a foot is safe at, and what grows begins to
  strand: [0.7, 1.9] as const, // metres above the sea the storms throw a beach up to: at the least and the most
  wrack: 0.9, // over how much more it gives way to the land's own ground
  strandFrom: 5, // metres past the border it is all there: none lies on the land itself
} as const;

/**
 * A town's harbour (2026-12-23, world/harbours.ts), in metres: where its plan stands a wharf the sea comes in to it, the land goes down to a low quay,
 * and a pier stands out over the water.
 */
export const HARBOUR = {
  quay: 2.3, // how high the quay lies over the sea
  reach: 5.5, // from the land's border to the water
  mouth: 9, // along the border to either side of the pier that it is all harbour
  arm: 27, // and over how much more it gives way to the coast as it runs
  brow: 5, // how far behind its wharf the land begins to go down to the quay
  root: 2.5, // how far back on the quay the pier begins
  pier: 17, // how far it stands out over the water
  half: 2, // half its breadth
  deck: 0.12, // how high its boards lie over the quay
} as const;
