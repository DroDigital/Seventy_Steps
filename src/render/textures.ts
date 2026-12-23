/**
 * Procedural 128×128 world textures (spec §2): rock all of a piece (standing stones, playtest round 7),
 * wet flesh, a horse's hide, water and figure cloth here; the natural ground (grass, dirt, mud, blighted earth, sand,
 * snow, gravel, leaf litter; round 32) in textureGround.ts; masonry, flagstones, brick, cobbles,
 * clapboard, shingles and wood in textureMasonry.ts. Pure (no Three.js): tileable RGBA8 pixels built
 * of muted colours. A texture spans twice the texels of the old 64-texel set at the same density, so it repeats
 * half as often; world materials also vary it in world space (shaders/world.ts).
 */

import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { PSX_DETAIL, PSX_SIZE } from '../data/psxDetail';
import { GROUND_SIZE } from './groundPaint';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { bark } from './textureBark';
import { dirt, grass, gravel, leaves, mud, rot, sand, snow } from './textureGround';
import { crag, cyclops, flag, fungus, lattice, lava, mere, setts, sinew } from './textureGroundFar';
import { panel, plaster, tile } from './textureInterior';
import { brick, clapboard, cobble, shingle, slab, stone, wood, type TexelFn } from './textureMasonry';
import { libraryCrest, libraryRunner, parquet } from './textureLibrary';
import { applySurfaceDetail, type SurfaceDetailProfile } from './surfaceDetail';

export const TEXTURE_SIZE = 128;
/** UV units per texture repeat: geometry UVs count 64 texels to the unit, as they always have. */
export const UV_PER_TEXTURE = TEXTURE_SIZE / 64;
export const TEXTURE_KINDS = [
  'stone', 'slab', 'wood', 'rot', 'flesh', 'hide', 'water', 'cloth', 'grass', 'mud', 'sand', 'snow', 'cobble', 'brick', 'clapboard', 'shingle', 'rock', 'dirt', 'gravel', 'leaves',
  'plaster', 'panel', 'tile', // (2026-11-29: the dungeons' insides, textureInterior.ts)
  'parquet', 'libraryCrest', 'libraryRunner',
  'bark', // (2026-12-22: what grows, textureBark.ts)
  'flag', 'cyclops', 'lattice', 'lava', 'fungus', 'sinew', 'mere', 'crag', 'setts', // (2026-12-23: the far realms' open land and the towns' roads, textureGroundFar.ts)
] as const;
export type TextureKind = (typeof TEXTURE_KINDS)[number];

/** Weathered rock, all of a piece: faint strata, grain and pits, dark cracks, pale lichen in blotches. */
const rock: TexelFn = (u, v, seed) => {
  const warp = fbm(u * 3, v * 3, seed, 3, 3);
  const strata = 0.5 + 0.5 * Math.sin((v * 6 + warp * 1.5) * Math.PI * 2);
  const grain = fbm(u * 24, v * 24, seed + 3, 3, 24);
  const crack = 1 - Math.abs(2 * fbm(u * 6, v * 6, seed + 7, 4, 6) - 1);
  const lichen = fbm(u * 10, v * 10, seed + 11, 3, 10);
  let c = mixRgb(mixRgb(BASE.charcoal, BASE.seaGrey, 0.6), BASE.bone, 0.1 + 0.14 * strata);
  c = scaleRgb(c, 0.8 + 0.34 * grain);
  if (crack > 0.94) c = scaleRgb(c, 0.55);
  if (lichen > 0.64) c = mixRgb(c, mixRgb(BASE.bone, BASE.seaGrey, 0.35), Math.min(0.6, (lichen - 0.64) * 2.2));
  if (grain < 0.3 && hash2(Math.floor(u * 128), Math.floor(v * 128), seed) < 0.35) c = scaleRgb(c, 0.72); // pits
  return c;
};

/**
 * The rock's form, 0..1 (2026-12-20, surface relief: render/reliefForm.ts): its strata as low ledges, its grain as the rough of its face,
 * a crack a groove along its line and a pit a small hole; never its lichen.
 */
