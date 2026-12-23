import { describe, expect, it } from 'vitest';
import { emptyInput, type InputFrame } from '../src/core/input';
import { distXZ, wrapAngle, yawOf } from '../src/core/geom';
import { ALERT } from '../src/data/alertTuning';
import { CTHULHU } from '../src/data/tuning';
import { alongside, createBoat, deckPoint, steer } from '../src/systems/boat';
import { strike } from '../src/systems/combat';
import { fightAction, fightPrompt } from '../src/systems/fightActions';
import type { AudioEngine } from '../src/render/audio/engine';
import { createShipAudio } from '../src/render/audio/shipAudio';
import { alertOf } from '../src/systems/signatures/alert';
import { SIGNATURES } from '../src/systems/signatures';
import { bossGame, calm, engage, type BossGame } from './bossHelpers';
import { place, press, steps } from './helpers';
import { record } from './worldHelpers';

const stick = (moveX: number, moveY: number, ...buttons: Parameters<typeof press>): InputFrame => ({ ...press(...buttons), moveX, moveY });
const flat = { heave: 0, roll: 0, pitch: 0 };

/** His last phase, the Alert come and lying to, the investigator by her side. */
function moored(): BossGame & { id: number; boat: NonNullable<ReturnType<typeof alertOf>>['boat'] } {
  const b = bossGame('cthulhu', undefined, 20);
  engage(b);
  calm(b);
  const h = b.g.ecs.c.health.get(b.boss)!;
  h.hp = h.max * 0.3;
  steps(b.g, 1);
  for (const m of b.fight.minions) b.g.ecs.despawn(m);
  b.fight.coming = undefined;
  const { id, boat } = alertOf(b.g, b.fight)!;
  steps(b.g, ALERT.arrive + 2);
  const at = b.g.ecs.c.transform.get(id)!.pos;
  place(b.g, b.g.player.id, at.x + 4, at.z, 0);
  return { ...b, id, boat };
}

/** The same with the investigator at her wheel. */
function sailing(): ReturnType<typeof moored> {
  const m = moored();
  steps(m.g, 1, press('interact'));
  steps(m.g, ALERT.hop + 1);
  return m;
}

describe('how the Alert handles', () => {
  const run = (frames: number, wheel: number, engine: number, b = createBoat({ x: 0, z: 0 }, { x: 0, z: 0 })): { b: typeof b; at: { x: number; z: number }; yaw: number } => {
    let [at, yaw] = [{ x: 0, z: 0 }, 0];
    for (let i = 0; i < frames; i++) ({ at, yaw } = steer(b, at, yaw, { wheel, engine }, null));
    return { b, at, yaw };
  };

  it('gathers way as her steam mounts, and keeps to the order rung until another is given', () => {
    const early = run(60, 0, 1).b;
    const late = run(600, 0, 1).b;
    expect(early.speed).toBeGreaterThan(2);
    expect(early.speed).toBeLessThan(ALERT.way);
    expect(late.speed).toBeCloseTo(ALERT.top, 1);
    expect(run(300, 0, 0, late).b.speed).toBeCloseTo(ALERT.top, 1); // no hand on the telegraph: still full ahead
  });

  it('takes her way off before she goes astern, and lies still when the hand is taken from it', () => {
    const { b } = run(400, 0, 1);
    run(40, 0, -1, b);
    expect(b.engine).toBe('stopped');
    expect(b.speed).toBeGreaterThan(0);
    run(200, 0, -1, b);
    expect(b.speed).toBeCloseTo(-ALERT.astern, 1);
    run(120, 0, 0, b);
    expect(b.speed).toBe(0);
  });

  it('turns to the hand that turns the wheel: to starboard is to her right', () => {
    const { at, yaw } = run(120, 1, 1);
    expect(yaw).toBeLessThan(-0.2);
    expect(at.x).toBeLessThan(-0.3); // facing +z, the right is −x
    expect(run(120, -1, 1).at.x).toBeGreaterThan(0.3);
  });

  it('hardly answers her rudder standing still', () => {
    expect(Math.abs(run(60, 1, 0).yaw)).toBeLessThan(0.1);
    const { b } = run(400, 0, 1);
    expect(Math.abs(run(60, 1, 1, b).yaw)).toBeGreaterThan(0.4);
  });

  it('keeps the deck under the feet as she rolls: starboard down is starboard down', () => {
    const p = (x: number, y: number, z: number, lie = flat) => deckPoint({ x: 0, z: 0 }, 0, 0, lie, { x, y, z });
    expect(p(-2, 2, 0, { ...flat, roll: 0.1 }).y).toBeLessThan(2); // −x is starboard
    expect(p(0, 2, 8, { ...flat, pitch: 0.1 }).y).toBeGreaterThan(2); // bows up
    const q = deckPoint({ x: 5, z: 5 }, 1, Math.PI / 2, flat, { x: 0, y: 2, z: 3 });
    expect([q.x, q.y, q.z].map((v) => +v.toFixed(3))).toEqual([8, 3, 5]);
    expect(alongside({ x: 0, z: 0 }, 0, { x: 5, z: 0 }).gap).toBeCloseTo(5 - ALERT.beam, 1);
  });
});

