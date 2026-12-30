import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { gatePlace } from '../src/systems/checkpoints';
import { createWorldGame } from '../src/systems/game';
import { enterGate } from '../src/systems/gateWalk';
import { passGate } from '../src/systems/checkpoints';
import type { ParticleSpec, Particles } from '../src/render/particles';
import { createPortalViews, PORTAL } from '../src/render/portalViews';
import { createStepThrough } from '../src/render/stepThrough';
import { goTo } from './worldHelpers';

function rig() {
  const g = createWorldGame();
  const scene = new THREE.Scene();
  const got: ParticleSpec[] = [];
  const fx: Particles = { spawn: (p) => void got.push(p), update: () => undefined };
  const views = createPortalViews(scene, g, fx, createStepThrough(g, () => [], () => false));
  const veils = (): THREE.Mesh[] => scene.children.flatMap((c) => c.children).filter((m): m is THREE.Mesh => m instanceof THREE.Mesh);
  const at = (id: string): THREE.ShaderMaterial => {
    const t = gatePlace(id)!;
    const root = scene.children.find((c) => Math.abs(c.position.x - t.x) < 0.01 && Math.abs(c.position.z - t.z) < 0.01)!;
    return (root.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
  };
  return { g, scene, got, views, veils, at };
}

describe('the gates\' veils (round 60: "more ambitious, visually compelling animations")', () => {
  it('each gate has a door of light in the colours of the realm beyond, asleep from afar and waking as the investigator comes near', () => {
    const { g, views, veils, at } = rig();
    const eye = new THREE.Vector3();
    views.update(0, eye, false);
    expect(veils()).toHaveLength(g.ecs.c.gate.size);
    const gate = gatePlace('hub_australia')!;
    const [here, there] = [at('hub_australia').uniforms.uSky.value, at('pnakotus_gate').uniforms.uSky.value];
    expect(here.equals(there)).toBe(false); // each the colours of its own far side
    goTo(g, gate.x + 40, gate.z + 40);
    for (let t = 0; t < 3; t += 0.05) views.update(t, eye.set(gate.x, 2, gate.z + 10), false);
    expect(at('hub_australia').uniforms.uWake.value).toBe(0);
    goTo(g, gate.arrive.x, gate.arrive.z);
    for (let t = 3; t < 6; t += 0.05) views.update(t, eye, false);
    expect(at('hub_australia').uniforms.uWake.value).toBeGreaterThan(0.5);
  });

  it('its arms go round without a jump as it wakes and as one steps in, an hour into the game', () => { // (2026-12-25: they were turned by the time at a rate that rose, and were flung round some ninety radians a second as one came near)
    const { g, views, at } = rig();
    const gate = gatePlace('hub_australia')!;
    const eye = new THREE.Vector3(gate.x, 2, gate.z + 8);
    goTo(g, gate.x + 40, gate.z + 40);
    views.update(3600, eye, false);
    const turned = (): number => at('hub_australia').uniforms.uTurn.value;
    const turn = (from: number, seconds: number): number[] => {
      let was = turned();
      return Array.from({ length: seconds * 60 }, (_, i) => {
        views.update(from + (i + 1) / 60, eye, false);
        const by = turned() - was;
        was = turned();
        return by * 60;
      });
    };
    const { asleep, awake, flare } = PORTAL.turn;
    goTo(g, gate.arrive.x, gate.arrive.z);
    const waking = turn(3600, 2);
    expect(Math.min(...waking)).toBeGreaterThan(asleep * 0.99);
    expect(Math.max(...waking)).toBeLessThan((asleep + awake) * 1.01);
    goTo(g, gate.x + (gate.arrive.x - gate.x) * 0.08, gate.z + (gate.arrive.z - gate.z) * 0.08); // at the veil
    enterGate(g, gate);
    const entering = turn(3602, 1);
    expect(Math.max(...entering)).toBeGreaterThan(asleep + awake + 0.5 * flare); // the quicker
    expect(Math.max(...entering)).toBeLessThan((asleep + awake + 1.4 * flare) * 1.01);
  });

  it('stepping in, its rim blazes and motes are torn in; coming through, the twin bursts outward once the journey\'s veil lifts', () => {
    const { g, got, views, at } = rig();
    const gate = gatePlace('hub_australia')!;
    const eye = new THREE.Vector3(gate.x, 2, gate.z + 8);
    goTo(g, gate.x + (gate.arrive.x - gate.x) * 0.08, gate.z + (gate.arrive.z - gate.z) * 0.08); // at the veil, as a step into it leaves them
    views.update(0, eye, false);
    enterGate(g, gate);
    const torn = got.length;
    expect(torn).toBeGreaterThanOrEqual(PORTAL.burst);
    for (let t = 0; t < 1; t += 0.05) views.update(t, eye, false);
    expect(at('hub_australia').uniforms.uFlare.value).toBeGreaterThan(0.5);
    passGate(g, gate.id);
    const twin = gatePlace(gate.to)!;
    eye.set(twin.arrive.x, 2, twin.arrive.z);
    const before = got.length;
    for (let t = 1; t < 2; t += 0.05) views.update(t, eye, true); // under the veil: it waits
    expect(at(twin.id).uniforms.uFlare.value).toBe(0);
    views.update(2.05, eye, false);
    expect(got.length - before).toBeGreaterThanOrEqual(PORTAL.burst);
    expect(at(twin.id).uniforms.uFlare.value).toBeGreaterThan(0.5);
    for (const p of got) for (const n of [p.x, p.y, p.z, p.vx ?? 0, p.vy ?? 0, p.vz ?? 0, p.life, p.size]) expect(Number.isFinite(n)).toBe(true);
  });
});
