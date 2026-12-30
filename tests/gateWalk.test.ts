import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { CAMERA_MODES } from '../src/data/cameraModes';
import { setArena } from '../src/systems/bossFight';
import { spawnCreature } from '../src/systems/creatures';
import { gatePlace, interactable } from '../src/systems/checkpoints';
import { t } from '../src/core/i18n';
import { press } from './helpers';
import type { Game } from '../src/systems/components';
import { createWorldGame, stepGame } from '../src/systems/game';
import { aboutGate, enterGate, GATE_WALK, gateNear, gateStepSystem, groundWalked, leadsTo } from '../src/systems/gateWalk';
import { outOfReach } from '../src/systems/targets';
import type { GatePlace } from '../src/world/placements';
import { demoAllows } from '../src/systems/demo';
import { worldLayout } from '../src/world/placements';
import { yawOfDir } from '../src/world/worldMap';
import { goTo, record, run } from './worldHelpers';

const pos = (g: Game) => g.ecs.c.transform.get(g.player.id)!.pos;
/** One whose strength the far realms are within: a gate opens to them at the first step (to a newcomer it says first that they are not: tests/guidance.test.ts). */
const strongGame = (): Game => {
  const g = createWorldGame();
  Object.assign(g.player.levels, { vigour: 15, might: 14 });
  return g;
};

/** Walks toward `to` (no E) until `done`, or `max` frames. */
function walkTo(g: Game, to: { x: number; z: number }, done: () => boolean, max = 600): number {
  for (let i = 0; i < max; i++) {
    if (done()) return i;
    const p = pos(g);
    g.camera.yaw = g.camera.prevYaw = Math.atan2(to.x - p.x, to.z - p.z);
    const f = emptyInput();
    f.moveY = 1;
    stepGame(g, f);
  }
  return max;
}

/** A point `ahead` metres in front of a gate's veil and `across` along it. */
function near(t: GatePlace, ahead: number, across: number): { x: number; z: number } {
  const yaw = yawOfDir(t.face);
  return { x: t.x + Math.sin(yaw) * ahead + Math.cos(yaw) * across, z: t.z + Math.cos(yaw) * ahead - Math.sin(yaw) * across };
}

/** Walks at `gate` from before it for `frames`, and says how near its veil they came (less than nothing: out at its back). */
function pressedTo(g: Game, gate: GatePlace, frames: number): number {
  let nearest = Infinity;
  for (let i = 0; i < frames; i++) {
    walkTo(g, near(gate, -3, 0), () => false, 1);
    nearest = Math.min(nearest, aboutGate(gate, pos(g)).ahead);
  }
  return nearest;
}

describe('the walk past the pane (2026-12-30: they are seen to walk on into the land beyond)', () => {
  it('no stone of a gate, nor what stands before it, draws the camera in on them as they go, from before it or behind it', () => {
    const short: string[] = [];
    let free = 0;
    for (const gate of worldLayout().gates) {
      if (!gatePlace(gate.to)) continue;
      for (const side of [1, -1] as const) {
        const g = strongGame();
        const from = near(gate, 1.4 * side, 0);
        goTo(g, from.x, from.z);
        const yaw = yawOfDir(gate.face) + (side > 0 ? Math.PI : 0);
        Object.assign(g.camera, { yaw, prevYaw: yaw });
        for (let i = 0; i < 40; i++) stepGame(g, emptyInput());
        const stood = g.camera.dist;
        if (stood > CAMERA_MODES[g.camera.mode].distance * 0.9) free++;
        enterGate(g, gate);
        let least = Infinity;
        while (g.player.gatePass) {
          stepGame(g, emptyInput());
          if (g.player.gatePass) least = Math.min(least, g.camera.dist);
        }
        if (least < stood * 0.8) short.push(`${gate.id} ${side > 0 ? 'before' : 'behind'}: ${stood.toFixed(2)} to ${least.toFixed(2)} m`);
      }
    }
    expect(short).toEqual([]);
    expect(free).toBeGreaterThan(40); // (nearly everywhere it hangs at its full length to begin with: behind the two gates of the dream a wall stands close)
  });
});