describe('the Alert in his last phase', () => {
  it('steams in out of the fog and can be boarded once she lies to', () => {
    const b = bossGame('cthulhu', undefined, 20);
    const { g, boss, fight } = b;
    engage(b);
    calm(b);
    const deeds = record(g, 'Alert');
    g.ecs.c.health.get(boss)!.hp = g.ecs.c.health.get(boss)!.max * 0.3;
    steps(g, 1);
    const { id, boat } = alertOf(g, fight)!;
    const at = (): { x: number; z: number } => g.ecs.c.transform.get(id)!.pos;
    const d0 = distXZ(at(), fight.arena);
    expect(d0).toBeGreaterThan(fight.arena.radius);
    place(g, g.player.id, boat.berth.x + 4, boat.berth.z, 0);
    steps(g, 10);
    expect(fightAction(g)).toBeNull(); // still coming in
    expect(SIGNATURES.cthulhu.status?.(g, boss, fight)).toBe('THE ALERT STEAMS IN OUT OF THE FOG');
    steps(g, ALERT.arrive);
    expect(distXZ(at(), boat.berth)).toBeLessThan(0.5);
    expect(distXZ(at(), g.ecs.c.transform.get(boss)!.pos)).toBeGreaterThan(20); // the far side from him
    const off = wrapAngle(yawOf(fight.arena.x - at().x, fight.arena.z - at().z) - g.ecs.c.transform.get(id)!.yaw);
    expect(Math.abs(off)).toBeLessThan(0.05); // her bows toward the middle
    expect(fightAction(g)?.label).toBe("take the Alert's helm");
    expect(deeds.map((d) => d.deed)).toEqual(['comes']);
  });

  it('puts the investigator at her wheel, over the water, untouchable, with the prompt her own', () => {
    const { g, boss, fight, id } = sailing();
    const me = g.ecs.c.transform.get(g.player.id)!;
    const st = g.ecs.c.transform.get(id)!;
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('helm');
    expect(me.pos.y - st.pos.y).toBeGreaterThan(ALERT.wheel[0] - 0.7);
    expect(Math.abs(me.pos.y - me.prev.y)).toBeLessThan(0.1); // carried, not thrown to the floor and back
    expect(fightPrompt(g)).toContain('{light}');
    expect(SIGNATURES.cthulhu.status?.(g, boss, fight)).toBe(`THE ALERT · FULL AHEAD · HULL ${ALERT.hull} OF ${ALERT.hull}`);
    const hp = g.ecs.c.health.get(g.player.id)!.hp;
    strike(g, boss, g.player.id, { damage: 50, poise: 50, guard: 50, hitstop: 0, parryable: false, interrupts: false });
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(hp);
  });

  it('left to herself comes round to him and goes in with way enough', () => {
    const { g, boss, id } = sailing();
    const rams = record(g, 'Rammed');
    g.ecs.c.transform.get(id)!.yaw += 0.7;
    for (let i = 0; i < 900 && !rams.length; i++) steps(g, 1);
    expect(rams).toEqual([{ entity: boss }]);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('helm'); // still at the wheel as she drives on through
    expect(g.ecs.c.actor.get(boss)!.move).toBe('burst');
    const from = { ...g.ecs.c.transform.get(id)!.pos };
    steps(g, CTHULHU.burst - 5);
    expect(distXZ(from, g.ecs.c.transform.get(id)!.pos)).toBeGreaterThan(3);
    steps(g, 10);
    expect(g.ecs.c.health.get(boss)!.hp).toBe(0);
    expect(g.ecs.c.actor.get(g.player.id)!.move).not.toBe('helm');
    expect(g.ecs.c.transform.get(g.player.id)!.pos.y).toBeLessThan(1);
  });

  it('only shoulders him when she comes slow, and is thrown back off him', () => {
    const { g, boss, boat, id } = sailing();
    const [rams, deeds] = [record(g, 'Rammed'), record(g, 'Alert')];
    const him = g.ecs.c.transform.get(boss)!.pos;
    const st = g.ecs.c.transform.get(id)!;
    const [dx, dz] = [him.x - st.pos.x, him.z - st.pos.z];
    const d = Math.hypot(dx, dz);
    const near = ALERT.stem + g.ecs.c.body.get(boss)!.radius + 2;
    Object.assign(st.pos, { x: him.x - (dx / d) * near, z: him.z - (dz / d) * near });
    st.yaw = Math.atan2(dx, dz);
    boat.speed = 3;
    const hp = g.ecs.c.health.get(boss)!.hp;
    for (let i = 0; i < 120 && !deeds.some((e) => e.deed === 'shoulders'); i++) steps(g, 1);
    expect(deeds.some((e) => e.deed === 'shoulders')).toBe(true);
    expect(rams).toEqual([]);
    expect(g.ecs.c.health.get(boss)!.hp).toBeLessThan(hp);
    expect(boat.speed).toBeLessThan(0);
  });

  it('may be backed far out over the edge of a narrow ring without his losing her', () => {
    const { g, boss, boat, fight } = sailing();
    boat.hull = 99;
    steps(g, 700, stick(0, -1));
    expect(alertOf(g, fight)?.boat).toBe(boat);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('helm');
    expect(g.ecs.c.brain.get(boss)!.target).toBe(g.player.id);
  });

  it('sets the investigator down when he dies of her shoulder or her gun', () => {
    for (const how of ['shoulder', 'gun'] as const) {
      const { g, boss, boat, id } = sailing();
      const h = g.ecs.c.health.get(boss)!;
      h.hp = 1;
      if (how === 'gun') steps(g, 1, stick(0, -1, 'light'));
      else {
        const [him, st] = [g.ecs.c.transform.get(boss)!.pos, g.ecs.c.transform.get(id)!];
        const d = distXZ(him, st.pos);
        const near = ALERT.stem + g.ecs.c.body.get(boss)!.radius + 1;
        Object.assign(st.pos, { x: him.x + ((st.pos.x - him.x) / d) * near, z: him.z + ((st.pos.z - him.z) / d) * near });
        st.yaw = yawOf(him.x - st.pos.x, him.z - st.pos.z);
        boat.speed = 5;
      }
      steps(g, 240, stick(0, how === 'gun' ? -1 : 0));
      expect(h.hp, how).toBe(0);
      expect(g.ecs.c.actor.get(g.player.id)!.move, how).not.toBe('helm');
      expect(g.ecs.c.transform.get(g.player.id)!.pos.y, how).toBeLessThan(1);
    }
  });

  it('fires the brass gun in her bows, and must load it again', () => {
    const { g, boss } = sailing();
    const deeds = record(g, 'Alert');
    const hits = record(g, 'Hit');
    steps(g, 1, stick(0, -1, 'light'));
    steps(g, 20, stick(0, -1, 'light'));
    expect(deeds.filter((d) => d.deed === 'gun')).toHaveLength(1);
    steps(g, 60, stick(0, -1));
    expect(hits.some((h) => h.target === boss && h.attacker === g.player.id && h.damage > 0)).toBe(true);
    steps(g, ALERT.reload, stick(0, -1));
    steps(g, 1, stick(0, -1, 'shoot'));
    expect(deeds.filter((d) => d.deed === 'gun')).toHaveLength(2);
  });

  it('takes the blows meant for her helmsman in her hull, is driven off by the last, and comes in again', () => {
    const { g, boss, boat, fight } = sailing();
    const blow = { damage: 50, poise: 50, guard: 50, hitstop: 0, parryable: false, interrupts: false };
    const deeds = record(g, 'Alert');
    const hold = stick(0, -1);
    for (let i = 0; i < ALERT.hull; i++) {
      strike(g, boss, g.player.id, blow);
      strike(g, boss, g.player.id, blow); // the grace after one: the second does not count
      steps(g, ALERT.grace + 1, hold);
    }
    expect(deeds.filter((d) => d.deed === 'struck').map((d) => d.power)).toEqual([3, 2, 1, 0]);
    expect(deeds.at(-1)!.deed).toBe('driven');
    expect(fight.sig.sailing).toBe(0);
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBeNull();
    expect(distXZ(g.ecs.c.transform.get(g.player.id)!.pos, fight.arena)).toBeLessThan(fight.arena.radius);
    expect(SIGNATURES.cthulhu.status?.(g, boss, fight)).toContain('SHE WILL COME AGAIN');
    expect(fightPrompt(g)).toBeNull();
    g.ecs.c.health.get(g.player.id)!.immortal = true;
    for (let i = 0; i < 4000 && boat.way !== 'moored'; i++) steps(g, 1);
    expect(boat.way).toBe('moored');
    expect(boat.hull).toBe(ALERT.hull);
  });

  it('lets the one at her wheel leap clear, and lies where she was left', () => {
    const { g, boss, boat, fight, id } = sailing();
    steps(g, 30, stick(0, -1));
    steps(g, 1, press('dodge'));
    expect(fight.sig.sailing).toBe(0);
    expect(g.player.helm).toBeUndefined();
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBeNull();
    expect(boat.way).toBe('moored');
    const st = g.ecs.c.transform.get(id)!;
    expect(alongside(st.pos, st.yaw, g.ecs.c.transform.get(g.player.id)!.pos).gap).toBeGreaterThan(0);
    steps(g, 5);
    expect(fightAction(g)?.label).toBe("take the Alert's helm");
    expect(g.ecs.c.health.get(boss)!.hp).toBeGreaterThan(0);
  });

  it('does not let the investigator walk through her side', () => {
    const { g, id } = moored();
    const st = g.ecs.c.transform.get(id)!;
    const me = g.ecs.c.transform.get(g.player.id)!;
    for (let i = 0; i < 180; i++) {
      g.camera.yaw = g.camera.prevYaw = yawOf(st.pos.x - me.pos.x, st.pos.z - me.pos.z);
      steps(g, 1, { ...emptyInput(), moveY: 1 });
    }
    expect(alongside(st.pos, st.yaw, me.pos).gap).toBeGreaterThan(-0.3);
  });
});

