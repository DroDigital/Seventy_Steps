/**
 * The monuments (asked: "each region should include a minimum of several themed and accessible buildings, monuments, structures,
 * containing enemies and/or loot, visually striking and impressive"; data/monuments*.ts, world/monumentPlan.ts, world/monuments/*.ts):
 * every realm with land has three or more, no two of one blueprint; each stands on dry, levelled ground of its own, clear of every
 * site, road, town, feature and secret laid before it; each is raised tall, its guard posted within it and its chest at its heart;
 * and a body walks from its chest and from every guard's post out into the land.
 */
import { describe, expect, it } from 'vitest';
import { MONUMENT_FORMS, MONUMENTS } from '../src/data/monuments';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { walkOut } from '../src/world/escape';
import { MONUMENT, monumentPlaces, monumentsOf } from '../src/world/monumentPlan';
import { findSite, roadNear, SOFT } from '../src/world/monumentSite';
import { BLUEPRINTS } from '../src/world/monuments/index';
import { worldLayout } from '../src/world/placements';
import { regionPlan } from '../src/world/regionPlan';
import { segmentDistance } from '../src/world/roads';
import { padDistance } from '../src/world/sitePads';
import { surface } from '../src/world/terrain';
import { regionRect } from '../src/world/worldMap';
import { worldBlocked } from './enclosedHelpers';

const landed = REGIONS.filter((r) => !LANDLESS.has(r.id) && Object.keys(r.spawns.table).length > 0);
const places = monumentPlaces();
const planOf = (id: string) => regionPlan(REGIONS.find((r) => r.id === id)!);

describe('the monuments: what is written', () => {
  it('every realm with land has several, each of a blueprint of its own there, and each holds foes or loot', () => {
    for (const r of landed) {
      const mine = MONUMENTS.filter((m) => m.region === r.id);
      expect(mine.length, r.id).toBeGreaterThanOrEqual(3);
      expect(new Set(mine.map((m) => m.monument.form)).size, `${r.id}: no blueprint twice`).toBe(mine.length);
      for (const m of mine) expect((m.foes?.n ?? 0) > 0 || (m.hoard ?? 0) > 0, m.id).toBe(true);
    }
    expect(MONUMENTS.filter((m) => m.foes).length, 'most are guarded').toBeGreaterThan(MONUMENTS.length * 0.8);
  });

  it('every blueprint is built by some monument, and none is used by more than two', () => {
    for (const f of MONUMENT_FORMS) {
      expect(BLUEPRINTS[f], f).toBeTypeOf('function');
      const n = MONUMENTS.filter((m) => m.monument.form === f).length;
      expect(n, f).toBeGreaterThanOrEqual(1);
      expect(n, f).toBeLessThanOrEqual(2);
    }
  });
});

/** The lamp somebody who waits there has set down by them (world/placePeople.ts): theirs, and not a thing of the land's. */
const theirLamp = (people: readonly { x: number; z: number }[], p: { kind: string; x: number; z: number; set?: { lit?: unknown } | undefined }): boolean =>
  p.kind === 'set' && !!p.set?.lit && people.some((who) => Math.hypot(who.x - p.x, who.z - p.z) < 2);