describe('the gates are walked through (round 60: "accessible via straightforward pedestrian movement")', () => {
  it('walking into a gate\'s veil draws the investigator on into it, out of reach, and through to its twin, with no E', () => {
    const g = strongGame();
    const gate = gatePlace('hub_australia')!;
    const twin = gatePlace(gate.to)!;
    goTo(g, gate.arrive.x, gate.arrive.z);
    run(g, 1);
    const [entering, moved] = [record(g, 'GateEntering'), record(g, 'Travelled')];
    walkTo(g, near(gate, -3, 0), () => entering.length > 0);
    expect(entering).toEqual([{ gate: gate.id, x: gate.x, z: gate.z, frames: expect.any(Number) }]);
    expect(entering[0].frames).toBeGreaterThanOrEqual(GATE_WALK.frames);
    expect(outOfReach(g)).toBe(true); // the walk in is not theirs: nothing reaches them
    expect(interactable(g)).toBeNull(); // nor is E: no prompt to pass it stands over the walk
    const at = { ...pos(g) };
    stepGame(g, { ...emptyInput(), moveX: 1 }); // nor does the stick move them
    expect(aboutGate(gate, pos(g)).ahead).toBeLessThanOrEqual(aboutGate(gate, at).ahead + 1e-6);
    run(g, entering[0].frames);
    expect(moved).toEqual([{ via: 'gate', to: twin.id, name: twin.name }]);
    expect(pos(g)).toMatchObject({ x: twin.arrive.x, z: twin.arrive.z });
    expect(g.player.gatePass).toBeNull();
    run(g, 180); // those come through stand clear of the twin's veil, and are not sent straight back
    expect(moved).toHaveLength(1);
  });

  it('from behind as from before, but not past the jambs', () => {
    const g = strongGame();
    const gate = gatePlace('hub_australia')!;
    const entering = record(g, 'GateEntering');
    goTo(g, ...(Object.values(near(gate, -4, 0)) as [number, number]));
    run(g, 1);
    walkTo(g, near(gate, 3, 0), () => entering.length > 0, 300);
    expect(entering).toHaveLength(1); // from behind it, too
    const h = strongGame();
    const beside = record(h, 'GateEntering');
    goTo(h, ...(Object.values(near(gate, 4, 3.2)) as [number, number]));
    run(h, 1);
    walkTo(h, near(gate, -4, 3.2), () => false, 240); // past it, beyond a jamb
    expect(beside).toEqual([]);
  });

  it('a fight holds every gate shut: the step in is refused and said, not every step, and no walk begins', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_australia')!;
    goTo(g, gate.arrive.x, gate.arrive.z);
    const boss = spawnCreature(g, 'keziah_mason', { x: gate.arrive.x + 40, z: gate.arrive.z, yaw: 0 })!;
    g.ecs.c.fight.get(boss)!.engaged = true;
    Object.assign(g.ecs.c.brain.get(boss)!, { state: 'engage', target: g.player.id, cooldown: 1e9 }); // (it holds the fight, and stands, and lets them walk)
    g.ecs.c.body.get(boss)!.fixed = true;
    setArena(g, boss, { x: gate.x, z: gate.z, radius: 30 }); // the fight is about the gate (Kadath's Ultimate Gate stands in its hall), its fog behind them
    const [entering, notices, moved] = [record(g, 'GateEntering'), record(g, 'Notice'), record(g, 'Travelled')];
    const nearest = pressedTo(g, gate, 200);
    expect(nearest).toBeGreaterThan(GATE_WALK.touch); // held at its veil however long they press: never in it, nor out at its back
    expect(nearest).toBeLessThan(GATE_WALK.touch + 0.2); // and at the veil itself, not at some wall before it
    walkTo(g, near(gate, 4, 0), () => false, 40); // free to turn away from it
    expect(aboutGate(gate, pos(g)).ahead).toBeGreaterThan(nearest + 0.3);
    expect(entering).toEqual([]);
    expect(moved).toEqual([]);
    expect(notices.map((n) => n.text)).toEqual(['THE GATE WILL NOT OPEN WHILE A HORROR HOLDS YOU']);
  });

  it('one riding who steps into the veil is kept in the saddle and drawn on: there is no E, and the pace stays (mountPortal.ts)', () => {
    const g = strongGame();
    const gate = gatePlace('hub_australia')!;
    const entering = record(g, 'GateEntering');
    const [a, b] = [near(gate, 1.5, 0), near(gate, 0.3, 0)];
    goTo(g, a.x, a.z);
    run(g, 1);
    g.player.mount.active = 'grey';
    g.player.mount.speed = 10.5;
    const tr = g.ecs.c.transform.get(g.player.id)!;
    [tr.prev.x, tr.prev.z, tr.pos.x, tr.pos.z] = [a.x, a.z, b.x, b.z];
    gateStepSystem(g);
    expect(entering).toHaveLength(1);
    expect(g.player.mount.active).toBe('grey');
    expect(g.player.mount.speed).toBe(10.5);
    expect(g.player.gatePass).not.toBeNull();
  });

  it('the ground under them goes over from this land\'s to the far one\'s without a step, at every gate and from either side; and lies as that land does by the end', () => {
    const g = strongGame();
    const steps: string[] = [];
    for (const gate of worldLayout().gates) {
      const twin = gatePlace(gate.to);
      if (!twin) continue;
      for (const side of [1, -1]) {
        for (const across of [-0.7, 0, 0.7]) {
          const from = near(gate, side * GATE_WALK.touch, across);
          g.player.gatePass = { gate: gate.id, from, to: from, frame: 0, frames: 1 };
          const high = (out: number): number => { const p = near(gate, -side * out, across); return groundWalked(g, p.x, p.z); };
          let most = 0;
          for (let out = -0.3; out < 3.4; out += 0.02) most = Math.max(most, Math.abs(high(out + 0.02) - high(out)));
          if (most > 0.03) steps.push(`${gate.id} ${side} ${across}: ${most.toFixed(3)}`);
          expect(high(-0.2), gate.id).toBeCloseTo(g.world.ground(near(gate, side * 0.2, across).x, near(gate, side * 0.2, across).z), 6);
          const there = near(twin, 2, -side * across); // (out of the twin on its own side, whichever side one walked in from)
          const lies = g.world.ground(there.x, there.z) - twin.y;
          expect(Math.abs(high(2) - gate.y - lies), gate.id).toBeLessThan(0.03);
        }
      }
    }
    g.player.gatePass = null;
    expect(steps).toEqual([]);
  });

  it('E does nothing at a gate, nor does any prompt offer it', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_australia')!;
    goTo(g, gate.arrive.x, gate.arrive.z);
    run(g, 1);
    const moved = record(g, 'Travelled');
    stepGame(g, press('interact'));
    expect([moved, g.player.gatePass, interactable(g)]).toEqual([[], null, null]);
  });

  it('the notice says where a gate leads when a free investigator is near it: the region beyond, or the twin where it is the same one', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_australia')!;
    goTo(g, gate.arrive.x, gate.arrive.z);
    expect(gateNear(g)).toEqual({ id: gate.id, leads: 'Pnakotus' });
    expect(leadsTo(gate)).toBe('Pnakotus');
    expect(leadsTo(gatePlace('dream_wood_gate')!)).toBe('The Stairs of Slumber'); // (round 123: the stairs are a realm of their own)
    const deeper = gatePlace('dream_deeper')!;
    expect(leadsTo({ ...deeper, id: 'beside', to: deeper.id, x: deeper.x + 6 })).toBe(deeper.name); // a twin in the same region: the twin is the name
    goTo(g, gate.x + GATE_WALK.notice + 5, gate.z + 5);
    expect(gateNear(g)).toBeNull(); // too far to be told
    goTo(g, gate.arrive.x, gate.arrive.z);
    g.player.gatePass = { gate: gate.id, from: { x: 0, z: 0 }, to: { x: 0, z: 0 }, frame: 0, frames: 60 };
    expect(gateNear(g)).toBeNull(); // nothing while walking into the veil
    expect(t('hud.gateLeads', { name: 'Pnakotus' })).toMatch(/Pnakotus/);
  });

  it('in the demo, a step into a gate out of its realms is refused and said at once, and no walk begins (review of PR 142)', () => {
    const g = createWorldGame({ demo: true });
    const inDemo = (x: number, z: number): boolean => demoAllows(g, { x, z });
    const gate = worldLayout().gates.find((gt) => inDemo(gt.x, gt.z) && !inDemo(gatePlace(gt.to)!.arrive.x, gatePlace(gt.to)!.arrive.z))!;
    goTo(g, ...(Object.values(near(gate, -4, 0)) as [number, number]));
    run(g, 1);
    const [entering, said] = [record(g, 'GateEntering'), record(g, 'Notice')];
    walkTo(g, near(gate, 3, 0), () => said.length > 0, 300);
    walkTo(g, near(gate, 3, 0), () => false, 60); // pressing on
    expect(aboutGate(gate, pos(g)).ahead).toBeLessThan(-GATE_WALK.touch); // held on the side they came from
    expect(entering).toEqual([]);
    expect(said.map((n) => n.text)).toEqual([t('demo.closed')]);
  });
});
