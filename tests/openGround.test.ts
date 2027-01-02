/**
 * The open ground between the places (2026-12-29, asked: "a more dispersed distribution across regions to increase the challenge while
 * preserving the enjoyment of exploration"; the numbers and the why: data/openGround.ts and docs/LEVEL_DESIGN.md, "The open ground"). Who stands
 * there stands alone or with one of its own, spaced so that running from one is not running into the next, well clear of wherever one
 * arrives, rests or comes to look; and no walk through a realm is empty for longer, or fuller, than its realm means it to be.
 */
import { describe, expect, it } from 'vitest';
import { GROUNDS, HABITATS } from '../src/data/habitats';
import { OPEN_GROUND, POSTING } from '../src/data/openGround';
import { getEntity, paramsOf } from '../src/data/registry';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { START_SIGN } from '../src/data/sites';
import { WORLD } from '../src/data/tuning';
import { ofTheLand } from '../src/world/crowds';
import { roadBy } from '../src/world/habitat';
import { isSpread } from '../src/world/openGround';
import { worldLayout, type SpawnPoint } from '../src/world/placements';
import { FIRST_HOUR, gentle } from '../src/world/planSpawns';
import { regionPlan } from '../src/world/regionPlan';
import { surface } from '../src/world/terrain';
import { DIRS, toWorld } from '../src/world/worldMap';
import { everyPost, measureRegion, mostLoaded, postsOf, seen } from './landMeasure';

const lands = REGIONS.filter((r) => !LANDLESS.has(r.id)).map((region) => {
  const posts = postsOf(region);
  return { region, how: OPEN_GROUND[region.id]!, plan: regionPlan(region), posts, spread: posts.filter((s) => isSpread(s) || s.does) }; // (`does`: one parted from its group is posted as the new ones are)
});
const all = everyPost(REGIONS);
const w = worldLayout();
const off = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const partnerOf = (s: SpawnPoint, posts: readonly SpawnPoint[]): SpawnPoint | undefined => posts.find((o) => o !== s && o.entity === s.entity && off(o.at, s.at) <= 5.1 && HABITATS[s.entity]?.pack);

describe('the open ground: its tables', () => {
  it('every realm with land says how it is peopled, and every creature that may stand there where it keeps', () => {
    for (const { region } of lands) {
      expect(OPEN_GROUND[region.id], region.id).toBeDefined();
      for (const id of Object.keys(region.spawns.table)) if (!getEntity(id)!.hidden && getEntity(id)!.behavior) expect(HABITATS[id] ?? (id === 'flying_polyp' || id === 'dhole' || id === 'formless_spawn' ? {} : undefined), `${region.id}: ${id}`).toBeDefined();
    }
    for (const [id, h] of Object.entries(HABITATS)) {
      expect(getEntity(id), id).toBeDefined();
      for (const k of Object.keys(h.on)) expect(GROUNDS, id).toContain(k);
    }
  });

  it('the first hours are the sparsest of the waking world', () => {
    for (const id of ['arkham', 'dunwich', 'providence', 'vermont', 'innsmouth']) expect(OPEN_GROUND.hub.apart, id).toBeGreaterThan(OPEN_GROUND[id].apart);
  });
});