describe('the monuments: where they stand', () => {
  it('each resolves on dry, levelled ground within its own realm', () => {
    expect(places.length).toBe(MONUMENTS.length);
    for (const m of places) {
      const rc = regionRect(REGIONS.find((r) => r.id === m.region)!);
      const edge = Math.min(m.x - rc.x0, rc.x1 - m.x, m.z - rc.z0, rc.z1 - m.z);
      expect(edge, `${m.def.id}: its ground and the slope about it within its realm`).toBeGreaterThanOrEqual(m.radius + MONUMENT.blend);
      expect(m.y, `${m.def.id} stands dry`).toBeGreaterThan(WORLD.seaLevel + 1);
      for (let k = 0; k < 12; k++) {
        const [x, z] = [m.x + Math.sin(k * 0.5236) * m.radius * 0.95, m.z + Math.cos(k * 0.5236) * m.radius * 0.95];
        if (m.pads.slice(2).every((p) => padDistance(p, x, z) > p.blend)) expect(Math.abs(surface(x, z) - m.y), `${m.def.id}: its ground is level at its rim`).toBeLessThan(0.05);
      }
    }
  });

  it('clear of every site, court, road, town, feature and secret laid before it, and of the other monuments', () => {
    const w = worldLayout();
    for (const m of places) {
      const plan = planOf(m.region);
      for (const p of w.pads) expect(padDistance(p, m.x, m.z) - m.radius, `${m.def.id} and a site's ground`).toBeGreaterThan(p.kind === 'circle' && p.radius < 3.5 ? 3 : p.blend);
      for (const q of [...w.signs.map((x) => x.rest), ...w.gates.map((x) => x.arrive)]) expect(Math.hypot(q.x - m.x, q.z - m.z), `${m.def.id}: its guard clear of a sign's or a gate's peace`).toBeGreaterThan(m.radius + WORLD.signClear + 2);
      for (const a of w.arenas) if (a.region === m.region) expect(Math.hypot(a.x - m.x, a.z - m.z), `${m.def.id} and the arena of ${a.bosses[0]}`).toBeGreaterThan(a.radius + m.radius + 5);
      for (const f of plan.features) expect(Math.hypot(f.x - m.x, f.z - m.z), `${m.def.id} and a ${f.kind}`).toBeGreaterThan(f.r + m.radius);
      for (const p of [...plan.props.values()].flat()) if (!SOFT.has(p.kind) && !m.props.includes(p) && !theirLamp(plan.people, p)) expect(Math.hypot(p.x - m.x, p.z - m.z), `${m.def.id} and a ${p.kind} that is built`).toBeGreaterThan(m.radius + 1);
      for (const s of plan.pois) if (!s.def.monument) expect(Math.hypot(s.x - m.x, s.z - m.z), `${m.def.id} and ${s.def.id}`).toBeGreaterThan(m.radius);
      for (const road of plan.roads) for (let i = 1; i < road.pts.length; i++) expect(segmentDistance(m.x, m.z, road.pts[i - 1]!, road.pts[i]!) - road.width / 2, `${m.def.id} and a road`).toBeGreaterThan(m.radius);
      for (const o of monumentsOf(m.region)) if (o !== m) expect(Math.hypot(o.x - m.x, o.z - m.z), `${m.def.id} and ${o.def.id}`).toBeGreaterThan(m.radius + o.radius + 25);
    }
  });

  it('nothing of the land stands on its ground, and no foe posted before it was raised is left within it', () => {
    for (const m of places) {
      const plan = planOf(m.region);
      const mine = new Set(m.props);
      for (const p of [...plan.props.values()].flat()) if (!mine.has(p) && !theirLamp(plan.people, p)) expect(Math.hypot(p.x - m.x, p.z - m.z), `${m.def.id}: a ${p.kind} of the land`).toBeGreaterThan(m.radius);
      for (const s of [...plan.spawns.values()].flat()) if (!s.id.startsWith(`poi:${m.def.id}:`)) expect(Math.hypot(s.at.x - m.x, s.at.z - m.z), `${m.def.id}: ${s.id}`).toBeGreaterThan(m.radius);
    }
  });
});

