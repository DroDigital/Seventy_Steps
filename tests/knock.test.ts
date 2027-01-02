/**
 * Knocking at a lit door (2026-12-28; systems/knock.ts, docs/SIDE_QUESTS.md): E takes the investigator up onto the step, he raps three times with
 * his knuckles on the wood, and then there is a voice. What he stands on is the stone, and what he raps on is the door.
 */
import { describe, expect, it } from 'vitest';
import { emptyInput, type Button, type InputFrame } from '../src/core/input';
import { wrapAngle } from '../src/core/geom';
import { REGIONS } from '../src/data/regions';
import { SHUT_INS } from '../src/data/shutIns';
import { PLAYER } from '../src/data/tuning';
import { interactable, travel } from '../src/systems/checkpoints';
import { strike } from '../src/systems/combat';
import { joinCompanion } from '../src/systems/coop';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame, stepGame } from '../src/systems/game';
import { resolveCapsule, type CollisionWorld, type CylinderCollider } from '../src/world/colliders';
import { STEP } from '../src/world/houseAddons';
import { regionPlan } from '../src/world/regionPlan';
import { shutInSpot } from '../src/world/shutInAt';
import { surface } from '../src/world/terrain';
import { createWorldCollision } from '../src/world/worldCollision';
import { goTo, record, sendAway, slay } from './worldHelpers';

const button = (b: Button): InputFrame => ({ ...emptyInput(), pressed: { ...emptyInput().pressed, [b]: true } });
const press = (o: Partial<InputFrame> = {}): InputFrame => ({ ...button('interact'), ...o });

/** How far a body stood at `at` is pushed aside by what is there. */
function nudge(world: CollisionWorld, at: { x: number; z: number }): number {
  const p = { x: at.x, y: world.ground(at.x, at.z), z: at.z };
  resolveCapsule(world, p, PLAYER.radius, PLAYER.height);
  return Math.hypot(p.x - at.x, p.z - at.z);
}

/** The investigator `out` metres before `id`'s door and `along` metres to a side of it, facing the house. */
function before(id: string, out: number, along = 0) {
  const g = createWorldGame();
  const { house, step } = shutInSpot(id)!;
  const [s, c] = [Math.sin(house.yaw), Math.cos(house.yaw)];
  goTo(g, step.x + s * out + c * along, step.z + c * out - s * along, house.yaw + Math.PI);
  return { g, house, step, me: () => g.ecs.c.transform.get(g.player.id)!, move: () => g.ecs.c.actor.get(g.player.id)!.move };
}