describe('the Alert heard', () => {
  it('beats harder as she runs, rings the order given, and fires, all from where she lies', () => {
    const { g, boat } = sailing();
    const heard: { key: string; gain: number; at: boolean }[] = [];
    const note = (key: string, at: unknown, o: { gain?: number }): boolean => heard.push({ key, gain: o.gain ?? 1, at: !!at }) > 0;
    const audio = createShipAudio({ onStart() {} } as unknown as AudioEngine, g, (key, _sound, o = {}) => note(key, o.at, o), (set, at, o = {}) => note(set, at, o), () => ({ gain: 1, pan: 0 }));
    const listen = (frames: number, input: InputFrame): typeof heard => {
      heard.length = 0;
      for (let i = 0; i < frames; i++) {
        steps(g, 1, input);
        audio.update(1 / 60);
      }
      return heard.slice();
    };
    expect(listen(2, stick(0, -1, 'light')).some((h) => h.key === 'alertGun' && h.at)).toBe(true);
    const lying = listen(70, stick(0, 0)).filter((h) => h.key === 'ship:stroke');
    boat.steam = 1;
    const driven = listen(70, stick(0, 1)); // (short of him)
    const strokes = driven.filter((h) => h.key === 'ship:stroke');
    expect(driven.some((h) => h.key === 'ship:telegraph')).toBe(true);
    expect(strokes.length).toBeGreaterThan(lying.length);
    expect(strokes.at(-1)!.gain).toBeGreaterThan(lying.at(-1)!.gain);
    expect(strokes.every((h) => h.at)).toBe(true);
  });
});
