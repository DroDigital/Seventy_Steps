/**
 * Those who wait, in the running game (2026-12-28; systems/placeFolk.ts, npcLife.ts, npcs.ts, overheard.ts, pois.ts, population.ts): set down as
 * one comes near and moved on when nobody looks; turned to whoever comes, where they heed; leaving off for a fight close by; silent while one is
 * hunted; and what they leave behind at their place once they have been helped. Tried on one who is only here, with company at his side, at a
 * place that has a guard, and on Ed.
 */
import { describe, expect, it, vi } from 'vitest';
import type { PlacePerson } from '../src/data/placePeople';

const PLACE = 'arkham_brown_jenkin';
const guest = vi.hoisted(() => ({
  id: 'guest', name: 'Obed Nobody', title: 'Who Is Only Here', tale: { title: 'None', stages: [] }, quest: 'none_of_his',
  region: 'arkham',
  at: [
    { poi: 'arkham_brown_jenkin', spot: [11, 4.7], told: 'moved' }, // once this has been told he stands by the way in
    { poi: 'arkham_brown_jenkin', spot: [9.8, -0.3], untold: 'gone' }, // and until he has gone for good, by its heart
  ],
  body: { kind: 'person', look: { coat: 'black', hat: 'fedora', hair: 'grey' } },
  act: { kind: 'whittle', heeds: true },
  hail: 'Somebody by the burrow',
  light: 'lantern',
  topics: [{ lines: ['There is nothing the matter.'] }],
  mutters: ['One.', 'Two.', 'Three.'],
  hush: { told: 'helped' },
  quietAfter: { told: 'helped' },
  placeSays: [{ told: 'helped', line: 'The burrow is empty.' }],
  leads: [{ by: 'operator', asks: [], after: [] }],
  asks: { inquiries: [], questions: [] },
  company: [
    { id: 'guest_dog', name: 'The Dog', title: '', topics: [], at: [{ poi: 'arkham_brown_jenkin', spot: [9.8, 1.4], untold: ['moved', 'gone'] }], body: { kind: 'creature', of: 'ghoul' }, act: { kind: 'still', calm: true } },
  ],
}));

vi.mock('../src/data/placePeople', async (orig) => {
  const real = await orig<typeof import('../src/data/placePeople')>();
  const PLACE_PEOPLE = [...real.PLACE_PEOPLE, guest as unknown as PlacePerson];
  const PLACE_COMPANY = PLACE_PEOPLE.flatMap((p) => p.company ?? []);
  const placePerson = (id: string) => PLACE_PEOPLE.find((p) => p.id === id);
  const placeCompany = (id: string) => PLACE_COMPANY.find((c) => c.id === id);
  return { ...real, PLACE_PEOPLE, PLACE_COMPANY, placePerson, placeCompany, isPlaceFolk: (id: string) => !!placePerson(id) || !!placeCompany(id) };
});

const { wrapAngle, yawOf } = await import('../src/core/geom');
const { quietKey } = await import('../src/data/outsideKeys');
const { OWN_ACTS } = await import('../src/data/ownActs');
const { MUTTER, PLACE_FOLK, WARY } = await import('../src/data/peopleTuning');
const { HEARD, POI, SIM } = await import('../src/data/tuning');
const { PLACE_PEOPLE } = await import('../src/data/placePeople');
const { DEMO } = await import('../src/systems/demo');
const { spawnCreature } = await import('../src/systems/creatures');
const { createWorldGame } = await import('../src/systems/game');
const { actFor } = await import('../src/systems/actFor');
const { actOf, atAct, npcLife, waryOf } = await import('../src/systems/npcLife');
const { npcEntity, talk } = await import('../src/systems/npcs');
const { overheardSystem } = await import('../src/systems/overheard');
const { folkSystem, standing, stoodAt } = await import('../src/systems/placeFolk');
const { parseSave, snapshot } = await import('../src/systems/save');
const { personSpot, personSpots } = await import('../src/world/personAt');
const { poiSite } = await import('../src/world/poiSites');
const { regionPlan } = await import('../src/world/regionPlan');
const { REGIONS } = await import('../src/data/regions');
const { creatureOf, goTo, record, run, sendAway } = await import('./worldHelpers');

type Game = ReturnType<typeof createWorldGame>;
const entity = (g: Game, id: string) => [...standing(g)].find(([, who]) => who === id)?.[0];
const DT = 1 / SIM.hz;

