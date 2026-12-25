/**
 * Bolts in flight (render only). Each is the body its caster's shot look names (render/shotLook.ts, built in shotShapes*.ts: a fish,
 * a torn page, a crooked knife, a snake, a trilobed eye...), tinted per instance in the horror's light, flown as its form flies
 * (pointing where it goes, turning over, spinning), and it flies where the simulation put it. A body is flat-shaded in four tones:
 * the tint lit, a white-hot heart, a dark, a pale; some parts sway, swell or flap in the vertex shader. The first drawing of a form
 * builds its geometry. The old draw was one bone shard with a void-green trail, then five stock solids chosen by name. One that burns
 * (shotFire.ts) is wreathed in the book's flames and lit by them, not by its thrower's light.
 */

import * as THREE from 'three';
import { SHOT_FIRE } from '../data/fxTuning';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { attackLook } from './attackLook';
import { HUE_LIGHT, type FlameHue } from './flameRamp';
import { FLAME_MARK } from './flames';
import { stream, streaming } from './foeFire';
import { ELEMENTS } from './fxKit';
import type { Rgb } from './palette';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { fireOf, flameSeats, type FlameSeat } from './shotFire';
import { FLIGHT, SHAPES } from './shotShapes';
import { shotLook, type ShotForm } from './shotLook';
import { worldUniforms } from './worldMaterial';

const CAPACITY = 64;

export const BOLT_VERT = /* glsl */ `
uniform float uFogNear;
uniform float uFogFar;
uniform float uTime;
attribute float aTone;
attribute vec2 aMove;
attribute float aSeed;
#ifdef BURNS
attribute vec3 aBack; // the way its flames stream, of length 1
varying float vBack; // how far this face is turned to them
varying float vWaver;
#endif
varying vec3 vColor;
varying vec3 vNormal;
varying float vTone;
varying float vFog;
void main() {
  vec3 p = position;
  float w = aMove.x;
  if (aMove.y > 0.5 && aMove.y < 1.5) p.x += w * 0.32 * sin(p.z * 3.2 - uTime * 11.0 + aSeed);
  else if (aMove.y > 1.5 && aMove.y < 2.5) p *= 1.0 + w * 0.12 * sin(uTime * 8.0 + aSeed + dot(p, vec3(1.7, 2.3, 1.1)) * 1.3);
  else if (aMove.y > 2.5) p.y += w * 0.2 * sin(uTime * 12.0 + aSeed + p.x * 2.4);
  mat4 m = modelMatrix * instanceMatrix;
  vColor = instanceColor;
  vTone = aTone;
  vNormal = mat3(viewMatrix) * mat3(m) * normal;
#ifdef BURNS
  vBack = dot(normalize(mat3(m) * normal), aBack);
  vWaver = 0.86 + 0.1 * sin(uTime * 19.0 + aSeed) + 0.06 * sin(uTime * 31.0 + aSeed * 3.0);
#endif
  vec4 vp = viewMatrix * m * vec4(p, 1.0);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * vp;
}
`;

const { dark, lit, heart } = SHOT_FIRE.body;
export const BOLT_FRAG = /* glsl */ `
uniform vec3 uFogColor;
uniform float uFogAmount;
varying vec3 vColor;
varying vec3 vNormal;
varying float vTone;
varying float vFog;
#ifdef BURNS
varying float vBack;
varying float vWaver;
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
#endif
void main() {
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  float lit = 0.5 + 0.5 * max(dot(n, normalize(vec3(0.35, 0.65, 0.7))), 0.0);
#ifdef BURNS
  // Its own flames light it: bright where it faces them, behind it and above, and dark where it flies. What is hot in it is fire, and marked as fire is (render/flames.ts).
  if (vTone > 0.5 && vTone < 1.5) {
    float deep = pow(abs(n.z), 1.6); // (hottest where it is seen deepest: a round one's edge is orange)
    gl_FragColor = vec4(mix(vColor * vec3(1.0, 0.62, 0.42), mix(vColor, vec3(1.0, 0.94, 0.76), 0.5) * ${heart.toFixed(2)}, deep), ${FLAME_MARK.toFixed(1)});
    return;
  }
  vec3 stuff = vTone > 2.5 ? vec3(0.86, 0.79, 0.66) : vTone > 1.5 ? vec3(0.15, 0.12, 0.1) : vec3(0.5, 0.42, 0.35); // bone, char, iron
  float air = vFog * uFogAmount * 0.45;
  vec3 cold = mix(stuff * ${dark.toFixed(2)} * lit, uFogColor, air);
  gl_FragColor = vec4(keepWhole(cold, stuff * vColor * (${lit.toFixed(2)} * smoothstep(-0.7, 0.85, vBack) * vWaver * (1.0 - air)), 0.0), 1.0);
#else
  vec3 c = vColor * lit;
  if (vTone > 0.5 && vTone < 1.5) c = mix(vColor, vec3(1.0), 0.72);
  else if (vTone > 1.5 && vTone < 2.5) c = vColor * 0.24 * (0.7 + 0.3 * lit);
  else if (vTone > 2.5) c = mix(vColor, vec3(1.0), 0.5) * (0.7 + 0.3 * lit);
  gl_FragColor = vec4(mix(c, uFogColor, vFog * uFogAmount * 0.45), 1.0);
#endif
}
`;