describe('the open ground: where each one stands', () => {
  it('nobody near: at least its realm\'s distance from everyone else out of doors, but for a second of a pack', () => {
    for (const { region, how, posts, spread } of lands) for (const s of spread) {
      const partner = partnerOf(s, posts);
      for (const o of posts) {
        if (o === s || o === partner || !seen(o)) continue;
        expect(off(o.at, s.at), `${region.id}: ${s.id} (${s.entity}) and ${o.id} (${o.entity})`).toBeGreaterThanOrEqual(how.apart - (partner ? 5.1 : 0.01));
      }
    }
  });

  it("clear of the places and their guards, of where one rises, arrives, knocks or trades, of the dungeons' doors and the horrors' floors", () => {
    for (const { region, plan, posts, spread } of lands) {
      const here = <T extends { region: string }>(list: readonly T[]): T[] => list.filter((p) => p.region === region.id);
      const quiet = [
        ...posts.filter((s) => s.id.startsWith('poi:')).map((s) => ({ what: s.id, ...s.at, clear: POSTING.guard })),
        ...plan.pois.map((p) => ({ what: p.def.id, x: p.x, z: p.z, clear: p.r + POSTING.place })),
        ...here(w.signs).map((s) => ({ what: s.id, ...s.rest, clear: POSTING.sign })),
        ...here(w.gates).map((g) => ({ what: g.id, ...g.arrive, clear: POSTING.sign })),
        ...plan.traders.map((t) => ({ what: t.id, x: t.x, z: t.z, clear: POSTING.lit })),
        ...plan.shutIns.map((s) => ({ what: s.id, ...s.step, clear: POSTING.lit })),
        ...here(w.arenas).map((a) => ({ what: a.bosses[0]!, x: a.x, z: a.z, clear: a.radius + POSTING.arena })),
        ...plan.layout.towns.map((t, i) => ({ what: `town ${i}`, ...toWorld(region, t.at), clear: t.haven ? t.radius : POSTING.middle })),
        ...w.dungeons.filter((d) => d.layout.region === region.id).flatMap((d) => d.layout.doors.filter((o) => !o.b).map((o) => ({ what: d.layout.def.id, x: o.x + DIRS[o.side].x * 6, z: o.z + DIRS[o.side].z * 6, clear: POSTING.door }))),
      ];
      for (const s of spread) for (const q of quiet) expect(off(s.at, q), `${region.id}: ${s.id} and ${q.what}`).toBeGreaterThanOrEqual(q.clear - 0.01);
    }
  });

  it('on ground no steeper than its measure, off every road, and nobody but the gentle in the first hour', () => {
    const start = w.signs.find((s) => s.id === START_SIGN)!;
    for (const { region, plan, spread } of lands) for (const s of spread) {
      const y = surface(s.at.x, s.at.z);
      for (const [a, b] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]] as const) expect(Math.abs(surface(s.at.x + a, s.at.z + b) - y), `${region.id}: ${s.id}`).toBeLessThan(POSTING.slope * 1.5);
      expect(roadBy(plan.roads, s.at.x, s.at.z)?.edge ?? Infinity, `${region.id}: ${s.id}, from the road`).toBeGreaterThan(2);
      if (off(s.at, start) < FIRST_HOUR) expect(gentle(s.entity), `${s.id}: ${s.entity}`).toBe(true);
    }
  });

  it('a greater one is alone, off the road, and no more are added than the realm says', () => {
    for (const { region, how, plan, spread } of lands) {
      const great = spread.filter((s) => getEntity(s.entity)!.tier === 'greater');
      expect(great.filter(isSpread).length, region.id).toBeLessThanOrEqual(how.greater);
      for (const s of great) expect(roadBy(plan.roads, s.at.x, s.at.z)?.edge ?? Infinity, `${region.id}: ${s.id}`).toBeGreaterThanOrEqual(POSTING.greatRoad);
    }
  });

  it('one that only a sunken mind sees is never among the new ones, and one that lies in wait is told to do nothing else', () => {
    for (const { region, spread } of lands) for (const s of spread) {
      const def = getEntity(s.entity)!;
      expect(def.hidden, `${region.id}: ${s.id}`).toBeUndefined();
      if (paramsOf(def.behavior).hide !== 'none') expect(s.does, `${region.id}: ${s.id}`).toBeUndefined();
    }
  });
});

