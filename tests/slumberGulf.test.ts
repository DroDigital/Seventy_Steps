/**
 * The gulf about the Stairs of Slumber (2027-01-02; docs/SLUMBER.md): what hangs in it keeps off the stair, the walls and the vault of the roofed stairs go as one goes down and come back as one comes back, the
 * sculptures stand where there is something to stand on and are all there, and whoever climbs is held by the same stones and rails as before. Presentation: nothing here may touch the simulation.
 */

import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GALLERY } from '../src/data/gallery';
import { along, GULF, riftOpen, shedAt, shownAt } from '../src/data/gulf';
import { SLUMBER } from '../src/data/tuning';
import { block, walkedOf } from '../src/render/gulf/gallery';
import { galleryPlans } from '../src/render/gulf/galleryPlan';
import { gulfPlan, offLine, stairLine } from '../src/render/gulf/places';
import { statuesPlan } from '../src/render/gulf/statuesPlan';
import { archOver } from '../src/render/stairPiers';
import { asleepAt, goneAt, newelsOf } from '../src/render/stairNewels';
import { GULF_SCULPTS } from '../src/render/wonders/sculpts';
import { ABYSS } from '../src/world/abyssStair';
import { worldLayout } from '../src/world/placements';

const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'slumber')!.layout;
const room = (id: string) => d.rooms.find((r) => r.def.id === id)!;
const plan = gulfPlan(d);
const galleries = galleryPlans(d);
const statues = statuesPlan(d, plan, galleries);

describe('the gulf of sleep', () => {
  it('is round every room of the stair but the temple at its head and the cavern', () => {
    expect(d.rooms.filter((r) => !r.def.gulf).map((r) => r.def.id)).toEqual(['threshold', 'cavern']);
    for (const r of d.rooms) if (r.def.gulf) expect(SLUMBER.holds[r.def.id], r.def.id).toBeDefined();
  });

  it('hangs nothing near the stair', () => {
    for (const o of [...plan.dreams, ...plan.spheres]) expect(offLine(plan.line, o)).toBeGreaterThan(GULF.clear + o.size);
    for (const s of statues) if (s.moves?.as === 'adrift') expect(offLine(plan.line, s), s.id).toBeGreaterThanOrEqual(GULF.beds.out[0]);
    expect(plan.dreams).toHaveLength(GULF.dreams.of);
    expect(plan.spheres).toHaveLength(GULF.spheres.of);
    expect(statues.filter((s) => s.moves?.as === 'adrift')).toHaveLength(GULF.beds.of);
  });

  it('opens by degrees: the cosmos from a little to all of it and back as the wood shuts it out, the rift only at the end', () => {
    expect(along(GULF.cosmos.seen, 0)).toBeCloseTo(GULF.cosmos.seen[0]![1], 6);
    expect(along(GULF.cosmos.seen, 1)).toBeCloseTo(GULF.cosmos.seen.at(-1)![1], 6);
    const most = Math.max(...GULF.cosmos.seen.map(([, k]) => k));
    for (const at of [0.45, 0.5, 0.6]) expect(along(GULF.cosmos.seen, at)).toBeCloseTo(most, 2);
    for (let s = 0; s <= 1; s += 0.01) for (const c of shedAt(s)) expect(c).toBeGreaterThan(0.04); // never so little that the steps are lost
    expect(riftOpen(0.45)).toBe(0);
    expect(riftOpen(1)).toBe(1);
    expect(shownAt([0, 0.5, 2, 3], 0.25)).toBeCloseTo(0.5, 6);
  });
});

