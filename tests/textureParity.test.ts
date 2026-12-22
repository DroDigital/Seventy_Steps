/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the colour of every world texture is pinned, byte for byte. The relief maps are made
 * beside the colour from the generators' own structure, and that work must never move a colour texel. The hashes were taken from `main`
 * at 53194d4 before any generator was touched; a change to a texture's look on purpose updates its line here, and says so.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { packHeight } from '../src/render/relief';
import { generateTexture, TEXTURE_KINDS, type TextureKind } from '../src/render/textures';

const SEEDS = [1, 2, 3, 7, 11, 42, 101, 977];

/** sha-256 of the parts laid end to end, its first 16 hex digits. */
function hash(parts: Uint8Array[]): string {
  const all = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  parts.reduce((at, p) => (all.set(p, at), at + p.length), 0);
  return createHash('sha256').update(all).digest('hex').slice(0, 16);
}

/** sha-256 (first 16 hex digits) of the RGB of each kind, over the seeds, each with and without its surface detail. */
const RGB: Record<TextureKind, string> = {
  stone: '0cc57a18863b85a6', slab: '98f4fd6e3fad5dee', wood: '0b9565fbbd7cbb07', rot: '527eab2831bb7a10', flesh: '49846da9fa6591f5',
  hide: '728486947d09edf9', water: '53e795babad66202', cloth: '0946f35dd03d37d1', grass: '44ff357751d83d2d', mud: 'e5871a6e967383fc',
  sand: '77ed90163c199824', snow: '4c45d932dfa4d4ce', cobble: '2701783280160cbb', brick: '651875b59fd344dc', clapboard: '663cf5fcdfd6cabe',
  shingle: 'add4b2215b746e29', rock: '410aa22486303ce0', dirt: '38ce9e2fae589dee', gravel: '4af34cc2beeb8921', leaves: '443e77739c2887f5',
  plaster: '7c47e2ba5df4a2f6', panel: '9ea6488e13feddbd', tile: 'c83e959e8649cdcd', parquet: 'cc13965d9f56f53e',
  libraryCrest: 'e35c73da767ee084', libraryRunner: '7e503f6dd5048851',
  bark: 'c984a77b7838cec7', // (2026-12-22: what grows wore the planks' `wood` until then)
};

/** And the whole RGBA of the kinds whose alpha holds the parallax's height (render/relief.ts packHeight), which stays as it was. */
const RGBA: Partial<Record<TextureKind, string>> = {
  stone: '20467b19516c2a41', slab: '0df6da8cec4eca2c', brick: '6316357f3caad100', cobble: 'd5cd7601fbb75eeb',
};

describe('the colour of every world texture is unchanged (2026-12-20)', () => {
  it('every kind keeps its RGB, with and without its detail, over eight seeds', () => {
    const found: Partial<Record<TextureKind, string>> = {};
    for (const kind of TEXTURE_KINDS) {
      const parts = SEEDS.flatMap((seed) => [true, false].map((detail) => {
        const px = generateTexture(kind, seed, detail);
        const rgb = new Uint8Array((px.length / 4) * 3);
        for (let i = 0, j = 0; i < px.length; i += 4) { rgb[j++] = px[i]; rgb[j++] = px[i + 1]; rgb[j++] = px[i + 2]; }
        return rgb;
      }));
      found[kind] = hash(parts);
    }
    expect(found).toEqual(RGB);
  });

  it('the parallax kinds keep their packed height too', () => {
    for (const [kind, want] of Object.entries(RGBA) as [TextureKind, string][]) {
      const parts = SEEDS.map((seed) => { const px = generateTexture(kind, seed); packHeight(px, kind); return px; });
      expect(hash(parts), kind).toBe(want);
    }
  });
});
