import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { FX } from '../src/data/tuning';
import { setOf } from '../src/data/samples';
import { ELMO, GREAT_MEDUSA, GROWTH_WAYS, GROWTHS, MEDUSA_RING, MEDUSAE, PEACE, SEA_GLOW, SWARMS, WOOD_SHINE } from '../src/data/wonders';
import { bareEnds } from '../src/render/foliageCells';
import { loadFlora } from '../src/render/floraData';
import { rgbToHsv, type Rgb } from '../src/render/palette';
import { anomalyNear } from '../src/render/shaders/lightKeep';
import { blown } from '../src/render/windField';
import { worldUniforms } from '../src/render/worldMaterial';
import { SEA } from '../src/render/sea';
import { spotsOf } from '../src/render/wonders/beds';
import { createElmo, hueAt, surgeAt } from '../src/render/wonders/elmo';
import { FLECK, type Flecks } from '../src/render/wonders/flecks';
import type { GlowLights } from '../src/render/wonders/glowLights';
import { darkOver, newPass, shineOf } from '../src/render/wonders/growthWays';
import { CREATURE_SETS } from '../src/data/creatureSets';
import { createWonders, fought, skyOf } from '../src/render/wonders/index';
import { companyAt, drift, type Company, type Medusa, nearer, type Seen, squaresAbout } from '../src/render/wonders/medusaLife';
import { createMedusaRing, noteOf } from '../src/render/wonders/medusaRing';
import { createSpores } from '../src/render/wonders/spores';
import { createSwarms, flashAt, swarmAt } from '../src/render/wonders/swarms';
import { BARE, formOfTree, stretchesOf, twigsOf } from '../src/render/wonders/twigs';
import type { WonderFrame } from '../src/render/wonders/wonder';
import { mayShine, shiningIn, shyer, type Shining } from '../src/render/wonders/woodShine';
import { byRoad, layNurseLogs, outlookOf, openTo } from '../src/world/deadwood';
import { createWorldGame } from '../src/systems/game';
import { getRegion } from '../src/data/regions';
import { chunkContent, type Prop } from '../src/world/chunks';
import { contactsOf, edgeDistance } from '../src/world/groundContact';
import { worldLayout } from '../src/world/placements';
import { roadShare, regionPlan } from '../src/world/regionPlan';
import { segmentDistance } from '../src/world/roads';
import { surface } from '../src/world/terrain';
import { chunkOf, regionAt, regionRect } from '../src/world/worldMap';

// 2026-12-31: the realms' living wonders (docs/SKIES.md, Part II). What can be said of them without a picture: that they keep to their bounds, that none shines in a hue that means an anomaly,
// that none stands in a wall, and that all of them give way to a fight.

const well = worldLayout().arenas.find((a) => a.bosses.includes(ELMO.boss))!;
const times = Array.from({ length: 400 }, (_, k) => k * 0.37);

/** A stand-in for the sparks: what has been put. */
function sparks(): Flecks & { all: { form: number; x: number; y: number; z: number; strong: number }[] } {
  const all: { form: number; x: number; y: number; z: number; strong: number }[] = [];
  return { all, mesh: new THREE.Mesh(), begin: () => void (all.length = 0), put: (form, x, y, z, _half, _rgb, strong) => void (strong > 0.01 && all.push({ form, x, y, z, strong })), end: () => undefined };
}
const noLights: GlowLights = { mesh: new THREE.Mesh(), begin: () => undefined, put: () => true, end: () => undefined };
const frameAt = (x: number, z: number, time: number, o: Partial<WonderFrame> & { peace?: number } = {}): WonderFrame => ({
  eye: { x, y: surface(x, z) + 1.7, z }, dt: 0.1, time, ahead: 0, dark: 1, rain: 0, storm: 0, gale: 0, mind: 0, region: null, seen: { me: { x, y: surface(x, z), z }, still: 0, peace: o.peace ?? 1 }, ...o,
});

beforeAll(async () => void (await loadFlora()));

