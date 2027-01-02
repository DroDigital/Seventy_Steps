import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { wrapAngle } from '../src/core/geom';
import { CLAIM_GRASS } from '../src/data/claimLens';
import { CLAIM } from '../src/data/claimScene';
import { CLAIM_AWAY, CLAIM_LEAVES, CLAIM_WHEN } from '../src/data/claimWhen';
import { FREE_MOUNT, MOUNT_QUEST } from '../src/data/mounts';
import { CLAIM as SEEN, LOOKED_AWAY } from '../src/data/outsideKeys';
import { QUESTS } from '../src/data/quests';
import { PLAYER, SIM } from '../src/data/tuning';
import { claimHand, claimNears, claimNow } from '../src/systems/claim';
import { phaseOf } from '../src/systems/clock';
import { isSheltered, type Game } from '../src/systems/components';
import { stepGame } from '../src/systems/game';
import { spawnCreature } from '../src/systems/creatures';
import type { GameEvents } from '../src/systems/gameEvents';
import { toggleMount } from '../src/systems/mounts';
import { snapshot } from '../src/systems/save';
import { claimPlace, opens, standsApart } from '../src/world/claimPlace';
import { poiSitesOf } from '../src/world/poiSites';
import { outside, until } from './claimKit';
import { goTo, record, run } from './worldHelpers';

/**
 * When the thing in the night sky comes, and what it leaves (2027-01-02; docs/OUTSIDENESS.md 4.2, 4.3; systems/claim.ts). How it looks is tests/claimSky.test.ts', how it is played
 * tests/claimScene.test.ts'.
 */
const minutes = (g: Game, n: number): void => void (g.overworld!.tally.frames = Math.round(n * 60 * SIM.hz));
const phase = (g: Game): number => phaseOf(g.frame / SIM.hz);
const me = (g: Game) => g.ecs.c.transform.get(g.player.id)!;

/** Sits him in the saddle of the grey, which he has earned. */
function rides(g: Game): void {
  g.overworld!.quests.set(MOUNT_QUEST, QUESTS[MOUNT_QUEST]!.stages.length);
  g.player.mount.active = FREE_MOUNT;
}

/** Nobody is about him; `seconds`: and nobody comes, which in Arkham they do before long. */
function alone(g: Game, seconds = 0): void {
  for (let s = 0; s <= seconds; s++) {
    for (const id of [...g.ecs.c.brain.keys()]) if (id !== g.player.id) g.ecs.despawn(id);
    if (s < seconds) run(g, SIM.hz);
  }
}

/** It draws in about him until the silence falls: for how many seconds. `goes`: how far he is moved at every step. */
function drawsIn(g: Game, goes = { x: 0, z: 0 }): number {
  let near = -1;
  for (let i = 0; i < 90 * SIM.hz && !g.overworld!.claiming; i++) {
    if (i % SIM.hz === 0) alone(g);
    const { pos } = me(g);
    Object.assign(pos, { x: pos.x + goes.x, z: pos.z + goes.z });
    run(g, 1);
    near = Math.max(near, claimNears(g));
  }
  return near;
}

/** A street in Arkham where the lens can stand and see it over the roofs, and not the whole of it; nobody else is in it. */
function intoTheStreet(g: Game): void {
  goTo(g, -72.1, 214, 0);
  alone(g);
  const place = claimPlace(g.world, me(g).pos);
  expect([opens(place), place.wide]).toEqual([true, false]);
}