describe('the open ground: what a walk asks', () => {
  /** What each realm is held to: metres of walk to a meeting at the most (roads and country together), the share of the meetings in the open that are with one, and the longest stretch with nobody. */
  const HELD: Record<string, { apart: [number, number]; empty: number }> = {
    hub: { apart: [70, 95], empty: 200 }, arkham: { apart: [45, 70], empty: 130 }, dunwich: { apart: [45, 70], empty: 130 }, innsmouth: { apart: [45, 70], empty: 150 },
    providence: { apart: [45, 75], empty: 160 }, vermont: { apart: [38, 65], empty: 110 }, mountains: { apart: [50, 80], empty: 140 }, pnakotus: { apart: [42, 75], empty: 140 },
    kn_yan: { apart: [45, 75], empty: 140 }, dreamlands: { apart: [42, 65], empty: 125 }, rlyeh: { apart: [42, 65], empty: 125 }, yuggoth: { apart: [45, 75], empty: 120 },
    beyond: { apart: [55, 85], empty: 140 }, cloud_summit: { apart: [70, 105], empty: 155 }, black_wood: { apart: [40, 65], empty: 125 }, pale_lattice: { apart: [120, 240], empty: 220 },
    piping_dark: { apart: [60, 95], empty: 125 }, spheres: { apart: [70, 115], empty: 130 }, court_centre: { apart: [90, 170], empty: 130 },
  };
  const measured = lands.map(({ region }) => measureRegion(region, all).sum);

  it('a meeting so often, and no stretch so long with nobody, as the realm is meant to have', () => {
    for (const m of measured) {
      const h = HELD[m.region]!;
      const metres = m.metres.road + m.metres.country;
      const apart = metres / (m.metres.road / m.apart.road + m.metres.country / m.apart.country);
      expect(apart, `${m.region}: metres to a meeting`).toBeGreaterThanOrEqual(h.apart[0]);
      expect(apart, `${m.region}: metres to a meeting`).toBeLessThanOrEqual(h.apart[1]);
      expect(Math.max(m.empty.road, m.empty.country), `${m.region}: the longest stretch with nobody`).toBeLessThanOrEqual(h.empty);
    }
  });

  it('out in the open one meets one at a time, seven times in ten at the least, and hardly ever the same kind a third time running', () => {
    for (const m of measured) {
      expect(m.open, `${m.region}: alone, in the open`).toBeGreaterThanOrEqual(0.7);
      expect(m.row, `${m.region}: a third in a row`).toBeLessThanOrEqual(0.06);
    }
  });

  it('what is added is singles and pairs of a pack, never three', () => {
    for (const { region, posts, spread } of lands) for (const s of spread) {
      const by = posts.filter((o) => o !== s && seen(o) && off(o.at, s.at) <= 16);
      expect(by.length, `${region.id}: ${s.id} and ${by.map((o) => o.id).join()}`).toBeLessThanOrEqual(1);
      for (const o of by) expect(o.entity, `${region.id}: ${s.id} and ${o.id}`).toBe(s.entity);
    }
  });

  it('no kind is more than a half of a realm\'s land, where three or more of the lesser kinds may stand on it', () => {
    for (const { region, posts } of lands) {
      const land = posts.filter(ofTheLand);
      const lesser = Object.keys(region.spawns.table).filter((id) => getEntity(id)!.tier === 'lesser');
      if (lesser.length < 3) continue;
      for (const id of lesser) expect(land.filter((s) => s.entity === id).length / land.length, `${region.id}: ${id}`).toBeLessThanOrEqual(0.5);
    }
  });

  it('nowhere asks for more creatures at once than the world lets live (data/tuning.ts `maxActive`)', () => {
    for (const { region } of lands) {
      const m = mostLoaded(region, all);
      expect(m.n, `${region.id}, about ${m.at.x}, ${m.at.z}`).toBeLessThanOrEqual(WORLD.maxActive);
    }
  });
});

describe('the open ground: what stood before it', () => {
  it("the land's own posts keep their numbers, and the new ones have theirs apart", () => {
    for (const { region, posts } of lands) {
      const land = posts.filter(ofTheLand);
      expect(new Set(land.map((s) => s.id)).size, region.id).toBe(land.length);
      for (const s of land) expect(s.id, region.id).toMatch(new RegExp(`^p:${region.id}:w?\\d+$`));
    }
  });

  it('as many as there were before stand somewhere still (2026-12-29: 1347, moved or not)', () => {
    expect(lands.reduce((n, l) => n + l.posts.filter((s) => ofTheLand(s) && !isSpread(s)).length, 0)).toBe(1347);
  });
});