describe('their light', () => {
  it('is never an anomaly\'s hue where it is strong enough to be taken for one', () => {
    const tones: Readonly<Record<string, Rgb>> = {
      ...Object.fromEntries(MEDUSAE.tints.flatMap(([bell, heart], k) => [[`bell ${k}`, bell], [`heart ${k}`, heart]])), ...Object.fromEntries(Object.entries(GROWTHS).map(([k, g]) => [k, g.tone])),
      ...Object.fromEntries(Object.entries(WOOD_SHINE).map(([k, g]) => [k, g.tone])), ...Object.fromEntries(ELMO.tints.map((t, k) => [`elmo ${k}`, t])), fireflies: SWARMS.tint, sea: SEA_GLOW.tint,
    };
    const wrong = Object.entries(tones).filter(([, c]) => rgbToHsv(c)[1] > FX.minSaturation && anomalyNear(c) > 0.02);
    expect(wrong).toEqual([]);
  });

  it('of St Elmo\'s fire wanders, and stays pale', () => {
    const seen = new Set<string>();
    for (const t of times) for (const seed of [0, 0.3, 0.9]) {
      const c = hueAt(t * 4, seed);
      expect(rgbToHsv(c)[1]).toBeLessThan(0.45);
      expect(Math.max(...c)).toBeGreaterThan(0.8);
      seen.add(c.map((v) => v.toFixed(1)).join());
    }
    expect(seen.size).toBeGreaterThan(6);
  });
});

describe('St Elmo\'s fire on the heath', () => {
  it('comes in surges, strongest by the well, and none far from it', () => {
    for (const t of times) for (const from of [0, 60, 150, 220, 299, 301, 500]) for (const storm of [0, 1]) {
      const b = surgeAt(from, t, 0.4, storm);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(1);
      if (from > ELMO.out) expect(b).toBe(0);
      expect(surgeAt(from, t, 0.4, 1)).toBeGreaterThanOrEqual(surgeAt(from, t, 0.4, 0));
    }
    const peak = (from: number): number => times.reduce((best, t) => (surgeAt(from, t, 0) > surgeAt(from, best, 0) ? t : best), 0) % ELMO.every;
    expect(Math.max(...times.map((t) => surgeAt(60, t, 0)))).toBeGreaterThan(0.9);
    expect(peak(40)).toBeGreaterThan(peak(0)); // (it goes outward)
  });

  it('burns at the ends of the bare boughs of the very trees that stand there, and goes with them in the wind', () => {
    const near = [...Array(3)].flatMap((_, i) => [...Array(3)].flatMap((__, j) => chunkContent(chunkOf(well.x) + i - 1, chunkOf(well.z) + j - 1).props)).filter((p) => p.kind === 'tree');
    const bare = near.filter((p) => BARE.has(formOfTree(p, 'arkham')));
    expect(near.filter((p) => Math.hypot(p.x - well.x, p.z - well.z) < ELMO.dead.all && !BARE.has(formOfTree(p, 'arkham')))).toEqual([]); // (the heath is dead about the well)
    expect(bare.length).toBeGreaterThan(8);
    for (const p of bare.slice(0, 8)) {
      const tips = twigsOf(p, 'arkham', ELMO.tips, ELMO.apart);
      expect(tips.length).toBeGreaterThan(8);
      for (const t of tips) {
        expect(t.y - p.y).toBeGreaterThan(0.3 * p.h - 0.2);
        expect(t.y - p.y).toBeLessThan(p.h * 1.25);
        expect(Math.hypot(t.x - p.x, t.z - p.z)).toBeLessThan(p.h * 0.8 + 1.5);
        const at = { x: 0, y: 0, z: 0 };
        blown(3, t.x, t.y, t.z, t, 0, at);
        expect(Math.hypot(at.x - t.x, at.y - t.y, at.z - t.z)).toBeLessThan(1e-6); // (no wind: where it stands)
        blown(3, t.x, t.y, t.z, t, 1, at);
        expect(Math.hypot(at.x - t.x, at.y - t.y, at.z - t.z)).toBeLessThan(1.6);
      }
    }
    const green = near.find((p) => !BARE.has(formOfTree(p, 'arkham')));
    if (green) expect(twigsOf(green, 'arkham', 40, 0.2)).toEqual([]);
  });

  it('knows where the painted twigs end', () => {
    expect(bareEnds().length).toBeGreaterThan(4);
    for (const [u, v] of bareEnds()) expect(u > 0 && u < 1 && v > 0 && v < 1).toBe(true);
  });

  it('sinks to an ember in a fight, and rises in a storm', () => {
    const lit = (o: Parameters<typeof frameAt>[3]): number => {
      const flecks = sparks();
      const elmo = createElmo(flecks, noLights);
      let most = 0;
      for (let k = 0; k < 160; k++) {
        flecks.begin();
        elmo.update(frameAt(well.x + 58, well.z - 8, k * 0.1, o), true);
        most = Math.max(most, flecks.all.reduce((s, q) => s + q.strong, 0));
      }
      expect(flecks.all.every((q) => q.form === FLECK.brush)).toBe(true);
      return most;
    };
    worldUniforms.uWind.value = 1;
    const calm = lit({});
    expect(calm).toBeGreaterThan(5);
    expect(lit({ peace: 0 })).toBeLessThan(calm * 0.45);
    expect(lit({ storm: 1, rain: 1, gale: 1 })).toBeGreaterThan(calm);
  });
});

