/**
 * How thick the enemies stand (2026-12-25, asked: "in some dungeons or POIs the enemy density is too high and can be frustrating";
 * the numbers and the why: data/crowdTuning.ts; docs/LEVEL_DESIGN.md). Read from the data and the plan: no room, no place and no stretch of
 * land brings more of them to one fight than its measure, and none is left empty for it.
 */
import { describe, expect, it } from 'vitest';
import { CROWD, crowdMost, crowdWeight, guardMost } from '../src/data/crowdTuning';
import { DUNGEONS, type DungeonDef } from '../src/data/dungeons';
import { getEntity } from '../src/data/registry';
import { REGIONS } from '../src/data/regions';
import { ofTheLand, thinLand } from '../src/world/crowds';
import { isSpread } from '../src/world/openGround';
import { layoutDungeon } from '../src/world/dungeonKit';
import type { SpawnPoint } from '../src/world/placements';
import { regionPlan } from '../src/world/regionPlan';

type RoomDef = DungeonDef['rooms'][number];
const held = (r: RoomDef): string[] => [...(r.spawns ?? []), ...(r.lurk ?? [])];
const isGreater = (id: string): boolean => getEntity(id)!.tier === 'greater' && !getEntity(id)!.hidden;
const weigh = (ids: readonly string[]): number => ids.reduce((sum, id) => sum + crowdWeight(getEntity(id)!), 0);

/** The longest run of rooms that hold anyone, over every way in from the door: the tree's doorways and the open links both ways, a drop down. */
function longestRun(def: DungeonDef): { run: number; way: string[] } {
  const laid = layoutDungeon(def, { x: 0, z: 0 }, 0);
  const next = new Map(laid.rooms.map((r) => [r.def.id, [] as string[]]));
  for (const door of laid.doors) {
    if (!door.b || door.link?.kind === 'shortcut') continue; // (a shortcut is opened from beyond: by then the way to it has been fought through)
    next.get(door.a.def.id)!.push(door.b.def.id);
    if (door.link?.kind !== 'drop') next.get(door.b.def.id)!.push(door.a.def.id);
  }
  const holds = new Set(def.rooms.filter((r) => held(r).length).map((r) => r.id));
  let best: string[] = [];
  const walk = (at: string, seen: ReadonlySet<string>, run: string[]): void => {
    const now = holds.has(at) ? [...run, at] : [];
    if (now.length > best.length) best = now;
    for (const to of next.get(at)!) if (!seen.has(to)) walk(to, new Set([...seen, to]), now);
  };
  walk(def.rooms[0].id, new Set([def.rooms[0].id]), []);
  return { run: best.length, way: best };
}

describe("the dungeons' rooms (what stands in them and what lies in wait)", () => {
  it('hold two at most where one can only go on or back, and three in a hall; of the greater, one and two', () => {
    for (const d of DUNGEONS) {
      for (const r of d.rooms) {
        const [ids, hall] = [held(r), r.kind === 'hall'];
        expect(ids.length, `${d.id}/${r.id}, a ${r.kind}`).toBeLessThanOrEqual(hall ? CROWD.room.hall : CROWD.room.narrow);
        expect(ids.filter(isGreater).length, `${d.id}/${r.id}, a ${r.kind}: greater ones`).toBeLessThanOrEqual(hall ? CROWD.room.greaterHall : CROWD.room.greaterNarrow);
      }
    }
  });

  it('leave a quiet room after every two that hold anyone, whichever way one goes', () => {
    for (const d of DUNGEONS) {
      const { run, way } = longestRun(d);
      expect(run, `${d.id}: ${way.join(' > ')}`).toBeLessThanOrEqual(CROWD.room.inARow);
    }
  });

  it("hold no more, two side by side, than their region's measure: what is struck in the one calls the other", () => {
    for (const d of DUNGEONS) {
      for (const door of layoutDungeon(d, { x: 0, z: 0 }, 0).doors) {
        if (!door.b || door.link?.kind === 'shortcut') continue;
        const [here, there] = [held(door.a.def), held(door.b.def)];
        if (here.length && there.length) expect(weigh([...here, ...there]), `${d.id}: ${door.a.def.id} and ${door.b.def.id}`).toBeLessThanOrEqual(crowdMost(d.region));
      }
    }
  });

  it('are peopled still: three rooms in ten at the least hold someone, and two enemies to five rooms', () => {
    for (const d of DUNGEONS) {
      const n = d.rooms.reduce((sum, r) => sum + held(r).length, 0);
      expect(n / d.rooms.length, d.id).toBeGreaterThanOrEqual(0.4);
      expect(d.rooms.filter((r) => held(r).length).length / d.rooms.length, d.id).toBeGreaterThanOrEqual(0.3);
    }
  });
});

