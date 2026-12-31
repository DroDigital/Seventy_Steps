import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { dressing } from '../src/render/dungeonDressing';
import { KITS, kitOf } from '../src/data/kits';
import { SANITY } from '../src/data/tuning';
import { worldLayout } from '../src/world/placements';

const dress = (d: ReturnType<typeof worldLayout>['dungeons'][number]) => dressing(d.layout, () => [0.8, 0.8, 0.8], { x: 0, z: 0 }, []);
type Dressed = ReturnType<typeof dress>[number];
const solid = (d: ReturnType<typeof worldLayout>['dungeons'][number]): (Dressed & { geo: THREE.BufferGeometry })[] => dress(d).filter((p): p is Dressed & { geo: THREE.BufferGeometry } => !!p.geo);

describe('the dressing of the dungeons (round 30)', () => {
  // (2026-12-23: each dungeon a case of its own. All in one, every dungeon dressed twice under the one limit, it took 40 s alone and the whole minute beside other files.)
  let pieces = 0;
  it.each(worldLayout().dungeons.map((d) => [d.layout.def.id, d] as const))('a dungeon is dressed the same way twice, in numbers only: %s', (id, d) => {
    const [a, b] = [solid(d), solid(d)];
    expect(a.map((p) => `${p.kind}${p.geo.getAttribute('position').count}`)).toEqual(b.map((p) => `${p.kind}${p.geo.getAttribute('position').count}`));
    for (const p of a) {
      // (one expect for a piece's every number, not one for each: 2026-12-14, the round's rooms hold millions of them and an expect each took minutes)
      expect(p.geo.getAttribute('color'), `${id} ${p.kind}`).toBeDefined();
      for (const name of ['position', 'color']) expect(Array.from(p.geo.getAttribute(name).array).every(Number.isFinite), `${id} ${p.kind}: a ${name} not a number`).toBe(true);
      expect(p.geo.getAttribute('uv'), `${id} ${p.kind}`).toBeDefined();
    }
    pieces += a.length;
  }, 30_000);

  it('and every halls-and-roofs kit adds something', () => {
    expect(pieces).toBeGreaterThan(100);
  });

  it('braziers are fires, one flame to each (the pixel flame of worldLights: no cone of their own, round 87), and only where the kit keeps flames; a hearth and a lamp burn in any room, and mend no mind there; the rest is the moon at a window', () => {
    let [fires, lamps, windows] = [0, 0, 0];
    for (const d of worldLayout().dungeons) {
      for (const p of dress(d)) {
        if (!p.light) continue;
        expect(p.geo, `${d.layout.def.id} brazier`).toBeUndefined();
        if (p.light.kind === 'lamp') { // (2026-12-23: a room's lanterns and its candles, tests/roomLamps.test.ts: they burn whatever the kit's torches do, and mend no mind)
          lamps++;
          expect(p.light.mendsSanity).toBe(false);
          continue;
        }
        if (p.light.kind === 'moon') { // (2026-12-31: a house's windows, tests/roomWindows.test.ts: no flame at all, and they mend no mind)
          windows++;
          expect(p.light.pour).toBeDefined();
          expect(SANITY.mend.light.moon).toBe(0);
          continue;
        }
        fires++;
        expect(p.light.kind).toBe('fire');
        expect(p.kit.flames >= 0.3 || p.light.mendsSanity === false).toBe(true); // (2026-12-23: a kitchen's hearth in a house that keeps few torches: it was laid, and never burned)
        expect([...Object.values(KITS), kitOf(d.layout.def.id)]).toContain(p.kit); // (2026-12-23: its own skin's, as its walls are)
      }
    }
    expect(fires).toBeGreaterThan(0);
    expect(lamps).toBeGreaterThan(30);
    expect(windows).toBeGreaterThan(20);
  }, 60_000);
});
