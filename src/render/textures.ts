/**
 * The world's textures: pure (no Three.js), tileable RGBA8 pixels built of muted colours, each four metres of its matter. A horse's hide, water and
 * figure cloth here; the ground in textureGround.ts and textureGroundFar.ts; what is built (2026-12-23: stone, flags, planks, brick, tiles and the
 * rest) in textureBuilt.ts, and what one place alone is built of in texturePlaces.ts; the Library's art in textureLibrary.ts; bark in textureBark.ts.
 * World materials also vary them in world space (shaders/world.ts).
 */

import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { isScan, SCAN_SIZE, SCANS, type ScanKind } from '../data/groundScans';
import { GROUND_SIZE } from './groundPaint';
import { scanPixels } from './groundScans';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { bark } from './textureBark';
import { dirt, grass, gravel, leaves, mud, rot, sand, snow } from './textureGround';
import { crag, cyclops, flag, fungus, lattice, lava, mere, setts, sinew } from './textureGroundFar';
import { brick, clapboard, cobble, flesh, joinery, panel, parquet, plaster, rock, shingle, slab, stone, tile, wood } from './textureBuilt';
import { basalt, boards, bone, drowned, elder, encaustic, frieze, hewn, keyed, marble, mosaic, mycel, obsidian, octa, onyx, paper, rosette, rubble, starstone, tomette, wrack } from './texturePlaces';
import { libraryCrest, libraryRunner } from './textureLibrary';
import { applySurfaceDetail, type SurfaceDetailProfile } from './surfaceDetail';

export const TEXTURE_SIZE = 128;
/** Texels a side of a layer of the relief (render/reliefAtlas.ts): a photographed ground's form, sixteen millimetres each (2027-01-01: at 128 a sett's shoulder and the joint beside it were one texel). A painted kind's is made at 128 as ever and laid in it twice as large, so that one mip down it is itself. */
export const RELIEF_SIZE = 2 * TEXTURE_SIZE;
/** UV units per texture repeat: geometry UVs count 64 texels to the unit, as they always have. */
export const UV_PER_TEXTURE = TEXTURE_SIZE / 64;
export const TEXTURE_KINDS = [
  'stone', 'slab', 'wood', 'rot', 'flesh', 'hide', 'water', 'cloth', 'grass', 'mud', 'sand', 'snow', 'cobble', 'brick', 'clapboard', 'shingle', 'rock', 'dirt', 'gravel', 'leaves',
  'plaster', 'panel', 'tile', // (2026-11-29: the dungeons' insides)
  'parquet', 'libraryCrest', 'libraryRunner',
  'bark', // (2026-12-22: what grows, textureBark.ts)
  'hewn', 'bone', 'rubble', 'basalt', 'octa', 'elder', 'frieze', 'onyx', 'drowned', 'obsidian', 'mycel', 'paper', 'boards', 'marble', 'tomette', 'encaustic', 'mosaic', 'starstone', 'rosette', 'keyed', 'wrack', // (2026-12-23: single stones, bone, and what one place alone is built of, texturePlaces.ts)
  'flag', 'cyclops', 'lattice', 'lava', 'fungus', 'sinew', 'mere', 'crag', 'setts', // (2026-12-23: the far realms' open land and the towns' roads, textureGroundFar.ts)
  'joinery', // (2026-12-31: what a house's door is made of, textureBuilt.ts)
] as const;
/** What is painted here, in code. */
export type PaintedKind = (typeof TEXTURE_KINDS)[number];
/** And (2026-12-31) the open land's photographed grounds, which are read from files (data/groundScans.ts). */
export type TextureKind = PaintedKind | ScanKind;
/** A texture's colour at (u, v), 0..1 over its tile. */
export type TexelFn = (u: number, v: number, seed: number) => Rgb;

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

/** What is painted a piece at a time over a tile of its own (render/groundPaint.ts, builtPaint.ts): a colour and a height at each texel. */
const PAINTED = {
  stone, slab, wood, brick, cobble, rock, plaster, panel, tile, parquet, clapboard, shingle, flesh, joinery,
  hewn, bone, rubble, basalt, octa, elder, frieze, onyx, drowned, obsidian, mycel, paper, boards, marble, tomette, encaustic, mosaic, starstone, rosette, keyed, wrack,
  flag, cyclops, lattice, lava, fungus, sinew, mere, crag, setts,
} satisfies Partial<Record<TextureKind, { texel: TexelFn; form: (u: number, v: number, seed: number) => number }>>;
/** The form of a painted kind (render/reliefForm.ts), or none. */
export const paintedForm = (kind: TextureKind): ((u: number, v: number, seed: number) => number) | undefined => (PAINTED as Partial<Record<TextureKind, { form: (u: number, v: number, seed: number) => number }>>)[kind]?.form;

