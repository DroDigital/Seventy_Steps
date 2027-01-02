/**
 * Blob shadows (render only): a soft dark disc on the ground under every body that stands in the
 * world — the investigator, the people met, creatures and colossi — so nothing floats. Ordered-
 * dithered like the particles; a hovering creature's shadow shrinks and fades with its height.
 * Round 83: it is as wide as the body is painted (a colossus's is not hidden under its picture) and,
 * where the moon casts shadows, drawn out away from the moon (render/blobShape.ts), the way the
 * body's real shadow lies. Read-only on the simulation.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { hoverOf, isAbsent, isUnseen, type Game } from '../systems/components';
import { aloftLift } from './aloft';
import { blobShape, type Blob } from './blobShape';
import { LAYERS } from './groundLayers';
import { createGroundLie, tilt } from './groundLie';
import { MOON_OUT } from './moonOut';
import { worldUniforms } from './worldMaterial';

const CAPACITY = 96;
const LIFT = 0.04; // metres above the ground

const VERT = /* glsl */ `
uniform float uFogNear;
uniform float uFogFar;
attribute float aAlpha;
varying vec2 vP;
varying float vAlpha;
varying float vFog;
void main() {
  vP = position.xz;
  vAlpha = aAlpha;
  vec4 vp = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * vp;
}
`;

const FRAG = /* glsl */ `
varying vec2 vP;
varying float vAlpha;
varying float vFog;
void main() {
  float r = length(vP);
  float edge = 1.0 - smoothstep(0.22, 1.0, r);
  float a = vAlpha * edge * edge * (1.0 - vFog) * 0.72;
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}
`;

export interface Shadows {
  update(alpha: number): void;
}

/** `painted`: how wide each creature is drawn this frame, in metres, and `stands` where, if its clip has moved it off its own place (render/creatureViews.ts); those not in them are as wide as their capsule, and where it is. */
export function createShadows(scene: THREE.Scene, g: Game, painted: ReadonlyMap<Entity, number> = new Map(), stands: ReadonlyMap<Entity, { x: number; z: number }> = new Map()): Shadows {
  const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const alphas = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aAlpha', alphas);
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: false, // (it is blended all the same: render/groundLayers.ts)
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const batch = new THREE.InstancedMesh(geo, material, CAPACITY);
  batch.frustumCulled = false;
  batch.renderOrder = LAYERS.shadow;
  batch.count = 0;
  scene.add(batch);
  const m4 = new THREE.Matrix4();
  const [q, at, scale] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const lie = createGroundLie(g);
  const [toMoon, blob] = [new THREE.Vector3(), { across: 0, along: 0, yaw: 0, shift: 0, alpha: 0 } as Blob];
  const c = g.ecs.c;

  /** Whether a body casts one: standing in the world, not hidden, not a prop. */
  const casts = (id: Entity): boolean => {
    const model = c.model.get(id);
    return !!model && !model.startsWith('fx:') && !isAbsent(g, id) && !isUnseen(g, id) && c.brain.get(id)?.state !== 'hidden' && !c.dead.has(id);
  };

  return {
    update(alpha) {
      const moon = worldUniforms.uShadow.value.x > 0 ? toMoon.copy(worldUniforms.uLightDir.value).normalize() : null; // where the moon casts shadows (moonShadow.ts), the blob lies the same way
      let n = 0;
      for (const [id, body] of c.body) {
        if (n >= CAPACITY || !casts(id)) continue;
        const tr = c.transform.get(id);
        if (!tr) continue;
        const { x, z } = stands.get(id) ?? { x: tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, z: tr.prev.z + (tr.pos.z - tr.prev.z) * alpha };
        const hover = hoverOf(c.brain.get(id)) + aloftLift(c.actor.get(id), alpha); // (a body in the air through a blow's `aloft`: its shadow smaller, aloft.ts)
        blobShape(body.radius, painted.get(id), hover, moon, MOON_OUT.casts, blob);
        tilt(lie, x, tr.pos.y, z, Math.max(0.4, blob.across), blob.yaw, q); // (2026-12-23: along the slope, where a level one was half in the hill)
        at.set(0, 0, blob.shift).applyQuaternion(q);
        at.set(x + at.x, g.world.ground(x, z, tr.pos.y) + LIFT + at.y, z + at.z);
        batch.setMatrixAt(n, m4.compose(at, q, scale.set(blob.across, 1, blob.along)));
        alphas.setX(n++, blob.alpha);
      }
      batch.count = n;
      batch.instanceMatrix.needsUpdate = true;
      alphas.needsUpdate = true;
    },
  };
}
