/** Local co-op (2026-11-30, systems/coop.ts, coopLife.ts, seats.ts): the companion's hand, its blows, its life and its place. */

import { describe, expect, it } from 'vitest';
import { emptyInput, type InputFrame } from '../src/core/input';
import { COOP, SIM } from '../src/data/tuning';
import { strike } from '../src/systems/combat';
import { joinCompanion, leaveCompanion } from '../src/systems/coop';
import { coopSystem as coopStep } from '../src/systems/coopLife';
import { createGame, createWorldGame, stepGame } from '../src/systems/game';
import { mountBar, selectMount, setAutomobileEntitlement, toggleMount } from '../src/systems/mounts';
import { teleport } from '../src/systems/checkpoints';
import { MOUNT_QUEST, OFFERED_MOUNT_IDS } from '../src/data/mounts';
import { QUESTS } from '../src/data/quests';
import { hostId, pilotOf } from '../src/systems/seats';
import { beyondReach, targetsOf } from '../src/systems/targets';
import { place, scriptedGame, steps } from './helpers';
import { createClaimWatch } from '../src/core/coopInput';
import { createRumbler } from '../src/core/rumble';
import { companionTint } from '../src/render/companionFigure';
import { createRumbleFx } from '../src/render/rumbleFx';
import { GUN } from '../src/data/tuning';
import { deathblow } from './worldHelpers';

const companionOf = (g: ReturnType<typeof createGame>): number => g.coop!.seat.id;

function hold(input: Partial<InputFrame>, ...pressed: (keyof InputFrame['pressed'])[]): InputFrame {
  const f = { ...emptyInput(), ...input };
  for (const b of pressed) [f.pressed[b], f.held[b]] = [true, true];
  return f;
}

