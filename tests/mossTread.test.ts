/**
 * 2026-12-15, a dungeon's cushions of moss under a foot (render/dungeonGreeble.ts, the world shader's TREAD block): built in meshes of
 * their own, each point carrying its height over the floor, and pressed by the bodies of render/bodyPush.ts.
 */
import { describe, expect, it } from 'vitest';
import { MOSS } from '../src/data/groundSkin';
import { WORLD_VERT } from '../src/render/shaders/world';
import { dungeonPieces } from '../src/render/siteMeshes';
import { worldLayout } from '../src/world/placements';

describe('moss under a foot (2026-12-15)', () => {
  it('is drawn in meshes of its own, every point carrying its height over the floor', () => {
    let points = 0;
    for (const d of worldLayout().dungeons.filter((x) => ['swamp_tomb', 'curwen_catacombs', 'outsider_crypt'].includes(x.layout.def.id))) {
      const job = dungeonPieces(d, []);
      let r = job.next();
      while (!r.done) r = job.next();
      for (const [group, geos] of r.value) for (const g of geos) {
        const a = g.getAttribute('aTread');
        expect(!!a).toBe(String(group).endsWith('^'));
        if (!a) continue;
        for (let i = 0; i < a.count; i++) {
          expect(a.getW(i)).toBe(2);
          expect(a.getX(i)).toBeGreaterThanOrEqual(0);
          expect(a.getX(i)).toBeLessThan(0.2); // (a cushion is low)
          points++;
        }
      }
    }
    expect(points).toBeGreaterThan(100);
  }, 120_000);

  it('is pressed, spread, leaned and darkened by the bodies in the shader, and rises with the trample field', () => {
    const tread = WORLD_VERT.slice(WORLD_VERT.indexOf('#ifdef TREAD\n  {'));
    expect(tread).toContain('uBodies');
    expect(tread).toContain('laidAt(wp.xyz)');
    expect(tread).toContain(MOSS.press.toFixed(3));
    expect(tread).toContain('treadDark');
    expect(WORLD_VERT).not.toContain('uRugs');
    expect(tread).toContain('smoothstep(0.6, 1.2, uBodies[0].y - wp.y)'); // (a lane walked on a bridge does not press the moss below it)
    expect(tread).toContain('wn.xz * h * press'); // (outward by a side's facing: a cushion's flat top only sinks, it does not slide one way)
    expect(tread).not.toContain('normalize(wn.xz');
  });
});