/** The investigator `d` metres before `id`, on the side one comes from, turned to them, and they set down. */
function by(id: string, d = 3, g = createWorldGame()): { g: Game; e: number } {
  const spot = personSpot(id, g)!;
  const site = poiSite(spot.poi)!;
  const yaw = Math.cos(spot.yaw - site.yaw) < 0 ? site.yaw : spot.yaw;
  goTo(g, spot.x + Math.sin(yaw) * d, spot.z + Math.cos(yaw) * d, yaw + Math.PI);
  folkSystem(g, 'arkham');
  return { g, e: entity(g, id)! };
}
const life = (g: Game, seconds: number): void => {
  for (let i = 0; i < seconds * SIM.hz; i++) (g.frame++, npcLife(g, DT));
};
const yaw = (g: Game, e: number): number => g.ecs.c.transform.get(e)!.yaw;
/** How far `e` is turned from (x, z). */
const off = (g: Game, e: number, at: { x: number; z: number }): number => {
  const p = g.ecs.c.transform.get(e)!.pos;
  return Math.abs(wrapAngle(yawOf(at.x - p.x, at.z - p.z) - yaw(g, e)));
};
/** A ghoul upon the investigator, `d` metres from `e`. */
function foeBy(g: Game, e: number, d: number): number {
  const p = g.ecs.c.transform.get(e)!.pos;
  const f = spawnCreature(g, 'ghoul', { x: p.x + d, z: p.z, yaw: 0 })!;
  Object.assign(g.ecs.c.brain.get(f)!, { state: 'engage', target: g.player.id });
  return f;
}