export function rockForm(u: number, v: number, seed: number): number {
  const warp = fbm(u * 3, v * 3, seed, 3, 3);
  const strata = 0.5 + 0.5 * Math.sin((v * 6 + warp * 1.5) * Math.PI * 2);
  const grain = fbm(u * 24, v * 24, seed + 3, 3, 24);
  const crack = 1 - Math.abs(2 * fbm(u * 6, v * 6, seed + 7, 4, 6) - 1);
  const pit = grain < 0.3 && hash2(Math.floor(u * 128), Math.floor(v * 128), seed) < 0.35;
  const crackDepth = Math.min(1, Math.max(0, (crack - 0.9) / 0.06));
  return 0.3 * strata + 0.6 * grain - 0.35 * crackDepth * crackDepth - (pit ? 0.15 : 0);
}

/** Wet flesh: pale meat, dark branching veins, soft glossy sheen without harsh blotches. */
const flesh: TexelFn = (u, v, seed) => {
  const vein = 1 - Math.abs(2 * fbm(u * 8, v * 8, seed, 4, 8) - 1);
  const meat = fbm(u * 16, v * 16, seed + 3, 3, 16);
  const gloss = fbm(u * 24, v * 24, seed + 9, 3, 24);
  let c = mixRgb(BASE.rust, BASE.bone, 0.24 + 0.28 * meat);
  if (vein > 0.84) c = mixRgb(c, scaleRgb(BASE.rust, 0.48), Math.min(1, (vein - 0.84) * 5));
  const sheen = Math.max(0, Math.min(1, (gloss - 0.62) * 2.6));
  if (sheen > 0) c = mixRgb(c, BASE.bone, sheen * sheen * 0.28);
  return c;
};

/** Flesh's form, 0..1 (2026-12-20, surface relief): its meat swelling, its veins raised along their branches under the skin; never its sheen. */
export function fleshForm(u: number, v: number, seed: number): number {
  const vein = 1 - Math.abs(2 * fbm(u * 8, v * 8, seed, 4, 8) - 1);
  const meat = fbm(u * 16, v * 16, seed + 3, 3, 16);
  const raised = Math.min(1, Math.max(0, (vein - 0.8) / 0.12));
  return 0.6 * meat + 0.4 * raised * raised * (3 - 2 * raised);
}

/**
 * Horse hide: a soft mottle, nearly one value and only slightly warm. No hair lines:
 * a sine of strands read as stripes once the picture was quantized. The bay, the points
 * and the muzzle are vertex colour, not this picture.
 */
const hide: TexelFn = (u, v, seed) => {
  const patch = fbm(u * 2, v * 3, seed, 3, 2, 3);
  const lay = fbm(u * 5, v * 7, seed + 3, 2, 5, 7);
  const pore = fbm(u * 11, v * 13, seed + 8, 2, 11, 13);
  let k = 0.8 + 0.16 * (patch - 0.5) + 0.1 * (lay - 0.5) + 0.05 * (pore - 0.5);
  k = Math.min(0.94, Math.max(0.66, k));
  return [k * 0.99, k * 0.96, k * 0.92];
};

/** Dark still water: cross-rippled surface with gentle crests (no stretched parallel bands). */
const water: TexelFn = (u, v, seed) => {
  const warp = fbm(u * 6, v * 6, seed, 3, 6);
  const cross = fbm(u * 10, v * 10, seed + 5, 3, 10);
  const w1 = 0.5 + 0.5 * Math.sin((v * 7 + u * 2 + warp * 1.8) * Math.PI * 2);
  const w2 = 0.5 + 0.5 * Math.sin((u * 6 - v * 3 + cross * 1.6) * Math.PI * 2);
  const wave = 0.6 * w1 + 0.4 * w2;
  let c = mixRgb(scaleRgb(BASE.seaGrey, 0.32), BASE.seaGrey, 0.18 + 0.42 * wave * (0.55 + 0.45 * warp));
  const crest = Math.max(0, (wave - 0.86) * 5);
  if (crest > 0) c = mixRgb(c, BASE.bone, Math.min(0.22, crest * 0.22));
  return c;
};

/** Figure cloth: near-flat mid grey in broad value blocks (4-texel folds, 8-texel patches), so tinted parts read as shapes. */
const cloth: TexelFn = (u, v, seed) => {
  const fold = hash2(Math.floor(u * 32), 0, seed);
  const patch = hash2(Math.floor(u * 16), Math.floor(v * 16), seed + 1);
  const k = 0.5 * (0.86 + 0.16 * fold + 0.12 * patch);
  return [k, k, k];
};

