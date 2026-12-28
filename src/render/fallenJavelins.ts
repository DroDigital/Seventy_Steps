/**
 * The javelins that come down out of the dark at Pickman's meep (2026-12-24, Phase 21b; marked ground with the look `javelin`,
 * data/moves.ts): "javelins began to fly from both sides" ("The Dream-Quest of Unknown Kadath"), thrown by ghouls nobody sees. One for each
 * mark: it falls on a slant over its last frames, strikes as the mark does, stands in the ground shivering, and is let sink. The shape of
 * the thrown one (render/shotShapesWork.ts `javelin`), of the same matter as a bolt in flight (shaders/shotMatter.ts). Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { casting } from './moonShadow';
import { SHOT_FRAG, SHOT_VERT } from './shaders/shotMatter';
import { bodyOf } from './shotBodies';
import { shotLook } from './shotLook';
import { worldUniforms } from './worldMaterial';

export const FALLEN_JAVELIN = {
  pool: 12,
  falls: 16, // frames it is seen in the air
  speed: 0.42, // metres a frame: 25 m/s
  scale: 0.72, // the shape is 2.8 long: two metres of iron
  bite: 0.3, // metres of it in the ground when it stands
  stands: 84, // frames it stands there...
  sinks: 24, // ...and the frames it takes to go
  lean: [0.22, 0.42] as const, // radians from upright it comes down at, the least and the greatest
  shiver: [0.09, 1.5, 11] as const, // radians, radians a frame, and the frames it dies away over
} as const;

interface Fallen { at: V3; way: number; lean: number; f: number; struck: boolean; color: readonly [number, number, number] }

/** How far back along its own line a javelin is, metres, `f` frames from its strike (negative: before it), and how far under it has gone. */
export function javelinAt(f: number): { back: number; sunk: number; shiver: number } {
  const J = FALLEN_JAVELIN;
  if (f < 0) return { back: -f * J.speed, sunk: 0, shiver: 0 };
  return { back: 0, sunk: Math.max(0, (f - J.stands) / J.sinks), shiver: J.shiver[0] * Math.exp(-f / J.shiver[2]) * Math.sin(f * J.shiver[1]) };
}

export interface FallenJavelins {
  update(alpha: number): void;
  /** Those falling or standing now (for a test). */
  readonly count: () => number;
}

export function createFallenJavelins(scene: THREE.Scene, g: Game): FallenJavelins {
  const J = FALLEN_JAVELIN;
  const live = new Map<Entity, Fallen>();
  let mesh: THREE.InstancedMesh | undefined; // made when the first falls, not as the world loads
  let last = g.frame;

  const make = (): THREE.InstancedMesh => {
    const geo = bodyOf('javelin');
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(J.pool), 1));
    const material = new THREE.ShaderMaterial({ uniforms: { ...worldUniforms }, vertexShader: SHOT_VERT, fragmentShader: SHOT_FRAG, side: THREE.DoubleSide });
    const made = casting(new THREE.InstancedMesh(geo, material, J.pool));
    made.frustumCulled = false;
    made.count = 0;
    made.setColorAt(0, new THREE.Color(1, 1, 1));
    scene.add(made);
    return made;
  };

  const thrown = (id: Entity, owner: Entity, at: V3): Fallen => {
    const share = ((id * 0.618) % 1 + 1) % 1;
    return { at: { ...at }, way: (id * 2.399) % (Math.PI * 2), lean: J.lean[0] + (J.lean[1] - J.lean[0]) * share, f: -Infinity, struck: false, color: shotLook(creatureOf(g, owner)?.id).color };
  };

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const down = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const size = new THREE.Vector3(J.scale, J.scale, J.scale);
  const AHEAD = new THREE.Vector3(0, 0, 1);
  const tint = new THREE.Color();
  return {
    count: () => live.size,
    update(alpha) {
      const steps = Math.max(0, g.frame - last);
      last = g.frame;
      for (const [id, mark] of g.ecs.c.mark) {
        if (mark.look !== 'javelin' || mark.delay > J.falls) continue;
        const at = g.ecs.c.transform.get(id)?.pos;
        if (!at) continue;
        if (!live.has(id)) live.set(id, thrown(id, mark.owner, at));
        live.get(id)!.f = -mark.delay;
      }
      for (const [id, one] of live) {
        if (g.ecs.c.mark.has(id) && !one.struck) continue;
        one.f = one.struck ? one.f + steps : 0;
        one.struck = true;
        if (one.f > J.stands + J.sinks) live.delete(id);
      }
      if (!live.size && !mesh) return;
      mesh ??= make();
      let n = 0;
      for (const one of live.values()) {
        if (n >= J.pool) break;
        const { back, sunk, shiver } = javelinAt(one.f + alpha);
        const lean = one.lean + shiver;
        down.set(Math.sin(one.way) * Math.sin(lean), -Math.cos(lean), Math.cos(one.way) * Math.sin(lean)); // the way its point goes
        const point = 1.55 * J.scale; // the shape's own point, ahead of its middle
        const away = back + point - J.bite - sunk * 2.4 * J.scale;
        pos.set(one.at.x - down.x * away, one.at.y - down.y * away, one.at.z - down.z * away);
        mesh.setMatrixAt(n, m4.compose(pos, q.setFromUnitVectors(AHEAD, down), size));
        mesh.setColorAt(n++, tint.setRGB(one.color[0], one.color[1], one.color[2]));
      }
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}