describe('the fireflies', () => {
  const swarms = [...Array(22)].flatMap((_, i) => [...Array(14)].map((__, j) => swarmAt(-14 + i, 12 + j))).filter((s) => s !== null);

  it('hang over open ground, in no wall, over no road, and always the same', () => {
    expect(swarms.length).toBeGreaterThan(10);
    for (const s of swarms) {
      expect(regionAt(s.x, s.z)?.id).toBe(SWARMS.region);
      for (const f of s.flies) {
        const c = chunkContent(chunkOf(f.x), chunkOf(f.z));
        expect(roadShare(c.roads, f.x, f.z)).toBeLessThanOrEqual(0.5);
        for (const k of contactsOf(c.props)) expect(edgeDistance(k, f.x, f.z)).toBeGreaterThan(0.1);
        expect(f.y).toBeCloseTo(surface(f.x, f.z), 3);
      }
    }
    const s = swarms[0]!;
    expect(swarmAt(Math.floor(s.x / SWARMS.square), Math.floor(s.z / SWARMS.square))).toEqual(s);
  });

  it('flash together, in a wave, with a dark between', () => {
    const round = SWARMS.beat * (SWARMS.flashes + SWARMS.rests);
    const share = (t: number): number => swarms[0]!.flies.filter((f) => flashAt(t, f.x, f.z, f.seed).bright > 0.3).length / swarms[0]!.flies.length;
    const all = Array.from({ length: 600 }, (_, k) => share((k / 600) * round));
    expect(Math.max(...all)).toBeGreaterThan(0.25);
    expect(all.filter((v) => v === 0).length / all.length).toBeGreaterThan(0.2);
    for (const t of times) for (const seed of [0, 0.5, 0.99]) {
      const { bright, through } = flashAt(t, 40, -900, seed);
      expect(bright >= 0 && bright <= 1 && through >= 0 && through <= 1).toBe(true);
    }
    const [dx, dz] = [Math.sin(0.7) * 24, Math.cos(0.7) * 24]; // (so many metres down its way it comes so much later)
    expect(flashAt(7 + 24 / SWARMS.runs, 100 + dx, 200 + dz, 0.4).bright).toBeCloseTo(flashAt(7, 100, 200, 0.4).bright, 5);
  });

  it('are dark in rain and wind, and almost in a fight; and whoever walks puts out those about them', () => {
    const s = swarms[0]!;
    const put = (o: Parameters<typeof frameAt>[3]): { strong: number; near: number } => {
      const flecks = sparks();
      const view = createSwarms(flecks, noLights);
      let [strong, near] = [0, 0];
      for (let k = 0; k < 200; k++) {
        flecks.begin();
        view.update(frameAt(s.x, s.z, 60 + k * 0.1, o), true);
        for (const q of flecks.all) [strong, near] = [strong + q.strong, near + (Math.hypot(q.x - s.x, q.z - s.z) < 1 ? 1 : 0)];
      }
      return { strong, near };
    };
    const calm = put({});
    expect(calm.strong).toBeGreaterThan(50);
    expect(put({ rain: 1 }).strong).toBe(0);
    expect(put({ gale: 1 }).strong).toBe(0);
    expect(put({ peace: 0 }).strong).toBeLessThan(calm.strong * 0.3);
    const stands = { me: { x: s.x, y: s.y, z: s.z }, still: 30, peace: 1 };
    expect(put({ seen: stands }).near).toBeGreaterThan(calm.near);
  });
});

