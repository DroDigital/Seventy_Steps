/**
 * The points of interest (round 61: data/pois.ts, world/poiPlan.ts, systems/pois.ts, ui/mapMarks.ts, render/poiFx.ts): the places the map
 * shows as a grey "?" until they are found. Each is a place Lovecraft wrote, set where the land has its like; each is found by coming
 * to it, once, and kept; a chest of Echoes is set down about it, and its foes stand at their posts.
 */
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { POI_KINDS, POIS, hoardName, poiKey, poisOf, type PoiDef } from '../src/data/pois';
import { LANDLESS, REGIONS } from '../src/data/regions';
import { ENTITIES, getEntity } from '../src/data/registry';
import { START_SIGN } from '../src/data/sites';
import { POI, WORLD } from '../src/data/tuning';
import { spawnCreature } from '../src/systems/creatures';
import { explore } from '../src/systems/exploration';
import { createWorldGame } from '../src/systems/game';
import { poiMark, reachOf } from '../src/systems/pois';
import { parseSave, snapshot } from '../src/systems/save';
import { chunkContent } from '../src/world/chunks';
import { monumentsOf } from '../src/world/monumentPlan';
import { CELLS, mazeWalls, planPois } from '../src/world/poiPlan';
import { allPoiSites, poiSitesOf } from '../src/world/poiSites';
import { FIRST_HOUR, gentle, groundOf } from '../src/world/planSpawns';
import { worldLayout } from '../src/world/placements';
import { regionPlan } from '../src/world/regionPlan';
import { scenesOf } from '../src/world/scenePlan';
import { ground, standable, surface } from '../src/world/terrain';
import { chunkOf, realmAt, regionAt, regionRect } from '../src/world/worldMap';
import { goTo, record, run } from './worldHelpers';

const ANOMALY_HUES = ['magenta', 'purple', 'green', 'bone'];
const bosses = new Set(ENTITIES.filter((e) => e.bossScript).map((e) => e.id));

describe('the points of interest: what is written', () => {
  it('every place has a name, a story, a line, a region of the world and a kind; no two share an id or a name', () => {
    expect(POIS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(POIS.map((p) => p.id)).size).toBe(POIS.length);
    expect(new Set(POIS.map((p) => p.name)).size).toBe(POIS.length);
    for (const p of POIS) {
      expect(REGIONS.some((r) => r.id === p.region), p.id).toBe(true);
      expect(POI_KINDS, p.id).toContain(p.kind);
      expect(p.name.length, p.id).toBeGreaterThan(3);
      expect(p.story.length, p.id).toBeGreaterThan(3);
      expect(p.line.length, `${p.id}'s line`).toBeGreaterThan(30);
      expect(p.line.length, `${p.id}'s line is read in a few seconds`).toBeLessThan(230);
      if (p.again) expect(p.again.length, p.id).toBeLessThan(160);
    }
  });

  it('each region has a few (the university, where the first hour is spent, the fewest), and every kind of place is among them', () => {
    for (const r of REGIONS) expect(poisOf(r.id).length, r.id).toBeGreaterThanOrEqual(LANDLESS.has(r.id) ? 0 : r.id === 'hub' ? 2 : 3); // (round 123: the Stairs of Slumber's realm has no land to find a secret on)
    const kinds = new Set(POIS.map((p) => p.kind));
    expect([...kinds].sort()).toEqual([...POI_KINDS].sort()); // a place of every kind
    expect(POIS.filter((p) => p.maze).length).toBeGreaterThanOrEqual(2); // mazes
    for (const need of ['graveyard', 'circle', 'ruin', 'grove', 'outcrop', 'landmark'] as const) expect(POIS.some((p) => 'feature' in p.at && p.at.feature === need), need).toBe(true);
    for (const as of ['shore', 'cliff', 'clearing'] as const) expect(POIS.some((p) => 'near' in p.at && p.at.as === as), as).toBe(true);
  });

  it('guards are real lesser foes, chests hold a fair number of Echoes, and phenomena keep to the anomaly hues', () => {
    for (const p of POIS) {
      for (const id of p.foes?.ids ?? []) {
        expect(getEntity(id), `${p.id}: ${id}`).toBeDefined();
        expect(bosses.has(id), `${p.id}: ${id} is a boss`).toBe(false);
      }
      if (p.foes) expect(p.foes.n, p.id).toBeGreaterThan(0);
      if (p.hoard !== undefined) {
        expect(p.hoard, p.id).toBeGreaterThanOrEqual(60);
        expect(p.hoard, p.id).toBeLessThanOrEqual(8000); // (round 68: hoards are rescaled to the price of a level where each realm is met; the most is a little under a level's)
      }
      expect(p.hoard, `${p.id} leaves nothing behind it (round 68: every secret leaves a purse)`).toBeDefined();
      if (p.fx) expect(ANOMALY_HUES, p.id).toContain(p.fx.hue);
      if (p.kind === 'anomaly') expect(p.fx, `${p.id} is an anomaly with nothing to see`).toBeDefined();
      if (p.kind === 'hoard') expect(p.hoard, `${p.id} is a hoard with no chest`).toBeDefined();
      if (p.kind === 'den') expect(p.foes, `${p.id} is a den with no foes`).toBeDefined();
    }
    expect(POIS.filter((p) => (p.aura ?? 0) > 0).length).toBeGreaterThanOrEqual(2); // comfort as well as dread
    expect(POIS.filter((p) => (p.aura ?? 0) < 0).length).toBeGreaterThanOrEqual(20);
  });
});

