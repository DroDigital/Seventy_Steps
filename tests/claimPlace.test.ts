import { describe, expect, it } from 'vitest';
import { CLAIM_LENS } from '../src/data/claimLens';
import { CLAIM } from '../src/data/claimScene';
import { WAKING_REALMS } from '../src/systems/claimLands';
import { createWorldGame } from '../src/systems/game';
import { chunkContent } from '../src/world/chunks';
import { claimEye, claimOpens, claimPlace, opens, standsApart } from '../src/world/claimPlace';
import { raycast } from '../src/world/colliders';
import { inlandWater } from '../src/world/inlandWater';
import { worldLayout } from '../src/world/placements';
import { poiSitesOf } from '../src/world/poiSites';
import { realmAt } from '../src/world/worldMap';
import { goTo } from './worldHelpers';

/** Where the lens stands for the thing in the night sky, on the roads of the six waking lands (2027-01-02; docs/OUTSIDENESS.md 4.2; world/claimPlace.ts). */
const TRIES = 8;
const g = createWorldGame();

/** Places on a land's roads, some way apart. */
function onRoads(realm: string, n: number): { x: number; z: number }[] {
  const at: { x: number; z: number }[] = [];
  const signs = worldLayout().signs.filter((s) => s.region === realm);
  for (const s of signs) {
    for (let cx = Math.floor(s.x / 64) - 2; cx <= Math.floor(s.x / 64) + 2; cx++) for (let cz = Math.floor(s.z / 64) - 2; cz <= Math.floor(s.z / 64) + 2; cz++) {
      for (const r of chunkContent(cx, cz).roads) {
        const p = { x: (r.a.x + r.b.x) / 2, z: (r.a.z + r.b.z) / 2 };
        if (realmAt(p.x, p.z)?.id === realm && at.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 18)) at.push(p);
      }
    }
  }
  return at.filter((_, i) => i % Math.max(1, Math.floor(at.length / n)) === 0).slice(0, n);
}

describe('the place for the lens under the thing in the night sky', () => {
  it.each(WAKING_REALMS)('in %s there is one on the roads often enough, with the point in sight, nothing before him, and dry', { timeout: 60_000 }, (realm) => {
    const spots = onRoads(realm, 24);
    expect(spots.length, 'roads were found').toBeGreaterThan(5);
    let open = 0;
    for (const him of spots) {
      goTo(g, him.x, him.z); // (the land about it is made)
      const may = Array.from({ length: TRIES }, (_, n) => claimOpens(g.world, him, n)).some(Boolean);
      const place = claimPlace(g.world, him);
      expect(may).toBe(standsApart(him) && opens(place)); // (the looks one at a time find what the whole look finds)
      if (!may) continue;
      open++;
      const eye = claimEye(g.world.ground, him, place.back, CLAIM_LENS.side * place.side, CLAIM_LENS.up, (CLAIM_LENS.turn * place.side * Math.PI) / 180);
      const ground = g.world.ground(eye.x, eye.z);
      expect(eye.y - ground).toBeGreaterThan(0.4);
      expect(inlandWater(eye.x, eye.z) ?? -Infinity).toBeLessThanOrEqual(ground);
      const flat = Math.cos(CLAIM.elevation) * 90;
      expect(raycast(g.world, eye, { x: eye.x + Math.sin(CLAIM.bearing) * flat, y: eye.y + Math.sin(CLAIM.elevation) * 90, z: eye.z + Math.cos(CLAIM.bearing) * flat }), 'the point').toBe(1);
      expect(raycast(g.world, eye, { x: him.x, y: g.world.ground(him.x, him.z) + 1.4, z: him.z }), 'and he').toBe(1);
    }
    expect(open / spots.length, `of ${spots.length} places on its roads`).toBeGreaterThan(0.25);
  });

  it('the best of places has the whole of it in sight, down to the land, and nothing close before the lens (photographed 2027-01-02)', { timeout: 60_000 }, () => {
    const at = (x: number, z: number) => {
      goTo(g, x, z);
      return claimPlace(g.world, { x, z });
    };
    expect(at(-107.7, 256).wide, 'over a field in Arkham, with low farmhouses behind it').toBe(true);
    expect(at(-240, 175.7).wide, 'a clearing among autumn trees').toBe(true);
    expect(at(-72.1, 214).wide, 'a street, where the roofs hide the lower half of it').toBe(false);
    const porch = at(-155, 340);
    expect([porch.wide, porch.back], 'a porch, whose post stood like a beam before the lens: from a little nearer it is out of the picture').toEqual([true, 6.4]);
  });

  it('it is not chosen where a chimney stands right under the point, as if the thing came out of it', { timeout: 60_000 }, () => {
    const at = (x: number, z: number): boolean => {
      goTo(g, x, z);
      return opens(claimPlace(g.world, { x, z }));
    };
    expect(at(258.6, 203.2), 'the lane on the campus: a gable and its chimney, three degrees under it (photographed 2027-01-02)').toBe(false);
    expect(at(-72.1, 214), 'the street in Arkham, where it hangs free over the roofs').toBe(true);
  });

  it('it comes nowhere near a court, a gate or a place with a light of its own', () => {
    for (const a of worldLayout().arenas.filter((x) => x.house && WAKING_REALMS.includes(x.region))) {
      const { gate, front } = a.house!;
      for (const out of [-6, 2, 12, 20]) expect(standsApart({ x: gate.x + front.x * out, z: gate.z + front.z * out }), `${a.bosses[0]}, ${out} m before its gate`).toBe(false);
    }
    for (const p of worldLayout().gates) expect(standsApart({ x: p.x + 3, z: p.z - 4 }), p.id).toBe(false);
    for (const p of poiSitesOf('arkham')) if (p.def.fx) expect(standsApart({ x: p.x + 9, z: p.z + 9 }), p.def.id).toBe(false);
  });

  it('where it has to come all the same, the lens is never in the fog of a gate', { timeout: 60_000 }, () => {
    for (const a of worldLayout().arenas.filter((x) => x.house && WAKING_REALMS.includes(x.region))) {
      const { gate, front } = a.house!;
      for (const [out, aside] of [[3, 0], [6, 4], [6, -4], [9, 2]] as const) {
        const him = { x: gate.x + front.x * out - front.z * aside, z: gate.z + front.z * out + front.x * aside };
        goTo(g, him.x, him.z);
        const place = claimPlace(g.world, him);
        const eye = claimEye(g.world.ground, him, place.back, CLAIM_LENS.side * place.side, CLAIM_LENS.up, (CLAIM_LENS.turn * place.side * Math.PI) / 180);
        if (place.free > 0) expect(Math.hypot(eye.x - gate.x, eye.z - gate.z), a.bosses[0]).toBeGreaterThan(5.9);
      }
    }
  });
});