describe('what shines in a wood', () => {
  it('keeps between its dimmest and its brightest, whatever its way', () => {
    for (const way of ['waves', 'passing', 'turns'] as const) {
      const all = times.flatMap((t) => [0, 0.3, 0.77].map((seed) => shineOf(way, 120 + seed * 90, -40, seed, t, seed * 20)));
      expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...all)).toBeLessThanOrEqual(1);
      expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(0.5);
    }
  });

  it('in Yuggoth is handed on: each cap has its turn, and not all at once', () => {
    const caps = Array.from({ length: 12 }, (_, k) => ({ x: k * 3, z: k * 2, seed: (k * 0.618) % 1 }));
    const round = GROWTH_WAYS.turn * GROWTH_WAYS.answers;
    for (const c of caps) expect(Math.max(...Array.from({ length: 200 }, (_, k) => shineOf('turns', c.x, c.z, c.seed, (k / 200) * round, 99)))).toBeGreaterThan(0.9);
    for (const t of times) expect(caps.filter((c) => shineOf('turns', c.x, c.z, c.seed, t, 99) > 0.8).length).toBeLessThan(caps.length);
  });

  it('goes dark, tree after tree, as something passes over it, and comes back slowly', () => {
    const rng = createRng(5);
    for (let n = 0; n < 20; n++) {
      const p = newPass(300, -200, 1000, rng);
      const on = (k: number): { x: number; z: number } => ({ x: p.x + p.sin * k, z: p.z + p.cos * k });
      const at = (k: number, t: number): number => darkOver(p, on(k).x, on(k).z, t);
      expect(at(0, p.over)).toBeCloseTo(1, 5);
      expect(at(0, 1000)).toBeLessThan(0.01); // (it begins far off)
      expect(at(30, p.over)).toBeLessThan(0.01);
      expect(at(30, p.over + 30 / GROWTH_WAYS.dark.speed)).toBeCloseTo(1, 5); // (the next tree, a little after)
      expect(at(0, p.over + 1)).toBeGreaterThan(0.6); // (it is gone in a moment, and comes back in seconds)
      expect(at(0, p.over + 15)).toBeLessThan(0.05);
      expect(darkOver(p, p.x + p.cos * GROWTH_WAYS.dark.wide, p.z - p.sin * GROWTH_WAYS.dark.wide, p.over)).toBeCloseTo(0, 5);
      expect(p.next).toBeGreaterThan(p.over + 10);
      expect(Math.hypot(p.x - 300, p.z + 200)).toBeLessThan(GROWTH_WAYS.dark.aside);
      for (const t of times) expect(at(t, 1000 + t) >= 0 && at(t, 1000 + t) <= 1).toBe(true);
    }
  });

  it('sits on the wood that is really there, on the side it is seen from', () => {
    for (const [kind, x, z] of [['foxfire', 81, 987], ['foxfire', 177, 812], ['oaks', -72, 3664], ['oaks', -184, 3728]] as const) {
      const def = WOOD_SHINE[kind];
      const some: Shining[] = [];
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const s of shiningIn(chunkOf(x) + i, chunkOf(z) + j, def)) if (s) some.push(s);
      expect(some.length, kind).toBeGreaterThan(0);
      for (const s of some) {
        const p = chunkContent(chunkOf(s.x), chunkOf(s.z)).props.find((q) => q.x === s.x && q.z === s.z && q.kind !== 'bush')!;
        expect(['tree', 'pine', 'stump', 'log']).toContain(p.kind);
        expect(mayShine(p, def)).toBe(true);
        for (const t of s.troops) {
          const r = Math.abs(t.trunk.r);
          expect(r).toBeGreaterThan(0.09);
          expect(r).toBeLessThan(Math.max(p.w, p.d) * 2.2 + 0.1);
          expect(t.size).toBeLessThan(1.1);
          expect(Math.hypot(t.x - p.x, t.z - p.z)).toBeLessThan(p.h + p.w);
          const over = t.y + 0.26 * t.size - surface(t.light.x, t.light.z); // (the lowest of its shelves: out of the ground before it, and within reach of the eye)
          expect(over, p.kind).toBeGreaterThan(-0.1);
          expect(over, p.kind).toBeLessThan(7);
          expect(Math.hypot(t.light.x - t.x, t.light.z - t.z)).toBeLessThan(r + 0.6); // (its light is right before it)
        }
      }
    }
  });

  it('is only where somebody can see it: with nothing between it and the path, or a gap before it', () => {
    const pine = (x: number, z: number): Prop => ({ kind: 'pine', x, y: 0, z, w: 0.3, d: 0, h: 9, yaw: 0, seed: 1 });
    const road = [{ a: { x: -30, z: 10 }, b: { x: 30, z: 10 }, width: 4 }];
    expect(outlookOf(0, 0, road, [])).toMatchObject({ path: true });
    expect(Math.abs(outlookOf(0, 0, road, [])!.yaw)).toBeLessThan(0.15);
    const thicket = Array.from({ length: 24 }, (_, k) => pine(Math.sin(k * 0.2618) * 4, Math.cos(k * 0.2618) * 4));
    expect(outlookOf(0, 0, road, thicket)).toBeNull();
    expect(openTo(0, 0, 0, 1, 20, [pine(0, 8)])).toBeCloseTo(6.5, 1);
    const gap = thicket.filter((p) => p.x < 1.8); // (a way out to +x)
    const out = outlookOf(0, 0, [], gap);
    expect(out?.path).toBe(false);
    expect(Math.sin(out!.yaw)).toBeGreaterThan(0.8);
  });

  it('is shy: it goes dim before who comes up to it, and comes back to who stands still', () => {
    const shy = WOOD_SHINE.foxfire.shy!;
    const after = (off: number, still: number, from: number, seconds: number): number => {
      let lit = from;
      for (let t = 0; t < seconds; t += 1 / 60) lit = shyer(lit, off, still, 1 / 60, shy);
      return lit;
    };
    expect(after(8, 0, 1, 5)).toBe(1); // (from eight metres it is plainly seen, walking or not)
    expect(after(3, 0, 1, 2)).toBeCloseTo(shy.to, 2);
    expect(after(3, 5, shy.to, 4)).toBe(1);
    expect(after(3, 0, 1, 0.1)).toBeGreaterThan(0.8); // (and not at a blow)
  });

  it('has great trunks to grow on by Vermont\'s roads, near its signs, in nobody\'s way', () => {
    const plan = regionPlan(getRegion('vermont')!);
    const logs = [...plan.props.values()].flat().filter(byRoad);
    expect(logs.length).toBeGreaterThan(5);
    for (const p of logs) {
      const off = Math.min(...plan.roads.flatMap((r) => r.pts.slice(1).map((b, i) => segmentDistance(p.x, p.z, r.pts[i]!, b) - r.width / 2)));
      expect(off).toBeGreaterThan(1.5);
      expect(off).toBeLessThan(9);
      expect([...plan.spawns.values()].flat().every((s) => Math.hypot(s.at.x - p.x, s.at.z - p.z) > 3)).toBe(true);
      for (const q of [...plan.props.values()].flat()) if (q !== p) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(Math.max(q.w, q.d) + 0.6);
      expect([...shiningIn(chunkOf(p.x), chunkOf(p.z), WOOD_SHINE.foxfire)].some((s) => s && s.x === p.x && s.z === p.z && s.troops.length > 2)).toBe(true);
    }
    expect(worldLayout().signs.filter((s) => s.region === 'vermont' && logs.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 60)).length).toBeGreaterThan(1); // (from the sign's fire it is a minute's walk)
    expect(layNurseLogs('arkham', [], plan.roads, () => true)).toEqual([]);
  });

  it('a tree\'s trunk is found where its collider is', () => {
    const p = chunkContent(chunkOf(-72), chunkOf(3664)).props.find((q) => q.kind === 'tree')!;
    const trunk = stretchesOf(p, 'dreamlands', 0.05, 1).filter((s) => s.from.y > p.y && s.from.y < p.y + 1);
    expect(trunk.length).toBeGreaterThan(0);
    expect(Math.min(...trunk.map((s) => Math.hypot(s.from.x - p.x, s.from.z - p.z)))).toBeLessThan(p.w + 0.2);
  });

  it('grows on open ground: in no wall, on no road, in its own realm', () => {
    let n = 0;
    for (const [kind, x, z] of [['dream', -72, 3664], ['dream', 222, 3883], ['gardens', 2163, 2324], ['gardens', 2544, 2488]] as const) {
      const [cx, cz] = [chunkOf(x), chunkOf(z)];
      const c = chunkContent(cx, cz);
      const solid = contactsOf(c.props);
      for (const s of spotsOf(GROWTHS[kind], cx, cz, 7)) {
        n++;
        expect(regionAt(s.x, s.z)?.id).toBe(GROWTHS[kind].region);
        for (const k of solid) expect(edgeDistance(k, s.x, s.z)).toBeGreaterThan(0);
        expect(roadShare(c.roads, s.x, s.z)).toBeLessThan(0.5);
      }
    }
    expect(n).toBeGreaterThan(20);
  });

  it('lets go of spores that go up a little, sink and go out', () => {
    const rng = createRng(3);
    const flecks = sparks();
    const spores = createSpores(rng);
    spores.puff({ x: 0, y: 2, z: 0 }, 1);
    let most = 0;
    for (let t = 0; t < 12; t += 0.05) {
      flecks.begin();
      spores.update(0.05, flecks, [1, 0.5, 0.4]);
      most = Math.max(most, flecks.all.length);
      for (const q of flecks.all) expect(Math.hypot(q.x, q.z) < 3 && q.y > 1 && q.y < 5).toBe(true);
    }
    expect(most).toBeGreaterThan(8);
    expect(flecks.all).toEqual([]);
  });
});

