/**
 * 2026-12-23, the open land's own grounds (render/groundFaces.ts, textureGround.ts, textureGroundFar.ts): no realm's land is drawn with a
 * room's floor, a wall, a creature's flesh or the sea; every ground of it is one of those painted for the land, at their finer grain, and is
 * painted ahead of it, before the menu opens (render/wornSurfaces.ts).
 */
import { describe, expect, it } from 'vitest';
import { COASTS } from '../src/data/coasts';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { REGION_LAYOUTS } from '../src/data/regionFeatures';
import { groundFace, laidFace, strandFace } from '../src/render/groundFaces';
import { GROUND_SIZE } from '../src/render/groundPaint';
import * as near from '../src/render/textureGround';
import * as far from '../src/render/textureGroundFar';
import { TEXTURE_KINDS, texelsOf, type TextureKind } from '../src/render/textures';
import { WORN } from '../src/render/wornSurfaces';

const OPEN = REGIONS.filter((r) => !LANDLESS.has(r.id));
/** The grounds painted for the land: what the two files of them give. */
const GROUNDS = TEXTURE_KINDS.filter((k) => k in near || k in far);

describe("the open land's grounds", () => {
  it('every realm lies under a ground painted for the land, and so does what lies on it in patches', () => {
    for (const r of OPEN) {
      const kinds = [r.biome.texture, r.biome.patch].flatMap((k): TextureKind[] => (k ? [k] : []));
      expect(kinds.length, r.id).toBeGreaterThan(0);
      for (const k of kinds) expect(GROUNDS, `${r.id}: ${k} as ${groundFace(r.id, k)}`).toContain(groundFace(r.id, k));
    }
  });

  it('every realm\'s roads are laid with one too', () => {
    for (const r of OPEN) {
      const road = laidFace((REGION_LAYOUTS[r.id] ?? REGION_LAYOUTS.hub).road);
      expect(GROUNDS, `${r.id}: ${road}`).toContain(road);
    }
  });

  it('every realm\'s strand is one too, and none is paved: nobody laid a floor in the sea', () => {
    for (const [id, coast] of Object.entries(COASTS)) {
      const strand = strandFace(id, coast.beach);
      expect(GROUNDS, `${id}: ${strand}`).toContain(strand);
      expect(strand, id).not.toBe('flag');
    }
  });

  it('is painted at twice the grain of a wall', () => {
    for (const k of GROUNDS) expect(texelsOf(k), k).toBe(GROUND_SIZE);
  });

  it('is painted before the menu opens, off the page\'s own thread, as the land wears it', () => {
    for (const k of GROUNDS) expect(WORN.find(([surface]) => surface === k)?.slice(1), k).toContain(1); // (render/terrainMesh.ts names no seed)
  });
});
