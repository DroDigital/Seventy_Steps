import { describe, expect, it } from 'vitest';
import { emptyInput, type InputFrame } from '../src/core/input';
import { CAMERA_MODES } from '../src/data/cameraModes';
import { MOUNT_IDS, MOUNT_QUEST, MOUNT_TRAVERSAL, type MountId } from '../src/data/mounts';
import { QUESTS } from '../src/data/quests';
import { PLAYER } from '../src/data/tuning';
import { gatePlace, travel } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { createWorldGame, stepGame } from '../src/systems/game';
import { gateStepSystem } from '../src/systems/gateWalk';
import { cyclesFor } from '../src/systems/mountGait';
import { pacing, PORTAL_RIDE } from '../src/systems/mountPortal';
import { setAutomobileEntitlement, setChariotEntitlement } from '../src/systems/mounts';
import type { GatePlace } from '../src/world/placements';
import { yawOfDir } from '../src/world/worldMap';
import { goTo, run } from './worldHelpers';

const pos = (g: Game) => g.ecs.c.transform.get(g.player.id)!.pos;

function near(t: GatePlace, ahead: number, across: number): { x: number; z: number } {
  const yaw = yawOfDir(t.face);
  return { x: t.x + Math.sin(yaw) * ahead + Math.cos(yaw) * across, z: t.z + Math.cos(yaw) * ahead - Math.sin(yaw) * across };
}

function held(move = true, dodge = false): InputFrame {
  const input = emptyInput();
  if (move) input.moveY = 1;
  if (dodge) input.held.dodge = true; // still down: no new press
  return input;
}

/** Unlocks the reins and sits the investigator on `id` at `speed`, just across `gate`'s veil, the walk begun. */
function breach(g: Game, gate: GatePlace, id: MountId, speed: number): void {
  g.overworld!.quests.set(MOUNT_QUEST, QUESTS[MOUNT_QUEST].stages.length);
  if (id === 'chariot') setChariotEntitlement(g, true);
  if (id === 'automobile') setAutomobileEntitlement(g, true);
  const [a, b] = [near(gate, 1.5, 0), near(gate, 0.3, 0)];
  goTo(g, a.x, a.z);
  Object.assign(g.player.levels, { vigour: 15, might: 14 }); // the realm beyond is within their strength: the gate does not hold them to say it is not (tests/guidance.test.ts)
  run(g, 1);
  Object.assign(g.player.mount, { selected: id, active: id, speed });
  const tr = g.ecs.c.transform.get(g.player.id)!;
  [tr.prev.x, tr.prev.z, tr.pos.x, tr.pos.z] = [a.x, a.z, b.x, b.z];
  gateStepSystem(g);
}

/** Finishes the walk into the veil. The step that arrives is the last of these. */
function arrive(g: Game): void {
  const frames = g.player.gatePass!.frames;
  run(g, frames);
}