describe('the monuments: raised, guarded and walked into', () => {
  it('each is a great work: many pieces, the tallest well over the trees, all within its own ground', () => {
    for (const m of places) {
      expect(m.props.length, m.def.id).toBeGreaterThanOrEqual(10);
      expect(Math.max(...m.props.map((p) => p.y - m.y + p.h)), `${m.def.id}'s height`).toBeGreaterThanOrEqual(7);
      for (const p of m.props) {
        if (Math.abs(surface(p.x, p.z) - m.y) < 0.03 && Math.hypot(p.x - m.x, p.z - m.z) < m.radius + 3) continue; // (the bricks Father Iwanicki has still to lay stand a step past the rim, where the ground is level yet)
        expect(Math.hypot(p.x - m.x, p.z - m.z), `${m.def.id}: a piece beyond its ground`).toBeLessThan(m.radius + 1);
      }
      const all = new Set([...planOf(m.region).props.values()].flat());
      expect(m.props.filter((p) => p.kind === 'set').every((p) => all.has(p)), `${m.def.id}: every piece built for it stands in its realm`).toBe(true); // (a log or a headstone of its dressing may be tidied away with the land's own)
    }
    expect(places.filter((m) => Math.max(...m.props.map((p) => p.y - m.y + p.h)) >= 20).length, 'the towering ones').toBeGreaterThanOrEqual(20);
  });

  it('its guard stands where its blueprint posts it, its chest lies where it says, and a body walks out from each', () => {
    const blocked = worldBlocked();
    const bad: string[] = [];
    for (const m of places) {
      const plan = planOf(m.region);
      const site = plan.pois.find((s) => s.def.id === m.def.id);
      expect(site, m.def.id).toBeDefined();
      const guard = [...plan.spawns.values()].flat().filter((s) => s.id.startsWith(`poi:${m.def.id}:`));
      expect(guard.length, `${m.def.id}'s guard`).toBe(m.def.foes?.n ?? 0);
      for (const g of guard) expect(Math.hypot(g.at.x - m.x, g.at.z - m.z), `${g.id} within its ground`).toBeLessThan(m.radius + 2);
      expect(guard.filter((g) => m.posts.some((p) => Math.hypot(p.x - g.at.x, p.z - g.at.z) < 0.6)).length, `${m.def.id}: its guard at its posts`).toBe(guard.length);
      expect(m.chest, `${m.def.id} has a chest's place`).not.toBeNull();
      expect(site!.chest, `${m.def.id}'s chest`).not.toBeNull();
      expect(Math.hypot(site!.chest!.x - m.chest!.x, site!.chest!.z - m.chest!.z), `${m.def.id}'s chest lies where its blueprint says`).toBeLessThan(0.1);
      for (const [label, p] of [['chest', site!.chest!], ...guard.map((g) => [g.id, g.at] as const)] as const) {
        if (blocked(p.x, p.z)) bad.push(`${m.def.id}: ${label} stands in something`);
        else if (!walkOut(blocked, p.x, p.z, m.radius + 12).out) bad.push(`${m.def.id}: ${label} is walled in`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('the monuments: part of the land they stand in', () => {
  it('each faces the nearest road, and a path runs from that road to its front', () => {
    for (const m of places) {
      const plan = planOf(m.region);
      const road = roadNear(plan.roads, m.x, m.z);
      if (!road || road.d - m.radius > MONUMENT.path.most) continue; // (a realm with no road near: it faces as its row says)
      expect(m.path, `${m.def.id}'s path`).not.toBeNull();
      const toRoad = Math.hypot(road.x - m.x, road.z - m.z);
      expect((m.front.x * (road.x - m.x) + m.front.z * (road.z - m.z)) / toRoad, `${m.def.id} faces the road`).toBeGreaterThan(0.99);
      expect(Math.hypot(m.path!.b.x - road.x, m.path!.b.z - road.z), `${m.def.id}'s path ends on the road`).toBeLessThan(0.5);
      const laidIn = [...plan.segs.values()].some((list) => list.includes(m.path!));
      expect(laidIn, `${m.def.id}'s path is drawn with the roads`).toBe(true);
    }
    expect(places.filter((m) => m.path).length, 'most have a path').toBeGreaterThan(places.length * 0.8);
  });

  it("the realm's own growth and stones stand again about its rim, off its floor and its way in", () => {
    let dressed = 0;
    for (const m of places) {
      const rim = m.props.filter((p) => p.kind !== 'set' && SOFT.has(p.kind) && Math.hypot(p.x - m.x, p.z - m.z) > m.paved + 1.5);
      if (rim.length >= 4) dressed++;
      for (const p of rim) {
        const d = Math.hypot(p.x - m.x, p.z - m.z);
        expect((m.front.x * (p.x - m.x) + m.front.z * (p.z - m.z)) / d, `${m.def.id}: a ${p.kind} in its way in`).toBeLessThan(Math.cos((MONUMENT.rim.way * Math.PI) / 180) + 0.001);
      }
      expect(m.paved, `${m.def.id}'s floor within its ground`).toBeLessThanOrEqual(m.radius);
      expect(m.pads[0]!.grows, `${m.def.id}: the land grows back over its outer ground`).toBe(true);
    }
    expect(dressed, 'monuments with the land at their rim').toBeGreaterThan(places.length * 0.8);
  });

  it('finds other ground when the place its row names is taken: put on a road, in a town or on a court, it stands clear of them', () => {
    const w = worldLayout();
    for (const id of ['arkham', 'providence', 'dreamlands', 'rlyeh']) {
      const region = REGIONS.find((r) => r.id === id)!;
      const plan = planOf(id);
      const own = new Set(monumentsOf(id).flatMap((m) => m.props));
      const world = { roads: plan.roads, features: plan.features, ways: plan.ways, props: [...plan.props.values()].flat().filter((p) => !own.has(p)) };
      const road = plan.roads[0]!.pts[Math.floor(plan.roads[0]!.pts.length / 2)]!;
      const arena = w.arenas.find((a) => a.region === id);
      const house = world.props.find((p) => p.kind === 'house');
      for (const hint of [road, ...(arena ? [arena] : []), ...(house ? [house] : [])]) {
        const at = findSite(region, world, hint, 12, MONUMENT.blend, monumentsOf(id)); // (a small one: the realm's own have the broad ground)
        expect(at, `${id}: ground near (${hint.x.toFixed(0)}, ${hint.z.toFixed(0)})`).not.toBeNull();
        expect(roadNear(plan.roads, at!.x, at!.z)!.d, `${id}: off the road`).toBeGreaterThan(12);
        for (const a of w.arenas) if (a.region === id) expect(Math.hypot(a.x - at!.x, a.z - at!.z), `${id}: off the court of ${a.bosses[0]}`).toBeGreaterThan(a.radius + 12);
        for (const p of world.props) if (!SOFT.has(p.kind)) expect(Math.hypot(p.x - at!.x, p.z - at!.z), `${id}: off a ${p.kind}`).toBeGreaterThan(12);
        for (const f of plan.features) expect(Math.hypot(f.x - at!.x, f.z - at!.z), `${id}: off a ${f.kind}`).toBeGreaterThan(f.r + 12);
        for (const m of monumentsOf(id)) expect(Math.hypot(m.x - at!.x, m.z - at!.z), `${id}: off ${m.def.id}`).toBeGreaterThan(m.radius + 12);
      }
    }
  });
});