describe('the roofed stairs (data/gallery.ts)', () => {
  it('are whole where they begin, and none of their stones is left at their end', () => {
    expect(galleries).toHaveLength(GALLERY.halls.length);
    for (const g of galleries) {
      expect(g.stones.length).toBeGreaterThan(300);
      for (const s of g.stones) {
        expect(s.from, 'a stone begins to go before one is under it').toBeGreaterThanOrEqual(0);
        if (s.from === Infinity) expect(s.z - g.z, 'what never goes is let into the rock').toBeLessThan(g.def.whole + 1);
        else if (s.kind !== 'rib') expect(s.from + s.takes, 'it is there still when one has left it').toBeLessThan(g.long + 60);
      }
      expect(Math.min(...g.stones.map((s) => s.from))).toBeGreaterThan(0);
    }
  });

  it('leaves the lane and the rails clear', () => {
    for (const g of galleries) for (const s of g.stones) {
      const y = g.y + g.slope * (s.z - g.z);
      const reach = Math.hypot(s.x - g.x, Math.max(0, s.y - (y + GALLERY.spring)));
      if (s.y > y + ABYSS.railHeight) expect(reach + s.size[0] / 2 + 0.05, `${s.kind}`).toBeGreaterThan(GALLERY.inner - GALLERY.rib.proud - 0.4);
    }
  });

  it('knows how far one has walked, on it, before it and beneath it', () => {
    for (const g of galleries) {
      const at = (q: number) => walkedOf(g, { x: g.x, y: g.y + g.slope * q, z: g.z + q });
      expect(at(0)).toBeCloseTo(0, 6);
      expect(at(g.long / 2)).toBeCloseTo(g.long / 2, 6);
      const gate = room('deeper');
      expect(walkedOf(g, { x: gate.x, y: gate.level, z: gate.z })).toBeGreaterThan(g.long); // (the stair comes back beneath it: it is still gone)
    }
  });

  it('is laid of whole blocks, every face of them outward', () => {
    const geo = block();
    const [p, n] = [geo.getAttribute('position'), geo.getAttribute('normal')];
    for (let i = 0; i < p.count; i += 3) {
      const mid = [0, 1, 2].map((k) => (p.getComponent(i, k) + p.getComponent(i + 1, k) + p.getComponent(i + 2, k)) / 3);
      expect(mid[0]! * n.getX(i) + mid[1]! * n.getY(i) + mid[2]! * n.getZ(i)).toBeGreaterThan(0.3);
    }
  });
});

describe('the sculptures of the stairs', () => {
  it('are all baked, and every one that is loaded has its place', () => {
    for (const id of GULF_SCULPTS) expect(existsSync(`public/wonders/${id}.s7m`), id).toBe(true);
    const used = new Set(statues.map((s) => s.id));
    for (const id of GULF_SCULPTS) if (id !== 'oak_root' && id !== 'laughing_wing') expect(used.has(id), id).toBe(true);
  });

  it('has the temple front round the doorway, none of it across the way', () => {
    const [front] = statues.filter((s) => s.id === 'temple_front');
    const flight = room('light_2');
    expect(front!.cut!).toBeLessThan(flight.z + flight.half + 0.5); // within the cavern's wall: none of it comes out on the other side
    expect(1.5 * front!.size[0]).toBeGreaterThan(1.6); // its doorway is as wide as the doorway (half of 3.2 m)
    expect(6 * front!.size[1]).toBeGreaterThan(3.4); // and higher
  });

  it('has the lamp-bearers fall asleep on the way down, and the last of them gone', () => {
    const flights = d.rooms.filter((r) => r.def.kind === 'stair');
    const all = flights.map((r) => newelsOf(d, r));
    expect(all[0]!.every((o) => o.kind !== 'asleep')).toBe(true);
    const share = (of: typeof all): number => of.flat().filter((o) => o.kind === 'asleep').length / Math.max(1, of.flat().filter((o) => o.kind !== 'bearer').length);
    expect(share(all.slice(2, 5))).toBeLessThan(share(all.slice(9)));
    expect(all.slice(0, 4).flat().length).toBeGreaterThan(all.slice(-4).flat().length * 1.3);
    expect([asleepAt(0), asleepAt(0.6), goneAt(0.4)]).toEqual([0, 1, 0]);
    for (const o of all.flat()) if (o.kind === 'asleep') expect(o.lit).toBe(false);
  });

  it('holds the stair up as far as anything does', () => {
    const titans = statues.filter((s) => s.id === 'stair_titan');
    expect(titans).toHaveLength(3);
    expect(statues.filter((s) => s.id === 'great_hand')).toHaveLength(4);
    const landing = room('landing_1');
    expect(titans.some((t) => Math.hypot(t.x - landing.x, t.z - landing.z) < 0.1)).toBe(true);
    for (const id of ['span', 'deep_8', 'deep_9', 'deep_10']) expect(SLUMBER.holds[id]).toBe('nothing');
  });

  it('breaks the arches over the flights the more the farther down', () => {
    const left = (share: number): number => { const a = archOver(share, 3)!; return a.left + a.right; };
    expect(archOver(0.1, 2)).toBeNull();
    expect(left(0.1)).toBe(2);
    expect(left(0.9)).toBeLessThan(1.2);
  });

  it('goes by the stair\'s own line', () => {
    const line = stairLine(d);
    expect(line).toHaveLength(d.rooms.length * 2);
    for (let i = 1; i < line.length; i++) expect(line[i]!.y).toBeLessThanOrEqual(line[i - 1]!.y + 1e-6);
  });
});