/** The PS1 patterns (data/psxDetail.ts), decoded once: each a 64 × 64 brightness against its own average (100 is average). */
const psxPatterns = new Map<string, Uint8Array>();
export function psxPattern(name: string): Uint8Array {
  let p = psxPatterns.get(name);
  if (!p) {
    const raw = atob(PSX_DETAIL[name]);
    p = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    psxPatterns.set(name, p);
  }
  return p;
}

/** Where along an axis a pattern may start so that the wrap of the texture (a seam one texel wide, the same at every repeat) falls where the pattern is quiet, not on a joint: the places it changes less than it does on average. */
function quietStarts(pat: Uint8Array, alongX: boolean): number[] {
  const step = Array.from({ length: PSX_SIZE }, (_, i) => {
    let sum = 0;
    for (let k = 0; k < PSX_SIZE; k++) {
      const [a, b] = alongX ? [pat[k * PSX_SIZE + i], pat[k * PSX_SIZE + ((i + PSX_SIZE - 1) % PSX_SIZE)]] : [pat[i * PSX_SIZE + k], pat[((i + PSX_SIZE - 1) % PSX_SIZE) * PSX_SIZE + k]];
      sum += Math.abs(a - b);
    }
    return sum / PSX_SIZE;
  });
  const mean = step.reduce((a, b) => a + b, 0) / step.length;
  return step.flatMap((s, i) => (s < mean * 0.8 ? [i] : []));
}

const quiets = new Map<string, { x: number[]; y: number[] }>();

/** Where a seed starts a pattern across and down, in its texels: the texture's texel (x, y) shows the pattern's ((x + ox) % 64, (y + oy) % 64). */
export function psxStart(pattern: string, seed: number): readonly [number, number] {
  let quiet = quiets.get(pattern);
  if (!quiet) {
    const pat = psxPattern(pattern);
    quiet = { x: quietStarts(pat, true), y: quietStarts(pat, false) };
    quiets.set(pattern, quiet);
  }
  return [quiet.x[Math.floor(hash2(seed, 5, 17) * quiet.x.length)], quiet.y[Math.floor(hash2(seed, 9, 23) * quiet.y.length)]];
}

/** Which PS1 pattern a kind is drawn with, if it is one (stone, slab, wood). */
export const PSX_KINDS: Partial<Record<TextureKind, string>> = { stone: 'stone', slab: 'slab', wood: 'wood' };

/**
 * The joints of a kind drawn from a PS1 pattern that run the pattern's whole height (`x`) or width (`y`), as the slab's flags are laid
 * square, a metre to a side: where each falls in the texture at `seed`, in texels from its edge (0..128, a joint's middle). Empty along an
 * axis where none runs through (the stone's courses do, its staggered heads do not). 2026-12-20: a floor's inlay lays its edges on them
 * (render/floorInlay.ts), so an inlay's edge and a joint a hand's breadth apart do not read as one line drawn twice.
 */
export function psxJoints(kind: TextureKind, seed: number): { x: number[]; y: number[] } {
  const pattern = PSX_KINDS[kind];
  if (!pattern) return { x: [], y: [] };
  const pat = psxPattern(pattern);
  const [ox, oy] = psxStart(pattern, seed);
  const lines = (alongX: boolean, start: number): number[] => {
    const mean = Array.from({ length: PSX_SIZE }, (_, i) => {
      let sum = 0;
      for (let k = 0; k < PSX_SIZE; k++) sum += alongX ? pat[k * PSX_SIZE + i] : pat[i * PSX_SIZE + k];
      return sum / PSX_SIZE;
    });
    const dark = mean.flatMap((m, i) => (m < 80 && m <= mean[(i + PSX_SIZE - 1) % PSX_SIZE] && m <= mean[(i + 1) % PSX_SIZE] ? [i] : []));
    const at = dark.flatMap((p) => [0, PSX_SIZE].map((repeat) => (((p - start + PSX_SIZE) % PSX_SIZE) + repeat + 0.5)));
    return at.sort((a, b) => a - b);
  };
  return { x: lines(true, ox), y: lines(false, oy) };
}

/**
 * A kind drawn as a PlayStation texture artist drew it (round 79, asked for: "the best and fitting PS1 era textures"): the texture keeps the average
 * colour and light of the procedural one (so the realms' grades and the lamps see what they always saw) and takes its structure from a 64 × 64 pattern
 * of Goblinatron's 'PSX Dungeon' (CC BY 4.0), laid twice across and down so that a block or a slab is as large as it was; each material starts
 * it at its own place (the seed), and a little of the procedural grain stays so that two walls of one kit are not one picture.
 */
