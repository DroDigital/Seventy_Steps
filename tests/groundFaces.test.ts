/**
 * 2026-12-23, the open land's own grounds (render/groundFaces.ts, textureGround.ts, textureGroundFar.ts): no realm's land is drawn with a
 * room's floor, a wall, a creature's flesh or the sea; every ground of it is one of those painted for the land, at their finer grain; what is
 * painted in the worker is what would have been painted here.
 */
import { describe, expect, it } from 'vitest';
import { COASTS } from '../src/data/coasts';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { REGION_LAYOUTS } from '../src/data/regionFeatures';
import { groundFace, laidFace, strandFace } from '../src/render/groundFaces';
import { GROUND_SIZE, keepTile, painted, tileOf } from '../src/render/groundPaint';
import '../src/render/textureGround';
import { texelsOf, type TextureKind } from '../src/render/textures';

const OPEN = REGIONS.filter((r) => !LANDLESS.has(r.id));

describe("the open land's grounds", () => {
  it('every realm lies under a ground painted for the land, and so does what lies on it in patches', () => {
    for (const r of OPEN) {
      const kinds = [r.biome.texture, r.biome.patch].flatMap((k): TextureKind[] => (k ? [k] : []));
      expect(kinds.length, r.id).toBeGreaterThan(0);
      for (const k of kinds) expect(painted(), `${r.id}: ${k} as ${groundFace(r.id, k)}`).toContain(groundFace(r.id, k));
    }
  });

  it('every realm\'s roads are laid with one too', () => {
    for (const r of OPEN) {
      const road = laidFace((REGION_LAYOUTS[r.id] ?? REGION_LAYOUTS.hub).road);
      expect(painted(), `${r.id}: ${road}`).toContain(road);
    }
  });

  it('every realm\'s strand is one too, and none is paved: nobody laid a floor in the sea', () => {
    for (const [id, coast] of Object.entries(COASTS)) {
      const strand = strandFace(id, coast.beach);
      expect(painted(), `${id}: ${strand}`).toContain(strand);
      expect(strand, id).not.toBe('flag');
    }
  });

  it('is painted at twice the grain of a wall', () => {
    for (const k of painted()) expect(texelsOf(k as TextureKind), k).toBe(GROUND_SIZE);
  });

  it('a tile come from the worker is read in place of painting it, and never put over one already in use', () => {
    const mine = tileOf('dirt', 5);
    const theirs = { rgb: new Float32Array(3), h: new Float32Array(1) };
    keepTile('dirt', 5, theirs);
    expect(tileOf('dirt', 5)).toBe(mine);
    keepTile('dirt', 4242, theirs);
    expect(tileOf('dirt', 4242)).toBe(theirs);
  });

  it('a ground nobody paints is named in the complaint (the worker is asked for them by name)', () => {
    for (const kind of ['nothing', 'constructor', '__proto__']) expect(() => tileOf(kind, 5)).toThrow(`no ground is painted as '${kind}'`);
  });
});