describe('those who wait, in the running game', () => {
  it('are set down with whoever is in their picture; one who has nothing to say is nobody to speak with', () => {
    const { g, e } = by('guest');
    const dog = entity(g, 'guest_dog')!;
    expect(g.ecs.c.npc.get(e)).toBe('guest');
    expect(npcEntity(g, 'guest')).toBe(e);
    expect(g.ecs.c.npc.has(dog)).toBe(false);
    expect(g.ecs.c.model.get(dog)).toBe('creature:ghoul');
    expect(g.ecs.c.brain.has(dog) || g.ecs.c.health.has(dog)).toBe(false);
    expect(actFor('guest', g)).toMatchObject({ kind: 'whittle', heeds: true, post: { fixture: 'none' } });
    expect(actFor('guest'), 'without a game nobody can say where he stands').toBeUndefined();
  });

  it('have a lamp by them where they are to have one, and the land gives up its posts there and no guard', () => {
    const plan = regionPlan(REGIONS.find((r) => r.id === 'arkham')!);
    for (const spot of personSpots('guest')) {
      const lamps = [...plan.props.values()].flat().filter((p) => p.set?.id === 'swp_lantern' && Math.hypot(p.x - spot.x, p.z - spot.z) < 1);
      expect(lamps, `place ${spot.n}`).toHaveLength(1);
    }
    expect([...plan.spawns.values()].flat().filter((s) => s.id.startsWith(`poi:${PLACE}:`))).toHaveLength(poiSite(PLACE)!.def.foes!.n);
  });

  it('go on to their next place when nobody sees it, and never under his eyes or in the middle of a word', () => {
    const { g, e } = by('guest', 8);
    g.overworld!.told.add('moved');
    for (let i = 0; i < 5; i++) folkSystem(g, 'arkham');
    expect(entity(g, 'guest'), 'taken away in plain sight').toBe(e);
    expect(stoodAt(g, 'guest')!.n).toBe(1);
    expect(personSpot('guest', g)!.n, 'where he is due').toBe(0);
    const spot = stoodAt(g, 'guest')!;
    goTo(g, spot.x + PLACE_FOLK.unseen + 12, spot.z);
    g.player.listening = e;
    folkSystem(g, 'arkham');
    expect(entity(g, 'guest'), 'taken away while he speaks').toBe(e);
    g.player.listening = null;
    folkSystem(g, 'arkham');
    folkSystem(g, 'arkham');
    expect(stoodAt(g, 'guest')!.n).toBe(0);
    expect([...standing(g)].filter(([, id]) => id === 'guest')).toHaveLength(1);
    expect(entity(g, 'guest_dog'), 'whose place is over').toBeUndefined();
    g.overworld!.told.delete('moved');
    g.overworld!.told.add('gone');
    folkSystem(g, 'arkham');
    expect(entity(g, 'guest'), 'gone for good').toBeUndefined();
  });

  it('are not there in the demo beyond its lands, and are in it', () => {
    const g = createWorldGame({ demo: true });
    expect(entity(by('guest', 5, g).g, 'guest'), 'Arkham is in it').toBeDefined();
    const far = PLACE_PEOPLE.find((p) => !DEMO.regions.has(p.region) && personSpot(p.id, g))!;
    const spot = personSpot(far.id, g)!;
    const near = (h: Game): number | undefined => {
      Object.assign(h.ecs.c.transform.get(h.player.id)!.pos, { x: spot.x + 5, z: spot.z }); // (however one came there: the demo itself lets nobody)
      folkSystem(h, far.region);
      return entity(h, far.id);
    };
    expect(near(g), `${far.id} is not`).toBeUndefined();
    expect(near(createWorldGame()), `${far.id} is there in the whole game`).toBeDefined();
  });

  it('heed whoever comes near, and take up what they were at once one has gone', () => {
    const { g, e } = by('guest', 20);
    life(g, 0.5);
    expect(actOf(g, e)).toBe('whittle');
    const p = g.ecs.c.transform.get(e)!.pos;
    const home = yaw(g, e);
    const side = { x: p.x + Math.cos(home) * 3, z: p.z - Math.sin(home) * 3 };
    goTo(g, side.x, side.z);
    let last = yaw(g, e);
    let most = 0;
    for (let i = 0; i < 150; i++) {
      life(g, DT);
      most = Math.max(most, Math.abs(wrapAngle(yaw(g, e) - last)));
      last = yaw(g, e);
    }
    expect(off(g, e, side), 'turned to the one who came').toBeLessThan(0.1);
    expect(actOf(g, e), 'left off').toBeNull();
    expect(most, 'radians in one step: a snap').toBeLessThan(0.08);
    goTo(g, p.x + 30, p.z);
    life(g, 3);
    expect(Math.abs(wrapAngle(yaw(g, e) - home))).toBeLessThan(0.1);
    expect(actOf(g, e)).toBe('whittle');
  });

  it('come round to one who speaks with them at their own pace, and heed nobody else, where the act is made for them alone', () => {
    const { g, e } = by('ed', 2);
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const home = yaw(g, e);
    life(g, 2);
    expect(Math.abs(wrapAngle(yaw(g, e) - home)), 'he does not look round').toBeLessThan(0.01);
    expect(atAct(g, e)).toBe(true);
    g.player.listening = e;
    const half = Math.PI / OWN_ACTS.ed![0]!.comes / 2;
    life(g, half);
    expect(off(g, e, me), 'half round').toBeGreaterThan(0.6);
    life(g, 3);
    expect(off(g, e, me)).toBeLessThan(0.05);
    g.player.listening = null;
    life(g, OWN_ACTS.ed![0]!.stays * 0.8);
    expect(off(g, e, me), 'a moment longer').toBeLessThan(0.05);
    life(g, 5);
    expect(Math.abs(wrapAngle(yaw(g, e) - home))).toBeLessThan(0.05);
  });

  it('leave off for a foe that is fighting near them, whoever they are, and look at it; the calm go on', () => {
    const { g, e } = by('guest', 12);
    life(g, 0.5);
    const far = foeBy(g, e, WARY.foe + 3);
    life(g, 1);
    expect(waryOf(g, e), 'too far off').toBeNull();
    g.ecs.despawn(far);
    const f = foeBy(g, e, 6);
    life(g, 2);
    expect(actOf(g, e)).toBeNull();
    expect(off(g, e, g.ecs.c.transform.get(f)!.pos)).toBeLessThan(0.1);
    g.ecs.despawn(f);
    life(g, WARY.settle * 0.8);
    expect(actOf(g, e), 'still looking that way').toBeNull();
    life(g, 3);
    expect(actOf(g, e)).toBe('whittle');
    // One of the fifteen, at his sign.
    const his = npcEntity(g, 'zadok')!;
    const p = g.ecs.c.transform.get(his)!.pos;
    goTo(g, p.x + 12, p.z);
    life(g, 1);
    const at = { ...g.ecs.c.transform.get(his)!.pos };
    const near = foeBy(g, his, 5);
    life(g, 2);
    expect(off(g, his, g.ecs.c.transform.get(near)!.pos)).toBeLessThan(0.1);
    expect(actOf(g, his)).toBeNull();
    expect(g.ecs.c.transform.get(his)!.pos.x, 'he steps nowhere').toBeCloseTo(at.x, 3);
    // Ed knocks on.
    const ed = by('ed', 10);
    foeBy(ed.g, ed.e, 4);
    life(ed.g, 2);
    expect(atAct(ed.g, ed.e)).toBe(true);
    expect(waryOf(ed.g, ed.e)).toBeNull();
  });

  it('say nothing while one is hunted, and are none the worse for having been asked', () => {
    const { g, e } = by('guest', 2);
    const [refused, said] = [record(g, 'TalkRefused'), record(g, 'Talked')];
    const f = foeBy(g, e, 5);
    talk(g, 'guest');
    expect(refused).toEqual([{ npc: 'guest', why: 'hunted' }]);
    expect(said).toHaveLength(0);
    expect(g.overworld!.met.has('guest')).toBe(false);
    expect(g.player.listening).toBeNull();
    talk(g, 'operator');
    expect(said, 'behind a door it is as it was').toHaveLength(1);
    g.ecs.despawn(f);
    talk(g, 'guest');
    expect(said).toHaveLength(2);
    expect(g.overworld!.met.has('guest')).toBe(true);
  });

  it('mutter under what one sees until they are known, then under their name, and are still once they have been helped', () => {
    const { g } = by('guest', 3);
    const heard = record(g, 'Overheard');
    const listen = (frames: number): void => {
      for (let i = 0; i < frames; i++) (g.frame++, sendAway(g), overheardSystem(g));
    };
    listen(HEARD.look * 2);
    expect(heard.map((h) => h.name)).toEqual(['Somebody by the burrow']);
    expect(guest.mutters).toContain(heard[0]!.text);
    g.overworld!.met.add('guest');
    listen(HEARD.every + HEARD.look);
    expect(heard.map((h) => h.name)).toEqual(['Somebody by the burrow', 'Obed Nobody']);
    g.overworld!.told.add('helped');
    listen(HEARD.every + HEARD.look * 2);
    expect(heard).toHaveLength(2);
  });

  it("are still for some seconds after their place's own words", () => {
    const g = createWorldGame();
    const site = poiSite(PLACE)!;
    goTo(g, site.x + 400, site.z);
    run(g, 2);
    const spoke = record(g, 'PoiFound');
    const heard: number[] = [];
    g.events.on('Overheard', () => heard.push(g.frame));
    by('guest', 3, g);
    let at = 0;
    for (let i = 0; i < SIM.hz * 12 && !heard.length; i++) {
      sendAway(g);
      run(g, 1);
      if (spoke.length && !at) at = g.frame;
    }
    expect(at, 'the place spoke').toBeGreaterThan(0);
    expect(heard.length).toBe(1);
    expect(heard[0]! - at).toBeGreaterThanOrEqual(MUTTER.afterPlace * SIM.hz - 1);
  });

  it('leave their place quiet once they have been helped: its guard comes back no more, and it says so', () => {
    const { g } = by('guest', 3);
    const guard = (): number => [...g.overworld!.alive.keys()].filter((id) => id.startsWith(`poi:${PLACE}:`)).length;
    run(g, 60);
    const n = poiSite(PLACE)!.def.foes!.n;
    expect(guard() + [...g.overworld!.killed].filter((id) => id.startsWith(`poi:${PLACE}:`)).length, 'its guard is there').toBe(n);
    expect(creatureOf(g, `poi:${PLACE}:0`)).toBeDefined();
    // Killed, and the night gone on: they are there again.
    sendAway(g);
    g.overworld!.killed.clear();
    run(g, 60);
    expect(guard()).toBe(n);
    sendAway(g);
    g.overworld!.killed.clear();
    g.overworld!.told.add('helped');
    folkSystem(g, 'arkham');
    expect(g.overworld!.told.has(quietKey(PLACE))).toBe(true);
    run(g, 60);
    expect(guard(), 'after a rest').toBe(0);
    const again = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    const at = personSpot('guest', again)!;
    goTo(again, at.x + 6, at.z);
    run(again, 60);
    expect([...again.overworld!.alive.keys()].filter((id) => id.startsWith(`poi:${PLACE}:`)), 'after a load').toHaveLength(0);
    // Coming back to it later, the place says what has changed.
    const said = record(g, 'PoiAgain');
    g.ecs.c.health.get(g.player.id)!.immortal = true;
    goTo(g, at.x + 400, at.z);
    run(g, 60);
    g.frame += SIM.hz * 60 * 10;
    goTo(g, at.x + 3, at.z);
    run(g, 90);
    expect(said.map((s) => s.line)).toEqual(['The burrow is empty.']);
  }, 60_000);

  it('are looked for no farther off than their place', () => {
    const { g } = by('guest', 3);
    const spot = stoodAt(g, 'guest')!;
    const fresh = createWorldGame();
    goTo(fresh, spot.x + POI.range + 5, spot.z);
    run(fresh, 40);
    expect(entity(fresh, 'guest')).toBeUndefined();
    goTo(fresh, spot.x + POI.range - 10, spot.z);
    run(fresh, 40);
    expect(entity(fresh, 'guest')).toBeDefined();
  });
});
