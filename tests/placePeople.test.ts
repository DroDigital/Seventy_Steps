/**
 * Those who wait at the places of interest (2026-12-28; docs/THOSE_WHO_WAIT.md, data/placePeople/): every one of them, whoever is added, stands
 * on ground one can come to, is seen before one is upon them, leaves the talk's camera its room, has no foe of the land at their elbow, and can
 * be neither hurt nor hunted; and none of them has moved a thing in the world that stood there before.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { CAMERA_MODES } from '../src/data/cameraModes';
import { linesOf } from '../src/data/npcs';
import { PLACE_PLAN } from '../src/data/peopleTuning';
import { everybody } from '../src/data/placeFolk';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import { poiDef } from '../src/data/pois';
import { REGIONS } from '../src/data/regions';
import { ROSTER_IDS } from '../src/data/roster';
import { speakerDef } from '../src/data/speakers';
import { shown, unmarked } from '../src/data/speech';
import { POI, WORLD } from '../src/data/tuning';
import { hasOwnAct } from '../src/render/personActs';
import { createWorldGame } from '../src/systems/game';
import { candidates } from '../src/systems/lockOn';
import type { Game } from '../src/systems/components';
import { interactable } from '../src/systems/checkpoints';
import { demoAllows } from '../src/systems/demo';
import { clearStep } from '../src/systems/npcSpots';
import { folkSystem, standing, stoodAt } from '../src/systems/placeFolk';
import { parseSave, snapshot } from '../src/systems/save';
import { hasLineOfSight, resolveCapsule } from '../src/world/colliders';
import { isFloor, onBoards, riseAbout, seenFrom, standingAbout } from '../src/world/errandSpots';
import { aside, landsOwn, type PersonSpot } from '../src/world/placePeople';
import { personSpots } from '../src/world/personAt';
import { poiSite, poiSitesOf, type PoiSite } from '../src/world/poiSites';
import { regionPlan, type RegionPlan } from '../src/world/regionPlan';
import { standable } from '../src/world/terrain';
import { createWorldCollision } from '../src/world/worldCollision';
import { realmAt } from '../src/world/worldMap';
import { goTo, run } from './worldHelpers';

/**
 * The regions that have places and nobody waiting at one yet. Whoever writes the first of a region's people takes its name out here. While a
 * name stands in this list the case before the last only says what is still missing; once every region has somebody it holds all of it.
 */
const WAITING: readonly string[] = [];

/**
 * Who has words and a place and still stands as anybody would: an act of their own is being made for each (2027-01-02; the third section of
 * their sheet, docs/those_who_wait/<id>.md, says what it is). Whoever makes one (src/render/personActs/) strikes the name here. This list may
 * only grow shorter, and the work is not done while there is a name in it.
 */
const ACT_WANTING: readonly string[] = [
  'clapham_lee', 'ward', 'eliza', 'weeden', 'barnabas', 'mrs_marsh', 'old_whateley', 'noyes', 'jan_martense', 'danforth', 'tla_yub', 'nurse', 'barzai',
  'parker', 'de_marigny', 'zebulon', 'edmund', 'corey', 'lillibridge',
];

const regionOf = (id: string) => REGIONS.find((r) => r.id === id)!;

interface One {
  name: string; // whose, and which of their places
  who: ReturnType<typeof everybody>[number]['who'];
  region: string;
  peace: number;
  spot: PersonSpot;
  site: PoiSite;
}
let all: One[] = [];
const world = createWorldCollision();
const metres = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

/** The way one comes to them: from before them, or, where they have their back to the place's way in, from behind it. */
const comes = ({ spot, site }: One): { x: number; z: number } => {
  const yaw = Math.cos(spot.yaw - site.yaw) < 0 ? site.yaw : spot.yaw;
  return { x: Math.sin(yaw), z: Math.cos(yaw) };
};
const before = (one: One, d: number): { x: number; z: number } => {
  const way = comes(one);
  return { x: one.spot.x + way.x * d, z: one.spot.z + way.z * d };
};
/** How far a body put down at `at` is pushed aside. */
const pushed = (at: { x: number; z: number }, radius = 0.35, height = 1.8): number => {
  const p = { x: at.x, y: world.ground(at.x, at.z), z: at.z };
  resolveCapsule(world, p, radius, height);
  return metres(p, at);
};