describe('a chariot taken through a gate', () => {
  it('comes out mounted, at the pace it went in, and the driver\'s camera', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_australia')!;
    const twin = gatePlace(gate.to)!;
    const speed = MOUNT_TRAVERSAL.gallop;
    breach(g, gate, 'grey', speed);
    expect(g.player.mount.speed).toBe(speed); // the walk does not brake it
    arrive(g);
    expect(g.player.gatePass).toBeNull();
    expect(g.player.mount.active).toBe('grey');
    expect(g.player.mount.speed).toBe(speed);
    expect(g.camera.mountLift).toBe(1.05);
    expect(g.camera.dist).toBeGreaterThan(CAMERA_MODES[g.camera.mode].distance);
    const yaw = g.ecs.c.transform.get(g.player.id)!.yaw;
    const along = Math.sin(yaw) * (pos(g).x - twin.arrive.x) + Math.cos(yaw) * (pos(g).z - twin.arrive.z);
    expect(along).toBeGreaterThan(0); // out of the gate, not back through it
    expect(Math.hypot(pos(g).x - gate.x, pos(g).z - gate.z)).toBeGreaterThan(20);
  });

  it('steps through it: the gait goes on with the ground it covers, at the pace it is seen to go, whatever pace is kept for the far side', () => { // (2026-12-30: the cycle stood still for the whole of the crossing, and the horse was drawn through with its legs held)
    for (const id of MOUNT_IDS) {
      const g = createWorldGame();
      const speed = MOUNT_TRAVERSAL.gallop;
      expect(pacing(g)).toBe(0);
      breach(g, gatePlace('hub_australia')!, id, speed);
      const tr = g.ecs.c.transform.get(g.player.id)!;
      const from = g.player.mount.phase;
      let [cycles, metres, still] = [0, 0, 0];
      while (g.player.gatePass!.frame < g.player.gatePass!.frames - 1) {
        const was = g.player.mount.phase;
        stepGame(g, emptyInput());
        const step = Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z);
        expect(pacing(g)).toBeCloseTo(step * 60, 6);
        expect(g.player.mount.phase - was).toBeCloseTo(cyclesFor(step, step * 60), 9); // a hoof that is down stays where it is
        if (step > 0.002 && g.player.mount.phase === was) still++;
        [cycles, metres] = [cycles + g.player.mount.phase - was, metres + step];
      }
      expect(still).toBe(0);
      expect(metres).toBeGreaterThan(1.2);
      expect(g.player.mount.phase - from).toBeCloseTo(cycles, 9);
      expect(cycles).toBeGreaterThan(0.6);
      expect(pacing(g)).toBeLessThan(3); // it walks in,
      expect(g.player.mount.speed).toBe(speed); // and the pace it came at is kept for it
      run(g, 2);
      expect(g.player.gatePass).toBeNull();
      expect(pacing(g)).toBe(speed);
    }
  });

  it('keeps that pace while the stick stays taken, then rides on as an ordinary mount', () => {
    for (const id of MOUNT_IDS) {
      const g = createWorldGame();
      const gate = gatePlace('hub_australia')!;
      const speed = MOUNT_TRAVERSAL.gallop;
      breach(g, gate, id, speed);
      arrive(g);
      stepGame(g, emptyInput()); // the journey's empty step: not a release, and not a brake
      expect(g.player.mount.active).toBe(id);
      expect(g.player.mount.speed).toBe(speed);
      for (let i = 0; i < PORTAL_RIDE.hold; i++) {
        stepGame(g, held());
        expect(g.player.mount.active).toBe(id);
        expect(g.player.mount.speed).toBe(speed); // no drop to a cruise, and no climb from a standstill
      }
      const at = pos(g).z;
      stepGame(g, held()); // the moment is over: still riding, the stick still taken
      expect(g.player.mount.active).toBe(id);
      expect(g.player.mount.speed).toBeGreaterThan(MOUNT_TRAVERSAL.cruise);
      expect(Math.abs(pos(g).z)).not.toBe(at);
    }
  });

  it('gives the pace back if the stick is taken again before the moment ends', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_australia')!;
    const speed = MOUNT_TRAVERSAL.gallop;
    breach(g, gate, 'grey', speed);
    arrive(g);
    stepGame(g, emptyInput());
    for (let i = 0; i < 8; i++) stepGame(g, emptyInput());
    expect(g.player.mount.active).toBe('grey');
    expect(g.player.mount.speed).toBeLessThan(speed); // letting go brakes, the ride itself stays for the moment
    stepGame(g, held());
    expect(g.player.mount.speed).toBe(speed);
  });

  it('sets them down when the moment ends without the stick', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_australia')!;
    breach(g, gate, 'grey', MOUNT_TRAVERSAL.cruise);
    arrive(g);
    stepGame(g, emptyInput());
    for (let i = 0; i < PORTAL_RIDE.hold; i++) {
      stepGame(g, emptyInput());
      expect(g.player.mount.active).toBe('grey');
    }
    stepGame(g, emptyInput());
    expect(g.player.mount.active).toBeNull();
    expect(g.player.mount.speed).toBe(0);
  });

  it('a blow on the way through, and a fast travel, still set them down', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_australia')!;
    breach(g, gate, 'grey', MOUNT_TRAVERSAL.gallop);
    run(g, 3);
    // The walk is out of reach, so a blow cannot land on its own; one that does (the Hit the mount already listens for) ends the carried ride, and they come through on foot.
    g.events.emit('Hit', { attacker: g.ecs.spawn(), target: g.player.id, outcome: 'hit', damage: 10 });
    expect(g.player.mount.active).toBeNull();
    arrive(g);
    expect(g.player.mount.active).toBeNull();
    expect(pos(g)).toMatchObject({ x: gatePlace(gate.to)!.arrive.x, z: gatePlace(gate.to)!.arrive.z });

    const h = createWorldGame();
    breach(h, gate, 'grey', MOUNT_TRAVERSAL.cruise);
    h.overworld!.discovered.add('hub_quad');
    expect(travel(h, 'hub_quad')).toBe(true); // a jump that is not the gate, even mid-crossing, still sets them down
    expect(h.player.mount.active).toBeNull();
    expect(h.player.gatePass).toBeNull();
    const at = { ...pos(h) };
    run(h, 30); // the abandoned walk does not pull them through the gate afterwards
    expect(pos(h)).toMatchObject({ x: at.x, z: at.z });
  });

  it('keeps a gallop that stayed held through the emptied crossing, once the moment ends', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_australia')!;
    const speed = MOUNT_TRAVERSAL.gallop;
    breach(g, gate, 'grey', speed);
    g.player.dodgeHeld = PLAYER.dodgeTapFrames + 1; // held past a tap on the way in; the walk's emptied stick must not let it go
    arrive(g);
    expect(g.player.dodgeHeld).toBeGreaterThan(PLAYER.dodgeTapFrames);
    stepGame(g, emptyInput()); // the journey's empty step
    expect(g.player.dodgeHeld).toBeGreaterThan(PLAYER.dodgeTapFrames);
    for (let i = 0; i < PORTAL_RIDE.hold + 1; i++) stepGame(g, held(true, true)); // the moment, then the step that leaves it
    expect(g.player.mount.active).toBe('grey');
    expect(g.player.sprinting).toBe(true);
    for (let i = 0; i < 30; i++) stepGame(g, held(true, true)); // an ordinary ride: the floor is gone, the gallop is the button still held
    expect(g.player.sprinting).toBe(true);
    expect(g.player.mount.speed).toBeCloseTo(speed, 5);
  });

  it('lets that gallop go when the button is up once the hand is back', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_australia')!;
    breach(g, gate, 'grey', MOUNT_TRAVERSAL.gallop);
    g.player.dodgeHeld = PLAYER.dodgeTapFrames + 1;
    arrive(g);
    stepGame(g, emptyInput());
    for (let i = 0; i < PORTAL_RIDE.hold + 1; i++) stepGame(g, held()); // the stick stays taken; the gallop button does not
    expect(g.player.dodgeHeld).toBe(-1);
    expect(g.player.sprinting).toBe(false);
    for (let i = 0; i < 30; i++) stepGame(g, held());
    expect(g.player.mount.active).toBe('grey');
    expect(g.player.mount.speed).toBeCloseTo(MOUNT_TRAVERSAL.cruise, 5);
  });
});
