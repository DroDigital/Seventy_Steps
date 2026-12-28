/**
 * What the free hand does for those who wait (2026-12-28; systems/laying.ts, visits.ts, world/layDoors.ts): a thing is put under a door with a
 * knock and on one knee, a step away calls it off, and what is asked at a spot is done there. The doors are doors: a house of their own, a stone
 * to stand on, and a way up to it.
 */
import { describe, expect, it } from 'vitest';
import { wrapAngle } from '../src/core/geom';
import { emptyInput, type Button, type InputFrame } from '../src/core/input';
import { DEEDS } from '../src/data/deeds';
import { laidKey, visitKey } from '../src/data/outsideKeys';
import { QUESTS, type LayAtDoor, type LaySpot, type QuestDef, type Spot } from '../src/data/quests';
import { SHUT_INS } from '../src/data/shutIns';
import { PLAYER } from '../src/data/tuning';
import { interactable } from '../src/systems/checkpoints';
import { strike } from '../src/systems/combat';
import { joinCompanion } from '../src/systems/coop';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame, stepGame } from '../src/systems/game';
import { handBusy, laidWords } from '../src/systems/laying';
import { isDone } from '../src/systems/outsideness';
import { stageOf, startQuest } from '../src/systems/quests';
import { parseSave, snapshot } from '../src/systems/save';
import { spotAt, stoodFor, visitSystem, type Visit } from '../src/systems/visits';
import { resolveCapsule } from '../src/world/colliders';
import { STEP } from '../src/world/houseAddons';
import { layDoor } from '../src/world/layDoors';
import { shutInSpot } from '../src/world/shutInAt';
import { surface } from '../src/world/terrain';
import { goTo, record, sendAway } from './worldHelpers';

const button = (b: Button): InputFrame => ({ ...emptyInput(), pressed: { ...emptyInput().pressed, [b]: true } });

/** Every door a thing can be put under, with its errand and its stage. */
const DOORS = Object.entries(QUESTS).flatMap(([quest, q]) =>
  q.stages.flatMap(({ goal }, stage) => (goal.kind === 'lay' ? goal.at.flatMap((l) => (l.kind === 'door' ? [{ quest, stage, thing: goal.thing, at: l as LaySpot & LayAtDoor }] : [])) : [])),
);

/** Lends the game a quest for the length of `play`. */
function lent<T>(id: string, q: QuestDef, play: () => T): T {
  const all = QUESTS as Record<string, QuestDef>;
  all[id] = q;
  try {
    return play();
  } finally {
    delete all[id];
  }
}

/** A game with `quest` at `stage`, the investigator `out` metres before the door of `d` and `along` to the side of it, facing it. */
function before(d: (typeof DOORS)[number], out: number, along = 0) {
  const g = createWorldGame();
  startQuest(g, d.quest);
  g.overworld!.quests.set(d.quest, d.stage);
  const door = layDoor(d.at.region, d.thing, d.at.id)!;
  const [s, c] = [Math.sin(door.yaw), Math.cos(door.yaw)];
  goTo(g, door.step.x + s * out + c * along, door.step.z + c * out - s * along, door.yaw + Math.PI);
  sendAway(g);
  return { g, door, me: () => g.ecs.c.transform.get(g.player.id)!, move: () => g.ecs.c.actor.get(g.player.id)!.move };
}