const byTheSea = (s: { def: PoiDef }): boolean => 'near' in s.def.at && s.def.at.as === 'shore';
const onTheCoast = (s: { def: PoiDef }): boolean => 'near' in s.def.at && s.def.at.as !== 'clearing'; // a strand, or a cliff's brow (2026-12-25)

describe('the points of interest: where they stand', () => {
  const sites = allPoiSites();

  it('every one resolves on the land of its own region, with its chest and its guard', () => {
    expect(sites.length).toBe(POIS.length);
    for (const s of sites) {
      const region = REGIONS.find((r) => r.id === s.def.region)!;
      const rc = regionRect(region);
      if (onTheCoast(s)) expect(realmAt(s.x, s.z)?.id, s.def.id).toBe(region.id); // (its coast goes on past its border: 2026-12-23)
      else expect(s.x > rc.x0 && s.x < rc.x1 && s.z > rc.z0 && s.z < rc.z1, s.def.id).toBe(true);
      if (s.def.hoard) expect(s.chest, `${s.def.id}'s chest`).not.toBeNull();
      if (s.chest) expect(Math.hypot(s.chest.x - s.x, s.chest.z - s.z), `${s.def.id}'s chest is at its heart`).toBeLessThan(s.r + 8);
      const guard = [...regionPlan(region).spawns.values()].flat().filter((x) => x.id.startsWith(`poi:${s.def.id}:`));
      expect(guard.length, `${s.def.id}'s guard`).toBe(s.def.foes?.n ?? 0);
      for (const f of guard) expect(Math.hypot(f.at.x - s.x, f.at.z - s.z), f.id).toBeLessThan(s.r + 12);
    }
  });

  it('a secret by the sea is down at the water, with its chest and its guard about it on the strand', () => {
    const shores = sites.filter(byTheSea);
    expect(shores.map((s) => s.def.id).sort()).toEqual(['dream_ib_shore', 'innsmouth_devil_reef', 'innsmouth_slip', 'rlyeh_landing']);
    for (const s of shores) {
      const h = ground(s.x, s.z) - WORLD.seaLevel;
      expect(h, `${s.def.id} over the sea`).toBeGreaterThan(0.5);
      expect(h, `${s.def.id} over the sea`).toBeLessThan(2.5);
      let sea = Infinity;
      for (let d = 1; d < 40 && sea === Infinity; d++) for (let k = 0; k < 24; k++) if (surface(s.x + Math.sin(k * 0.2618) * d, s.z + Math.cos(k * 0.2618) * d) < WORLD.seaLevel) sea = d;
      expect(sea, `${s.def.id}: metres to the water`).toBeLessThan(10);
      const [chunk, posts] = [chunkContent(chunkOf(s.x), chunkOf(s.z)), regionPlan(REGIONS.find((r) => r.id === s.def.region)!).spawns];
      expect(chunk.region?.id ?? chunk.coast?.id, s.def.id).toBe(s.def.region);
      for (const f of [...posts.values()].flat().filter((x) => x.id.startsWith(`poi:${s.def.id}:`))) {
        expect(standable(f.at.x, f.at.z), `${f.id} stands`).toBe(true);
        expect(chunkContent(chunkOf(f.at.x), chunkOf(f.at.z)).spawns.some((x) => x.id === f.id), `${f.id} is posted in the chunk it stands in`).toBe(true);
      }
      if (s.chest) expect(standable(s.chest.x, s.chest.z), `${s.def.id}'s chest`).toBe(true);
      for (const p of chunk.props) if (s.chest) expect(Math.hypot(p.x - s.chest.x, p.z - s.chest.z), `${s.def.id}: a ${p.kind} on its chest`).toBeGreaterThan(p.kind === 'rock' ? p.w : 0.5);
    }
  });

  it('a guard out on the strand is as strong as its realm makes it, on every journey', () => {
    const s = sites.find((x) => x.def.id === 'dream_ib_shore')!;
    const post = [...regionPlan(REGIONS.find((r) => r.id === 'dreamlands')!).spawns.values()].flat().find((f) => f.id.startsWith('poi:dream_ib_shore:') && !regionAt(f.at.x, f.at.z))!;
    const rc = regionRect(REGIONS.find((r) => r.id === s.def.region)!);
    for (const cycle of [0, 2]) {
      const g = createWorldGame();
      g.player.cycle = cycle;
      const [out, within] = [{ x: post.at.x, z: post.at.z }, { x: rc.x0 + 40, z: post.at.z }].map((at) => g.ecs.c.health.get(spawnCreature(g, post.entity, { ...at, yaw: 0 })!)!.max);
      expect(out, `journey ${cycle + 1}`).toBe(within);
    }
  });

  it('every guard and every chest stands free of the props, the signs and each other, and where a body can walk out', () => {
    for (const r of REGIONS) {
      const plan = regionPlan(r);
      const base = groundOf(r, [...plan.props.values()].flat());
      const mine = poiSitesOf(r.id);
      const posts = [...plan.spawns.values()].flat();
      const set = [...scenesOf(r.id), ...monumentsOf(r.id)].flatMap((w) => (w.chest ? [w.chest, ...w.posts] : w.posts)); // the places set by hand among a scene's own pieces: a body's breadth is room enough there (planSpawns.ts `laid`)
      for (const s of mine) {
        const free = onTheCoast(s) ? base.ashore : base.clear;
        const clear = (x: number, z: number): boolean => (set.some((q) => Math.hypot(q.x - x, q.z - z) < 0.01) ? base.laid(x, z) : free(x, z));
        if (s.chest) expect(clear(s.chest.x, s.chest.z), `${s.def.id}'s chest`).toBe(true);
        for (const f of posts.filter((x) => x.id.startsWith(`poi:${s.def.id}:`))) {
          expect(clear(f.at.x, f.at.z), f.id).toBe(true);
          for (const o of posts) if (o !== f) expect(Math.hypot(o.at.x - f.at.x, o.at.z - f.at.z), `${f.id} with ${o.id}`).toBeGreaterThan(1.2);
        }
      }
      const ids = posts.map((x) => x.id);
      expect(new Set(ids).size, `${r.id}'s posts have each an id of their own`).toBe(ids.length);
    }
  });

  it('a maze is all passages: every cell is reached from the mouth, and its walls are set about it', () => {
    for (const seed of [1, 2, 3, 99, 4242]) {
      const { right, up, mouth } = mazeWalls(createRng(seed));
      const seen = new Set<number>([mouth]);
      const stack = [mouth];
      while (stack.length) {
        const k = stack.pop()!;
        const [i, j] = [Math.floor(k / CELLS), k % CELLS];
        const to: [number, number][] = [];
        if (i + 1 < CELLS && !right[i][j]) to.push([i + 1, j]);
        if (i > 0 && !right[i - 1][j]) to.push([i - 1, j]);
        if (j + 1 < CELLS && !up[i][j]) to.push([i, j + 1]);
        if (j > 0 && !up[i][j - 1]) to.push([i, j - 1]);
        for (const [a, b] of to) if (!seen.has(a * CELLS + b)) {
          seen.add(a * CELLS + b);
          stack.push(a * CELLS + b);
        }
      }
      expect(seen.size, `seed ${seed}`).toBe(CELLS * CELLS);
    }
    for (const def of POIS.filter((p) => p.maze)) {
      const plan = regionPlan(REGIONS.find((r) => r.id === def.region)!);
      const s = plan.pois.find((x) => x.def.id === def.id)!;
      const walls = [...plan.props.values()].flat().filter((p) => p.kind === 'wall' && Math.hypot(p.x - s.x, p.z - s.z) < s.r * 1.6);
      expect(walls.length, def.id).toBeGreaterThan(CELLS);
    }
  });

  it('the first hour is kept gentle: a place raised near the opening is guarded by none but the gentle foes', () => {
    const hub = REGIONS.find((r) => r.id === 'hub')!;
    const start = worldLayout().signs.find((x) => x.id === START_SIGN)!;
    const plan = regionPlan(hub);
    // the feature nearest the opening, of whatever kind (round 127: by index it moved off as the dungeons' ground changed; 2026-11-28: the college grew to its plan, and the nearest grove stood past the first hour)
    const near = plan.features.reduce((best, f) => (Math.hypot(f.x - start.x, f.z - start.z) < Math.hypot(best.x - start.x, best.z - start.z) ? f : best));
    const nth = plan.features.filter((f) => f.kind === near.kind).indexOf(near);
    const def: PoiDef = { id: 'test_early', region: 'hub', at: { feature: near.kind, nth }, name: 'Test grove', kind: 'den', story: 'x', line: 'x', foes: { ids: ['ghoul', 'thousand_young', 'deep_one', 'rat_swarm'], n: 8 } };
    const out = planPois(hub, plan.features, [...plan.props.values()].flat(), [...plan.spawns.values()].flat(), [def]);
    expect(out.sites).toHaveLength(1);
    expect(Math.hypot(out.sites[0].x - start.x, out.sites[0].z - start.z), 'the test place stands within the first hour').toBeLessThan(FIRST_HOUR);
    expect(out.spawns.length).toBeGreaterThan(0);
    for (const f of out.spawns) expect(gentle(f.entity), `${f.id}: ${f.entity}`).toBe(true);
    const far = planPois(hub, plan.features, [...plan.props.values()].flat(), [...plan.spawns.values()].flat(), [{ ...def, at: { feature: 'graveyard', nth: 0 }, foes: { ids: ['ghoul'], n: 4 } }]);
    expect(far.spawns.length, 'beyond the first hour any foe may stand').toBeGreaterThan(0);
  });

  it('they are planned after everything else: the ordinary posts keep their ids, one to each (the number of one left out of a crowd stays empty: crowds.test.ts)', () => {
    for (const r of REGIONS) {
      const ids = [...regionPlan(r).spawns.values()].flat().filter((x) => x.id.startsWith(`p:${r.id}:`)).map((x) => Number(x.id.split(':')[2])).sort((a, b) => a - b);
      expect(new Set(ids).size, r.id).toBe(ids.length);
    }
  });
});