const TEXELS = {
  ...(Object.fromEntries(Object.entries(PAINTED).map(([kind, f]) => [kind, f.texel])) as Record<keyof typeof PAINTED, TexelFn>),
  rot, hide, water, cloth, grass, mud, sand, snow, dirt, gravel, leaves, libraryCrest, libraryRunner, bark,
} satisfies Record<PaintedKind, TexelFn>;

/**
 * How far along its own pattern a kind may be shifted, in shares of its tile across and up, for its joints to fall on its joints: a world material
 * blends a copy so shifted into it by a noise of the world (render/shaders/world.ts), so the eye does not find the same stone every four metres.
 */
export const PATTERN_SHIFT: Partial<Record<TextureKind, readonly [number, number]>> = {
  stone: [0.37, 1 / 2], slab: [1 / 2, 1 / 4], octa: [1 / 2, 1 / 2], cobble: [0.41, 0.37], rubble: [0.41, 0.37], hewn: [0.37, 0.43], bone: [0.43, 0],
  wood: [0, 1 / 2], boards: [0, 0.4], parquet: [1 / 4, 1 / 2], panel: [1 / 4, 1 / 2], clapboard: [0.37, 1 / 4], shingle: [0.31, 1 / 4],
  brick: [3 / 8, 1 / 4], // whole bricks, and the courses of headers
  plaster: [3 / 8, 3 / 16], // six laths up
  tile: [3 / 8, 3 / 8], encaustic: [1 / 4, 1 / 2], mosaic: [1 / 4, 1 / 2], tomette: [6 / 18, 6 / 20], paper: [1 / 4, 1 / 4],
  rosette: [0, 1 / 2], keyed: [3 / 8, 1 / 2], wrack: [0.41, 0], // (a rose on a rose, the key on the key)
  frieze: [1 / 4, 1 / 2], onyx: [0.3, 1 / 2], marble: [1 / 2, 0], drowned: [0.43, 0], mycel: [0.41, 0],
};

const to8 = (x: number): number => Math.round(Math.min(1, Math.max(0, x)) * 255);

/** A material's grain follows its own structure; everything else retains the general treatment. */
const DETAIL_PROFILE: Partial<Record<TextureKind, SurfaceDetailProfile>> = {
  gravel: 'stone', wood: 'wood', bark: 'wood', panel: 'wood', parquet: 'organic', boards: 'wood', joinery: 'wood', clapboard: 'woodAcross', snow: 'snow', cloth: 'cloth', hide: 'hide', water: 'water', mere: 'water', libraryRunner: 'cloth',
  flesh: 'organic', sinew: 'organic', fungus: 'organic', bone: 'organic', mycel: 'organic', paper: 'organic', drowned: 'organic',
};
/** Everything painted that is not listed is stone, or as hard. */
const profileOf = (kind: TextureKind): SurfaceDetailProfile => DETAIL_PROFILE[kind] ?? (kind in PAINTED ? 'stone' : 'organic');

/** The few still at the old size, 128 texels over four metres; the rest have twice as many (2026-12-23: render/groundPaint.ts). */
const COARSE: ReadonlySet<TextureKind> = new Set<TextureKind>(['hide', 'water', 'cloth', 'libraryCrest', 'libraryRunner', 'bark']);
/** The texels a side a kind's texture has. */
export const texelsOf = (kind: TextureKind): number => (isScan(kind) ? SCAN_SIZE : COARSE.has(kind) ? TEXTURE_SIZE : GROUND_SIZE);
const FINE_DETAIL = 0.4; // the share of the baked detail a painted kind takes: it has its own grain

/** A picture drawn out to `size` texels a side, each of its own made several. */
function enlarged(pixels: Uint8Array, size: number): Uint8Array {
  const [from, to] = [new Uint32Array(pixels.buffer, pixels.byteOffset, pixels.length / 4), new Uint32Array(size * size)];
  const [n, k] = [Math.sqrt(from.length), size / Math.sqrt(from.length)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) to[y * size + x] = from[Math.floor(y / k) * n + Math.floor(x / k)]!;
  return new Uint8Array(to.buffer);
}

/** RGBA8 pixels, `texelsOf(kind)` a side, row-major. Detail is baked before mipmaps are made. */
export function generateTexture(kind: TextureKind, seed: number, detail = true): Uint8Array {
  if (isScan(kind)) return scanPixels(kind) ?? enlarged(generateTexture(SCANS[kind].like, seed, detail), SCAN_SIZE);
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
  if (detail) applySurfaceDetail(out, s, s, seed, COARSE.has(kind) ? 1 : FINE_DETAIL, profileOf(kind));
  return out;
}
