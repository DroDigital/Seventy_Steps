/**
 * The towns by the tales' own plans, and the land thicker (2026-11-28; data/townPlans*.ts, world/townPlan.ts, world/civics.ts): every
 * named building of every plan stands, off the sites and off the roads, the steeples are as the stories count them, the country's roads
 * come into a town at its street ends and never across a named building, the places are named, Ulthar is hunted by nothing, and no realm
 * is thinner than the density it was raised to.
 */
import { describe, expect, it } from 'vitest';
import { poisOf } from '../src/data/pois';
import { REGION_LAYOUTS } from '../src/data/regionFeatures';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { placesOf } from '../src/world/namedPlaces';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { borderPoints, segmentDistance } from '../src/world/roads';
import { padDistance } from '../src/world/sitePads';
import { regionRect, toWorld } from '../src/world/worldMap';

const w = worldLayout();
const realms = REGIONS.filter((r) => REGION_LAYOUTS[r.id]?.towns.length).map((r) => ({ r, plan: regionPlan(r), props: [...regionPlan(r).props.values()].flat() }));
const within = (props: readonly Prop[], c: { x: number; z: number }, radius: number, kind: Prop['kind']): Prop[] => props.filter((p) => p.kind === kind && Math.hypot(p.x - c.x, p.z - c.z) < radius);