/** A game in which `one` is where they are due, whatever has to have happened for it: seen by their place's conditions alone. */
function there(one: One): Game {
  const g = createWorldGame();
  const at = one.who.at[one.spot.n]!;
  for (const key of [at.told ?? []].flat()) g.overworld!.told.add(key);
  for (const id of [at.met ?? []].flat()) g.overworld!.met.add(id);
  for (const id of [at.slain ?? []].flat()) g.overworld!.slain.add(`boss:${id}`);
  for (const w of at.when ?? []) g.overworld!.quests.set(w.quest, w.at === 'unstarted' ? -1 : w.at === 'done' ? 99 : w.at);
  return g;
}
const entityOf = (g: Game, id: string) => [...standing(g)].find(([, who]) => who === id)?.[0];

beforeAll(() => {
  all = everybody().flatMap(({ who, region, peace }) =>
    personSpots(who.id).map((spot) => ({ name: `${who.id}, ${who.at.length > 1 ? `${spot.n + 1}: ` : ''}${spot.poi}`, who, region, peace: peace ?? PLACE_PLAN.peace, spot, site: poiSite(spot.poi)! })));
}, 120_000);

describe('those who wait at the places of interest', () => {
  it('stand each at a place that is there, in the region they are written for, and no two at one spot', () => {
    for (const { who, region } of everybody()) {
      expect(who.at.length, who.id).toBeGreaterThan(0);
      for (const at of who.at) expect(poiDef(at.poi)?.region, `${who.id}: ${at.poi}`).toBe(region);
      expect(personSpots(who.id), `${who.id}: a spot for each of their places`).toHaveLength(who.at.length);
    }
    for (const one of all) {
      expect(realmAt(one.spot.x, one.spot.z)?.id, one.name).toBe(one.region); // (as the game asks it: a slip runs out past the last of its land's ground)
      expect(metres(one.spot, one.site), `${one.name}: within its place`).toBeLessThan(one.site.r + 6);
      for (const other of all) if (other.who !== one.who) expect(metres(one.spot, other.spot), `${one.name} and ${other.name}`).toBeGreaterThan(0.6);
    }
  });

  it('stand on even, dry ground that nothing else stands on, with four metres free before them, or beyond what they work at, for whoever comes and for the camera behind them', () => {
    for (const one of all) {
      const { name, spot, who, region } = one;
      expect(standable(spot.x, spot.z), `${name}: out of the water`).toBe(true);
      if (!spot.up) {
        expect(riseAbout(spot), `${name}: how uneven the ground is`).toBeLessThan(0.15);
        const props = [...regionPlan(regionOf(region)).props.values()].flat();
        expect(onBoards(props.filter((p) => isFloor(p) && metres(p, spot) < 20), spot, 0), `${name}: sunk in a floor's boards`).toBe(false);
        expect(pushed(spot, who.bulk?.radius, who.bulk?.height), `${name}: stands in something`).toBeLessThan(0.01);
      }
      const works = who.at[spot.n]!.works ?? 0; // (2026-12-29: a wall he builds, no higher than his belt, stands between Father Iwanicki and whoever speaks with him over it)
      for (let d = Math.max(0.8, (who.bulk?.radius ?? 0) + 0.45, works); d <= 4; d += 0.25) expect(pushed(before(one, d)), `${name}: ${d} m before them`).toBeLessThan(0.02);
    }
  });

  it('can be walked up to from the way in to their place', () => {
    const g = createWorldGame();
    for (const one of all) {
      const start = { x: one.site.x + Math.sin(one.site.yaw) * (one.site.r + 4), z: one.site.z + Math.cos(one.site.yaw) * (one.site.r + 4) };
      const step = 0.75;
      const reach = one.site.r + 14;
      const key = (i: number, j: number): string => `${i},${j}`;
      const at = (i: number, j: number): { x: number; z: number } => ({ x: one.spot.x + i * step, z: one.spot.z + j * step });
      const free = new Map<string, boolean>();
      const open = (i: number, j: number): boolean => free.get(key(i, j)) ?? free.set(key(i, j), standable(at(i, j).x, at(i, j).z) && pushed(at(i, j)) < 0.05).get(key(i, j))!;
      const todo: [number, number][] = [[Math.round((start.x - one.spot.x) / step), Math.round((start.z - one.spot.z) / step)]];
      for (let ring = 1; !open(...todo[0]!) && ring < 6; ring++) for (let k = 0; k < 8 && !open(...todo[0]!); k++) todo[0] = [Math.round((start.x - one.spot.x) / step + Math.sin(k) * ring), Math.round((start.z - one.spot.z) / step + Math.cos(k) * ring)];
      const seen = new Set(todo.map(([i, j]) => key(i, j)));
      let came = false;
      while (todo.length && !came) {
        const [i, j] = todo.shift()!;
        came = Math.hypot(i, j) * step < WORLD.reach - 0.4;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const [n, m] = [i + a, j + b];
          if (seen.has(key(n, m)) || Math.hypot(n, m) * step > reach || !open(n, m) || !clearStep(g, at(i, j), at(n, m))) continue;
          seen.add(key(n, m));
          todo.push([n, m]);
        }
      }
      expect(came, `${one.name}: one cannot come to them`).toBe(true);
    }
  });

  it('are seen from afar on most sides, or have a light on them', () => { // (whoever only keeps them company is found by them)
    for (const one of all) {
      const lit = one.who.body.kind === 'light' || (one.who.light !== undefined && one.who.light !== 'none');
      const props = [...regionPlan(regionOf(one.region)).props.values()].flat();
      const share = seenFrom(one.spot, standingAbout(props, one.spot, 24)).light;
      // (since 2026-12-29: Ed stands as near his door as a hand must to knock on it, and later sits against it, so that the whole half behind it is the door's. Who comes from behind sees the one door in a field, and goes round it)
      const most = one.who.id === 'ed' ? 0.45 : 0.6;
      if (!lit && PLACE_PEOPLE.some((p) => p.id === one.who.id)) expect(share, `${one.name}: from how many of a hundred sides`).toBeGreaterThanOrEqual(most);
    }
  });

  it("leave the talk's own camera its room, and it sees their face or their back", () => {
    for (const one of all) {
      if (one.who.body.kind === 'none') continue;
      const g = there(one);
      const at = before(one, 2.1);
      goTo(g, at.x, at.z, Math.atan2(one.spot.x - at.x, one.spot.z - at.z));
      folkSystem(g, one.region);
      const e = entityOf(g, one.who.id);
      expect(e, `${one.name}: is there`).toBeDefined();
      g.player.listening = e!;
      run(g, 90);
      g.player.listening = e!;
      const [p, aim] = [g.ecs.c.transform.get(e!)!.pos, g.ecs.c.body.get(e!)!.aimHeight];
      expect(g.camera.dist, `${one.name}: how far off the camera stands`).toBeGreaterThan(CAMERA_MODES[g.camera.mode].distance * 0.6);
      expect(hasLineOfSight(g.world, g.camera.pos, { x: p.x, y: p.y + aim, z: p.z }), `${one.name}: the camera does not see them`).toBe(true);
    }
  }, 60_000);

  it('have no foe of the land posted within their peace, and their place keeps its own guard', () => {
    for (const one of all) {
      const posts = [...regionPlan(regionOf(one.region)).spawns.values()].flat();
      for (const p of posts) if (landsOwn(p)) expect(metres(p.at, one.spot), `${one.name}: ${p.entity}`).toBeGreaterThanOrEqual(one.peace);
      const guard = poiDef(one.spot.poi)!.foes?.n ?? 0;
      expect(posts.filter((p) => p.id.startsWith(`poi:${one.spot.poi}:`)).length, `${one.name}: its own guard`).toBe(guard);
    }
  });

  it('have what is taken up at their place out of the way of a talk: its chest stood before the figure at the Crowninshield door all through what it had to say', () => { // (2026-12-29, seen in the running game)
    for (const { name, spot, site } of all) for (const [what, q] of Object.entries({ chest: site.chest, oil: site.flask, keepsake: site.keep, 'thing sent for': site.errand })) {
      if (q) expect(aside(q, spot, site), `${name}: the ${what} is ${metres(q, spot).toFixed(1)} m from them, in the picture of whoever talks with them (PLACE_PLAN.things)`).toBe(true);
    }
  });

  it('are set down once as one comes near, not at the start, and again after a load', () => {
    const g = createWorldGame();
    expect([...standing(g)], 'at the start').toHaveLength(0);
    for (const one of all.filter((o) => o.spot.n === 0 && demoAllows(g, o.spot))) {
      const here = there(one);
      goTo(here, one.spot.x + POI.range + 12, one.spot.z);
      folkSystem(here, one.region);
      expect(entityOf(here, one.who.id), `${one.name}: from too far off`).toBeUndefined();
      const at = before(one, 20);
      goTo(here, at.x, at.z);
      for (let i = 0; i < 3; i++) folkSystem(here, one.region);
      expect([...standing(here)].filter(([, id]) => id === one.who.id), one.name).toHaveLength(1);
      expect(stoodAt(here, one.who.id), one.name).toEqual(one.spot);
      const again = createWorldGame({ save: parseSave(JSON.stringify(snapshot(here)))! });
      expect(entityOf(again, one.who.id), `${one.name}: kept in the save`).toBeUndefined();
      goTo(again, at.x, at.z);
      folkSystem(again, one.region);
      expect(entityOf(again, one.who.id), `${one.name}: after a load`).toBeDefined();
    }
  }, 60_000);

  it('can be neither hurt, nor hunted, nor locked on to, and are gone round', () => {
    for (const one of all.filter((o) => o.spot.n === 0)) {
      const g = there(one);
      const at = before(one, 3);
      goTo(g, at.x, at.z, Math.atan2(one.spot.x - at.x, one.spot.z - at.z));
      folkSystem(g, one.region);
      const e = entityOf(g, one.who.id)!;
      const c = g.ecs.c;
      expect(c.health.has(e), `${one.name}: health`).toBe(false);
      expect(c.brain.has(e), `${one.name}: a brain`).toBe(false);
      expect(candidates(g).some((q) => q.id === e), `${one.name}: a lock`).toBe(false);
      expect(c.body.get(e)!.fixed, `${one.name}: pushed about`).toBe(true);
      expect(c.body.get(e)!.radius, `${one.name}: walked through`).toBeGreaterThan(0.2);
      const [model, body] = [c.model.get(e), one.who.body];
      if (body.kind === 'person') expect(model).toBe(`npc:${one.who.id}`);
      else if (body.kind === 'creature') expect(ROSTER_IDS.includes(body.of), `${one.name}: a creature that is there`).toBe(true);
      else expect(model, `${one.name}: nothing is drawn of them here`).toBeUndefined();
    }
  }, 60_000);

  it('are called what one sees until they have been spoken with', () => {
    for (const one of all.filter((o) => o.spot.n === 0 && o.who.topics.length)) {
      const g = there(one);
      g.overworld!.met.delete(one.who.id);
      const at = before(one, 1.6);
      goTo(g, at.x, at.z, Math.atan2(one.spot.x - at.x, one.spot.z - at.z));
      folkSystem(g, one.region);
      const it = interactable(g);
      expect(it, one.name).toMatchObject({ kind: 'npc', id: one.who.id });
      expect(it!.name.toLowerCase(), one.name).toBe(one.who.hail!.toLowerCase());
      expect(one.who.hail, `${one.name}: what they are called names them`).not.toContain(one.who.name);
      expect(speakerDef(one.who.id)?.name, one.name).toBe(one.who.name);
    }
  }, 60_000);

  it('name no point of the compass, for a recorded line cannot be turned with the map', () => {
    const compass = /\b(north|south|east|west)(ern|ward|wards)?\b/;
    for (const p of PLACE_PEOPLE) {
      const said = [p, ...(p.company ?? [])].flatMap((who) => [...linesOf(who), ...(who.mutters ?? [])]);
      for (const line of [...said, ...(p.placeSays ?? []).map((s) => s.line)]) expect(shown(unmarked(line)), p.id).not.toMatch(compass);
      expect(p.mutters.length, `${p.id}: what they say to themselves`).toBeGreaterThanOrEqual(3);
    }
  });

  it('wait in every region that has places, but for those still to be written', () => {
    const has = new Set(PLACE_PEOPLE.map((p) => p.region));
    const without = REGIONS.map((r) => r.id).filter((id) => poiSitesOf(id).length && !has.has(id));
    if (without.length) console.info(`nobody waits yet in: ${without.join(', ')}`);
    expect(without.filter((id) => !WAITING.includes(id)), 'a region with places and nobody at them').toEqual([]);
    if (!without.length) expect(WAITING, 'every region has somebody: nobody is waited for').toEqual([]);
  }, 240_000);

  it('are at what their data says: an act of the people, or one made for them alone', () => {
    const toMake = everybody().filter(({ who }) => who.body.kind === 'person' && who.act.kind === 'own' && !hasOwnAct(who.id)).map(({ who }) => who.id);
    if (toMake.length) console.info(`an act of their own is still to be made for: ${toMake.join(', ')} (src/render/personActs/)`);
    expect(toMake.filter((who) => !ACT_WANTING.includes(who))).toEqual([]);
    expect(ACT_WANTING.filter((who) => !toMake.includes(who)), 'it is made now: strike it from the list').toEqual([]);
  });

  it('have moved nothing in the world: a realm with them is the realm without them, but for what the ground before them loses', async () => {
    vi.resetModules();
    vi.doMock('../src/data/placePeople', async (orig) => ({ ...(await orig<typeof import('../src/data/placePeople')>()), PLACE_PEOPLE: [] }));
    const bare = await import('../src/world/regionPlan');
    const flat = <T>(m: Map<number, T[]>): T[] => [...m.values()].flat();
    for (const region of new Set(all.map((o) => o.region))) {
      const now = regionPlan(regionOf(region));
      const was = bare.regionPlan(regionOf(region)) as RegionPlan;
      expect(was.people).toHaveLength(0);
      expect(now.roads).toEqual(was.roads);
      expect(now.pois).toEqual(was.pois);
      expect(now.traders).toEqual(was.traders);
      expect(now.shutIns.map((s) => s.step)).toEqual(was.shutIns.map((s) => s.step));
      const spots = all.filter((o) => o.region === region);
      const same = (a: unknown): string => JSON.stringify(a);
      // Every prop: as it was, or taken from the ground about one of them; what is new is a light laid by them.
      const [before, after] = [flat(was.props).map(same), flat(now.props).map(same)];
      const [had, has] = [new Set(before), new Set(after)];
      for (const p of flat(was.props)) if (!has.has(same(p))) expect(Math.min(...spots.map((o) => metres(p, o.spot))), `${region}: a ${p.kind} is gone`).toBeLessThan(Math.max(...PLACE_PLAN.before) + 4);
      for (const p of flat(now.props)) if (!had.has(same(p))) expect(Math.min(...spots.map((o) => metres(p, o.spot))), `${region}: a ${p.kind} is new`).toBeLessThan(3);
      expect(after.filter((p) => had.has(p)), `${region}: in the order they were`).toEqual(before.filter((p) => has.has(p)));
      expect(flat(now.props).filter((p) => p.kind === 'house').map(same), `${region}: its houses`).toEqual(flat(was.props).filter((p) => p.kind === 'house').map(same));
      // Every post: as it was, or given up within somebody's peace.
      const kept = new Set(flat(now.spawns).map(same));
      for (const s of flat(was.spawns)) if (!kept.has(same(s))) expect(Math.min(...spots.map((o) => metres(s.at, o.spot) - o.peace)), `${region}: ${s.id} is gone`).toBeLessThan(0);
      const stood = new Set(flat(was.spawns).map(same));
      for (const s of flat(now.spawns)) expect(stood.has(same(s)), `${region}: ${s.id} is new or moved`).toBe(true);
    }
    vi.doUnmock('../src/data/placePeople');
    vi.resetModules();
  }, 240_000);
});