/** What the flames of each hue light their shot with. */
const LIGHT: Readonly<Record<FlameHue, Rgb>> = { warm: [1, 0.66, 0.34], ...HUE_LIGHT };

/** The shots of one form in the air, those that burn apart from those that do not. */
interface Flock {
  mesh: THREE.InstancedMesh;
  seeds: THREE.InstancedBufferAttribute;
  backs: THREE.InstancedBufferAttribute | null; // (of those that burn: the way their flames stream)
  seats: readonly FlameSeat[];
  n: number;
}

export interface BoltViews {
  update(alpha: number, time: number): void;
}

export function createBoltViews(scene: THREE.Scene, g: Game): BoltViews {
  const made = (defines: Record<string, string>): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({ defines, uniforms: { ...worldUniforms }, vertexShader: BOLT_VERT, fragmentShader: BOLT_FRAG, side: THREE.DoubleSide, depthWrite: true });
  const [plain, burning] = [made({}), made({ BURNS: '' })];
  const flocks = new Map<string, Flock>();
  const flockOf = (form: ShotForm, burns: boolean): Flock => {
    const key = burns ? `${form}!` : form;
    let flock = flocks.get(key);
    if (!flock) {
      const geo = SHAPES[form]();
      const seats = burns ? flameSeats(geo) : [];
      const seeds = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY), 1);
      const backs = burns ? new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * 3), 3) : null;
      geo.setAttribute('aSeed', seeds);
      if (backs) geo.setAttribute('aBack', backs);
      const mesh = new THREE.InstancedMesh(geo, burns ? burning : plain, CAPACITY);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.setColorAt(0, new THREE.Color(1, 1, 1));
      scene.add(mesh);
      flocks.set(key, (flock = { mesh, seeds, backs, seats, n: 0 }));
    }
    return flock;
  };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const axis = new THREE.Vector3();
  const [AXIS_X, AXIS_Y, AXIS_Z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  const at = new THREE.Vector3();
  const seat = new THREE.Vector3();
  const size = new THREE.Vector3();
  const tint = new THREE.Color();
  const loosedIn = new Map<number, string | null>(); // each bolt's blow, read off its caster when first drawn (2026-12-07: Orne's salts, Hutchinson's lights)

  return {
    update(alpha, time) {
      for (const f of flocks.values()) f.n = 0;
      for (const [id, b] of g.ecs.c.bolt) {
        if (b.faction === 'player' && (b.pool?.fire || b.owner === g.player.id)) continue; // (a flask of oil; the ball of the Alert's gun, boats/alertView.ts)
        const tr = g.ecs.c.transform.get(id);
        if (!tr) continue;
        if (!loosedIn.has(id)) loosedIn.set(id, g.ecs.c.actor.get(b.owner)?.move ?? null);
        const look = shotLook(creatureOf(g, b.owner)?.id, b.lob, loosedIn.get(id), id);
        const hue = fireOf(look.form, look.color, ELEMENTS[attackLook(g, b.owner).motif].burns);
        const flock = flockOf(look.form, hue !== null);
        const { mesh, n } = flock;
        if (n >= CAPACITY) continue;
        const flight = FLIGHT[look.form];
        at.set(tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.y + (tr.pos.y - tr.prev.y) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha);
        const seed = (id * 2.399) % (Math.PI * 2);
        const [vx, vy, vz] = [b.vel.x, b.vel.y, b.vel.z];
        const speed = Math.hypot(vx, vy, vz);
        const yaw = speed > 0.05 ? Math.atan2(vx, vz) : tr.prevYaw + (tr.yaw - tr.prevYaw) * alpha;
        const t = time * flight.rate + seed;
        if (flight.mode === 'tumble') q.setFromAxisAngle(axis.set(Math.sin(seed * 1.3), 1, Math.cos(seed * 0.7)).normalize(), t);
        else {
          q.setFromEuler(euler.set(flight.mode === 'point' && speed > 0.05 ? -Math.asin(Math.max(-1, Math.min(1, vy / speed))) : 0, yaw, 0));
          if (flight.mode === 'point') q.multiply(turn.setFromAxisAngle(AXIS_Z, t));
          else if (flight.mode === 'flip') q.multiply(turn.setFromAxisAngle(AXIS_X, t));
          else q.multiply(turn.setFromAxisAngle(AXIS_Y, flight.mode === 'turn' ? t : t * 0.2));
        }
        const s = b.radius * flight.size;
        mesh.setMatrixAt(n, m4.compose(at, q, size.set(s, s, s)));
        mesh.setColorAt(n, tint.setRGB(...(hue ? LIGHT[hue] : look.color)));
        flock.seeds.setX(n, seed);
        flock.n = n + 1;
        if (!hue) continue;
        const back = streaming(b.vel);
        flock.backs!.setXYZ(n, ...back);
        flock.seats.forEach((f, i) => {
          seat.set(...f.at).multiplyScalar(s).applyQuaternion(q).add(at);
          stream(seat, back, f.tall * s, hue, (id * 0.37 + i * 0.29) % 1, f.wide, f.form);
        });
      }
      for (const id of loosedIn.keys()) if (!g.ecs.c.bolt.has(id)) loosedIn.delete(id);
      for (const { mesh, seeds, backs, n } of flocks.values()) {
        mesh.count = n;
        mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        seeds.needsUpdate = true;
        if (backs) backs.needsUpdate = true;
      }
    },
  };
}
