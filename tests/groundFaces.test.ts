/**
 * 2026-12-23, the open land's own grounds (render/groundFaces.ts, textureGround.ts, textureGroundFar.ts): no realm's land is drawn with a
 * room's floor, a wall, a creature's flesh or the sea; every ground of it is one of those made for the land, at their finer grain, and is
 * made ahead of it, before the menu opens (render/wornSurfaces.ts). 2026-12-31: most of them are photographed (data/groundScans.ts, whose own
 * rules are in tests/groundScans.test.ts); what held for the painted ones holds for these.
 */
import { describe, expect, it } from 'vitest';
import { COASTS } from '../src/data/coasts';
import { isScan, SCAN_KINDS, SCAN_SIZE } from '../src/data/groundScans';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { REGION_LAYOUTS } from '../src/data/regionFeatures';
import { laidFace, landFaceOf, pairOf, patchFaceOf, roadFaceOf, strandFace } from '../src/render/groundFaces';
import { GROUND_SIZE } from '../src/render/groundPaint';
import * as near from '../src/render/textureGround';
import * as far from '../src/render/textureGroundFar';
import { TEXTURE_KINDS, TEXTURE_SIZE, texelsOf, type TextureKind } from '../src/render/textures';
import { WORN } from '../src/render/wornSurfaces';

const OPEN = REGIONS.filter((r) => !LANDLESS.has(r.id));
/** The grounds painted for the land: what the two files of them give. */
const PAINTED = TEXTURE_KINDS.filter((k) => k in near || k in far);
/** And all that are made for it. */
const GROUNDS: readonly TextureKind[] = [...PAINTED, ...SCAN_KINDS];
/** What somebody laid to be walked or driven on. */
const PAVED: readonly TextureKind[] = ['flag', 'setts', 'cobbles', 'blocks', 'pave', 'ruts'];

/** All that a realm's open land is drawn with, by what it is. */
const worn = (r: (typeof OPEN)[number]): readonly (readonly [what: string, kind: TextureKind])[] => [
  ['its land', landFaceOf(r)],
  ...pairOf(patchFaceOf(r)).flatMap((k): [string, TextureKind][] => (k ? [['a patch of it', k]] : [])),
  ['its roads', roadFaceOf(r.id, (REGION_LAYOUTS[r.id] ?? REGION_LAYOUTS.hub).road)],
];

describe("the open land's grounds", () => {
  it('every realm lies under a ground made for the land, and so does what lies on it in patches, and its roads', () => {
    for (const r of OPEN) for (const [what, kind] of worn(r)) expect(GROUNDS, `${r.id}, ${what}: ${kind}`).toContain(kind);
  });

  it('what is laid on an arena\'s floor is one too, whatever the road it is laid with', () => {
    for (const r of OPEN) {
      const road = laidFace((REGION_LAYOUTS[r.id] ?? REGION_LAYOUTS.hub).road);
      expect(GROUNDS, `${r.id}: ${road}`).toContain(road);
    }
  });

  it('every realm\'s strand is one too, and none is paved: nobody laid a floor in the sea', () => {
    for (const [id, coast] of Object.entries(COASTS)) {
      const strand = strandFace(id, coast.beach);
      expect(GROUNDS, `${id}: ${strand}`).toContain(strand);
      expect(PAVED, id).not.toContain(strand);
    }
  });

  it('a realm that none is named for has still the ground its biome says, and its strand is no floor', () => {
    const nowhere = { id: 'nowhere', biome: { ...OPEN[0]!.biome, texture: 'mud', patch: 'gravel' } } as const;
    expect([landFaceOf(nowhere), patchFaceOf(nowhere), roadFaceOf('nowhere', 'cobble'), strandFace('nowhere', 'slab'), strandFace('nowhere', 'sand')]).toEqual(['mud', 'gravel', 'setts', 'crag', 'sand']);
    expect(pairOf(undefined)).toEqual([]);
  });

  it('is painted at twice the grain of a wall, and photographed finer still', () => { // (2027-01-01: at 1,024 texels a tile, asked: "don't decimate them into that retro style"; it was 512 for a day)
    expect(GROUND_SIZE).toBe(2 * TEXTURE_SIZE);
    expect(SCAN_SIZE).toBeGreaterThan(GROUND_SIZE);
    expect(SCAN_SIZE % TEXTURE_SIZE).toBe(0); // (its form is the mean of a whole number of its texels: render/groundScans.ts scanField)
    for (const k of GROUNDS) expect(texelsOf(k), k).toBe(isScan(k) ? SCAN_SIZE : GROUND_SIZE);
  });

  it('is painted before the menu opens, off the page\'s own thread, as the land wears it', () => { // (and the photographed ones read: tests/madeAhead.test.ts)
    for (const k of PAINTED) expect(WORN.find(([surface]) => surface === k)?.slice(1), k).toContain(1); // (render/terrainMesh.ts names no seed)
  });
});
