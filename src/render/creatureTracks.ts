/**
 * Prints of the people and the creatures in soft ground (round 83; render only, read-only on the simulation): where the region's ground is
 * snow, mud, sand, dirt, leaves or soft grass, whatever walks across it on foot, the people and the creatures near, leaves a print at each
 * stride, a pressed hollow in an ellipse set along the way it went, with a lip pushed up about it, in the colour of that ground, dithered as the blob shadows are, and
 * fading out in its own time (snow keeps it longest). The investigator's own are round 80's (render/footprints.ts, laid by render/atm/steps.ts), as
 * are their breath and dust (render/breath.ts, footPuffs.ts). A flyer, a spectre, a body in the sea and what is hidden leave none (render/traceless.ts); nor
 * does a room under a roof, nor ground that is not soft; nor, since 2026-12-23, snow, which is pressed in truth (render/snowPrints.ts). A body whose tale gives
 * its prints (PRINTS.own, 2026-12-12: the Dunwich Horror, unseen or seen) presses its own into any ground: round, sunk deep, fan-lined, in its tar. A ring of the
 * last few hundred.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { PRINTS } from '../data/fxTuning';
import { getRegion } from '../data/regions';
import { SIM, WORLD } from '../data/tuning';
import type { Game } from '../systems/components';
import { MODEL_PREFIX } from '../systems/creatures';
import { createGroundLie, tilt } from './groundLie';
import { MODEL_STEPS, stepReader } from './models/modelSteps';
import { LANTERN_GLSL } from './shaders/common';
import { FILM_LIGHT_GLSL } from './shaders/shadow';
import { snowAt } from './snowPrints';
import { leavesNone } from './traceless';
import { worldUniforms } from './worldMaterial';

const LIFT = 0.035; // metres above the ground

const VERT = /* glsl */ `
uniform float uFogNear;
uniform float uFogFar;
attribute float aAlpha;
attribute vec3 aTint;
attribute float aFan;
varying vec2 vP;
varying float vAlpha;
varying vec3 vTint;
varying vec3 vLight;
varying float vFog;
varying float vFan;
${LANTERN_GLSL}
${FILM_LIGHT_GLSL}
void main() {
  vP = position.xz;
  vAlpha = aAlpha;
  vTint = aTint;
  vFan = aFan;
  vLight = filmLight((modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz, normalize(mat3(instanceMatrix) * vec3(0.0, 1.0, 0.0)), 0.35); // (the whole print by its middle)
  vec4 vp = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * vp;
}
`;

