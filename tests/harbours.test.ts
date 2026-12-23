import { describe, expect, it } from 'vitest';
import type { XZ } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { HARBOUR } from '../src/data/coasts';
import { REGION_LAYOUTS } from '../src/data/regionFeatures';
import { REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { teleport } from '../src/systems/checkpoints';
import { createWorldGame, stepGame } from '../src/systems/game';
import { chunkContent } from '../src/world/chunks';
import { resolveCapsule } from '../src/world/colliders';
import { DECK, HARBOURS, harbourPoint, type Harbour } from '../src/world/harbours';
import { landingPaths } from '../src/world/piers';
import type { Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { segmentDistance } from '../src/world/roads';
import { ground, lieAt, standable, surface } from '../src/world/terrain';
import { createWorldCollision } from '../src/world/worldCollision';
import { chunkOf, regionAt } from '../src/world/worldMap';

const SEA = WORLD.seaLevel;
const END = HARBOUR.reach + HARBOUR.pier; // metres past the border a pier runs out to
const along = (h: Harbour, from: number, to: number, by: number, side = 0): { past: number; p: XZ }[] =>
  Array.from({ length: Math.floor((to - from) / by + 1e-6) + 1 }, (_, k) => ({ past: from + k * by, p: harbourPoint(h, from + k * by, side) }));

/** All that stands in the chunks a harbour's pier runs through. */
function standing(h: Harbour): Prop[] {
  const keys = new Map<string, readonly [number, number]>();
  for (const { p } of along(h, -h.edge - 12, END + 6, 4)) for (const s of [-12, 12]) keys.set(`${chunkOf(p.x + h.out.z * s)},${chunkOf(p.z + h.out.x * s)}`, [chunkOf(p.x + h.out.z * s), chunkOf(p.z + h.out.x * s)]);
  return [...keys.values()].flatMap(([cx, cz]) => chunkContent(cx, cz).props);
}

describe('the harbours of the towns (world/harbours.ts, world/piers.ts)', () => {
  it('has one for every wharf of a town\'s plan, each before the open sea and near the end of the land', () => {
    const wharves = REGIONS.flatMap((r) => (REGION_LAYOUTS[r.id]?.towns ?? []).flatMap((t) => (t.plan?.civics ?? []).filter((c) => c.kind === 'wharf').map((c) => c.id)));
    expect(HARBOURS.map((h) => h.id).sort()).toEqual([...wharves].sort());
    expect(HARBOURS.length).toBeGreaterThanOrEqual(5);
    for (const h of HARBOURS) {
      expect(regionAt(h.x, h.z)?.id, h.id).toBe(h.region);
      expect(Math.abs(h.out.x) + Math.abs(h.out.z), h.id).toBe(1);
      expect(h.edge, h.id).toBeGreaterThan(2);
      expect(h.edge, h.id).toBeLessThan(30);
      const past = harbourPoint(h, 2, 0);
      expect(regionAt(past.x, past.z), `${h.id} looks out on another realm`).toBeUndefined();
    }
  });

  it('brings the sea in to each: a low quay, a beach before it, and the water a few strides from the land\'s end', () => {
    for (const h of HARBOURS) {
      const quay = harbourPoint(h, -1, 4);
      expect(surface(quay.x, quay.z) - SEA, `${h.id}'s quay`).toBeGreaterThan(1.6);
      expect(surface(quay.x, quay.z) - SEA, `${h.id}'s quay`).toBeLessThan(3);
      const wet = along(h, 0, 30, 0.5, 4).find(({ p }) => surface(p.x, p.z) < SEA);
      expect(wet?.past, `the water before ${h.id}`).toBeLessThan(HARBOUR.reach + 2.5);
      const way = along(h, -h.edge, 0, 0.5).map(({ p }) => surface(p.x, p.z));
      for (let k = 1; k < way.length; k++) expect(Math.abs(way[k]! - way[k - 1]!) / 0.5, `the way down to ${h.id}`).toBeLessThan(0.55);
    }
  });

  it('stands a pier out over it: a level deck from the quay to water a boat may lie in, with the sea on either side', () => {
    for (const h of HARBOURS) {
      for (const { past, p } of along(h, -HARBOUR.root + 0.1, END - 0.1, 0.25)) {
        expect(standable(p.x, p.z), `${h.id} at ${past}`).toBe(true);
        expect(ground(p.x, p.z), `${h.id} at ${past}`).toBeCloseTo(DECK, 5);
        expect(lieAt(p.x, p.z), `what grows on ${h.id}`).toBeNull();
      }
      const before = harbourPoint(h, -HARBOUR.root - 0.1, 0);
      expect(Math.abs(DECK - surface(before.x, before.z)), `the step on to ${h.id}`).toBeLessThan(0.25);
      for (const side of [-1, 0, 1]) {
        const off = harbourPoint(h, END + (side ? -2 : 1), side * (HARBOUR.half + 1));
        expect(surface(off.x, off.z), `the water off ${h.id}`).toBeLessThan(SEA - 1.2);
        expect(standable(off.x, off.z), h.id).toBe(false);
      }
    }
  });

  it('builds it: boards under every step, on piles that stand in the bed of the sea, and nothing across the way', () => {
    const world = createWorldCollision();
    for (const h of HARBOURS) {
      const props = standing(h);
      const bays = props.filter((p) => p.kind === 'set' && (p.set?.id === 'work_pier' || p.set?.id === 'work_mole'));
      for (const { past, p } of along(h, -HARBOUR.root + 0.2, END - 0.2, 0.4, 0.7)) {
        const on = bays.some((b) => {
          const [dx, dz] = [p.x - b.x, p.z - b.z];
          const [c, s] = [Math.cos(b.yaw), Math.sin(b.yaw)];
          return Math.abs(dx * c - dz * s) <= b.w + 0.02 && Math.abs(dx * s + dz * c) <= b.d + 0.02 && Math.abs((b.y ?? 0) + b.h - DECK) < 0.02;
        });
        expect(on, `${h.id}: no boards at ${past.toFixed(1)}`).toBe(true);
      }
      for (const b of props.filter((p) => p.set?.id === 'work_pile' || p.set?.id === 'work_mole')) {
        const bed = Math.min(...[-1, 0, 1].map((s) => surface(b.x + s * b.w * Math.cos(b.yaw), b.z - s * b.w * Math.sin(b.yaw))));
        expect(b.y, `${h.id}: the foot of what stands at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`).toBeLessThan(bed);
      }
      if (!h.stone) expect(props.filter((p) => p.set?.id === 'work_pile').length, `${h.id}'s piles`).toBeGreaterThanOrEqual(10);
      for (const b of props.filter((p) => p.set?.id === 'work_pier')) { // a bay's boards lie on its stringers, and those on the cap at its far end, which a pile holds at one side at the least (the audit reads a bay by itself, without them)
        const under = (b.y ?? 0) + b.h - 0.612; // (its cap's underside: render/pierShapes.ts)
        const held = [-1, 1].filter((s) => {
          const [x, z] = [b.x + s * (b.w + 0.16) * Math.cos(b.yaw) + b.d * Math.sin(b.yaw), b.z - s * (b.w + 0.16) * Math.sin(b.yaw) + b.d * Math.cos(b.yaw)];
          return props.some((q) => q.set?.id === 'work_pile' && Math.hypot(q.x - x, q.z - z) < 0.2 && (q.y ?? 0) + q.h >= under - 0.02);
        });
        expect(held.length, `${h.id}: nothing under the cap at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`).toBeGreaterThan(0);
      }
      for (const { past, p } of along(h, -h.edge, END - 0.6, 0.3)) for (const side of [-0.6, 0, 0.6]) {
        const q = harbourPoint(h, past, side);
        const at = { x: q.x, y: ground(q.x, q.z), z: q.z };
        resolveCapsule(world, at, 0.4, 1.8);
        expect(Math.hypot(at.x - q.x, at.z - q.z), `${h.id}: something stands at ${past.toFixed(1)}, ${side} (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`).toBeLessThan(0.02);
      }
    }
  });

  it('has a street of its town run down to it, laid like any other, with nothing strewn or grown on it', () => {
    const world = createWorldCollision();
    for (const h of HARBOURS) {
      const plan = regionPlan(REGIONS.find((r) => r.id === h.region)!);
      const paths = landingPaths(h, plan.roads);
      const near = paths[0]!.a;
      expect(Math.min(...plan.roads.filter((r) => r.street).flatMap((r) => r.pts).map((p) => Math.hypot(p.x - near.x, p.z - near.z))), `${h.id} starts at a street`).toBeLessThan(0.01);
      const foot = harbourPoint(h, -HARBOUR.root, 0);
      expect(Math.hypot(paths.at(-1)!.b.x - foot.x, paths.at(-1)!.b.z - foot.z), `${h.id} ends at its boards`).toBeLessThan(1);
      for (const { a, b } of paths) for (let t = 0; t <= 1; t += 0.05) {
        const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
        const { roads } = chunkContent(chunkOf(p.x), chunkOf(p.z));
        expect(Math.min(...roads.map((s) => segmentDistance(p.x, p.z, s.a, s.b) - s.width / 2)), `${h.id}: the ground at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} is a street's`).toBeLessThan(0);
        const at = { x: p.x, y: ground(p.x, p.z), z: p.z };
        resolveCapsule(world, at, 0.5, 1.8);
        expect(Math.hypot(at.x - p.x, at.z - p.z), `${h.id}: something stands in the street at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeLessThan(0.02);
      }
    }
  });

  it('is walked out on to its end, and off its end and its sides a body goes into the sea', () => {
    for (const h of HARBOURS) for (const off of ['end', 'side'] as const) {
      const g = createWorldGame();
      const from = harbourPoint(h, off === 'end' ? -h.edge + 1 : END - 4, 0);
      const way = off === 'end' ? h.out : { x: -h.out.z, z: h.out.x };
      const yaw = Math.atan2(way.x, way.z);
      teleport(g, { ...from, yaw });
      let fell: { sea: boolean; at: XZ } | null = null;
      let splash = 0;
      g.events.on('Fell', (e) => void (fell = { sea: !!e.sea, at: { x: e.at.x, z: e.at.z } }));
      g.events.on('Splash', (e) => void (splash = e.speed));
      const pos = (): { x: number; y: number; z: number } => g.ecs.c.transform.get(g.player.id)!.pos;
      let [high, low] = [-Infinity, Infinity];
      for (let f = 0; f < 60 * 25 && !splash; f++) {
        for (const id of g.ecs.query('brain')) g.ecs.despawn(id);
        g.camera.yaw = yaw;
        stepGame(g, { ...emptyInput(), moveY: 1 });
        if (fell) continue;
        const d = (pos().x - h.x) * h.out.x + (pos().z - h.z) * h.out.z - h.edge;
        if (d > 0) [high, low] = [Math.max(high, pos().y), Math.min(low, pos().y)];
      }
      expect(fell, `${h.id}, off its ${off}: never fell`).not.toBeNull();
      expect(fell!.sea, `${h.id}, off its ${off}`).toBe(true);
      expect(high - low, `${h.id}, off its ${off}: on the boards all the way`).toBeLessThan(0.05);
      expect(low, h.id).toBeCloseTo(DECK, 1);
      if (off === 'end') expect((fell!.at.x - h.x) * h.out.x + (fell!.at.z - h.z) * h.out.z - h.edge, `${h.id}: how far out it got`).toBeGreaterThan(END - 0.2);
      expect(splash, `${h.id}, off its ${off}: it falls to the water as a body does`).toBeGreaterThan(4.5);
    }
  });
});
