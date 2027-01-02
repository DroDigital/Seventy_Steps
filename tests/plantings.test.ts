/**
 * How a planted realm's land is laid (data/plantings.ts, world/plantSheet.ts, world/planting.ts, world/groves.ts; docs/FLORA.md, "Planting a realm"): always the same; nothing on a way, in a door or over a
 * thing to be found, little about a foe's post; the farther drawings made of the nearer's own plants; no square laid twice where two meet; and nothing else of a realm's plan moved by the trees it has more.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { drain } from '../src/core/slicer';
import { grovesOf, PLANTED, PLANTINGS, type Grown, type Planting } from '../src/data/plantings';
import { REGIONS } from '../src/data/regions';
import { isStand, standDef } from '../src/data/stands';
import { WORLD } from '../src/data/tuning';
import { byRoad } from '../src/world/deadwood';
import { chunkContent } from '../src/world/chunks';
import { worldLayout } from '../src/world/placements';
import { formsOf, growIn, planJob, type Growth, type Level, type Plan } from '../src/world/planting';
import { gladesOver, plantSheetJob } from '../src/world/plantSheet';
import { basePropsOf, regionPlan } from '../src/world/regionPlan';
import { segmentDistance } from '../src/world/roads';
import { padDistance } from '../src/world/sitePads';
import { beforeDoors, hides } from '../src/world/tidyProps';
import { surface } from '../src/world/terrain';
import { chunkOf, regionRect } from '../src/world/worldMap';
import { FAMILIES } from '../src/render/planting/family';

const realms = Object.keys(PLANTINGS);
const regionOf = (id: string) => REGIONS.find((r) => r.id === id)!;
/** Some chunks of a realm, about its signs and through its middle. */
const chunksOf = (id: string): [number, number][] => {
  const r = regionRect(regionOf(id));
  const signs = worldLayout().signs.filter((s) => s.x > r.x0 && s.x < r.x1 && s.z > r.z0 && s.z < r.z1).map((s): [number, number] => [chunkOf(s.x), chunkOf(s.z)]);
  return [...signs.slice(0, 4), [chunkOf((r.x0 + r.x1) / 2), chunkOf((r.z0 + r.z1) / 2)], [chunkOf(r.x0 * 0.7 + r.x1 * 0.3), chunkOf(r.z0 * 0.3 + r.z1 * 0.7)]];
};
const planOf = (cx: number, cz: number): Plan | null => {
  const sheet = drain(plantSheetJob(cx, cz));
  return sheet ? drain(planJob(sheet)) : null;
};
const grown = (plan: Plan, level: Level, x0: number, z0: number, side: number): Growth[] => {
  const out: Growth[] = [];
  growIn(plan, { x0, z0, x1: x0 + side, z1: z0 + side }, level, (g) => out.push({ ...g }));
  return out;
};
const told = (g: Growth): string => `${g.form} ${g.x.toFixed(3)},${g.z.toFixed(3)} ${g.tall.toFixed(3)}`;
const all = (p: Planting): Grown[] => [...p.places.flatMap((q) => [...q.floor, ...(q.drifts ?? []), ...(q.runs ?? []).flat(), ...(q.beds ?? []).flatMap((b) => [...b.floor, ...(b.stand ?? [])]), ...(q.tall?.of ?? [])]), ...(p.glades ? [...p.glades.floor, ...p.glades.rim, ...p.glades.hearts] : [])];

/** The ground as its mesh lies, two triangles to a square metre (render/terrainMesh.ts): at the edge of a sunken bed a third of a metre off what the land's own function says between those points. */
function drawnGround(x: number, z: number): number {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j];
  const [a, b, c, d] = [surface(i, j), surface(i + 1, j), surface(i, j + 1), surface(i + 1, j + 1)];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