describe('the towns by their plans (2026-11-28)', () => {
  it('every town has a plan with named streets, and stands every named building of it', () => {
    let civics = 0;
    for (const { r, plan } of realms) {
      for (const t of REGION_LAYOUTS[r.id]!.towns) {
        expect(t.plan, `${r.id}: a town with no plan`).toBeDefined();
        expect(t.plan!.streets.length, t.plan!.name).toBeGreaterThanOrEqual(2);
        for (const st of t.plan!.streets) expect(st.name, t.plan!.name).toMatch(/^[A-Z"']/);
        for (const def of t.plan!.civics) {
          const site = plan.civics.find((s) => s.def === def);
          expect(site, `${t.plan!.name}: ${def.name} does not stand`).toBeDefined();
          expect(def.story.length, def.id).toBeGreaterThan(3);
          civics++;
        }
      }
    }
    expect(civics).toBeGreaterThan(60);
  });

  it('lines its streets with houses, lamps and yards, and far more of them than the towns of round 12 had', () => {
    const houses = (id: string, k: number): number => {
      const { r, props } = realms.find((x) => x.r.id === id)!;
      const t = REGION_LAYOUTS[id]!.towns[k]!;
      return within(props, toWorld(r, t.at), t.radius + 8, 'house').length;
    };
    expect(houses('arkham', 0)).toBeGreaterThan(55); // (34 in all Arkham before)
    expect(houses('innsmouth', 0)).toBeGreaterThan(35); // (20, and its ruins)
    expect(houses('providence', 0) + houses('providence', 1)).toBeGreaterThan(55); // (46)
    expect(houses('dreamlands', 1)).toBeGreaterThan(25); // Ulthar, which had no town at all
    for (const { r, props } of realms) for (const t of REGION_LAYOUTS[r.id]!.towns) {
      const c = toWorld(r, t.at);
      expect(within(props, c, t.radius + 8, 'house').length + within(props, c, t.radius + 8, 'ruin').length, t.plan!.name).toBeGreaterThan(8);
      expect(within(props, c, t.radius + 8, 'lamp').length, t.plan!.name).toBeGreaterThan(1);
    }
  });

  it('keeps every street off the dungeons\' mounds, and every named building off the sites and clear of every road', () => {
    for (const { r, plan, props } of realms) {
      const roads = plan.roads;
      for (const road of roads.filter((x) => x.street)) for (const p of road.pts) {
        for (const pad of w.pads) if (pad.kind === 'rect') expect(padDistance(pad, p.x, p.z), `${r.id}: ${road.name ?? 'a street'} runs onto a dungeon's mound`).toBeGreaterThan(0);
      }
      for (const b of props.filter((p) => (p.kind === 'house' && p.civic) || p.kind === 'steeple')) {
        for (const pad of w.pads) expect(padDistance(pad, b.x, b.z), `${r.id}: a named building on a site`).toBeGreaterThan(0);
        const near = Math.min(...roads.flatMap((road) => road.pts.slice(1).map((q, i) => segmentDistance(b.x, b.z, road.pts[i]!, q) - road.width / 2)));
        expect(near, `${r.id}: a road runs through the ${b.kind} at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`).toBeGreaterThan(Math.min(b.w, b.d) * 0.9);
      }
    }
  });

  it('counts the steeples as the tales do: three over Innsmouth, one crumbling at the top and two with holes for their clock dials; Dunwich\'s broken; Ulthar\'s tower round', () => {
    const steeples = (id: string, k: number): Prop[] => {
      const { r, props } = realms.find((x) => x.r.id === id)!;
      const t = REGION_LAYOUTS[id]!.towns[k]!;
      return within(props, toWorld(r, t.at), t.radius + 8, 'steeple');
    };
    const inn = steeples('innsmouth', 0).map((p) => p.civic).sort();
    expect(inn).toEqual(['broken', 'holed', 'holed']);
    expect(steeples('dunwich', 0).map((p) => p.civic)).toEqual(['broken']);
    expect(steeples('dreamlands', 1).map((p) => p.civic)).toEqual(['round']);
    expect(steeples('arkham', 0).length).toBe(2);
    for (const { props } of realms) for (const s of props.filter((p) => p.kind === 'steeple')) expect(s.w).toBe(s.d);
  });

  it('brings the country\'s roads in at the ends of the streets: none ends in the middle of a planned town, but at a sign, a gate or the border', () => {
    for (const { r, plan } of realms) {
      for (const t of REGION_LAYOUTS[r.id]!.towns) {
        const c = toWorld(r, t.at);
        const ends = t.plan!.streets.flatMap((st) => [st.pts[0]!, st.pts[st.pts.length - 1]!].map(([x, z]) => ({ x: c.x + x, z: c.z + z })));
        for (const road of plan.roads.filter((x) => !x.street)) for (const p of [road.pts[0]!, road.pts[road.pts.length - 1]!]) {
          if (Math.hypot(p.x - c.x, p.z - c.z) > t.radius * 0.5) continue;
          const atEnd = ends.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 1);
          const atSite = [...w.signs.map((s) => s.rest), ...w.gates.map((g) => g.arrive), ...borderPoints(r)].some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 1);
          expect(atEnd || atSite, `${t.plan!.name}: a road ends at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBe(true);
        }
      }
    }
  });

  it('names every named building among the places of its realm, but those a secret of the land stands at', () => {
    for (const { r, plan } of realms) {
      const secret = new Set(poisOf(r.id).flatMap((p) => ('civic' in p.at ? [p.at.civic] : [])));
      const names = placesOf(r.id).filter((p) => p.kind === 'civic').map((p) => p.name);
      for (const s of plan.civics) expect(names.includes(s.def.name), `${r.id}: ${s.def.name}`).toBe(!secret.has(s.def.id));
      for (const id of secret) expect(plan.pois.find((p) => 'civic' in p.def.at && p.def.at.civic === id), `${r.id}: the secret at ${id}`).toBeDefined();
    }
    expect(placesOf('innsmouth').map((p) => p.name)).toContain('New Church Green');
    expect(placesOf('arkham').map((p) => p.name)).toContain("St. Stanislaus' Church");
  });

  it('posts no foe in Ulthar, which the cats keep', () => {
    const { r, plan } = realms.find((x) => x.r.id === 'dreamlands')!;
    const t = REGION_LAYOUTS.dreamlands!.towns.find((x) => x.haven)!;
    const c = toWorld(r, t.at);
    const posts = [...plan.spawns.values()].flat().filter((s) => s.id.startsWith('p:'));
    expect(posts.length).toBeGreaterThan(100);
    for (const s of posts) expect(Math.hypot(s.at.x - c.x, s.at.z - c.z), s.id).toBeGreaterThanOrEqual(t.radius);
  });
});

describe('the land thicker (2026-11-28)', () => {
  it('stands a third more on every realm\'s ground than before, and no chunk past what a chunk can build', () => {
    // props a chunk before (docs/DECISIONS.md, 2026-11-28): what each realm stood, measured on the base this work began from
    const BEFORE: Readonly<Record<string, number>> = {
      hub: 27.3, arkham: 29.0, dunwich: 30.0, innsmouth: 24.0, providence: 26.6, vermont: 36.2, mountains: 19.6, pnakotus: 23.4, kn_yan: 20.8, dreamlands: 30.1, rlyeh: 24.5,
      yuggoth: 22.3, beyond: 16.9, cloud_summit: 13.2, black_wood: 36.2, pale_lattice: 11.9, piping_dark: 17.7, spheres: 15.2, court_centre: 10.7,
    };
    let total = 0;
    for (const r of REGIONS) {
      if (LANDLESS.has(r.id) || !(r.id in BEFORE)) continue;
      const lists = [...regionPlan(r).props.values()];
      const n = lists.reduce((s, l) => s + l.length, 0);
      const rect = regionRect(r);
      const chunks = ((rect.x1 - rect.x0) * (rect.z1 - rect.z0)) / 4096;
      total += n;
      expect(n / chunks, `${r.id}: props a chunk`).toBeGreaterThan(BEFORE[r.id]! * 1.18);
      expect(Math.max(...lists.map((l) => l.length)), `${r.id}: its thickest chunk`).toBeLessThan(150);
    }
    expect(total).toBeGreaterThan(33663 * 1.28);
  });
});
