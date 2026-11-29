import { afterEach, describe, expect, it } from 'vitest';
import { cadence, createStepGate, GAIT, startPhase, stepLength, STRIDE_START } from '../src/render/stridePhase';
import { PLAYER } from '../src/data/tuning';
import { createFoley, strideAt } from '../src/render/audio/foley';
import { createStrideClock } from '../src/render/footfalls';
import type { Sampler } from '../src/render/audio/sampler';
import { createWorldGame } from '../src/systems/game';
import { findGround, stride } from './footHelpers';

afterEach(() => void ([GAIT.serial, GAIT.phase, GAIT.hz] = [0, 0, 0]));

describe('one stride for the eye and the ear (2026-11-28)', () => {
  it('a step is the ground the legs cover between two heel strikes: the footfalls heard keep the cadence of the figure drawn', () => {
    for (const speed of [1, 1.5, 2.2, 3, PLAYER.walkSpeed, 5.5, PLAYER.sprintSpeed]) {
      expect(speed / stepLength(speed), `${speed} m/s`).toBeCloseTo(2 * cadence(speed), 6); // footfalls a second
      expect(strideAt(speed)).toBe(stepLength(speed)); // (the foley's stride is this one)
    }
    expect(PLAYER.walkSpeed / stepLength(PLAYER.walkSpeed)).toBeLessThan(3.6); // (they were 4 a second as he is carried, and 4.9 at a sprint)
    expect(PLAYER.sprintSpeed / stepLength(PLAYER.sprintSpeed)).toBeLessThan(4.1);
    expect(stepLength(0)).toBeGreaterThan(0.15); // (a body hardly moving does not step without end)
  });

  it('with no figure drawn a footfall is counted by the ground covered, the feet taking turns', () => {
    const gate = createStepGate();
    const feet: number[] = [];
    for (let i = 0; i < 600; i++) {
      const f = gate.step(4.2 / 60, 4.2);
      if (f) feet.push(f);
    }
    expect(feet.length).toBe(Math.floor(42 / stepLength(4.2)));
    expect(feet.every((f, i) => i === 0 || f === -feet[i - 1])).toBe(true);
    gate.step(1, 4.2);
    gate.pass(true); // a move: what was counted toward the next step is let go
    expect(gate.step(0.3, 4.2)).toBe(0);
  });

  it('with the figure drawn a footfall falls as its heel does, on its side: the right at the top of a stride, the left half way', () => {
    const gate = createStepGate();
    const hz = cadence(4.2);
    const heard: { foot: number; phase: number }[] = [];
    [GAIT.serial, GAIT.phase, GAIT.hz] = [1, startPhase(false), hz];
    gate.pass();
    for (let i = 0; i < 240; i++) {
      GAIT.phase += (2 * Math.PI * hz) / 60;
      GAIT.serial++;
      const foot = gate.step(4.2 / 60, 4.2);
      if (foot) heard.push({ foot, phase: GAIT.phase });
    }
    expect(heard.length).toBeGreaterThanOrEqual(13); // four seconds at 1.76 strides a second, two boots a stride
    expect(heard.length).toBeLessThanOrEqual(15);
    expect(heard[0].foot).toBe(-1); // (a walk begun on the right boot sets the left down first)
    for (const h of heard) {
      const cycle = (h.phase / (2 * Math.PI)) % 1;
      const toStrike = h.foot === 1 ? Math.min(cycle, 1 - cycle) : Math.abs(cycle - 0.5);
      expect(toStrike, `${h.foot} at ${cycle.toFixed(3)}`).toBeLessThan(hz * (STRIDE_START.lead + 1 / 60) + 1e-6); // within the lead and a frame of the heel
    }
    expect(heard.every((h, i) => i === 0 || h.foot === -heard[i - 1].foot)).toBe(true);
  });

  it('a stride begun anew sounds nothing of itself, and a move passed leaves no step owed', () => {
    const gate = createStepGate();
    [GAIT.serial, GAIT.phase] = [1, 9.2 * Math.PI];
    gate.pass();
    GAIT.phase = startPhase(true); // he stood: the stride waits at a first step
    expect(gate.step(0.07, 4.2)).toBe(0);
    GAIT.phase = startPhase(true) + 0.3 * 2 * Math.PI; // and the right boot comes down
    expect(gate.step(0.07, 4.2)).toBe(1);
    for (let i = 0; i < 30; i++) (GAIT.phase += 0.4, gate.pass()); // a roll: the legs go on, nothing is counted
    expect(gate.step(0.07, 4.2)).toBe(0);
  });

  it('heard and printed, a footfall for every heel that comes down, whatever the rate the picture is drawn at', () => {
    for (const hz of [60, 144, 240]) {
      const g = createWorldGame();
      const at = findGround(g, 'mountains', 'snow', 60, 0)!;
      const tr = g.ecs.c.transform.get(g.player.id)!;
      tr.pos = { x: at.x, y: 1, z: at.z };
      tr.prev = { ...tr.pos };
      const pans: number[] = [];
      const sampler: Sampler = { load: async () => undefined, buffer: () => null, settled: () => true, forget: () => undefined, play: (_s, o = {}) => (pans.push(o.pan ?? 0), true) };
      const foley = createFoley(g, sampler, () => true);
      const clock = createStrideClock(g);
      const cad = cadence(4.2);
      let [prints, strikes] = [0, 0];
      [GAIT.serial, GAIT.phase, GAIT.hz] = [1, startPhase(false), cad];
      for (let i = 0; i < hz * 8; i++) {
        if (Math.floor(((i + 1) * 60) / hz) - Math.floor((i * 60) / hz) > 0) stride(g, 4.2 / 60, 0); // (the simulation steps 60 times a second)
        const before = Math.floor(GAIT.phase / Math.PI);
        GAIT.phase += (2 * Math.PI * cad) / hz;
        GAIT.serial++;
        strikes += Math.floor(GAIT.phase / Math.PI) - before;
        foley.update((i + 1) / hz, () => ({ gain: 1, pan: 0 }), () => undefined);
        if (clock.step((i + 1) / hz)) prints++;
      }
      expect(strikes, `${hz} Hz`).toBeGreaterThan(26);
      expect(Math.abs(pans.length - strikes), `${hz} Hz heard`).toBeLessThanOrEqual(1);
      expect(Math.abs(prints - strikes), `${hz} Hz printed`).toBeLessThanOrEqual(1);
      expect(pans.every((p, k) => k === 0 || Math.sign(p) === -Math.sign(pans[k - 1])), `${hz} Hz sides`).toBe(true);
      [GAIT.serial, GAIT.phase, GAIT.hz] = [0, 0, 0];
    }
  });

  it('the feet take turns to lead a walk, each from a boot planted and the other coming through', () => {
    for (const other of [false, true]) {
      const cycle = startPhase(other) / (2 * Math.PI);
      expect(cycle % 0.5).toBeGreaterThan(0.15);
      expect(cycle % 0.5).toBeLessThan(0.36); // (a run's boot is down for 0.36 of a stride)
    }
    expect(startPhase(true) - startPhase(false)).toBeCloseTo(Math.PI);
  });
});
