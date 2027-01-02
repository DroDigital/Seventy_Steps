/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the colour of every world texture is pinned, byte for byte. The relief maps are made
 * beside the colour from the generators' own structure, and that work must never move a colour texel. The hashes were taken from `main`
 * at 53194d4 before any generator was touched; a change to a texture's look on purpose updates its line here, and says so.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { packHeight } from '../src/render/relief';
import { generateTexture, TEXTURE_KINDS, type PaintedKind } from '../src/render/textures';

const SEEDS = [1, 2, 3, 7, 11, 42, 101, 977];

/** sha-256 of the parts laid end to end, its first 16 hex digits. */
function hash(parts: Uint8Array[]): string {
  const all = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  parts.reduce((at, p) => (all.set(p, at), at + p.length), 0);
  return createHash('sha256').update(all).digest('hex').slice(0, 16);
}

/** sha-256 (first 16 hex digits) of the RGB of each kind, over the seeds, each with and without its surface detail. */
const RGB: Record<PaintedKind, string> = { // (2026-12-31: of all that is painted in code; the photographed grounds are files, tests/groundScans.test.ts)
  stone: 'e7f7081d7b804772', slab: 'b4c04cb2ddfe2eec', wood: '642f5278c3d5de70', rot: 'd1b88c312a62eb50', flesh: '13871a0d5ed4f9af',
  hide: '728486947d09edf9', water: '53e795babad66202', cloth: '0946f35dd03d37d1', grass: 'af03df06158ae71b', mud: '0236b4561ad1109d',
  sand: '129848e269deb312', snow: '5e83dc9d19ed0ad2', cobble: 'f69580227fff6b46', brick: 'cd131d615cfa9025', clapboard: '49ef69502146a124',
  shingle: '92e065d3c745af64', rock: '9ff72970d075393d', dirt: 'ac59cac5ecae39e0', gravel: '28d05544fde6fef6', leaves: 'f28876f3f2ab94ea',
  plaster: '85ad350e460014a8', panel: '0e4e3743f8b3f685', tile: '4f038044e6d70c0b', parquet: '6d71454d92051d8c',
  libraryCrest: 'e35c73da767ee084', libraryRunner: '7e503f6dd5048851',
  bark: 'c984a77b7838cec7', // (2026-12-22: what grows wore the planks' `wood` until then)
  // (2026-12-23: grass, dirt, mud, rot, sand, snow (and snow again, as loose powder), gravel and leaves painted anew above, and nine grounds of the far realms and the roads added)
  flag: '5c8371bc54b9bfab', cyclops: '35e1bcc073a66ddb', lattice: '977c36712463acd5', lava: 'a0906440096bcbde', fungus: '953174c95d11ece0',
  sinew: 'e568af725ccc70ec', mere: '35e9b96aa21e3d34', crag: 'e954359922bf9090', setts: '3a09fe3637329ccf',
  // (2026-12-23: and all that is built, stone to flesh above, drawn anew, render/textureBuilt.ts, with what one place alone is built of, texturePlaces.ts)
  rubble: '41e69b047a4c10a4', basalt: 'a952136c3ae8f649', octa: 'dab1712d40cc2445', elder: 'f84382ffd1b40e4b', frieze: '1f18c57313f13207', onyx: '8a882fb258729358', drowned: 'ae96cf2bb47cd6a2', obsidian: '37daa4f530b29b88', mycel: '45ddbb91d1f45d8a', paper: 'd1bd57ad06f1fabf', boards: '28dc1b450e2397a3', marble: '0c67aeaa491022de', tomette: '1d9814a7d14089a8', encaustic: '2f02c128440f5d09', mosaic: '9e957569ef4e9f97', starstone: 'aa4ae8c20526a5ec', hewn: '8565479b564688b3', bone: '337139da15086be8',
  rosette: 'ccaf9d291e8a87ae', keyed: 'c8c44cac70f43bad', wrack: '4e1217cc8a4118c3',
  joinery: '18b6858d5d581495', // (2026-12-31: what a door is made of)
};

/** And the whole RGBA of the kinds whose alpha holds the parallax's height (render/relief.ts packHeight), which stays as it was. */
const RGBA: Partial<Record<PaintedKind, string>> = {
  stone: '1499cd70c187e16f', slab: '103e75bf79a84bde', brick: '0d5907f5b296a085', cobble: '080718249ec34fcc', hewn: '3468b60c2afb60f5',
  rubble: '8438af46b48eba16', basalt: '6198ccb96a92e0e1', octa: 'd935171d9e3d08b6', elder: '5da09a931b1191fe', frieze: 'a9727b3c070e0315',
  rosette: '9ea2d3fbf45d7ece', keyed: 'ad5f5e409e797022', wrack: '95537b852089b63e',
};

describe('the colour of every world texture is unchanged (2026-12-20)', () => {
  // (2026-12-23: a test to a kind, so a failure says whose colour moved; all in one ran past its time once the grounds were painted finer)
  it.each(TEXTURE_KINDS)('%s keeps its RGB, with and without its detail, over eight seeds', (kind) => {
    const parts = SEEDS.flatMap((seed) => [true, false].map((detail) => {
      const px = generateTexture(kind, seed, detail);
      const rgb = new Uint8Array((px.length / 4) * 3);
      for (let i = 0, j = 0; i < px.length; i += 4) { rgb[j++] = px[i]; rgb[j++] = px[i + 1]; rgb[j++] = px[i + 2]; }
      return rgb;
    }));
    expect(hash(parts)).toBe(RGB[kind]);
  });

  it('the parallax kinds keep their packed height too', () => {
    for (const [kind, want] of Object.entries(RGBA) as [PaintedKind, string][]) {
      const parts = SEEDS.map((seed) => { const px = generateTexture(kind, seed); packHeight(px, kind, seed); return px; });
      expect(hash(parts), kind).toBe(want);
    }
  });

  it('raises to no power but a square save by `power`, whose answer is the same in every engine (2026-12-23: Node 22 and Node 24 painted two sinews)', () => {
    const other = /\*\*(?!\s*2(?![\d.]))(?=\s*[\w(.-])|Math\.pow/;
    expect(['x ** 1.5', 'x ** 0.6', 'x ** e', 'x ** 3', 'x ** 2.4', 'Math.pow(x, 2)'].every((c) => other.test(c)) && !other.test('x ** 2 + 1')).toBe(true);
    for (const file of ['groundPaint', 'builtPaint', 'textureGround', 'textureGroundFar', 'textureBuilt', 'texturePlaces', 'textureBark', 'textures']) {
      const lines = readFileSync(`src/render/${file}.ts`, 'utf8').replace('Math.fround(x ** e)', '').split('\n');
      expect(lines.filter((l) => !/^\s*(\/\*|\*|\/\/)/.test(l) && other.test(l)), file).toEqual([]);
    }
  });
});