describe('the points of interest: found by coming to them', () => {
  const site = poiSitesOf('arkham').find((s) => s.def.hoard && !s.def.aura) ?? poiSitesOf('arkham')[0];
  const key = poiKey(site.def.id);

  it('coming within reach finds a place once, says its name and its line, and a save keeps it', () => {
    const g = createWorldGame();
    const found = record(g, 'PoiFound');
    const all = allPoiSites();
    const away = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => ({ x: site.x + dx * (reachOf(site) + 30), z: site.z + dz * (reachOf(site) + 30) })).find((p) => all.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > reachOf(o) + 6));
    expect(away, 'a spot near it that no other place reaches').toBeDefined();
    goTo(g, away!.x, away!.z);
    run(g, 40);
    expect(found).toHaveLength(0); // near is not there
    goTo(g, site.x, site.z);
    run(g, 40);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ id: site.def.id, name: site.def.name, region: 'arkham', kind: site.def.kind, line: site.def.line });
    expect(found[0].found).toBeGreaterThanOrEqual(1);
    expect(found[0].of).toBeGreaterThanOrEqual(3);
    expect(g.overworld!.told.has(key)).toBe(true);
    run(g, 200);
    expect(found).toHaveLength(1); // once
    const loaded = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect(loaded.overworld!.told.has(key)).toBe(true);
    const again = record(loaded, 'PoiFound');
    goTo(loaded, site.x, site.z);
    run(loaded, 60);
    expect(again).toHaveLength(0);
  });

  it('a strange place gives a little insight (its own, or POI.insight by default); one that is only a den gives none', () => {
    const own = POIS.find((p) => p.id === 'arkham_blasted_well')!;
    const plain = POIS.find((p) => (p.kind === 'anomaly' || p.kind === 'tale') && p.insight === undefined)!; // the default
    const den = POIS.find((p) => p.kind === 'den' && p.insight === undefined)!;
    expect(plain, 'one place leaves its insight to the default').toBeDefined();
    for (const [def, want] of [[own, own.insight ?? POI.insight], [plain, POI.insight], [den, 0]] as const) {
      const g = createWorldGame();
      const s = poiSitesOf(def.region).find((x) => x.def.id === def.id)!;
      goTo(g, s.x, s.z);
      run(g, 40);
      expect(g.mind.insight, def.id).toBe(want);
    }
  });

  it('its chest is set down as one nears, once, taken for good, and a load does not set it down again', () => {
    const g = createWorldGame();
    const chest = site.chest!;
    const named = (): number => [...g.ecs.c.tome.values()].filter((t) => t.name === hoardName(site.def.id)).length;
    const rc = regionRect(REGIONS.find((r) => r.id === 'arkham')!);
    const inward = (d: number): [number, number] => {
      const [mx, mz] = [(rc.x0 + rc.x1) / 2 - site.x, (rc.z0 + rc.z1) / 2 - site.z];
      const k = d / Math.hypot(mx, mz);
      return [site.x + mx * k, site.z + mz * k]; // toward the middle of the region, so that it stays in it
    };
    goTo(g, ...inward(POI.range + 15));
    run(g, 40);
    expect(g.overworld!.region).toBe('arkham');
    expect(named(), 'just beyond the range').toBe(0);
    goTo(g, ...inward(POI.range - 15));
    run(g, 40);
    expect(named(), 'just within the range').toBe(1);
    run(g, 40);
    expect(named()).toBe(1);
    goTo(g, site.x + 30, site.z);
    run(g, 40);
    expect(named()).toBe(1);
    run(g, 120);
    expect(named()).toBe(1);
    const before = g.player.echoes;
    goTo(g, chest.x, chest.z);
    run(g, 20);
    expect(g.player.echoes).toBe(before + site.def.hoard!);
    expect(named()).toBe(0);
    expect(g.overworld!.read.has(hoardName(site.def.id))).toBe(true);
    const loaded = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    goTo(loaded, site.x, site.z);
    run(loaded, 40);
    expect([...loaded.ecs.c.tome.values()].filter((t) => t.name === hoardName(site.def.id))).toHaveLength(0);
  });

  it('a place that speaks twice says its second line on coming back, not at once and not within the minute', () => {
    const def = POIS.find((p) => p.again && p.region === 'arkham') ?? POIS.find((p) => p.again && p.region === 'hub');
    expect(def).toBeDefined();
    const g = createWorldGame();
    const s = poiSitesOf(def!.region).find((x) => x.def.id === def!.id)!;
    const heard = record(g, 'PoiAgain');
    goTo(g, s.x, s.z);
    run(g, 40);
    expect(heard.map((t) => t.line)).not.toContain(def!.again);
    goTo(g, s.x + 200, s.z);
    run(g, 20);
    goTo(g, s.x, s.z);
    run(g, 40);
    expect(heard.map((t) => t.line)).not.toContain(def!.again); // too soon
    goTo(g, s.x + 200, s.z);
    run(g, 20);
    g.frame += POI.hear * 60 + 60; // the minute and more passes
    goTo(g, s.x, s.z);
    run(g, 40);
    expect(heard.map((t) => t.line)).toContain(def!.again);
  });

  it('dread presses on the mind (and stops its mending), and a swallow of Laudanum holds it off; comfort mends beyond the ordinary mending', () => {
    const posts = (region: string): { x: number; z: number }[] => [...regionPlan(REGIONS.find((r) => r.id === region)!).spawns.values()].flat().map((p) => p.at);
    const quiet = POIS.filter((p) => (p.aura ?? 0) < 0 && !p.foes) // the place of dread with no guard of its own, and no foe's post near to drain with it
      .map((def) => ({ def, s: poiSitesOf(def.region).find((x) => x.def.id === def.id)! }))
      .map((q) => ({ ...q, far: Math.min(...posts(q.def.region).map((p) => Math.hypot(p.x - q.s.x, p.z - q.s.z))) }))
      .sort((a, b) => b.far - a.far)[0];
    expect(quiet.far, `${quiet.def.id}: the quietest place of dread`).toBeGreaterThan(40);
    const { def: dread, s } = quiet;
    const stand = (steady: number, sanity: number, frames: number) => {
      const g = createWorldGame();
      g.mind.sanity = sanity;
      g.player.steady = steady;
      goTo(g, s.x, s.z);
      run(g, frames);
      return g.mind;
    };
    const lost = 90 - stand(0, 90, 600).sanity;
    expect(lost, 'ten seconds of its dread, the mind not mending').toBeGreaterThan(-(dread.aura!) * 8);
    expect(lost).toBeLessThan(-(dread.aura!) * 12);
    expect(stand(99999, 90, 600).sanity, 'held off by the draught').toBeGreaterThanOrEqual(90);
    const unmoored = stand(0, 10, 600).sanity; // where the mind mends its fastest in the dark, the dread still presses
    expect(unmoored, 'a failing mind does not mend while the place presses on it').toBeLessThan(10);
    const dream = POIS.find((p) => p.id === 'dream_cats_circle')!; // (the others lie where foes press on the mind as well)
    const ds = poiSitesOf(dream.region).find((x) => x.def.id === dream.id)!;
    const g = createWorldGame();
    g.mind.sanity = 40;
    goTo(g, ds.x, ds.z);
    run(g, 600);
    expect(g.mind.sanity - 40, 'ten seconds of its comfort, over the ordinary mending').toBeGreaterThan(dream.aura! * 10 * 0.7);
  });

  it('the demo keeps to its own realms: a place beyond them is not found, and no mark is shown of it', () => {
    const g = createWorldGame({ demo: true });
    const far = poiSitesOf('dunwich')[0];
    expect(poiMark(g, far)).toBe('hidden');
    const found = record(g, 'PoiFound');
    goTo(g, far.x, far.z);
    run(g, 40);
    expect(found).toHaveLength(0);
  });
});

