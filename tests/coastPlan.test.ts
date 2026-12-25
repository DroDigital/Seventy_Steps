import { describe, expect, it } from 'vitest';
import { COAST } from '../src/data/coasts';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { chunkContent } from '../src/world/chunks';
import { coastPlan } from '../src/world/coastPlan';
import { colliderBounds } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import { padDistance } from '../src/world/sitePads';
import { standable, strandAt, surface } from '../src/world/terrain';
import { chunkOf, nearestLand, regionRect, walkableChunk } from '../src/world/worldMap';

/** The chunks of the ring past each realm's border, by the realm whose coast lies in them. */
const ring = (): { cx: number; cz: number; id: string }[] => {
  const out: { cx: number; cz: number; id: string }[] = [];
  const seen = new Set<string>();
  for (const r of REGIONS) {
    const q = regionRect(r);
    for (let cx = chunkOf(q.x0) - 1; cx <= chunkOf(q.x1); cx++) {
      for (let cz = chunkOf(q.z0) - 1; cz <= chunkOf(q.z1); cz++) {
        const key = `${cx},${cz}`;
        if (walkableChunk(cx, cz) || seen.has(key)) continue;
        seen.add(key);
        out.push({ cx, cz, id: nearestLand((cx + 0.5) * WORLD.chunk, (cz + 0.5) * WORLD.chunk)!.region.id });
      }
    }
  }
  return out;
};
const RING = ring();
/** What grows, against what the sea has rolled or thrown there. */
const GROWS = new Set(['tree', 'pine', 'bush', 'stump', 'grave', 'cross', 'pillar', 'monolith', 'obelisk', 'globe', 'altar']);

describe('what grows and lies on the coast (world/coastPlan.ts)', () => {
  it('goes on from the land it is of, and is nowhere on the land itself or out at sea', () => {
    for (const { cx, cz } of RING) {
      const c = chunkContent(cx, cz);
      expect(c.region, `${cx},${cz}`).toBeUndefined();
      expect(c.coast, `${cx},${cz}`).toBeDefined();
    }
    const on = chunkContent(2, 2);
    expect(on.region?.id).toBe('hub');
    expect(on.coast).toBeUndefined();
    const sea = chunkContent(300, 300);
    expect([sea.region, sea.coast, sea.props.length]).toEqual([undefined, undefined, 0]);
  });

  it('stands everything on ground that would hold it: nothing on a cliff\'s face or at its foot, nothing that grows within the sea\'s reach or at a brink, nothing over another realm\'s land', () => {
    const wrong: string[] = [];
    for (const { cx, cz, id } of RING) {
      for (const p of coastPlan(cx, cz)?.props ?? []) { // (what a realm's own plan stands here, a pier, a secret's things, is held by tests of its own)
        const at = `${id} ${p.kind} ${p.x.toFixed(1)},${p.z.toFixed(1)}`;
        const s = strandAt(p.x, p.z);
        if (!s || s.face || s.foot) wrong.push(`${at}: on a face`);
        else if (Math.abs(p.y - surface(p.x, p.z)) > 0.02) wrong.push(`${at}: off its ground`);
        else if (GROWS.has(p.kind) && s.y < WORLD.seaLevel + COAST.dry) wrong.push(`${at}: in the sea`);
        else if (GROWS.has(p.kind) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => strandAt(p.x + a, p.z + b)?.face)) wrong.push(`${at}: at the brink`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('holds each prop\'s collider in the chunk that is asked for it, off every site and clear of its neighbours', () => {
    const wrong: string[] = [];
    for (const { cx, cz, id } of RING) {
      const c = chunkContent(cx, cz);
      const [x0, z0] = [cx * WORLD.chunk, cz * WORLD.chunk];
      const own = c.colliders.filter((k) => c.props.some((p) => Math.hypot((colliderBounds(k).x0 + colliderBounds(k).x1) / 2 - p.x, (colliderBounds(k).z0 + colliderBounds(k).z1) / 2 - p.z) < 0.6));
      for (const k of own) {
        const b = colliderBounds(k);
        const over = b.x0 < x0 || b.z0 < z0 || b.x1 > x0 + WORLD.chunk || b.z1 > z0 + WORLD.chunk;
        const held = [b.x0, b.x1].every((x) => [b.z0, b.z1].every((z) => chunkContent(Math.floor(x / WORLD.chunk), Math.floor(z / WORLD.chunk)).colliders.includes(k))); // (a secret's things are its realm's own plan's, which files each in every chunk it touches: regionPlan.ts)
        if (over && !held) wrong.push(`${id} a collider over the edge of ${cx},${cz}`);
      }
      const pads = worldLayout().chunk(cx, cz).pads;
      for (const p of coastPlan(cx, cz)?.props ?? []) if (pads.some((q) => padDistance(q, p.x, p.z) <= 0)) wrong.push(`${id} ${p.kind} on a site at ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
    }
    expect(wrong).toEqual([]);
  });

  it('carries the wood on past the border, not to a line along it', () => {
    // The trees and bushes of the last twenty metres of land against those of the first twenty past it, by the ground there is for them.
    const wooded = ['hub', 'arkham', 'dunwich', 'providence', 'vermont', 'dreamlands', 'black_wood', 'innsmouth'];
    for (const id of wooded) {
      const r = REGIONS.find((q) => q.id === id)!;
      const q = regionRect(r);
      const [within, past] = [{ n: 0, area: 0 }, { n: 0, area: 0 }];
      const side = (x: number, z: number): { of: typeof within; ok: boolean } | null => {
        const land = nearestLand(x, z);
        if (!land || land.region.id !== id) return null;
        if (land.off > 0) return land.off < 20 ? { of: past, ok: standable(x, z) && strandAt(x, z)!.beach < 0.4 } : null;
        const inside = [[q.x0 - 1, z, x - q.x0], [q.x1 + 1, z, q.x1 - x], [x, q.z0 - 1, z - q.z0], [x, q.z1 + 1, q.z1 - z]] as const;
        return inside.some(([a, b, d]) => d < 20 && !walkableChunk(chunkOf(a), chunkOf(b))) ? { of: within, ok: true } : null;
      };
      for (let x = q.x0 - 21; x < q.x1 + 21; x += 2) for (let z = q.z0 - 21; z < q.z1 + 21; z += 2) {
        const s = side(x, z);
        if (s?.ok) s.of.area += 4;
      }
      for (let cx = chunkOf(q.x0) - 1; cx <= chunkOf(q.x1); cx++) for (let cz = chunkOf(q.z0) - 1; cz <= chunkOf(q.z1); cz++) {
        for (const p of chunkContent(cx, cz).props) if (p.kind === 'tree' || p.kind === 'bush' || p.kind === 'pine') {
          const s = side(p.x, p.z);
          if (s) s.of.n++;
        }
      }
      expect(past.area, id).toBeGreaterThan(1500);
      expect((past.n / past.area) / (within.n / within.area), `${id}: ${past.n} on ${past.area} m² against ${within.n} on ${within.area}`).toBeGreaterThan(0.35);
    }
  });

  it('lays nothing on the coast of a realm that has no land', () => {
    for (const { cx, cz, id } of RING.filter((c) => LANDLESS.has(c.id))) expect(chunkContent(cx, cz).props, id).toEqual([]);
  });
});
