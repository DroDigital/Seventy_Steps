/**
 * A swarm's members (render/models/modelSwarm.ts): they keep to the swarm's capsule and one of their own lengths past it, the
 * first few bite in a blow, a wound throws those it lands among, the killing blow kills those it crosses, and on the swarm's death
 * the rest flee and fall; a lit lantern near parts them. Picture only: none of it is read by the simulation.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseModel } from '../src/render/models/modelFormat';
import { createSwarm, leadersOf, stepSwarm, swarmOf, type SwarmBlow, type SwarmInput, type SwarmState } from '../src/render/models/modelSwarm';

const DIR = join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models');
const bytes = readFileSync(join(DIR, 'rat_swarm.s7m'));
const model = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
const spec = swarmOf(model)!;
const flat = (): number => 0;
const base: SwarmInput = { time: 0, dt: 1 / 60, x: 0, z: 0, yaw: 0, kind: 'carried', move: null, frame: 0, frames: 1, lantern: null };

function run(s: SwarmState, frames: number, at: (f: number) => Partial<SwarmInput>, blows: (f: number) => SwarmBlow[] = () => [], hurt: (i: number) => void = () => {}): void {
  for (let f = 0; f < frames; f++) {
    const part = at(f);
    stepSwarm(s, spec, { ...base, ...part, time: (part.time ?? 0) }, blows(f), hurt, flat);
  }
}

describe('a swarm of members', () => {
  it('is a swarm with a place for each member', () => {
    expect(model.plan).toBe('swarm');
    expect(spec.count).toBeGreaterThan(3);
    expect(spec.slots.length).toBeGreaterThanOrEqual(spec.count);
  });

  it('keeps every member within its capsule and one length past it, as it runs and turns', () => {
    const s = createSwarm(spec, 0, 0, 0);
    let t = 0;
    run(s, 400, (f) => ({ time: (t = f / 60), x: Math.sin(t) * 6, z: t * 4.5, yaw: Math.cos(t) }));
    for (let f = 0; f < 200; f++) {
      t += 1 / 60;
      stepSwarm(s, spec, { ...base, time: t, x: Math.sin(t) * 6, z: t * 4.5, yaw: Math.cos(t) }, [], () => {}, flat);
      for (const m of s.members) {
        expect(Math.hypot(m.x - Math.sin(t) * 6, m.z - t * 4.5)).toBeLessThanOrEqual(spec.spread + spec.length + 1e-6);
        expect(Number.isFinite(m.yaw + m.x + m.z)).toBe(true);
      }
    }
    expect(s.members.some((m) => m.travelled > 0)).toBe(true);
  });

  it('bites with its foremost members, each a little after the one before; the rest carry on', () => {
    const s = createSwarm(spec, 0, 0, 0);
    run(s, 30, (f) => ({ time: f / 60 }));
    const lead = leadersOf(spec);
    stepSwarm(s, spec, { ...base, time: 0.5, kind: 'attack', move: 'rats_devour', frame: 20, frames: 44, window: [18, 26] }, [], () => {}, flat);
    expect(s.members[lead[0]].play).toMatchObject({ kind: 'attack', move: 'rats_devour', frame: 20 });
    expect(s.members[lead[1]].play.frame).toBeLessThan(20);
    expect(s.members.filter((m) => m.play.kind === 'attack')).toHaveLength(lead.length);
    expect(s.members.filter((m) => m.play.kind === 'carried').length).toBe(spec.count - lead.length);
  });

  it('a wound throws and flinches the members it lands among, and no other', () => {
    const s = createSwarm(spec, 0, 0, 0);
    run(s, 30, (f) => ({ time: f / 60 }));
    const hurt: number[] = [];
    const m0 = s.members[0];
    stepSwarm(s, spec, { ...base, time: 0.6 }, [{ points: [m0.x + 0.05, 0.2, m0.z], kill: false }], () => {}, flat);
    run(s, 1, () => ({ time: 0.62 }), () => [{ points: [m0.x + 0.05, 0.2, m0.z], kill: false }], (i) => hurt.push(i));
    expect(hurt).toContain(0);
    expect(hurt.length).toBeLessThan(spec.count);
  });

  it('the killing blow kills those it crosses; the rest flee outward and fall, and all lie still', () => {
    const s = createSwarm(spec, 0, 0, 0);
    run(s, 30, (f) => ({ time: f / 60 }));
    const line = [-1, 0.2, 0, 0, 0.2, 0, 1, 0.2, 0]; // a cut across the middle, left to right
    const crossed = s.members.map((m) => Math.abs(m.z) <= 0.22);
    stepSwarm(s, spec, { ...base, time: 0.5, kind: 'death', move: 'death', frame: 0, frames: 80 }, [{ points: line, kill: true }], () => {}, flat);
    s.members.forEach((m, i) => expect(m.dead >= 0, `member ${i}`).toBe(crossed[i]));
    const from = s.members.map((m) => Math.hypot(m.x, m.z));
    for (let f = 1; f < 60; f++) stepSwarm(s, spec, { ...base, time: 0.5 + f / 60, kind: 'death', move: 'death', frame: f, frames: 80 }, [], () => {}, flat);
    s.members.forEach((m, i) => {
      expect(m.dead, `member ${i} has fallen`).toBeGreaterThanOrEqual(0);
      expect(m.play.kind).toBe('death');
      if (!crossed[i]) expect(Math.hypot(m.x, m.z), `member ${i} fled outward`).toBeGreaterThanOrEqual(from[i] - 1e-6);
      expect(Math.hypot(m.x, m.z)).toBeLessThanOrEqual(spec.spread + spec.length + 1e-6);
    });
    const fled = s.members.filter((m, i) => !crossed[i] && Math.hypot(m.x, m.z) > from[i] + 0.05);
    expect(fled.length).toBeGreaterThan(0);
  });

  it('a lit lantern near parts them', () => {
    const [lit, dark] = [createSwarm(spec, 0, 0, 0), createSwarm(spec, 0, 0, 0)];
    for (let f = 0; f < 120; f++) {
      stepSwarm(lit, spec, { ...base, time: f / 60, lantern: { x: 0, z: 0.1 } }, [], () => {}, flat);
      stepSwarm(dark, spec, { ...base, time: f / 60 }, [], () => {}, flat);
    }
    const near = (s: SwarmState): number => Math.min(...s.members.map((m) => Math.hypot(m.x, m.z - 0.1)));
    expect(near(lit)).toBeGreaterThan(near(dark) + 0.05);
  });
});