describe('when the thing in the night sky comes', () => {
  // (a minute and a quarter of the game, which takes half a minute where the machine has other work besides: 2027-01-02)
  it('not in the first minutes, nor before he has met anything; then, once it has been quiet about him, it sets out, and can be heard to come', { timeout: 90_000 }, () => {
    const g = outside();
    minutes(g, CLAIM_WHEN.first - 1);
    run(g, (CLAIM_WHEN.calm + 4) * SIM.hz);
    expect(g.overworld!.claiming).toBeUndefined();
    minutes(g, CLAIM_WHEN.first);
    g.overworld!.tally.kills = 0;
    run(g, (CLAIM_WHEN.calm + 4) * SIM.hz);
    expect(g.overworld!.claiming).toBeUndefined();
    g.overworld!.tally.kills = 1;
    const coming = record(g, 'Claiming');
    expect(claimNears(g)).toBe(-1);
    const near: number[] = [];
    while (!g.overworld!.claiming && near.length < 60 * SIM.hz) near.push((run(g, 1), claimNears(g)));
    const out = near.findIndex((x) => x >= 0);
    expect(out / SIM.hz).toBeLessThan(CLAIM_WHEN.calm + 1);
    const took = (near.length - 1 - out) / SIM.hz; // (and then the next look at where he stands, which is every third step)
    expect(took).toBeGreaterThan(CLAIM_WHEN.comes - 0.03);
    expect(took).toBeLessThan(CLAIM_WHEN.comes + 0.1);
    for (let i = out + 1; i < near.length - 1; i++) expect(near[i]! - near[i - 1]!).toBeCloseTo(1 / SIM.hz, 6);
    expect(near.at(-1)).toBe(-1); // (it is there)
    expect(coming).toEqual([{ bearing: CLAIM.bearing }]);
  });

  it('and when it is over nothing sets out any more: the night has its own sounds again, and keeps them (heard in the running game, 2027-01-02: the crickets stayed close about him for good)', () => {
    const g = outside();
    expect(claimNow(g, true)).toBe(true);
    until(g, 'hush');
    until(g, 'scene');
    g.overworld!.claiming!.t = CLAIM.seconds - 0.5;
    run(g, 2 * SIM.hz);
    expect([g.overworld!.claiming, g.overworld!.told.has(SEEN)]).toEqual([undefined, true]);
    for (let i = 0; i < 20; i++) {
      run(g, SIM.hz);
      expect(claimNears(g)).toBe(-1);
    }
  });

  it('drawn in, it waits for him to be on his way to where the whole of the sky is, for so long and no longer; later in the journey it waits for nothing', { timeout: 120_000 }, () => {
    const [full, most] = [CLAIM_WHEN.comes, CLAIM_WHEN.comes + CLAIM_WHEN.draws];
    const street = outside();
    minutes(street, CLAIM_WHEN.first + 1);
    intoTheStreet(street);
    expect(drawsIn(street)).toBeCloseTo(most, 0); // (he stands between houses)
    const roads = outside();
    minutes(roads, CLAIM_WHEN.first + 1);
    intoTheStreet(roads);
    while (claimNears(roads) < full + 1) alone(roads, 1);
    goTo(roads, -66, 256, 0); // a road that leads out into the open
    alone(roads);
    expect(drawsIn(roads, { x: -PLAYER.walkSpeed / SIM.hz, z: 0 })).toBeLessThan(full + 6);
    const { pos } = me(roads);
    expect([pos.x > -90, claimPlace(roads.world, pos).wide]).toEqual([true, false]); // (he is not there yet...)
    while (roads.overworld!.claiming!.stage === 'hush') {
      if (roads.overworld!.claiming!.stops < 0) pos.x -= PLAYER.walkSpeed / SIM.hz;
      run(roads, 1);
    }
    expect(roads.overworld!.claiming!.place!.wide).toBe(true); // (...but he is when it ends)
    const late = outside();
    minutes(late, CLAIM_WHEN.saddle);
    intoTheStreet(late);
    expect(drawsIn(late)).toBeCloseTo(full, 0);
  });

  it('where the silence ends between houses it goes by unseen, once: the crickets go on, and a minute later it sets out again, and takes what there is', { timeout: 90_000 }, () => {
    const g = outside();
    const home = { ...me(g).pos };
    minutes(g, CLAIM_WHEN.first + 1);
    const broken = record(g, 'ClaimBroken');
    until(g, 'hush');
    intoTheStreet(g);
    const silent = until(g, undefined);
    expect(silent).toBeGreaterThan(CLAIM_WHEN.hush[0] + CLAIM_WHEN.seeks - 1.5);
    expect([broken, g.overworld!.told.has(SEEN)]).toEqual([[{ passed: true }], false]);
    goTo(g, home.x, home.z, 0);
    run(g, (CLAIM_WHEN.calm + 6) * SIM.hz);
    expect(claimNears(g)).toBe(-1); // (not yet: he has just told himself that it was nothing)
    g.frame += (CLAIM_WHEN.again - CLAIM_WHEN.calm - 6) * SIM.hz;
    until(g, 'hush');
    intoTheStreet(g);
    until(g, 'scene');
    expect([broken.length, g.overworld!.claiming!.place!.wide]).toEqual([1, false]);
  });

  it('the night runs on in sight, evenly, to the hour at which the point has come up, and then it stands', () => {
    const g = outside();
    expect(claimNow(g)).toBe(true);
    const began = phase(g);
    let [last, most, gone] = [began, 0, 0];
    while (g.overworld!.claiming?.stage === 'hush') {
      stepGame(g, emptyInput());
      const went = (phase(g) - last + 1) % 1;
      [last, most, gone] = [phase(g), Math.max(most, went), gone + went];
    }
    expect(gone).toBeGreaterThan(CLAIM_WHEN.runs - 0.01); // (the stars were seen to go)
    expect(phase(g)).toBeCloseTo(CLAIM_WHEN.hour, 3);
    expect(most).toBeLessThan(0.006); // no step of it is a jump: two degrees of the sky at the most
    run(g, 20 * SIM.hz);
    expect(phase(g)).toBeCloseTo(CLAIM_WHEN.hour, 3);
  });

  it('whatever weather there was has gone by then', () => {
    const g = outside();
    g.overworld!.region = 'arkham';
    Object.assign(g.overworld!.weather, { kind: 'storm', want: 'storm', amount: 1, until: g.frame + 1e6 });
    claimNow(g);
    until(g, 'scene');
    expect(g.overworld!.weather).toMatchObject({ kind: 'clear', amount: 0 });
  });

  it('nothing reaches him in it; what hunts about him stands, and turns to the southeast', () => {
    const g = outside();
    const { pos } = me(g);
    const foe = spawnCreature(g, 'ghoul', { x: pos.x + 9, z: pos.z, yaw: 0 })!;
    claimNow(g);
    const from = { ...g.ecs.c.transform.get(foe)!.pos };
    until(g, 'scene');
    expect(isSheltered(g)).toBe(true);
    const it = g.ecs.c.transform.get(foe)!;
    expect(Math.hypot(it.pos.x - from.x, it.pos.z - from.z)).toBeLessThan(0.6);
    expect(Math.abs(wrapAngle(it.yaw - CLAIM.bearing))).toBeLessThan(0.1);
  });

  it('he may walk while the silence falls, and at its end his feet stand of themselves', () => {
    const g = outside();
    claimNow(g);
    const walks = { ...emptyInput(), moveY: 1 };
    expect(claimHand(g, walks).moveY).toBe(1);
    const now = g.overworld!.claiming!;
    now.t = now.lasts - 0.3;
    now.stops = now.t - 1;
    expect(claimHand(g, walks).moveY).toBeLessThan(0.5);
    expect(claimHand(g, { ...walks, pressed: { ...walks.pressed, light: true } }).pressed.light).toBe(false);
  });

  it('not under a roof, in a talk or in the saddle; a door that he goes in by breaks it off, and then it comes again without another night', () => {
    const g = outside();
    minutes(g, 10);
    rides(g);
    run(g, 25 * SIM.hz);
    expect([g.overworld!.claiming, g.player.mount.active]).toEqual([undefined, 'grey']);
    toggleMount(g);
    run(g, (CLAIM_WHEN.calm + CLAIM_WHEN.comes / 2) * SIM.hz);
    expect(claimNears(g)).toBeGreaterThan(1);
    g.player.listening = 1; // (somebody speaks to him while it comes: it goes back)
    run(g, CLAIM_WHEN.looks + 1);
    expect([claimNears(g), g.overworld!.claiming]).toEqual([-1, undefined]);
    g.player.listening = null;
    expect(until(g, 'hush')).toBeGreaterThan(CLAIM_WHEN.calm); // (it has to be quiet about him again first)
    until(g, 'scene');
    g.player.listening = 1; // somebody has him after all: no more of it
    g.overworld!.claiming!.stage = 'hush';
    const broken = record(g, 'ClaimBroken');
    run(g, 1);
    expect([g.overworld!.claiming, broken.length, g.overworld!.told.has(SEEN)]).toEqual([undefined, 1, false]);
    g.player.listening = null;
    const hour = phase(g);
    claimNow(g);
    until(g, 'scene');
    expect(Math.abs(phase(g) - hour)).toBeLessThan(0.02);
  });

  it('comes in the saddle when it has been put off long enough, and sets him down', () => {
    const g = outside();
    minutes(g, CLAIM_WHEN.saddle);
    rides(g);
    until(g, 'hush', 40);
    const hand = claimHand(g, { ...emptyInput(), moveY: 1, lookX: 0.2 });
    expect([hand.moveY, hand.lookX]).toEqual([0, 0.2]); // it will not go on
    until(g, 'scene');
    expect(g.player.mount.active).toBeNull();
  });

  it('whoever has died three times has it at the next rising, over the roofs if there are roofs', () => {
    const g = outside();
    g.overworld!.tally.deaths = CLAIM_WHEN.deaths;
    g.overworld!.tally.kills = 0;
    run(g, 12 * SIM.hz);
    expect(g.overworld!.claiming).toBeUndefined();
    g.events.emit('Respawned', { entity: g.player.id });
    expect(until(g, 'hush')).toBeLessThan(CLAIM_WHEN.risen + 1.1);
    until(g, 'scene');
    expect(g.overworld!.claiming!.place).not.toBeNull();
  });

  it('waits for no rest and no blow struck in the end: whoever has fought nobody and rested nowhere has it at the first free moment', () => {
    const g = outside();
    Object.assign(g.overworld!.tally, { frames: (CLAIM_WHEN.latest - 1) * 60 * SIM.hz, kills: 0 });
    run(g, 40 * SIM.hz);
    expect(claimNears(g)).toBe(-1);
    g.overworld!.tally.frames = CLAIM_WHEN.latest * 60 * SIM.hz;
    expect(until(g, 'hush')).toBeLessThan(CLAIM_WHEN.risen + 1.1);
  });

  it('...also whoever talks for forty seconds of every minute, and never in the middle of a talk', { timeout: 90_000 }, () => {
    const g = outside();
    g.overworld!.tally.frames = CLAIM_WHEN.latest * 60 * SIM.hz;
    let seen = -1;
    for (let s = 0; s < 180 && seen < 0; s++) {
      g.sheltered = s % 60 < 40; // (somebody talks with him: game.ts)
      run(g, SIM.hz);
      if (g.sheltered) expect(g.overworld!.claiming).toBeUndefined();
      if (g.overworld!.claiming?.stage === 'scene') seen = s;
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('not in a journey that has had its ending before ever it was seen (a save from before it)', () => {
    const g = outside();
    Object.assign(g.overworld!.tally, { frames: 60 * 60 * SIM.hz, kills: 40 });
    g.overworld!.ending = 'seal';
    g.events.emit('Rested', {} as never);
    run(g, 30 * SIM.hz);
    expect([claimNears(g), g.overworld!.claiming]).toEqual([-1, undefined]);
  });

  it('nobody speaks and nothing is found in it; what he stood in meanwhile he finds once it has gone', { timeout: 60_000 }, () => {
    const g = outside();
    const place = poiSitesOf('hub').find((s) => standsApart(s) && !g.overworld!.told.has(`poi:${s.def.id}`))!;
    expect(claimNow(g)).toBe(true);
    goTo(g, place.x + 1, place.z + 1, 0);
    const said: string[] = [];
    const loud: (keyof GameEvents)[] = ['Overheard', 'PoiFound', 'PoiAgain', 'PlaceFound', 'HouseSeen', 'WayOmen', 'Foreboding', 'CareSeen', 'Visited', 'Notice', 'QuestChanged'];
    for (const what of loud) g.events.on(what, () => void said.push(what));
    g.overworld!.claiming!.stops = 0; // (he stands still at once)
    until(g, 'scene');
    until(g, undefined, 80);
    run(g, 8 * SIM.hz); // (and for a while there is nothing but the crickets)
    expect(said).toEqual([]);
    run(g, 2 * SIM.hz);
    expect(said).toContain('PoiFound');
  });

  it('nothing of it is in a save until it has been seen', () => {
    const g = outside();
    claimNow(g);
    run(g, 60);
    expect(JSON.stringify(snapshot(g))).not.toMatch(/claiming|"claim/);
  });
});

describe('looking away', () => {
  const press = { ...emptyInput(), held: { ...emptyInput().held, interact: true } };
  const scene = (): { g: Game; hold(seconds: number, input?: typeof press): void } => {
    const g = outside();
    claimNow(g);
    until(g, 'scene');
    return { g, hold: (seconds, input = press) => void Array.from({ length: Math.round(seconds * SIM.hz) }, () => stepGame(g, input)) };
  };

  it('he cannot before the first note, and then by a key held down, which a tap is not', () => {
    const { g, hold } = scene();
    hold(CLAIM_AWAY.from - 0.1);
    expect([g.overworld!.claiming!.turning, g.overworld!.claiming!.away]).toEqual([0, -1]);
    hold(0.1 + CLAIM_AWAY.holds * 0.8);
    expect(g.overworld!.claiming!.turning).toBeGreaterThan(0.7);
    hold(0.5, emptyInput()); // (let go, it is lost again)
    expect([g.overworld!.claiming!.turning, g.overworld!.claiming!.away]).toEqual([0, -1]);
    hold(CLAIM_AWAY.holds + 0.05);
    expect(g.overworld!.claiming!.away).toBeGreaterThan(CLAIM_AWAY.from + 1);
  });

  it('once they have stopped it is too late', () => {
    const { g, hold } = scene();
    hold(CLAIM_AWAY.until - 0.3, emptyInput());
    hold(4);
    expect(g.overworld!.claiming!.away).toBe(-1);
    expect(g.overworld!.claiming!.turning).toBe(0);
  });

  it('and is his own master again a few seconds later, and not before', () => {
    const { g, hold } = scene();
    hold(CLAIM_AWAY.from + CLAIM_AWAY.holds + 0.1);
    const heard = record(g, 'Claimed');
    hold(CLAIM_AWAY.takes - 0.3, emptyInput());
    expect(heard).toEqual([]);
    hold(0.4, emptyInput());
    expect(heard).toEqual([{ away: true }]);
    expect(g.overworld!.claiming).toBeUndefined();
  });
});

describe('what it leaves', () => {
  const press = { ...emptyInput(), held: { ...emptyInput().held, interact: true } };
  /** The scene lived through to its end, by whoever looks away from it or by whoever stays. */
  const seen = (away: boolean, mind = 90) => {
    const g = outside();
    claimNow(g);
    until(g, 'scene');
    g.mind.sanity = mind;
    const insight = g.mind.insight;
    const heard = record(g, 'Claimed');
    for (let i = 0; i < 80 * SIM.hz && g.overworld!.claiming; i++) stepGame(g, away ? press : emptyInput());
    return { g, heard, gained: g.mind.insight - insight, hour: phase(g) }; // (the night's clock is one for all games: read before the next is made)
  };

  it('either answer is worth as much; whoever stayed has lost a part of his mind and the rest of the night', () => {
    const [stayed, away] = [seen(false), seen(true)];
    expect([stayed.gained, away.gained]).toEqual([CLAIM_LEAVES.insight, CLAIM_LEAVES.insight]);
    expect([stayed.heard, away.heard]).toEqual([[{ away: false }], [{ away: true }]]);
    expect(away.g.mind.sanity - stayed.g.mind.sanity).toBeCloseTo(CLAIM_LEAVES.mind, 0); // (it mends a little of itself meanwhile, in both)
    expect(stayed.hour).toBeCloseTo(CLAIM_LEAVES.hour, 3);
    expect(away.hour).toBeCloseTo(CLAIM_WHEN.hour, 3);
    expect([stayed.g.overworld!.told.has(LOOKED_AWAY), away.g.overworld!.told.has(LOOKED_AWAY)]).toEqual([false, true]);
  });

  it('the night goes by in the dark behind the last star, while the picture is black, and not before', () => {
    const g = outside();
    claimNow(g);
    until(g, 'scene');
    run(g, Math.round((CLAIM_GRASS.at - 0.2) * SIM.hz));
    expect(phase(g)).toBeCloseTo(CLAIM_WHEN.hour, 3);
    run(g, Math.round(0.3 * SIM.hz));
    expect(phase(g)).toBeCloseTo(CLAIM_LEAVES.hour, 3);
    expect(g.overworld!.claiming).toBeDefined(); // (he is not his own master yet)
  });

  it('takes nobody near the breaking of his mind, and never comes twice', () => {
    const { g } = seen(false, CLAIM_LEAVES.floor + 4);
    expect(g.mind.sanity).toBeGreaterThanOrEqual(CLAIM_LEAVES.floor);
    expect(g.mind.sanity).toBeLessThan(CLAIM_LEAVES.floor + 2);
    expect([...g.overworld!.told].filter((k) => k.startsWith('claim.at:')).length).toBe(1);
    minutes(g, 60);
    expect(claimNow(g)).toBe(false);
    run(g, 40 * SIM.hz);
    expect(g.overworld!.claiming).toBeUndefined();
  });

  it('he has turned to it, and has stepped back half a step', () => {
    const g = outside();
    claimNow(g);
    until(g, 'scene');
    const from = { ...me(g).pos };
    run(g, 5 * SIM.hz);
    expect(Math.abs(wrapAngle(me(g).yaw - CLAIM.bearing))).toBeLessThan(0.02);
    until(g, undefined, CLAIM.seconds + 1);
    const to = me(g).pos;
    const back = (from.x - to.x) * Math.sin(CLAIM.bearing) + (from.z - to.z) * Math.cos(CLAIM.bearing);
    expect(back).toBeGreaterThan(0.25);
    expect(back).toBeLessThan(0.45);
    expect(g.overworld!.told.has(SEEN)).toBe(true);
  });
});