describe.each(realms)('how %s is planted', (id) => {
  const planting = PLANTINGS[id]!;
  const plans: { cx: number; cz: number; plan: Plan; plants: Growth[] }[] = [];
  beforeAll(() => {
    for (const [cx, cz] of chunksOf(id)) {
      const plan = planOf(cx, cz);
      if (plan) plans.push({ cx, cz, plan, plants: grown(plan, 0, cx * WORLD.chunk, cz * WORLD.chunk, WORLD.chunk) });
    }
  }, 120_000);

  it('names a realm there is, and only forms its family has or that were sculpted', () => {
    expect(regionOf(id)).toBeDefined();
    const family = FAMILIES[id]!;
    expect(family?.region).toBe(id);
    for (const form of formsOf(planting)) expect(isStand(form) ? !standDef(form).solid : form in family.forms, form).toBe(true);
    for (const c of planting.climbs?.up ?? []) expect(family.forms[c.form]?.drape, c.form).toBeDefined();
    for (const c of planting.climbs?.down ?? []) expect(c.form in family.forms, c.form).toBe(true);
    for (const s of planting.solids ?? []) expect(standDef(s.form).solid, s.form).toBeDefined();
    if (planting.sheds) expect(formsOf(planting)).toContain(planting.sheds.form);
    for (const g of all(planting)) {
      expect(g.share).toBeGreaterThan(0);
      if (g.tall) expect(g.tall[1]).toBeGreaterThanOrEqual(g.tall[0]);
    }
  });

  it('is laid in most of the chunks asked for, and thick', () => {
    expect(plans.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...plans.map((p) => p.plants.length))).toBeGreaterThan(8000); // (two to the square metre)
  });

  it('grows the same again', () => {
    const { cx, cz, plants } = plans[0]!;
    expect(grown(planOf(cx, cz)!, 0, cx * WORLD.chunk, cz * WORLD.chunk, WORLD.chunk).map(told)).toEqual(plants.map(told));
  }, 60_000);

  it('lays a square of it the same whoever asks, and no plant twice', () => {
    const { cx, cz, plan, plants } = plans[0]!;
    const bySquare = Array.from({ length: 64 }, (_, k) => grown(plan, 0, cx * 64 + (k % 8) * 8, cz * 64 + Math.floor(k / 8) * 8, 8)).flat();
    expect(bySquare.map(told).sort()).toEqual(plants.map(told).sort());
    expect(new Set(plants.map(told)).size).toBe(plants.length);
  });

  it('draws the farther of what stands of the same plants, and of everything fewer', () => {
    const closes = new Set([...planting.places.flatMap((q) => q.floor), ...(planting.glades?.floor ?? [])].map((q) => q.form)); // (what closes the ground is laid wider there, each for several)
    const { cx, cz, plan, plants } = plans[0]!;
    const key = (g: Growth): string => `${g.form} ${g.x.toFixed(2)},${g.z.toFixed(2)}`;
    const near = new Set(plants.map(key));
    for (const level of [1, 2] as const) {
      const far = grown(plan, level, cx * 64, cz * 64, 64);
      expect(far.length).toBeLessThan(plants.length / (level === 1 ? 2 : 10));
      expect(far.filter((g) => !closes.has(g.form) && !near.has(key(g))).length).toBe(0);
    }
  });

  it('leaves the ways open, the ankle beside them, and what is to be found and read', () => {
    for (const { cx, cz, plants } of plans) {
      const roads = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => chunkContent(cx + i, cz + j).roads));
      for (const g of plants) {
        const away = roads.reduce((least, s) => Math.min(least, segmentDistance(g.x, g.z, s.a, s.b) - s.width / 2), Infinity);
        if (away < -0.6 || (away < 0 && g.tall > 0.2)) expect.fail(`${told(g)} on a road`);
        if (away < 1 && g.tall > PLANTED.room.road[0] + 0.35) expect.fail(`${told(g)} at a road's edge`);
        for (const p of worldLayout().padsNear(g.x, g.z, 0)) {
          if (padDistance(p, g.x, g.z) >= -0.5) continue;
          const house = worldLayout().arenas.find((a) => a.house && padDistance(p, a.x, a.z) < 0)?.house;
          if (!house) expect.fail(`${told(g)} on a site`);
          const [dx, dz] = [g.x - house.gate.x, g.z - house.gate.z]; // (about an open boss's court the land comes back to the wall's foot, but not into its gate's way)
          const out = dx * house.front.x + dz * house.front.z;
          if (house.gap(g) < 1) expect.fail(`${told(g)} in a court`);
          if (out > 0 && out < PLANTED.room.court.way - 1 && Math.abs(dx * house.front.z - dz * house.front.x) < PLANTED.room.court.half + PLANTED.room.court.wander[0] - 0.1 && g.tall > (planting.trodden ?? 0) + 0.01) expect.fail(`${told(g)} before a court's gate`);
        }
      }
    }
  }, 60_000);

  it('keeps what would hide a foe clear of its post', () => {
    for (const { cx, cz, plants } of plans) {
      const posts = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => chunkContent(cx + i, cz + j).spawns)).map((s) => s.at);
      for (const g of plants) if (g.tall > 0.8 && posts.some((p) => Math.hypot(p.x - g.x, p.z - g.z) < 2)) expect.fail(`${told(g)} over a post`);
    }
  });

  it('stands on the ground as it is drawn', () => {
    for (const { plants } of plans) for (const g of plants) if (Math.abs(g.y - drawnGround(g.x, g.z)) > 0.05) expect.fail(`${told(g)} at ${g.y.toFixed(2)}, the ground at ${drawnGround(g.x, g.z).toFixed(2)}`);
  }, 60_000);

  it('has its glades on open ground', () => {
    if (!planting.glades) return;
    const r = regionRect(regionOf(id));
    const glades = gladesOver(planting, { x0: r.x0, z0: r.z0, x1: r.x1 - 1, z1: r.z1 - 1 });
    expect(glades.length).toBeGreaterThan(10);
  }, 120_000);

  it('has its trees laid last of all, clear of ways, posts and each other', () => {
    if (!planting.groves && !planting.solids?.length) return;
    const region = regionOf(id);
    const plan = regionPlan(region);
    const props = basePropsOf(region);
    const own = new Set([...grovesOf(planting).flatMap((g) => g.kinds).map((k) => k.form), ...(planting.solids ?? []).map((s) => s.form as string)]);
    let first = props.length;
    while (first > 0 && props[first - 1]!.form && own.has(props[first - 1]!.form!) && !byRoad(props[first - 1]!)) first--;
    const trees = props.slice(first);
    expect(trees.length).toBeGreaterThan(40);
    const posts = [...plan.spawns.values()].flat().map((s) => s.at);
    const trunks = props.slice(0, first).filter((p) => p.kind === 'tree' || p.kind === 'pine' || p.kind === 'house');
    for (const t of trees) {
      for (const r of plan.roads) for (let i = 1; i < r.pts.length; i++) expect(segmentDistance(t.x, t.z, r.pts[i - 1]!, r.pts[i]!) - r.width / 2).toBeGreaterThan(2);
      if (posts.some((p) => Math.hypot(p.x - t.x, p.z - t.z) < 4)) expect.fail(`a tree over the post at ${t.x}, ${t.z}`);
      if (trees.some((o) => o !== t && Math.hypot(o.x - t.x, o.z - t.z) < 2.2)) expect.fail(`two trees in one at ${t.x}, ${t.z}`);
      if (trunks.some((o) => Math.hypot(o.x - t.x, o.z - t.z) < 2)) expect.fail(`a tree in what stands at ${t.x}, ${t.z}`);
    }
  }, 120_000);
});