describe('knocking at a lit door', () => {
  it('goes up onto the step, raps three times on the wood, and is answered after the last', () => {
    for (const s of SHUT_INS) {
      const { g, house, step, me } = before(s.id, 2, 0.6);
      const [knocked, talked] = [record(g, 'Knocked'), record(g, 'Talked')];
      stepGame(g, press());
      let frames = 0;
      while (!talked.length && frames++ < 200) stepGame(g, emptyInput());
      expect(knocked.map((k) => k.nth), s.id).toEqual([0, 1, 2]);
      expect(talked.map((t) => t.npc), s.id).toEqual([s.id]);
      expect(frames, `${s.id}: how long one waits for a voice`).toBeLessThan(150);
      expect(Math.hypot(me().pos.x - step.x, me().pos.z - step.z), `${s.id}: before the door`).toBeLessThan(0.08);
      expect(Math.abs(wrapAngle(me().yaw - house.yaw - Math.PI)), `${s.id}: facing it`).toBeLessThan(0.08);
      expect(me().pos.y - house.y, `${s.id}: on the stone`).toBeCloseTo(STEP.h, 2);
      expect(g.player.knock).toBeNull();
      expect(g.sheltered || g.player.listening !== null).toBe(true);
    }
  }, 180000);

  it('is called off by a step away and by any other press, but not by a stick still held from the walk there', () => {
    const forward = { moveY: 1 };
    const { g, house } = before('herrero', 2.4);
    g.camera.yaw = house.yaw + Math.PI;
    const talked = record(g, 'Talked');
    stepGame(g, press(forward));
    expect(interactable(g), 'nothing is offered on the way').toBeNull();
    for (let i = 0; i < 160 && !talked.length; i++) stepGame(g, { ...emptyInput(), ...forward });
    expect(talked.length, 'held on toward the door').toBe(1);

    for (const [why, input] of [['a stick let go and pushed again', { moveX: 1 }], ['a stick turned away', { moveY: -1 }], ['a dodge', button('dodge')]] as const) {
      const a = before('herrero', 2.4);
      a.g.camera.yaw = a.house.yaw + Math.PI;
      const said = record(a.g, 'Talked');
      stepGame(a.g, press());
      for (let i = 0; i < 5; i++) stepGame(a.g, emptyInput());
      expect(a.g.player.knock, why).not.toBeNull();
      stepGame(a.g, { ...emptyInput(), ...input });
      expect(a.g.player.knock, why).toBeNull();
      for (let i = 0; i < 120; i++) stepGame(a.g, emptyInput());
      expect(said.length, why).toBe(0);
    }
  });

  it('is not called off by E pressed twice, nor by a choice of salt or of an oil', () => {
    for (const b of ['interact', 'salt', 'oil'] as const) {
      const { g } = before('herrero', 1.8);
      const said = record(g, 'Talked');
      stepGame(g, press());
      for (let i = 0; i < 9; i++) stepGame(g, emptyInput());
      stepGame(g, button(b));
      for (let i = 0; i < 160 && !said.length; i++) stepGame(g, emptyInput());
      expect(said.length, b).toBe(1);
    }
  });

  it('is called off by any blow that lands, on the way up or while he raps, though it does not stagger him', () => {
    for (const when of ['on the way up', 'while he raps']) {
      const { g, me, move } = before('herrero', 2.4);
      const [said, knocked, hits] = [record(g, 'Talked'), record(g, 'Knocked'), record(g, 'Hit')];
      stepGame(g, press());
      const there = (): boolean => (when === 'on the way up' ? g.player.knock!.frame > 8 : move() === 'knock' && knocked.length === 1);
      while (!there()) stepGame(g, emptyInput());
      const foe = spawnCreature(g, 'ghoul', { x: me().pos.x + 2, z: me().pos.z, yaw: 0 })!;
      strike(g, foe, g.player.id, { damage: 15, poise: 10, guard: 0, hitstop: 2, parryable: false, interrupts: false });
      expect(hits.map((h) => h.outcome), when).toEqual(['hit']);
      expect(g.player.knock, when).toBeNull();
      expect(move(), `${when}: the hand comes down from the door`).not.toBe('knock');
      sendAway(g);
      const raps = knocked.length;
      for (let i = 0; i < 160; i++) stepGame(g, emptyInput());
      expect(said.length, `${when}: nobody answers`).toBe(0);
      expect(knocked.length, `${when}: and nobody raps on`).toBe(raps);
    }
  });

  it('is not called off by what only burns him, nor by a blow at the companion; but death ends it, and nothing of it is left when he rises', () => {
    for (const when of ['on the way up', 'while he raps']) {
      for (const how of ['a burn', 'a blow at the companion', 'death'] as const) {
        const { g, me, move } = before('herrero', 2.4);
        sendAway(g);
        joinCompanion(g);
        const [said, knocked] = [record(g, 'Talked'), record(g, 'Knocked')];
        stepGame(g, press());
        for (let i = 0; i < 200 && !(when === 'on the way up' ? g.player.knock!.frame > 8 : knocked.length === 1); i++) stepGame(g, emptyInput());
        const foe = spawnCreature(g, 'ghoul', { x: me().pos.x + 3, z: me().pos.z, yaw: 0 })!;
        const blow = { damage: 5, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false };
        if (how === 'a burn') strike(g, foe, g.player.id, { ...blow, lingering: true });
        if (how === 'a blow at the companion') strike(g, foe, g.coop!.seat.id, blow);
        if (how === 'death') slay(g, foe);
        expect(!!g.player.knock, `${when}: ${how}`).toBe(how !== 'death');
        if (how === 'death') expect(move()).toBe('death');
        sendAway(g);
        const raps = knocked.length;
        for (let i = 0; i < 900 && move() === 'death'; i++) stepGame(g, emptyInput());
        for (let i = 0; i < 160; i++) stepGame(g, emptyInput());
        expect(said.length, `${when}: ${how}`).toBe(how === 'death' ? 0 : 1);
        if (how !== 'death') continue;
        expect(g.ecs.c.health.get(g.player.id)!.hp, `${when}: risen`).toBeGreaterThan(0);
        expect([knocked.length, move(), g.player.knock], `${when}: ${how}`).toEqual([raps, null, null]);
      }
    }
  }, 60000);

  it('is called off by a journey begun from the map meanwhile: he kneels where he arrives, and walks nowhere of himself', () => {
    for (const when of ['on the way up', 'while he raps']) {
      const { g, me, move } = before('ammi', 2.4);
      sendAway(g);
      const [said, knocked] = [record(g, 'Talked'), record(g, 'Knocked')];
      stepGame(g, press());
      for (let i = 0; i < 200 && !(when === 'on the way up' ? g.player.knock!.frame > 8 : knocked.length === 1); i++) stepGame(g, emptyInput());
      expect(travel(g, 'hub_quad')).toBe(true);
      expect([g.player.knock, move()], when).toEqual([null, null]);
      const at = { ...me().pos };
      for (let i = 0; i < 240; i++) stepGame(g, emptyInput());
      expect(Math.hypot(me().pos.x - at.x, me().pos.z - at.z), when).toBeLessThan(0.05);
      expect(g.player.kneeling, when).not.toBeNull();
      expect(said.length, when).toBe(0);
    }
  });

  it("goes round a porch's posts: from wherever a knock is offered with one in the way, he raps on the door and not on air", () => {
    for (const id of ['merluzzo', 'czanek']) { // (2026-12-29: a hall's columns stand clear of every way to a lit door now, world/houseAddons.ts PORTICO.lit)
      const { house, step } = shutInSpot(id)!;
      const [s, c] = [Math.sin(house.yaw), Math.cos(house.yaw)];
      const g = createWorldGame();
      const said = record(g, 'Talked');
      const me = g.ecs.c.transform.get(g.player.id)!;
      const starts: { x: number; z: number }[] = [];
      for (let along = -3; along <= 3.01; along += 0.2) {
        for (let out = 0; out <= 3.01; out += 0.2) starts.push({ x: step.x + s * out + c * along, z: step.z + c * out - s * along });
      }
      const posts = g.world.near!(step.x - 3, step.z - 3, step.x + 3, step.z + 3).filter((p) => p.kind === 'cylinder' && Math.hypot(p.x - step.x, p.z - step.z) < 3) as CylinderCollider[];
      expect(posts, id).toHaveLength(2);
      for (const p of posts) {
        const far = Math.hypot(p.x - step.x, p.z - step.z);
        for (const past of [0.02, 0.1, 0.3]) { // straight behind it, where whoever only pushed on would push for ever
          const f = (far + p.radius + PLAYER.radius + past) / far;
          starts.push({ x: step.x + (p.x - step.x) * f, z: step.z + (p.z - step.z) * f });
        }
      }
      let round = 0;
      for (const from of starts) {
        const way = [...Array(30).keys()].map((k) => nudge(g.world, { x: from.x + ((step.x - from.x) * k) / 30, z: from.z + ((step.z - from.z) * k) / 30 }));
        if (way[0] > 0.01 || !way.some((d) => d > 0.02)) continue; // (nobody can stand there, or the straight way is open)
        goTo(g, from.x, from.z, Math.atan2(step.x - from.x, step.z - from.z));
        sendAway(g);
        Object.assign(g.ecs.c.actor.get(g.player.id)!, { move: null, frame: 0 });
        if (interactable(g)?.id !== id) continue;
        round++;
        const heard = said.length;
        const why = `${id}: from ${(from.x - step.x).toFixed(2)}, ${(from.z - step.z).toFixed(2)} of the step`;
        stepGame(g, press());
        for (let i = 0; i < 260 && said.length === heard; i++) stepGame(g, emptyInput());
        expect(said.length, why).toBe(heard + 1);
        expect(Math.hypot(me.pos.x - step.x, me.pos.z - step.z), why).toBeLessThan(0.08);
      }
      expect(round, `${id}: ways with a post in them`).toBeGreaterThan(8);
    }
  }, 180000);

  it('is not kept from the door by a companion, who makes room: on the step, on the way to it or before the wall', () => {
    for (const s of SHUT_INS) {
      for (const [out, along] of [[0, 0], [0.1, -0.2], [1.2, 0], [0.4, 0.5]] as const) {
        const { g, house, step, me } = before(s.id, 2.4);
        sendAway(g);
        joinCompanion(g);
        const mate = g.ecs.c.transform.get(g.coop!.seat.id)!;
        const [sin, cos] = [Math.sin(house.yaw), Math.cos(house.yaw)];
        Object.assign(mate.pos, { x: step.x + sin * out + cos * along, z: step.z + cos * out - sin * along });
        mate.pos.y = g.world.ground(mate.pos.x, mate.pos.z);
        mate.prev = { ...mate.pos };
        const talked = record(g, 'Talked');
        stepGame(g, press());
        let [frames, furthest] = [0, 0];
        while (!talked.length && frames++ < 200) {
          const was = { ...mate.pos };
          stepGame(g, emptyInput());
          furthest = Math.max(furthest, Math.hypot(mate.pos.x - was.x, mate.pos.z - was.z));
        }
        const where = `${s.id}, the companion ${out} m out and ${along} m along`;
        expect(talked.map((t) => t.npc), where).toEqual([s.id]);
        expect(Math.hypot(me().pos.x - step.x, me().pos.z - step.z), `${where}: before the door`).toBeLessThan(0.08);
        expect(furthest, `${where}: a step aside, not a leap`).toBeLessThan(0.2);
        expect(Math.hypot(mate.pos.x - me().pos.x, mate.pos.z - me().pos.z), `${where}: beside him`).toBeGreaterThan(0.45);
      }
    }
  }, 180000);

  it('is let be, unanswered, where he cannot come to the door', () => {
    const { g, house, step } = before('herrero', 2.4);
    const said = record(g, 'Talked');
    stepGame(g, press());
    for (let i = 0; i < 260 && g.player.knock; i++) {
      stepGame(g, emptyInput());
      goTo(g, step.x + Math.sin(house.yaw) * 1.2, step.z + Math.cos(house.yaw) * 1.2, house.yaw + Math.PI); // held where he is
    }
    expect(g.player.knock).toBeNull();
    for (let i = 0; i < 160; i++) stepGame(g, emptyInput());
    expect(said.length).toBe(0);
  });

  it('has the stone before the door as ground, which a body walks up onto from every side and stands on clear of the wall', () => {
    const world = createWorldCollision();
    for (const s of SHUT_INS) {
      regionPlan(REGIONS.find((r) => r.id === s.region)!);
      const { house, step } = shutInSpot(s.id)!;
      const [sin, cos] = [Math.sin(house.yaw), Math.cos(house.yaw)];
      expect(world.ground(step.x, step.z), s.id).toBeCloseTo(house.y + STEP.h, 3);
      for (const [a, o] of [[0, 1], [1, 0], [-1, 0]] as const) {
        const [up, lifts] = [[] as number[], [] as number[]];
        for (let d = 2.6; d >= 0; d -= 0.02) {
          const p = { x: step.x + sin * o * d + cos * a * d, z: step.z + cos * o * d - sin * a * d };
          up.push(world.ground(p.x, p.z) - surface(p.x, p.z));
          expect(up.at(-1), `${s.id}: never under the land`).toBeGreaterThanOrEqual(-1e-9);
          if (up.length > 18) lifts.push(up.at(-1)! - up.at(-19)!); // over a boot's length, 36 cm
        }
        if (o === 1) expect(Math.max(...lifts), `${s.id}: no stone is more than a boot is lifted to`).toBeLessThan(0.36);
      }
      const p = { x: step.x, y: house.y + STEP.h, z: step.z };
      resolveCapsule(world, p, PLAYER.radius, PLAYER.height);
      expect(Math.hypot(p.x - step.x, p.z - step.z), `${s.id}: room for his shoulders`).toBeLessThan(0.02);
    }
  });
});
