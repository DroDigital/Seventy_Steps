import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { STEP_THROUGH } from '../src/data/portalTuning';
import { beyondPane, createStepThrough, gateBefore, goneThrough, paneOf } from '../src/render/stepThrough';
import { gatePlace } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { createWorldGame, stepGame } from '../src/systems/game';
import { enterGate } from '../src/systems/gateWalk';
import { emptyInput } from '../src/core/input';
import { worldLayout, type GatePlace } from '../src/world/placements';
import { yawOfDir } from '../src/world/worldMap';
import { goTo } from './worldHelpers';

// 2026-12-29: the investigator was cut off by the pane of the gate they walked into. What of them is past it is seen through it now, in the land beyond.

const gates = worldLayout().gates;
/** A place `ahead` metres before the face of a gate, and `across` along it. */
const about = (t: GatePlace, ahead: number, across = 0): { x: number; y: number; z: number } => {
  const yaw = yawOfDir(t.face);
  return { x: t.x + Math.sin(yaw) * ahead + Math.cos(yaw) * across, y: t.y, z: t.z + Math.cos(yaw) * ahead - Math.sin(yaw) * across };
};
const pos = (g: Game) => g.ecs.c.transform.get(g.player.id)!.pos;

describe('who walks into a gate is seen through its window', () => {
  it('its pane parts this land from that one, and what is past it stands in the room beyond as far out, and across as one looks out of the twin', () => {
    for (const gate of gates) for (const side of [1, -1] as const) {
      const [x, z, w] = paneOf(gate, side);
      const past = (p: { x: number; z: number }): number => x * p.x + z * p.z - w;
      expect(past(about(gate, 2 * side))).toBeCloseTo(-2, 6);
      expect(past(about(gate, -1.3 * side, 0.8))).toBeCloseTo(1.3, 6);
      const [across, up, out] = beyondPane(gate, side, { ...about(gate, -1.3 * side, 0.8), y: gate.y + 0.9 });
      expect([across, up, out].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([-side * 0.8, 0.9, 1.3]);
    }
  });

  it('every gate stands on the ground it is walked into over: its window is measured from there', () => {
    const g = createWorldGame();
    for (const gate of gates) expect(Math.abs(g.world.ground(gate.x, gate.z) - gate.y), gate.id).toBeLessThan(0.03);
  });

  it('they are parted by it only in its opening, and as near as they or their horse can reach: beside its stones they are whole', () => {
    const gate = gatePlace('hub_australia')!;
    const { walks, rides } = STEP_THROUGH.reach;
    expect(gateBefore(about(gate, 1), null, walks)).toEqual({ gate, side: 1, cut: true });
    expect(gateBefore(about(gate, -1), null, walks)).toEqual({ gate, side: -1, cut: true });
    expect(gateBefore(about(gate, 3), null, walks)?.cut).toBe(false);
    expect(gateBefore(about(gate, 3), null, rides)?.cut).toBe(true);
    expect(gateBefore(about(gate, 1, 2.4), null, walks)?.cut).toBe(false);
    expect(gateBefore(about(gate, STEP_THROUGH.light + 1), null, rides)).toBeNull();
    // once they are drawn on into it, the side they came from is what counts, however far past it they are
    expect(gateBefore(about(gate, -1.3), { gate: gate.id, from: about(gate, 0.6) }, walks)).toEqual({ gate, side: 1, cut: true });
  });

  it('walking in, from before it or from behind it: at first nothing of them is past it, at the end all is, and their lantern has gone over into that land', () => {
    for (const side of [1, -1] as const) {
      const g = createWorldGame();
      const gate = gatePlace('hub_antarctic')!;
      const body = new THREE.Group();
      const step = createStepThrough(g, () => [body], () => false);
      const { uWick, uSoles } = step.through(gate.id);
      const start = about(gate, 0.7 * side);
      goTo(g, start.x, start.z);
      const eye = new THREE.Vector3().copy(about(gate, 5 * side)).setY(gate.y + 2);
      const look = (): THREE.Vector3 => {
        body.position.copy(pos(g));
        const flame = new THREE.Vector3(pos(g).x, pos(g).y + 0.9, pos(g).z);
        step.update(eye, flame, 1);
        return flame;
      };
      expect(goneThrough(look())).toBe(false);
      expect(uWick.value.w).toBe(1);
      expect(uWick.value.z).toBeCloseTo(-0.7, 3); // (on this side of it yet: it shines in)
      enterGate(g, gate);
      let [was, over] = [-1, 0];
      while (g.player.gatePass) {
        const flame = look();
        expect(uSoles.value.z).toBeGreaterThanOrEqual(was - 1e-6); // they go one way, on into it
        was = uSoles.value.z;
        if (goneThrough(flame)) over++;
        expect(goneThrough(flame)).toBe(uWick.value.z > 0);
        if (g.player.gatePass.frame >= g.player.gatePass.frames - 1) break;
        stepGame(g, emptyInput());
      }
      expect(was).toBeGreaterThan(1.2);
      expect(over).toBeGreaterThan(30);
    }
  });

  it('can be pictured whole wherever they are about a pane, but for what cannot be cut; and are parted by it as before once that is done', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_antarctic')!;
    const body = new THREE.Group();
    const coat = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { uGone: { value: null } } }));
    const halo = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    const away = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    away.visible = false;
    body.add(coat, halo, away);
    const step = createStepThrough(g, () => [body], () => false);
    const at = about(gate, 0.4);
    goTo(g, at.x, at.z);
    step.update(new THREE.Vector3().copy(about(gate, 5)), null, 1);
    const past = about(gate, -0.5);
    expect(goneThrough(past)).toBe(true);
    const look = vi.fn(() => {
      expect(goneThrough(past)).toBe(false);
      expect([coat.visible, halo.visible, away.visible]).toEqual([true, false, false]);
    });
    step.whole(look);
    expect(look).toHaveBeenCalledWith([body]);
    expect(goneThrough(past)).toBe(true);
    expect([coat.visible, halo.visible, away.visible]).toEqual([true, true, false]);
  });

  it('seen from behind it they are gone where they meet it, and nothing is laid in the window there; away from every gate nothing is parted or lit', () => {
    const g = createWorldGame();
    const gate = gatePlace('hub_antarctic')!;
    const step = createStepThrough(g, () => [], () => false);
    const { uWick, uSoles, uThem } = step.through(gate.id);
    const at = about(gate, 0.8);
    goTo(g, at.x, at.z);
    step.update(new THREE.Vector3().copy(about(gate, -4)), new THREE.Vector3().copy(at), 1);
    expect(goneThrough(about(gate, -0.5))).toBe(true);
    expect([uWick.value.w, uSoles.value.w, uThem.value]).toEqual([0, 0, 0]);
    const far = about(gate, 30);
    goTo(g, far.x, far.z);
    step.update(new THREE.Vector3().copy(about(gate, 34)), new THREE.Vector3().copy(far), 1);
    expect(goneThrough(about(gate, -0.5))).toBe(false);
    expect(uWick.value.w).toBe(0);
  });
});