const FRAG = /* glsl */ `
varying vec2 vP;
varying float vAlpha;
varying vec3 vTint;
varying vec3 vLight;
varying float vFog;
varying float vFan; // lines spreading out from one place in it, how many (0: none)
float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}
void main() {
  float r = length(vP);
  float hollow = 1.0 - smoothstep(0.52, 0.62, r); // the pressed middle, and the lip pushed up about it
  float a = vAlpha * (1.0 - vFog) * mix(1.0, 1.7, hollow); // (dithered, as the blob shadows are: the middle the surer)
  if (r > 1.0 || a < bayer4(gl_FragCoord.xy)) discard;
  vec3 ground = vTint * vLight;
  vec3 col = mix(ground * 1.7 + 0.02, ground * 0.4, hollow);
  if (vFan > 0.5) { // ridges fanned out from a point at its heel toward its front, pressed into it
    vec2 q = vP - vec2(0.0, -0.75);
    float a = atan(q.x, q.y);
    float ridge = smoothstep(0.55, 0.9, abs(sin(a * vFan * 1.3)));
    col = mix(col, ground * 1.9 + 0.03, ridge * hollow * smoothstep(0.1, 0.35, length(q)) * 0.8);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

/** The ground a region's land is, as a print takes it, or undefined for ground that keeps none. */
export const softGround = (region: string | null) => PRINTS.soft[getRegion(region ?? '')?.biome.texture ?? ''];

/** How much of a print is left `age` seconds after it was laid, of `life`: all of it, then fading out over the last of its life. */
export const printAlpha = (age: number, life: number): number => (age < 0 || age >= life ? 0 : Math.min(1, (life - age) / (life * PRINTS.fade)));

type Own = (typeof PRINTS.own)[string];
const HARD = { strength: 1, seconds: 1, tint: [0, 0, 0] as const }; // (ground that keeps no print but a body's own: its own numbers are used)

export interface CreatureTracks {
  /** Each drawn frame: lays what the bodies near have stepped, and fades the rest. `time` is render seconds; `alpha` between two ticks; `enclosed`: under a roof. */
  update(at: { x: number; z: number }, time: number, alpha: number, enclosed: boolean): void;
}

export function createCreatureTracks(scene: THREE.Scene, g: Game): CreatureTracks {
  const n = PRINTS.capacity;
  const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const attr = (size: number): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage);
  const [alphas, tints, fans] = [attr(1), attr(3), attr(1)];
  geo.setAttribute('aAlpha', alphas);
  geo.setAttribute('aTint', tints);
  geo.setAttribute('aFan', fans);
  const material = new THREE.ShaderMaterial({ uniforms: { ...worldUniforms }, vertexShader: VERT, fragmentShader: FRAG, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mesh = new THREE.InstancedMesh(geo, material, n);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const laid = Array.from({ length: n }, () => ({ born: 0, life: 0, strength: 0 }));
  const m4 = new THREE.Matrix4();
  const [q, pos, scale] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const lie = createGroundLie(g);
  const tracks = new Map<Entity, { x: number; z: number; side: number }>();
  const contacts = stepReader(); // where a body drawn as its model sets a foot down (models/modelSteps.ts)
  let [next, used] = [0, 0];
  const ownOf = (id: Entity): Own | undefined => PRINTS.own[(g.ecs.c.model.get(id) ?? '').slice(MODEL_PREFIX.length).split('#')[0]];

  const lay = (x: number, y: number, z: number, yaw: number, radius: number, side: number, time: number, soft: { strength: number; seconds: number; tint: readonly [number, number, number] }, own?: Own): void => {
    const [along, across] = own ? [own.size, own.size] : [0.26 + 0.6 * radius, 0.15 + 0.3 * radius];
    const off = own ? radius * side : (0.06 + 0.3 * radius) * side;
    const [px, pz] = [x - Math.cos(yaw) * off, z + Math.sin(yaw) * off]; // to the body's right (yaw 0 faces +z) is (-cos, sin)
    tilt(lie, px, y, pz, 0.3, yaw, q);
    m4.compose(pos.set(px, g.world.ground(px, pz, y) + LIFT, pz), q, scale.set(across, 1, along));
    mesh.setMatrixAt(next, m4);
    tints.setXYZ(next, ...(own ? own.tar : soft.tint));
    fans.setX(next, own?.fan ?? 0);
    laid[next] = { born: time, life: own?.seconds ?? soft.seconds, strength: own?.strength ?? soft.strength };
    next = (next + 1) % n;
    used = Math.min(n, used + 1);
  };

  return {
    update(at, time, alpha, enclosed) {
      const ground = enclosed || !g.overworld ? undefined : softGround(g.overworld.region);
      const c = g.ecs.c;
      if (!enclosed && g.overworld) {
        for (const [id, body] of c.body) {
          const tr = c.transform.get(id);
          if (!tr) continue;
          const own = ownOf(id);
          const soft = ground ?? (own ? HARD : undefined); // (its own prints are pressed into any ground)
          if (!soft) continue;
          if (id === g.player.id || MODEL_STEPS.own.has(id) || leavesNone(g, id)) continue; // (a body drawn as its model prints where its clip sets a foot down, below)
          const [x, z] = [tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha];
          if (Math.hypot(x - at.x, z - at.z) > PRINTS.reach || tr.pos.y < WORLD.seaLevel + 0.25) {
            tracks.delete(id);
            continue;
          }
          const track = tracks.get(id);
          if (!track) {
            tracks.set(id, { x, z, side: 1 });
            continue;
          }
          const [dx, dz] = [x - track.x, z - track.z];
          const stride = PRINTS.stride[0] + PRINTS.stride[1] * body.radius;
          if (Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz < PRINTS.minSpeed) { // standing, or creeping: no print, and the next stride is counted from here
            [track.x, track.z] = [x, z];
            continue;
          }
          if (Math.hypot(dx, dz) < stride) continue;
          if (own) for (let k = 0; k < own.feet; k++) lay(x, tr.pos.y, z, Math.atan2(dx, dz), body.radius * 0.7 * ((k + 0.5) / own.feet * 2 - 1 + 0.15 * track.side), 1, time, soft, own); // (its soles across the lane it goes in)
          else if (!snowAt(g, x, z, tr.pos.y)) lay(x, tr.pos.y, z, Math.atan2(dx, dz), body.radius, track.side, time, soft);
          [track.x, track.z, track.side] = [x, z, -track.side];
        }
      }
      if (!enclosed && g.overworld) {
        for (const s of contacts(time)) {
          const on = g.ecs.c.transform.get(s.id)?.pos.y ?? 0;
          const own = ownOf(s.id);
          const soft = ground ?? (own ? HARD : undefined);
          if (soft && !leavesNone(g, s.id) && Math.hypot(s.x - at.x, s.z - at.z) <= PRINTS.reach && (own || !snowAt(g, s.x, s.z, on))) lay(s.x, on, s.z, s.yaw, own ? 0 : s.radius, 0, time, soft, own);
        }
      }
      for (const id of tracks.keys()) if (!g.ecs.c.body.has(id)) tracks.delete(id);
      for (let i = 0; i < used; i++) {
        const l = laid[i];
        const a = printAlpha(time - l.born, l.life) * l.strength;
        alphas.setX(i, a);
      }
      mesh.count = used;
      mesh.instanceMatrix.needsUpdate = true;
      alphas.needsUpdate = tints.needsUpdate = fans.needsUpdate = true;
    },
  };
}