describe('the medusae', () => {
  const companies = squaresAbout(222, 3750).map(([i, j]) => companyAt(i, j)).filter((c): c is Company => c !== null);
  const away: Seen = { me: { x: 1e4, y: 0, z: 1e4 }, still: 0, peace: 1 };
  const live = (c: Company, seconds: number, seen: Seen, each: (m: Medusa, t: number) => void = () => undefined): { m: Medusa; what: string; t: number }[] => {
    const told: { m: Medusa; what: string; t: number }[] = [];
    for (let t = 0; t < seconds; t += 1 / 30) {
      drift(c, 1 / 30, t, seen, (m, what) => void told.push({ m, what, t }));
      for (const m of c.members) each(m, t);
    }
    return told;
  };

  it('drift over the ground and never into it, at no speed but their own, and keep out of the trunks', () => {
    expect(companies.length).toBeGreaterThan(2);
    for (const c of companies.slice(0, 4)) {
      let inside = 0;
      let n = 0;
      const was = new Map(c.members.map((m) => [m, { ...m }]));
      live(c, 90, away, (m, t) => {
        n++;
        expect(m.y - Math.max(surface(m.x, m.z), m.floor - 3)).toBeGreaterThan(m.size * 0.35);
        expect(Math.hypot(m.vx, m.vy, m.vz)).toBeLessThan(2.2);
        expect(Math.hypot(m.ux, m.uy, m.uz)).toBeCloseTo(1, 4);
        expect(Math.hypot(m.x - c.x, m.z - c.z)).toBeLessThan(MEDUSAE.cell);
        if (t > 10 && c.trunks.some((k) => Math.hypot(k.x - m.x, k.z - m.z) < k.r * 0.5 && m.y < k.top)) inside++;
      });
      expect(inside / n).toBeLessThan(0.02);
      for (const [m, before] of was) expect(Math.hypot(m.x - before.x, m.y - before.y, m.z - before.z)).toBeGreaterThan(0.1); // (none is still)
    }
  });

  it('one that is touched rings once, and the light goes through the others, the nearest first', () => {
    const c = companyAt(...squaresAbout(222, 3750).find(([i, j]) => (companyAt(i, j)?.members.length ?? 0) > 4)!)!;
    const m = c.members[0]!;
    const seen: Seen = { me: { x: m.x + m.size * 0.5, y: m.y - 1.3, z: m.z }, still: 0, peace: 1 };
    const told = live(c, 4, seen).filter((e) => e.what !== 'pulls');
    expect(told.filter((e) => e.m === m && e.what === 'touched')).toHaveLength(1);
    const answers = told.filter((e) => e.what === 'answers');
    expect(answers.length).toBeGreaterThanOrEqual(c.members.length - 2);
    for (const e of told) expect(e.m.flare).toBeGreaterThanOrEqual(0);
    expect(answers[0]!.t).toBeGreaterThan(told[0]!.t);
  });

  it('go up out of a fight', () => {
    const [a, b] = [companies[0]!, companyAt(...(companies[0]!.key.split(',').map(Number) as [number, number]))!];
    live(a, 25, { ...away, peace: 1 });
    live(b, 25, { ...away, peace: 0 });
    const high = (c: Company): number => c.members.reduce((s, m) => s + m.y - m.floor, 0) / c.members.length;
    expect(high(b)).toBeGreaterThan(high(a) + 2);
  });

  it('ring on the note of their size, the larger the lower, and never two on one', () => {
    const free = (): boolean => false;
    expect(noteOf(MEDUSAE.size[1] * 1.12, free)).toBe(0);
    expect(noteOf(MEDUSAE.size[0], free)).toBe(MEDUSA_RING.row.length - 1);
    const heard: { set: string; pitch: number; at: number }[] = [];
    let now = 0;
    const ring = createMedusaRing({ sampleAt: (set, _at, o) => (heard.push({ set, pitch: o!.pitch!, at: now }), true) });
    const c = companies[0]!;
    for (; now < 3; now += 0.05) ring.ring(c.members[Math.floor(now * 20) % c.members.length]!, now, now > 0);
    for (const set of [MEDUSA_RING.bowl.set, MEDUSA_RING.glass.set]) {
      const mine = heard.filter((h) => h.set === set);
      expect(mine.length).toBeGreaterThan(1);
      for (const [i, p] of mine.entries()) for (const q of mine.slice(i + 1)) if (Math.abs(p.pitch - q.pitch) < 1e-6) expect(q.at - p.at).toBeGreaterThanOrEqual(MEDUSA_RING.holds - 1e-6);
      expect(setOf(set).pitch).toEqual([1, 1]); // (a take that is played off its pitch cannot be tuned)
      expect(setOf(set).files).toHaveLength(1);
    }
    for (const hz of MEDUSA_RING.row) expect(hz / MEDUSA_RING.glass.hz > 0.6 && hz / MEDUSA_RING.glass.hz < 1.7).toBe(true);
  });

  it('a great one goes alone, high up', () => {
    const great = squaresAbout(222, 3750, true).map(([i, j]) => companyAt(i, j, true)).filter((c): c is Company => c !== null);
    expect(great.length).toBeGreaterThan(0);
    for (const c of great) {
      expect(c.members).toHaveLength(1);
      const told = live(c, 30, away, (m) => expect(m.y - m.floor).toBeGreaterThan(GREAT_MEDUSA.height[0] * 0.5));
      expect(told.filter((e) => e.what === 'pulls').length).toBeGreaterThan(1);
    }
  });
});