describe('a trunk that shines by a road', () => {
  it('is seen from it: nothing stands before it higher than its lowest lights', () => {
    const logs = [...regionPlan(regionOf('vermont')).props.values()].flat().filter(byRoad);
    expect(logs.length).toBeGreaterThan(5);
    for (const p of logs.slice(0, 3)) {
      const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)];
      const plan = planOf(cx, cz)!;
      const before = grown(plan, 0, cx * WORLD.chunk, cz * WORLD.chunk, WORLD.chunk).filter((g) => {
        const [dx, dz] = [g.x - p.x, g.z - p.z];
        const out = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw);
        return out > 0.4 && out < 6 && Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) < 1;
      });
      expect(before.length).toBeGreaterThan(5); // (grown over, and not bare)
      expect(Math.max(...before.map((g) => g.tall))).toBeLessThan(0.45);
    }
  });
});

/** What grows, falls or lies about on the land. */
const GROWN: ReadonlySet<string> = new Set(['tree', 'pine', 'bush', 'stump', 'log', 'rock']);
describe('the ways into the dungeons', () => {
  it('has nothing that grows or was gathered before any of them', () => { // (2027-01-02: the groves came after the doors had been cleared, and an elm stood before the arch at Red Hook)
    const before: string[] = [];
    let doors = 0;
    for (const d of worldLayout().dungeons) for (const door of d.layout.doors) {
      if (door.b) continue;
      doors++;
      const [cx, cz] = [Math.floor(door.x / WORLD.chunk), Math.floor(door.z / WORLD.chunk)];
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of chunkContent(cx + i, cz + j).props) {
        if (GROWN.has(p.kind) && beforeDoors([door], p.x, p.z, hides(p))) before.push(`${d.layout.def.id}: ${p.form ?? p.kind} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
      }
    }
    expect(doors).toBeGreaterThan(20);
    expect(before).toEqual([]);
  });
});