describe('a door a thing is put under', () => {
  it('is that of a house of its own, not of somebody shut in, with a stone to stand on and an open way up to it', () => {
    expect(DOORS.length).toBeGreaterThan(0);
    for (const d of DOORS) {
      const door = layDoor(d.at.region, d.thing, d.at.id)!;
      const at = `${d.quest}.${d.at.id}`;
      expect(door, at).toBeDefined();
      expect(door.house.shutIn, at).toBeUndefined();
      for (const s of SHUT_INS) expect(Math.hypot(shutInSpot(s.id)!.house.x - door.house.x, shutInSpot(s.id)!.house.z - door.house.z), `${at} and ${s.id}`).toBeGreaterThan(1);
      const { g } = before(d, 0);
      const [sin, cos] = [Math.sin(door.yaw), Math.cos(door.yaw)];
      expect(g.world.ground(door.step.x, door.step.z) - door.house.y, `${at}: the stone`).toBeCloseTo(STEP.h, 2);
      let last = g.world.ground(door.step.x, door.step.z);
      for (let out = 0; out <= 5; out += 0.1) { // up from the land: no step a leg could not take, and nothing in the way
        const [x, z] = [door.step.x + sin * out, door.step.z + cos * out];
        const y = g.world.ground(x, z);
        const p = { x, y, z };
        resolveCapsule(g.world, p, PLAYER.radius, PLAYER.height);
        expect(Math.hypot(p.x - x, p.z - z), `${at}: ${out.toFixed(1)} m out`).toBeLessThan(0.02);
        expect(Math.abs(y - last), `${at}: a step at ${out.toFixed(1)} m`).toBeLessThan(0.36);
        last = y;
      }
      expect(last, `${at}: the land at last`).toBeCloseTo(surface(door.step.x + sin * 5, door.step.z + cos * 5), 2);
    }
  }, 120000);

  it('is a deed of the path where it is the wrong one', () => {
    expect(DOORS.filter((d) => d.at.deed).map((d) => `${d.thing}.${d.at.id}`)).toContain('last_letter.waite');
  });

  it('is gone up to and knocked at, and on one knee the thing is put under it: that is kept, said, and closes the stage', () => {
    for (const d of DOORS) {
      const { g, door, me } = before(d, 2, 0.6);
      const at = `${d.quest}.${d.at.id}`;
      const [knocked, set, went] = [record(g, 'Knocked'), record(g, 'Laid'), record(g, 'QuestChanged')];
      expect(interactable(g), at).toMatchObject({ kind: 'lay', id: at, name: d.at.press });
      stepGame(g, button('interact'));
      expect(interactable(g), 'nothing is offered meanwhile').toBeNull();
      let [frames, knelt] = [0, 0];
      while (!set.length && frames++ < 420) {
        stepGame(g, emptyInput());
        if (g.player.kneeling) knelt++;
      }
      expect(set, at).toMatchObject([{ thing: d.thing, spot: d.at.id }]);
      expect(knocked.map((k) => k.nth), at).toEqual(d.thing === 'last_letter' ? [0, 1, 2, 1, 2] : [0, 1, 2]); // (three, and then two)
      expect(knelt, `${at}: down before it is done`).toBeGreaterThan(40);
      expect(Math.hypot(me().pos.x - door.step.x, me().pos.z - door.step.z), `${at}: before the door`).toBeLessThan(0.1);
      expect(Math.abs(wrapAngle(me().yaw - door.yaw - Math.PI)), `${at}: facing it`).toBeLessThan(0.1);
      expect(g.overworld!.told.has(laidKey(d.thing, d.at.id))).toBe(true);
      expect(Object.keys(DEEDS).filter((id) => isDone(g, id)), `${at}: and what it is stands in the book`).toEqual(d.at.deed ? [d.at.deed] : []);
      expect(stageOf(g, d.quest)).toBe(d.stage + 1);
      expect(went.length).toBe(1);
      expect(laidWords(d.thing, d.at.id)).toBe(d.at.seen);
      for (let i = 0; i < 60; i++) stepGame(g, emptyInput());
      expect([handBusy(g), g.player.kneeling], 'and he is up again').toEqual([false, null]);
      expect(interactable(g)?.kind, 'nor is it offered twice').not.toBe('lay');
    }
  }, 180000);

  it('is let be by a step away, a dodge or a blow, at any part of it, and nothing is lost by that', () => {
    const d = DOORS[0]!;
    for (const when of ['on the way', 'at the knock', 'on one knee'] as const) {
      for (const [why, input] of [['a step', { moveX: 1 }], ['a dodge', button('dodge')], ['a blow', null]] as const) {
        const { g, move } = before(d, 2);
        g.camera.yaw = 0;
        const set = record(g, 'Laid');
        stepGame(g, button('interact'));
        const there = (): boolean => (when === 'on the way' ? move() === null : when === 'at the knock' ? move() === 'knock' : g.player.kneeling !== null);
        for (let i = 0; i < 400 && !there(); i++) stepGame(g, emptyInput());
        for (let i = 0; i < 20; i++) stepGame(g, emptyInput());
        expect(there(), when).toBe(true);
        expect(handBusy(g), `${when}: at it`).toBe(true);
        if (input) {
          stepGame(g, { ...emptyInput(), ...input });
          stepGame(g, { ...emptyInput(), ...input });
        } else { // (one that does not stagger him, as at a lit door: tests/knock.test.ts)
          const me = g.ecs.c.transform.get(g.player.id)!.pos;
          strike(g, spawnCreature(g, 'ghoul', { x: me.x + 2, z: me.z, yaw: 0 })!, g.player.id, { damage: 15, poise: 10, guard: 0, hitstop: 2, parryable: false, interrupts: false });
          sendAway(g);
        }
        expect([handBusy(g), g.player.kneeling], `${when}, ${why}`).toEqual([false, null]);
        for (let i = 0; i < 300; i++) stepGame(g, emptyInput());
        expect(set.length, `${when}, ${why}`).toBe(0);
        expect(stageOf(g, d.quest)).toBe(d.stage);
      }
    }
  }, 120000);
});

const SPOT = { poi: 'arkham_doorstep', spot: [4, 0] } as const;
const GIFT = { echoes: 1 };