describe('the points of interest on the map', () => {
  const site = poiSitesOf('dunwich')[0];

  it('nothing shows until ground near is charted; then a "?"; once found its mark; dim once its chest is taken', () => {
    const g = createWorldGame();
    const ow = g.overworld!;
    expect(poiMark(g, site)).toBe('hidden');
    explore(ow.explored, { x: site.x + POI.hint * 0.9, z: site.z });
    expect(poiMark(g, site)).toBe('rumour');
    const far = createWorldGame();
    explore(far.overworld!.explored, { x: site.x + POI.hint * 3, z: site.z });
    expect(poiMark(far, site)).toBe('hidden');
    ow.told.add(poiKey(site.def.id));
    expect(poiMark(g, site)).toBe(site.def.hoard ? 'found' : 'found');
    if (site.def.hoard) {
      ow.read.add(hoardName(site.def.id));
      expect(poiMark(g, site)).toBe('spent');
    }
  });

  it('the secrets are not among the named places, nor do they count toward the searcher', () => {
    for (const r of REGIONS) expect(regionPlan(r).pois.length).toBe(poisOf(r.id).length);
    const g = createWorldGame();
    goTo(g, site.x, site.z);
    run(g, 40);
    expect(g.overworld!.told.has(poiKey(site.def.id)), 'it is found').toBe(true);
    expect([...g.overworld!.places].some((x) => x.startsWith('poi') || x === site.def.id)).toBe(false);
  });
});
