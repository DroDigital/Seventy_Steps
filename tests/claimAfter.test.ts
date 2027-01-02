import { beforeEach, describe, expect, it } from 'vitest';
import { wrapAngle } from '../src/core/geom';
import { CLAIM } from '../src/data/claimScene';
import { CLOCK, SIM } from '../src/data/tuning';
import { AFTER, claimAfterSystem, idleFor, idleGaze, pointIsUp } from '../src/systems/claimAfter';
import type { Game } from '../src/systems/components';
import { createGame } from '../src/systems/game';
import { claim } from '../src/systems/outsideness';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';
import { setStanding } from '../src/systems/standingLever';
import { record } from './worldHelpers';

/** What the night under the thing in the sky leaves in him (2027-01-02; docs/OUTSIDENESS.md 4.4): it answers whoever looks up at it, and whoever is left standing turns to it by himself. */

/** Sets the night to a phase of itself (systems/clock.ts), so many nights on. */
const nightAt = (g: Game, phase: number, nights = 1): void => void (g.frame = Math.round((phase - CLOCK.start + nights) * CLOCK.night * SIM.hz));

let g: Game;
const DOWN = 0.2; // (the camera's pitch on the way: it looks down on him a little)
beforeEach(() => {
  g = createGame({ bare: true, luck: false, seed: 5 } as Parameters<typeof createGame>[0]);
  g.overworld = createOverworld('arkham');
  g.overworld.region = 'arkham';
  for (const e of [...g.ecs.c.dread.keys()]) g.ecs.despawn(e);
  g.player.peace = null;
  g.ecs.c.mover.get(g.player.id)!.face = null;
  claim(g);
  g.mind.sanity = 50;
  [g.camera.yaw, g.camera.pitch] = [CLAIM.bearing, DOWN];
  nightAt(g, 0.8);
});

/** The rule alone for so many seconds, and his body following what it is told (as movement.ts has it: a face is turned to within the step, and asked for anew in the next). */
function goesOn(seconds: number, each: () => void = () => {}): void {
  const me = g.ecs.c.transform.get(g.player.id)!;
  const m = g.ecs.c.mover.get(g.player.id)!;
  for (let i = 0; i < seconds * SIM.hz; i++) {
    g.frame++;
    each();
    claimAfterSystem(g);
    if (m.face !== null) me.yaw = m.face;
    m.face = null;
  }
}
/** The camera turned up at the point, or so many degrees beside it. */
const looks = (aside = 0, up = 20): void => void ([g.camera.yaw, g.camera.pitch] = [CLAIM.bearing + (aside * Math.PI) / 180, (-up * Math.PI) / 180]);

describe('whoever looks up at the point in the last part of a night', () => {
  it('is answered after three seconds, once in that night, and his mind is a little calmer; and again in the next', () => {
    const answers = record(g, 'SkyAnswered');
    looks();
    goesOn(AFTER.gaze - 0.3);
    expect(answers).toHaveLength(0);
    goesOn(0.6);
    expect(answers).toHaveLength(1);
    expect(g.mind.sanity).toBe(50 + AFTER.calms);
    goesOn(20);
    expect(answers).toHaveLength(1);
    nightAt(g, 0.8, 2);
    goesOn(AFTER.gaze + 0.3);
    expect(answers).toHaveLength(2);
  });

  it('is not when he looks past it, or under it, or away again too soon', () => {
    const answers = record(g, 'SkyAnswered');
    for (const [aside, up] of [[AFTER.aside + 3, 20], [-AFTER.aside - 3, 20], [180, 20], [0, AFTER.up - 3]] as const) {
      looks(aside, up);
      goesOn(6);
    }
    let t = 0;
    goesOn(20, () => looks((t += 1 / SIM.hz) % 2.5 < 2 ? 0 : 40)); // (two seconds at it, half a second beside it)
    expect(answers).toHaveLength(0);
  });

  it('is not by day’s end, under a roofed land, behind rain, or while it sings; nor whoever has not seen it', () => {
    const answers = record(g, 'SkyAnswered');
    looks();
    const nothing = (): void => {
      expect(pointIsUp(g) && !g.overworld!.singing).toBe(false);
      goesOn(5);
      expect(answers).toHaveLength(0);
    };
    nightAt(g, 0.4);
    nothing();
    nightAt(g, 0.8);
    g.overworld!.region = 'kn_yan';
    nothing();
    g.overworld!.region = 'arkham';
    Object.assign(g.overworld!.weather, { kind: 'rain', amount: 0.8 });
    nothing();
    Object.assign(g.overworld!.weather, { kind: 'clear', amount: 0 });
    g.overworld!.singing = { what: 'seal', n: 1, t: 3, drowned: null };
    nothing();
    delete g.overworld!.singing;
    g.overworld!.told.delete('claim');
    goesOn(5);
    expect(answers).toHaveLength(0);
  });

  it('is not once the seal has made it stop: it is not up there, and nobody turns to it; after the two other endings it is', () => {
    const answers = record(g, 'SkyAnswered');
    looks();
    g.overworld!.ending = 'seal';
    expect(pointIsUp(g)).toBe(false);
    goesOn(40);
    expect([answers.length, idleGaze(g)]).toEqual([0, null]);
    g.overworld!.ending = 'silver_key';
    expect(pointIsUp(g)).toBe(true);
    goesOn(5);
    expect(answers).toHaveLength(1);
  });
});