/** The investigator at a spot of a place. */
function standAt(g: ReturnType<typeof createWorldGame>, s: Pick<Spot, 'poi' | 'spot'>, off = 0): void {
  const at = spotAt(s)!;
  goTo(g, at.x + off, at.z, -Math.PI / 2);
  sendAway(g);
}

describe('two at one screen', () => {
  it('the hand leaves what it is at to raise a companion who is down, and does not do both', () => {
    const d = DOORS[0]!;
    const { g } = before(d, 2);
    const set = record(g, 'Laid');
    stepGame(g, button('interact'));
    for (let i = 0; i < 400 && !(handBusy(g) && g.player.kneeling); i++) stepGame(g, emptyInput());
    joinCompanion(g);
    const [me, them] = [g.ecs.c.transform.get(g.player.id)!.pos, g.ecs.c.transform.get(g.coop!.seat.id)!];
    Object.assign(them, { pos: { ...me, x: me.x + 0.8 }, prev: { ...me, x: me.x + 0.8 } });
    g.ecs.c.health.get(g.coop!.seat.id)!.hp = 0;
    const held: InputFrame = { ...emptyInput(), held: { ...emptyInput().held, interact: true } };
    stepGame(g, emptyInput());
    expect(g.coop!.downed).toBeGreaterThan(0);
    expect(handBusy(g), 'still at it').toBe(true);
    for (let i = 0; i < 3; i++) stepGame(g, held);
    expect(g.coop!.reviving).toBeGreaterThan(0);
    expect(handBusy(g)).toBe(false);
    expect(g.player.kneeling!.x, 'he kneels to them').toBeCloseTo(g.ecs.c.transform.get(g.coop!.seat.id)!.pos.x);
    for (let i = 0; i < 300; i++) stepGame(g, held);
    expect(g.coop!.downed).toBe(0);
    expect(set.length).toBe(0);
  }, 120000);
});

describe('spots a quest sends one to', () => {
  const spots: readonly Spot[] = [
    { id: 'a', ...SPOT, hold: 2, seen: 'The first.' },
    { id: 'b', poi: SPOT.poi, spot: [9, 0], press: 'Look into it', seen: 'The second.' },
    { id: 'c', poi: SPOT.poi, spot: [14, 0] },
  ];
  const quest = (ordered?: true): QuestDef => ({ title: 'Three Spots', stages: [{ goal: { kind: 'visit', spots, ...(ordered && { ordered }) }, note: '' }], done: '', reward: GIFT });

  it('are met by standing there, the seconds add up and outlast a load, and a press is a press', () =>
    lent('three_spots', quest(), () => {
      let g = createWorldGame();
      startQuest(g, 'three_spots');
      const goal = QUESTS.three_spots!.stages[0]!.goal as Visit;
      const seen = record(g, 'Visited');
      standAt(g, spots[0]!);
      for (let i = 0; i < 70; i++) stepGame(g, emptyInput());
      const stood = stoodFor(g, 'three_spots', goal, spots[0]!);
      expect(stood).toBeGreaterThanOrEqual(1);
      expect(seen).toEqual([]);
      g = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
      expect(stoodFor(g, 'three_spots', goal, spots[0]!)).toBe(stood);
      const after = record(g, 'Visited');
      standAt(g, spots[0]!);
      for (let i = 0; i < 70; i++) stepGame(g, emptyInput());
      expect(after).toEqual([{ quest: 'three_spots', spot: 'a', seen: 'The first.' }]);
      standAt(g, spots[1]!, 0.9);
      for (let i = 0; i < 120; i++) stepGame(g, emptyInput());
      expect(after.length, 'standing there is not enough').toBe(1);
      expect(interactable(g)).toMatchObject({ kind: 'visit', name: 'Look into it' });
      stepGame(g, button('interact'));
      for (let i = 0; i < 200 && after.length < 2; i++) stepGame(g, emptyInput());
      expect(after[1]).toEqual({ quest: 'three_spots', spot: 'b', seen: 'The second.' });
      expect(stageOf(g, 'three_spots')).toBe(0);
      standAt(g, spots[2]!);
      for (let i = 0; i < 40; i++) stepGame(g, emptyInput());
      expect(g.overworld!.told.has(visitKey('three_spots', 'c'))).toBe(true);
      expect(stageOf(g, 'three_spots')).toBe(1);
    }), 60000);

  it('in an order, only the next one counts', () =>
    lent('three_spots', quest(true), () => {
      const g = createWorldGame();
      startQuest(g, 'three_spots');
      const goal = QUESTS.three_spots!.stages[0]!.goal as Visit;
      standAt(g, spots[2]!);
      expect(visitSystem(g, 'three_spots', goal)).toBe(false);
      standAt(g, spots[1]!, 0.9);
      expect(interactable(g)?.kind).not.toBe('visit');
      g.overworld!.told.add(visitKey('three_spots', 'a'));
      expect(interactable(g)?.kind).toBe('visit');
    }), 60000);
});