describe('the open land and its places', () => {
  const plans = REGIONS.map((region) => ({ region, posts: [...regionPlan(region).spawns.values()].flat() }));

  it("a place's own guard is no heavier than a guard's measure, which is less than its region's (2026-12-27)", () => {
    for (const { region } of plans) expect(guardMost(region.id), region.id).toBeLessThan(crowdMost(region.id));
    for (const { region, posts } of plans) {
      const guards = new Map<string, string[]>();
      for (const s of posts) if (s.id.startsWith('poi:')) guards.set(s.id.split(':')[1], [...(guards.get(s.id.split(':')[1]) ?? []), s.entity]);
      for (const [place, ids] of guards) expect(weigh(ids), `${region.id}, ${place}: ${ids.join(', ')}`).toBeLessThanOrEqual(guardMost(region.id));
    }
  });

  it('nor does any post of the land\'s come to help it', () => {
    for (const { region, posts } of plans) {
      for (const s of posts.filter((o) => o.id.startsWith('poi:'))) {
        const about = posts.filter((o) => Math.hypot(o.at.x - s.at.x, o.at.z - s.at.z) <= CROWD.reach);
        const own = about.filter((o) => !ofTheLand(o));
        expect(weigh(about.map((o) => o.entity)), `${region.id}, about ${s.id}: ${about.map((o) => o.id).join(', ')}`).toBeLessThanOrEqual(Math.max(guardMost(region.id), weigh(own.map((o) => o.entity))));
      }
    }
  });

  it("no post of the land's brings more than that within a call of it, nor twice as many within the reach a fight is carried to", () => {
    for (const { region, posts } of plans) {
      for (const s of posts.filter(ofTheLand)) {
        for (const [reach, most] of [[CROWD.reach, crowdMost(region.id)], [CROWD.wide, crowdMost(region.id) * CROWD.wider]] as const) {
          const about = posts.filter((o) => Math.hypot(o.at.x - s.at.x, o.at.z - s.at.z) <= reach);
          expect(weigh(about.map((o) => o.entity)), `${region.id}, within ${reach} m of ${s.id}: ${about.map((o) => o.id).join(', ')}`).toBeLessThanOrEqual(most);
        }
      }
    }
  });

  it('nor do two places whose guards stand so near', () => {
    for (const { region, posts } of plans) {
      const guards = posts.filter((s) => s.id.startsWith('poi:'));
      for (const s of guards) {
        const about = guards.filter((o) => Math.hypot(o.at.x - s.at.x, o.at.z - s.at.z) <= CROWD.wide);
        expect(weigh(about.map((o) => o.entity)), `${region.id}, about ${s.id}: ${about.map((o) => o.id).join(', ')}`).toBeLessThanOrEqual(guardMost(region.id) * CROWD.wider);
      }
    }
  });

  it('few of its posts are left out for it, and those that stay keep their ids (the open ground\'s own, laid after them: openGround.test.ts)', () => {
    for (const { region, posts } of plans) {
      const ids = posts.filter((s) => ofTheLand(s) && !isSpread(s)).map((s) => Number(s.id.split(':')[2]));
      if (!ids.length) continue; // (the Stairs of Slumber have no land)
      expect(new Set(ids).size, region.id).toBe(ids.length);
      expect(ids.length / (Math.max(...ids) + 1), region.id).toBeGreaterThan(0.75); // (the piping dark, where nearly all are great, loses the most: a quarter)
    }
  });
});

describe('thinLand', () => {
  const hub = REGIONS.find((r) => r.id === 'hub')!;
  const post = (id: string, entity: string, x: number): SpawnPoint => ({ id, entity, at: { x, z: 0, yaw: 0 } }) as SpawnPoint;
  const left = (posts: SpawnPoint[]): string[] => (thinLand(hub, posts), posts.map((s) => s.id));
  const some = (n: number, entity: string, x = 0): SpawnPoint[] => Array.from({ length: n }, (_, k) => post(`p:hub:${k}`, entity, x + k));

  it('keeps the first of a crowd, as many as the measure lets stand together', () => {
    expect(left(some(5, 'ghoul'))).toEqual(['p:hub:0', 'p:hub:1', 'p:hub:2']);
  });

  it('counts a swarm half and a greater creature twice', () => {
    expect(left(some(7, 'rat_swarm'))).toHaveLength(6);
    expect(left(some(3, 'mi_go'))).toEqual(['p:hub:0']);
  });

  it("counts about a place's guard by the guard's own measure, less than the land's", () => {
    expect(left([...some(2, 'ghoul'), post('poi:den:0', 'ghoul', 3), post('poi:den:1', 'ghoul', 4)])).toEqual(['poi:den:0', 'poi:den:1']);
    expect(left([...some(2, 'ghoul'), post('poi:den:0', 'ghoul', 3)])).toEqual(['p:hub:0', 'poi:den:0']);
  });

  it("leaves a place's guard as it stands, wherever it comes in the list, and the land gives way to it", () => {
    expect(left([...some(2, 'ghoul'), post('poi:den:0', 'ghoul', 3), post('poi:den:1', 'ghoul', 4), post('poi:den:2', 'ghoul', 5)])).toEqual(['poi:den:0', 'poi:den:1', 'poi:den:2']);
  });

  it('sees no crowd past a call', () => {
    const [here, there] = [some(3, 'ghoul'), some(3, 'ghoul', CROWD.reach * 2).map((s, k) => ({ ...s, id: `p:hub:${k + 3}` }))];
    expect(left([...here, ...there])).toHaveLength(6);
  });

  it('nor lets one between two crowds join them: neither may pass the measure by it', () => {
    const row = [post('p:hub:0', 'ghoul', 0), post('p:hub:1', 'ghoul', 1), post('p:hub:2', 'ghoul', 2), post('p:hub:3', 'ghoul', 15)]; // the last is within a call of the first three
    expect(left(row)).toEqual(['p:hub:0', 'p:hub:1', 'p:hub:2']);
  });
});