function psx(base: TexelFn, pattern: string): TexelFn {
  const means = new Map<number, Rgb>();
  const meanOf = (seed: number): Rgb => {
    let m = means.get(seed);
    if (!m) {
      let [r, g, b] = [0, 0, 0];
      for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const c = base((i + 0.5) / 12, (j + 0.5) / 12, seed); r += c[0]; g += c[1]; b += c[2]; }
      m = [r / 144, g / 144, b / 144];
      means.set(seed, m);
    }
    return m;
  };
  return (u, v, seed) => {
    const pat = psxPattern(pattern);
    const [ox, oy] = psxStart(pattern, seed);
    const [x, y] = [(Math.floor(u * TEXTURE_SIZE) + ox) % PSX_SIZE, (Math.floor(v * TEXTURE_SIZE) + oy) % PSX_SIZE];
    const grain = 0.94 + 0.12 * fbm(u * 16, v * 16, seed + 31, 2, 16);
    return scaleRgb(meanOf(seed), (pat[y * PSX_SIZE + x] / 100) * grain);
  };
}

const TEXELS: Record<TextureKind, TexelFn> = {
  stone: psx(stone, PSX_KINDS.stone!), slab: psx(slab, PSX_KINDS.slab!), wood: psx(wood, PSX_KINDS.wood!),
  rot, flesh, hide, water, cloth, grass, mud, sand, snow, cobble, brick, clapboard, shingle, rock, dirt, gravel, leaves, plaster, panel, tile,
  parquet, libraryCrest, libraryRunner, bark,
  flag: flag.texel, cyclops: cyclops.texel, lattice: lattice.texel, lava: lava.texel, fungus: fungus.texel, sinew: sinew.texel, mere: mere.texel, crag: crag.texel, setts: setts.texel,
};

const to8 = (x: number): number => Math.round(Math.min(1, Math.max(0, x)) * 255);

/** A material's grain follows its own structure; everything else retains the general treatment. */
const DETAIL_PROFILE: Partial<Record<TextureKind, SurfaceDetailProfile>> = {
  stone: 'stone', slab: 'stone', rock: 'stone', cobble: 'stone', brick: 'stone', shingle: 'stone', gravel: 'stone',
  wood: 'wood', bark: 'wood', panel: 'wood', clapboard: 'woodAcross', tile: 'stone', snow: 'snow', cloth: 'cloth', hide: 'hide', water: 'water',
  libraryRunner: 'cloth',
  flag: 'stone', cyclops: 'stone', lattice: 'stone', lava: 'stone', crag: 'stone', setts: 'stone', mere: 'water',
};

/** The open grounds, painted at twice the texels of the rest over the same metres (2026-12-23: render/groundPaint.ts). */
const FINE: ReadonlySet<TextureKind> = new Set<TextureKind>(['grass', 'dirt', 'mud', 'rot', 'sand', 'snow', 'gravel', 'leaves', 'flag', 'cyclops', 'lattice', 'lava', 'fungus', 'sinew', 'mere', 'crag', 'setts']);
/** The texels a side a kind's texture has. */
export const texelsOf = (kind: TextureKind): number => (FINE.has(kind) ? GROUND_SIZE : TEXTURE_SIZE);
const FINE_DETAIL = 0.4; // the share of the baked detail a painted ground takes: it has its own grain

/** RGBA8 pixels, `texelsOf(kind)` a side, row-major. Detail is baked before mipmaps are made. */
export function generateTexture(kind: TextureKind, seed: number, detail = true): Uint8Array {
  const s = texelsOf(kind);
  const out = new Uint8Array(s * s * 4);
  const texel = TEXELS[kind];
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const c = texel((x + 0.5) / s, (y + 0.5) / s, seed);
      const i = (y * s + x) * 4;
      out[i] = to8(c[0]);
      out[i + 1] = to8(c[1]);
      out[i + 2] = to8(c[2]);
      out[i + 3] = 255;
    }
  }
  if (detail) applySurfaceDetail(out, s, s, seed, FINE.has(kind) ? FINE_DETAIL : 1, DETAIL_PROFILE[kind] ?? 'organic');
  return out;
}