describe('whoever is left standing', () => {
  /** How long it takes until he has turned to it from having his back to it, or null: he does not. */
  const turnsAfter = (most = 170): number | null => {
    const me = g.ecs.c.transform.get(g.player.id)!;
    const m = g.ecs.c.mover.get(g.player.id)!;
    m.vx = 1; // (he has just come here)
    goesOn(0.1);
    m.vx = 0;
    me.yaw = CLAIM.bearing + 2.6;
    const from = me.yaw;
    for (let t = 0; t < most; t += 0.5) {
      goesOn(0.5);
      if (Math.abs(wrapAngle(me.yaw - from)) > 0.01) return t;
    }
    return null;
  };

  it('turns to it by himself, slowly, and looks up at it while it is there; at any other hour down at the floor', () => {
    const me = g.ecs.c.transform.get(g.player.id)!;
    me.yaw = CLAIM.bearing + 2.6;
    goesOn(AFTER.idle.nearer[1] - 1);
    expect(idleGaze(g)).toBeNull();
    expect(me.yaw).toBeCloseTo(CLAIM.bearing + 2.6, 6);
    let most = 0;
    let was = me.yaw;
    goesOn(9, () => {
      most = Math.max(most, Math.abs(wrapAngle(me.yaw - was)));
      was = me.yaw;
    });
    expect(most).toBeLessThanOrEqual(AFTER.turns / SIM.hz + 1e-9);
    expect(Math.abs(wrapAngle(me.yaw - CLAIM.bearing))).toBeLessThan(0.02);
    expect(idleGaze(g)).toBe('up');
    nightAt(g, 0.5);
    goesOn(0.2);
    expect(idleGaze(g)).toBe('down');
  });

  it('is himself again with the first key', () => {
    const me = g.ecs.c.transform.get(g.player.id)!;
    const m = g.ecs.c.mover.get(g.player.id)!;
    me.yaw = CLAIM.bearing + 2.6;
    goesOn(AFTER.idle.nearer[1] + 1);
    expect(idleGaze(g)).toBe('up');
    const yaw = me.yaw;
    goesOn(1, () => { m.vx = 1; });
    m.vx = 0;
    expect(idleGaze(g)).toBeNull();
    goesOn(5);
    expect(me.yaw).toBe(yaw);
  });

  it('the nearer he is to the tall man the sooner, and at the last not any more: it is not up there then', () => {
    const waits = ([1, 2, 3, 4, 5] as const).map((n) => {
      setStage(g, n);
      expect(idleFor(g)).toBe(AFTER.idle.nearer[n]);
      return turnsAfter(45);
    });
    for (let n = 1; n < 4; n++) expect(waits[n]!, `${n + 1}`).toBeLessThan(waits[n - 1]!);
    expect(waits[4]).toBeNull();
  });

  it('among those he stood by it takes longer with every step, and in their midst he does not', () => {
    const waits = ([1, 2, 3, 4, 5] as const).map((n) => {
      setStanding(g, n);
      return turnsAfter();
    });
    for (let n = 1; n < 4; n++) expect(waits[n]!, `${n + 1}`).toBeGreaterThan(waits[n - 1]!);
    expect(waits[4]).toBeNull();
  });
});
