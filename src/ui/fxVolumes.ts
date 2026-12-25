/**
 * The volumes of a fight drawn over a creature in the effects lab (`?debug`, `fxlab.volumes(true)`; docs/CREATURE_MODELS.md §9,
 * "Proof"): where the simulation wounds this tick (the blow's hit sphere, red, and the arc it travels, faint), where the creature is
 * wounded (green: its baked hurt capsules as the simulation poses them this tick, systems/hurtParts.ts, its old capsule then grey, for
 * moving alone; or its one hurt capsule where it has no baked shape), and its model's parts as its bones have them (amber). Wire only, drawn over everything; never
 * in a release's picture (the lab is `?debug`'s).
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { COMBAT } from '../data/tuning';
import { moveDef } from '../systems/actions';
import { hitCentre } from '../systems/combat';
import type { Game } from '../systems/components';
import { partsNow } from '../systems/hurtParts';

const RING = 16;

export function createFxVolumes(game: Game, scene: THREE.Scene, eye: THREE.Camera, target: () => Entity | undefined, parts: (id: Entity) => Float32Array | undefined): { on: boolean } {
  const state = { on: false };
  const most = 32768; // lines at most (a body of a hundred capsules draws some 7,000 and Cthulhu's more than 16,384: with too few, the blow's own sphere, drawn last, is left out)
  const [pos, col] = [new Float32Array(most * 6), new Float32Array(most * 6)];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true }));
  lines.frustumCulled = false;
  lines.renderOrder = 999;
  scene.add(lines);
  let n = 0;
  const seg = (a: number[], b: number[], rgb: number[]): void => {
    if (n >= most) return;
    pos.set(a, n * 6); pos.set(b, n * 6 + 3);
    col.set(rgb, n * 6); col.set(rgb, n * 6 + 3);
    n++;
  };
  const ring = (c: number[], u: number[], v: number[], r: number, rgb: number[]): void => {
    for (let i = 0; i < RING; i++) {
      const [a0, a1] = [(i / RING) * Math.PI * 2, ((i + 1) / RING) * Math.PI * 2];
      const at = (a: number): number[] => [0, 1, 2].map((k) => c[k] + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * r);
      seg(at(a0), at(a1), rgb);
    }
  };
  const sphere = (c: number[], r: number, rgb: number[]): void => {
    ring(c, [1, 0, 0], [0, 1, 0], r, rgb); ring(c, [0, 1, 0], [0, 0, 1], r, rgb); ring(c, [1, 0, 0], [0, 0, 1], r, rgb);
  };
  const capsule = (a: number[], b: number[], r: number, rgb: number[], sides = 4): void => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(d[0], d[1], d[2]);
    const w = l > 1e-5 ? d.map((x) => x / l) : [0, 1, 0];
    const h = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let u = [w[1] * h[2] - w[2] * h[1], w[2] * h[0] - w[0] * h[2], w[0] * h[1] - w[1] * h[0]];
    const ul = Math.hypot(u[0], u[1], u[2]);
    u = u.map((x) => x / ul);
    const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    if (l < 1e-4) return sphere(a, r, rgb);
    ring(a, u, v, r, rgb); ring(b, u, v, r, rgb);
    for (const s of [u, v, u.map((x) => -x), v.map((x) => -x)].slice(0, sides)) seg([0, 1, 2].map((k) => a[k] + s[k] * r), [0, 1, 2].map((k) => b[k] + s[k] * r), rgb);
  };
  lines.onBeforeRender = (_r, _s, camera): void => {
    n = 0;
    const id = state.on && camera === eye ? target() : undefined; // (not in the floor's mirror, nor in a shadow's map)
    const c = game.ecs.c;
    const [t, body, actor] = id === undefined ? [] : [c.transform.get(id), c.body.get(id), c.actor.get(id)];
    if (id !== undefined && t && body) {
      const foot = Math.min(body.radius, COMBAT.foot); // where the simulation wounds it: combat.ts capsuleGap2
      const hurt = partsNow(game, id);
      capsule([t.pos.x, t.pos.y + foot, t.pos.z], [t.pos.x, t.pos.y + body.height - body.radius, t.pos.z], body.radius, hurt ? [0.3, 0.3, 0.34] : [0.2, 0.9, 0.45]);
      for (let i = 0; hurt && i < hurt.n * 7; i += 7) capsule([hurt.caps[i], hurt.caps[i + 1], hurt.caps[i + 2]], [hurt.caps[i + 3], hurt.caps[i + 4], hurt.caps[i + 5]], hurt.caps[i + 6], [0.2, 0.9, 0.45]); // what a blade or a bullet meets
      const caps = parts(id);
      if (caps) for (let i = 0; i < caps.length; i += 7) if (caps[i + 6] >= 0.05) capsule([caps[i], caps[i + 1], caps[i + 2]], [caps[i + 3], caps[i + 4], caps[i + 5]], caps[i + 6], [0.55, 0.4, 0.13], 2); // its parts, faint (not the fingers: the hand's own capsule holds them)
      const def = actor ? moveDef(actor) : undefined;
      if (actor && def?.hit) {
        const [w0, w1] = def.hit.window;
        for (let k = 0; k <= 6; k++) { const p = hitCentre(t.pos, t.yaw, def.hit, k / 6); ring([p.x, p.y, p.z], [1, 0, 0], [0, 0, 1], def.hit.radius, [0.5, 0.12, 0.12]); } // its path over the window: its sphere's girdle
        if (actor.frame >= w0 && actor.frame <= w1) {
          const p = hitCentre(t.pos, t.yaw, def.hit, (actor.frame - w0) / Math.max(1, w1 - w0));
          sphere([p.x, p.y, p.z], def.hit.radius, [1, 0.22, 0.16]);
          ring([p.x, p.y, p.z], [0.7071, 0.7071, 0], [0, 0, 1], def.hit.radius, [1, 0.22, 0.16]); // (and a fourth circle, so it reads as a ball from any side)
        }
      }
    }
    geo.setDrawRange(0, n * 2);
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  };
  return state;
}