describe('all of them', () => {
  it('know a fight and the weather', () => {
    const g = createWorldGame({ demo: false } as never);
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    expect(fought(g, at)).toBe(false);
    const foe = [...g.ecs.c.brain].find(([id]) => !g.ecs.c.dead.has(id));
    if (foe) {
      const pos = g.ecs.c.transform.get(foe[0])!.pos;
      const was = foe[1].state;
      foe[1].state = 'engage';
      expect(fought(g, pos)).toBe(true);
      expect(fought(g, { x: pos.x + PEACE.reach + 200, y: pos.y, z: pos.z })).toBe(false);
      foe[1].state = was;
    }
    expect(skyOf(undefined)).toEqual({ rain: 0, storm: 0, gale: 0 });
    expect(skyOf({ kind: 'storm', amount: 0.7 })).toEqual({ rain: 0.7, storm: 0.7, gale: 0.7 });
    expect(skyOf({ kind: 'rain', amount: 1 })).toEqual({ rain: 1, storm: 0, gale: 0 });
    expect(skyOf({ kind: 'motes', amount: 1 })).toEqual({ rain: 0, storm: 0, gale: 0 });
  });

  it('are made with the world, so that no shader is built as one is first seen', () => {
    const scene = new THREE.Scene();
    const g = createWorldGame({ demo: false } as never);
    const heard = new Set<string>();
    const wonders = createWonders(scene, g, { sampleAt: () => false, recipe: () => false, beast: (who, what, _, range) => void heard.add(`${who}.${what}:${range}`) }, { plop: () => {}, seethe: () => {} });
    const before = scene.children.length;
    const camera = new THREE.PerspectiveCamera();
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    for (const [region, x, z] of [['dreamlands', 222, 3750], ['vermont', 81, 987], ['yuggoth', 2163, 2324], ['dunwich', -395, 765], ['arkham', -306, 130], ['innsmouth', 1046, 714]] as const) {
      g.overworld!.region = region;
      [at.x, at.y, at.z] = [x, surface(x, z), z];
      camera.position.set(x, at.y + 1.7, z);
      for (let t = 0; t < 3; t += 0.1) wonders.update(camera, 100 + t, false);
      for (const who of wonders.voices()) expect(Object.keys((CREATURE_SETS as Record<string, object>)[who] ?? {}).length, `${region}: ${who} has recordings of its own`).toBeGreaterThan(0);
      if (region === 'dreamlands') expect(wonders.voices()).toContain('magah');
    }
    for (const h of heard) expect(Object.keys((CREATURE_SETS as Record<string, object>)[h.split('.')[0]!]!), h).toContain(h.split(/[.:]/)[1]);
    expect(scene.children.length).toBe(before);
  });

  it('what is of a place is there for one who looks over the border at it, and is not when the land is not seen at all', () => {
    const scene = new THREE.Scene();
    const g = createWorldGame({ demo: false } as never);
    const wonders = createWonders(scene, g, { sampleAt: () => false, recipe: () => false, beast: () => undefined }, { plop: () => {}, seethe: () => {} });
    const camera = new THREE.PerspectiveCamera();
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const [x, z] = [-348, 508]; // (Arkham's side: Dunwich begins at z 512)
    expect(regionAt(x, z)?.id).toBe('arkham');
    [at.x, at.y, at.z] = [x, surface(x, z), z];
    camera.position.set(x, at.y + 1.7, z);
    g.overworld!.region = 'arkham';
    for (let t = 0; t < 12; t += 0.1) wonders.update(camera, 100 + t, false);
    const seen = wonders.places();
    for (const name of ['marsh', 'fireflies']) {
      expect(seen[name]!.length, name).toBeGreaterThan(0);
      for (const p of seen[name]!) expect(regionAt(p.x, p.z)?.id).not.toBe('arkham');
    }
    wonders.update(camera, 112, true);
    expect(wonders.places().marsh).toEqual([]);
  }, 60_000);

  it("Vermont's foxfire is on Vermont's wood alone", () => {
    const r = regionRect(getRegion('vermont')!);
    for (let cx = chunkOf(r.x0) - 2; cx <= chunkOf(r.x1) + 1; cx++) for (let cz = chunkOf(r.z0) - 2; cz <= chunkOf(r.z0) + 1; cz++) {
      if (chunkContent(cx, cz).region?.id === 'vermont') continue;
      expect([...shiningIn(cx, cz, WOOD_SHINE.foxfire)]).toEqual([]);
    }
  });

  it('a failing mind shows no more of what was always there than the setting for it allows', () => {
    const g = createWorldGame({ demo: false } as never);
    const inked = (cap: number): number => {
      const wonders = createWonders(new THREE.Scene(), g, { sampleAt: () => false, recipe: () => false, beast: () => undefined }, { plop: () => {}, seethe: () => {} }, () => cap);
      const camera = new THREE.PerspectiveCamera();
      const at = g.ecs.c.transform.get(g.player.id)!.pos;
      camera.position.set(at.x, at.y + 1.7, at.z);
      g.mind.sanity = 0;
      g.overworld!.region = regionAt(at.x, at.z)!.id;
      for (let t = 0; t < 30; t += 0.1) wonders.update(camera, 100 + t, false);
      return wonders.places().ink!.length;
    };
    expect(inked(1)).toBeGreaterThan(0);
    expect(inked(0.25)).toBe(0);
    expect(inked(0)).toBe(0);
  }, 60_000);

  it('the sea that burns is Innsmouth\'s: a journey does not carry it along, and a border crossed on foot lets it sink', () => {
    const g = createWorldGame({ demo: false } as never);
    const wonders = createWonders(new THREE.Scene(), g, { sampleAt: () => false, recipe: () => false, beast: () => undefined }, { plop: () => {}, seethe: () => {} });
    const camera = new THREE.PerspectiveCamera();
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const stand = (region: string, x: number, z: number, from: number, long: number): number => {
      g.overworld!.region = region;
      [at.x, at.y, at.z] = [x, surface(x, z), z];
      camera.position.set(x, at.y + 1.7, z);
      for (let t = 0; t <= long; t += 0.1) wonders.update(camera, from + t, false);
      return SEA.fire.value.z;
    };
    const full = stand('innsmouth', 1046, 714, 100, 12);
    expect(full).toBeGreaterThan(0);
    const beside = stand('hub', 1046 - 20, 714, 113, 1);
    expect(beside).toBeGreaterThan(0);
    expect(beside).toBeLessThan(full);
    expect(stand('rlyeh', 1300, 2300, 115, 0)).toBe(0);
  }, 60_000);

  it('whoever of the two is the nearer is kept away from', () => {
    const me = { x: 0, y: 0, z: 0 };
    expect(nearer({ me, still: 0, peace: 1 }, 3, 4)).toEqual({ at: me, off: 5 });
    const other = { x: 3, y: 0, z: 3 };
    expect(nearer({ me, still: 0, peace: 1, other }, 3, 4)).toEqual({ at: other, off: 1 });
    expect(nearer({ me, still: 0, peace: 1, other }, -1, 0).at).toBe(me);
  });
});