describe('local co-op', () => {
  it('calls a companion of the investigator’s side beside them, and sends it home again', () => {
    const { g, player } = scriptedGame();
    expect(joinCompanion(g)).toBe(true);
    expect(joinCompanion(g)).toBe(false);
    const id = companionOf(g);
    const [me, them] = [g.ecs.c.transform.get(player)!.pos, g.ecs.c.transform.get(id)!.pos];
    expect(Math.hypot(me.x - them.x, me.z - them.z)).toBeLessThan(COOP.beside + 0.6);
    expect(g.ecs.c.combatant.get(id)?.faction).toBe('player');
    expect(g.ecs.c.health.get(id)!.max).toBe(g.ecs.c.health.get(player)!.max);
    expect(pilotOf(g, id)).toBe(g.coop!.seat);
    expect(hostId(g)).toBe(player);
    leaveCompanion(g);
    expect(g.coop).toBeUndefined();
    expect(g.ecs.c.transform.has(id)).toBe(false);
    expect(g.player.id).toBe(player);
  });

  it('walks by its own stick, and the investigator stands still', () => {
    const { g, player } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    const [p0, c0] = [{ ...g.ecs.c.transform.get(player)!.pos }, { ...g.ecs.c.transform.get(id)!.pos }];
    g.coop!.input = { ...emptyInput(), moveY: 1 };
    steps(g, 30);
    const [p1, c1] = [g.ecs.c.transform.get(player)!.pos, g.ecs.c.transform.get(id)!.pos];
    expect(Math.hypot(c1.x - c0.x, c1.z - c0.z)).toBeGreaterThan(1.5);
    expect(Math.hypot(p1.x - p0.x, p1.z - p0.z)).toBeLessThan(0.2);
  });

  it('strikes with its own buttons and the host’s weapon, and its kills pay into the one purse', () => {
    const { g, deepOne } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    const at = g.ecs.c.transform.get(deepOne)!.pos;
    place(g, id, at.x, at.z - 1.4, 0);
    g.coop!.input = hold({}, 'light');
    stepGame(g, emptyInput());
    g.coop!.input = emptyInput();
    const before = g.ecs.c.health.get(deepOne)!.hp;
    steps(g, 40);
    expect(g.ecs.c.health.get(deepOne)!.hp).toBeLessThan(before);
    const purse = g.player.echoes;
    g.ecs.c.health.get(deepOne)!.hp = 1;
    strike(g, id, deepOne, deathblow);
    expect(g.player.echoes).toBeGreaterThan(purse);
    expect(g.coop!.seat.echoes).toBe(0);
  });

  it('is the foes’ to strike, and nothing reaches it while the host is in a cutscene', () => {
    const { g, deepOne } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    expect(targetsOf(g, deepOne)).toContain(id);
    g.cutscene = true;
    expect(beyondReach(g, id)).toBe(true);
    expect(strike(g, deepOne, id, deathblow)).toBe('dodged');
    g.cutscene = false;
  });

  it('struck down, it lies there and is raised by the host kneeling beside it', () => {
    const { g, player, deepOne } = scriptedGame();
    g.ecs.c.combatant.delete(deepOne);
    joinCompanion(g);
    const id = companionOf(g);
    for (let i = 0; i < 4 && g.ecs.c.health.get(id)!.hp > 0; i++) strike(g, deepOne, id, deathblow);
    steps(g, 2);
    expect(g.coop!.downed).toBeGreaterThan(0);
    expect(targetsOf(g, deepOne)).not.toContain(id);
    const at = g.ecs.c.transform.get(id)!.pos;
    place(g, player, at.x + 1, at.z, 0);
    steps(g, Math.round(COOP.revive * SIM.hz) + 2, hold({}, 'interact'));
    expect(g.coop!.downed).toBe(0);
    expect(g.ecs.c.health.get(id)!.hp).toBeGreaterThan(0);
    expect(g.ecs.c.actor.get(id)!.move).toBeNull();
  });

  it('bled out, it is gone a while and comes back beside the host, whole', () => {
    const { g, player, deepOne } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    for (let i = 0; i < 4 && g.ecs.c.health.get(id)!.hp > 0; i++) strike(g, deepOne, id, deathblow);
    g.ecs.c.brain.delete(deepOne);
    steps(g, Math.round(COOP.bleed * SIM.hz) + 3);
    expect(g.coop!.away).toBeGreaterThan(0);
    expect(g.ecs.c.dead.has(id)).toBe(true);
    steps(g, Math.round(COOP.back * SIM.hz) + 2);
    expect(g.coop!.away).toBe(0);
    expect(g.ecs.c.dead.has(id)).toBe(false);
    const h = g.ecs.c.health.get(id)!;
    expect(h.hp).toBe(h.max);
    const [me, them] = [g.ecs.c.transform.get(player)!.pos, g.ecs.c.transform.get(id)!.pos];
    expect(Math.hypot(me.x - them.x, me.z - them.z)).toBeLessThan(COOP.beside + 1);
  });

  it('is set down beside the host when it is left far behind', () => {
    const { g, player } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    place(g, player, 0, -18, 0);
    place(g, id, 0, 18, 0); // (the arena is 44 m across)
    steps(g, 1);
    const [me, them] = [g.ecs.c.transform.get(player)!.pos, g.ecs.c.transform.get(id)!.pos];
    expect(Math.hypot(me.x - them.x, me.z - them.z)).toBeLessThan(COOP.beside + 1);
  });

  it('a horror takes half of each blow while a companion stands with the investigator', () => {
    const g = createGame({ creature: 'keziah_mason' });
    const foe = [...g.ecs.c.fight.keys()][0];
    const hp = (): number => g.ecs.c.health.get(foe)!.hp;
    const blow = { damage: 40, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false };
    const h = g.ecs.c.health.get(foe)!;
    const before = hp();
    strike(g, g.player.id, foe, blow);
    const alone = before - hp();
    h.hp = before;
    joinCompanion(g);
    strike(g, g.player.id, foe, blow);
    expect(before - hp()).toBeCloseTo(alone * COOP.horrorTakes, 0); // half: its health weighs twice, for two hands
  });

  it('the shared camera leans toward the companion', () => {
    const { g, player } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    place(g, player, 0, 0, 0);
    place(g, id, 8, 0, 0);
    steps(g, 120);
    expect(g.camera.share!.x).toBeGreaterThan(1);
    expect(g.camera.spread!).toBeGreaterThan(0.5);
  });

  it('its own revolver spends its own rounds, not the host’s', () => {
    const { g, deepOne } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    const at = g.ecs.c.transform.get(deepOne)!.pos;
    place(g, id, at.x, at.z - 6, 0);
    const [hostAmmo, hostRounds] = [g.player.ammo, g.player.rounds];
    g.coop!.input = hold({}, 'shoot');
    stepGame(g, emptyInput());
    g.coop!.input = emptyInput();
    steps(g, 40);
    expect(g.coop!.seat.ammo).toBe(GUN.chamber - 1);
    expect([g.player.ammo, g.player.rounds]).toEqual([hostAmmo, hostRounds]);
  });

  it('its sprint wears its own stamina', () => {
    const { g, player } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    const run = { ...emptyInput(), moveY: 1 };
    [run.held.dodge, run.pressed.dodge] = [true, true];
    g.coop!.input = run;
    stepGame(g, emptyInput());
    g.coop!.input = { ...run, pressed: emptyInput().pressed };
    steps(g, 40);
    expect(g.coop!.seat.sprinting).toBe(true);
    expect(g.ecs.c.stamina.get(id)!.value).toBeLessThan(g.ecs.c.stamina.get(id)!.max);
    expect(g.ecs.c.stamina.get(player)!.value).toBe(g.ecs.c.stamina.get(player)!.max);
  });

  it('rides aboard the host’s rig, and gets down beside it', () => {
    const { g } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    g.coop!.host.mount.active = 'chariot';
    coopStep(g);
    expect(g.coop!.aboard).toBe(true);
    expect(g.ecs.c.dead.has(id)).toBe(true);
    g.coop!.host.mount.active = null;
    coopStep(g);
    expect(g.coop!.aboard).toBe(false);
    expect(g.ecs.c.dead.has(id)).toBe(false);
  });

  it('is no obstacle to the mount the host calls while it stands beside them, and rides along on it', () => {
    for (const mount of OFFERED_MOUNT_IDS) {
      const g = createWorldGame();
      g.overworld!.quests.set(MOUNT_QUEST, QUESTS[MOUNT_QUEST].stages.length);
      setAutomobileEntitlement(g, true);
      expect(selectMount(g, mount)).toBe(true);
      teleport(g, { x: -157, z: 340, yaw: 0.036 }); // (open road)
      joinCompanion(g);
      steps(g, 10);
      expect(mountBar(g), mount).toBe(null);
      expect(toggleMount(g), mount).toBe(true);
      steps(g, 2);
      expect(g.coop!.aboard, mount).toBe(true);
      expect(g.player.mount.active, mount).toBe(mount);
    }
  });

  it('a rest at an Elder Sign brings it back whole, its Reagent and cylinder filled', () => {
    const { g, deepOne } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    [g.coop!.seat.reagent, g.coop!.seat.ammo] = [0, 0];
    for (let i = 0; i < 4 && g.ecs.c.health.get(id)!.hp > 0; i++) strike(g, deepOne, id, deathblow);
    steps(g, 2);
    g.events.emit('Rested', { sign: 'x', name: 'x' });
    expect(g.coop!.downed).toBe(0);
    expect(g.coop!.seat.reagent).toBe(g.coop!.seat.reagentMax);
    expect(g.coop!.seat.ammo).toBe(GUN.chamber);
    expect(g.ecs.c.health.get(id)!.hp).toBe(g.ecs.c.health.get(id)!.max);
  });

  it('a second controller is claimed by a fresh press of A or Start, never the host’s, nor the host’s read from the other list', () => {
    const pad = (a: boolean) => ({ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: a && i === 0, value: a && i === 0 ? 1 : 0 })) });
    const watch = createClaimWatch();
    expect(watch('', [{ key: 'browser:1:Pad', reading: pad(true) }])).toBeNull(); // held from before: no press
    expect(watch('', [{ key: 'browser:1:Pad', reading: pad(false) }])).toBeNull();
    expect(watch('', [{ key: 'browser:1:Pad', reading: pad(true) }])).toBe('browser:1:Pad');
    const host = createClaimWatch();
    const list = (a: boolean) => [{ key: 'browser:0:Mine', reading: pad(a) }, { key: 'shell:0:Mine', reading: pad(a) }];
    host('browser:0:Mine', list(false));
    expect(host('browser:0:Mine', list(true))).toBeNull();
  });

  it('a companion’s shot that kills pays into the host’s purse (the kill lands with the host’s hand the game’s)', () => {
    const { g, deepOne } = scriptedGame();
    joinCompanion(g);
    const id = companionOf(g);
    const at = g.ecs.c.transform.get(deepOne)!.pos;
    place(g, id, at.x, at.z - 4, 0);
    g.ecs.c.health.get(deepOne)!.hp = 1;
    const purse = g.player.echoes;
    g.coop!.input = hold({}, 'shoot');
    stepGame(g, emptyInput());
    g.coop!.input = emptyInput();
    steps(g, 40);
    expect(g.ecs.c.health.get(deepOne)!.hp).toBe(0);
    expect(g.player.echoes).toBeGreaterThan(purse);
    expect(g.player).toBe(g.coop!.host);
  });

  it('the companion’s coat is of a paler cloth, and nothing else of them is', () => {
    const light = (c: readonly number[]): number => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
    expect(light(companionTint([0.25, 0.26, 0.255]))).toBeGreaterThan(light([0.25, 0.26, 0.255]) * 1.4);
    const own = { skin: [0.62, 0.42, 0.32], glove: [0.3, 0.16, 0.11], scarf: [0.45, 0.12, 0.1], brass: [0.5, 0.36, 0.16] } as const;
    for (const [what, c] of Object.entries(own)) companionTint([...c]).forEach((v, i) => expect(v, what).toBeCloseTo(c[i], 6));
  });

  it('a companion’s rumble, disposed of, hears nothing more', () => {
    const { g } = scriptedGame();
    joinCompanion(g);
    const rumbler = createRumbler(() => undefined);
    const fx = createRumbleFx(g, () => 0, rumbler, () => g.coop!.seat.id);
    g.events.emit('Vanquished', { entity: 0, name: 'x' });
    expect(rumbler.live).toBeGreaterThan(0);
    fx.dispose();
    g.events.emit('Vanquished', { entity: 0, name: 'x' });
    expect(rumbler.live).toBe(0);
  });
});
