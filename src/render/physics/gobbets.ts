/**
 * Lumps of flesh and splinters of bone torn out by a heavy kill (docs/IMPACT.md §3): each a small body in the physics of the fallen, wet in the
 * lantern's light, leaving a smear where it lands, kicked about by whoever walks through, and gone after a while. Without the physics there are none,
 * and none with the Gore setting off (blood.ts GORE_SETTING).
 */

import type { RigidBody } from '@dimforge/rapier3d';
import * as THREE from 'three';
import { GOBBETS } from '../../data/gore';
import type { Matter } from '../../data/impact';
import { CUTAWAY } from '../../data/stumpTuning';
import type { Game } from '../../systems/components';
import { GORE_SETTING } from '../blood';
import type { BloodPools } from '../bloodPools';
import { mixRgb, type Rgb } from '../palette';
import { LAMPS_GLSL, LANTERN_GLSL } from '../shaders/common';
import { worldUniforms } from '../worldMaterial';
import type { Thing } from './fallen';
import type { PhysicsHost } from './host';

export interface Gobbets {
  tear(at: { x: number; y: number; z: number }, dir: { x: number; z: number }, matter: Matter, blood: Rgb, count: number, time: number, size?: number): void;
  update(time: number): void;
  readonly count: number;
}

const VERT = /* glsl */ `
attribute vec4 aLook; // rgb of the most of it (its meat; of bone, the blood on it), how wet
attribute vec4 aPale; // rgb of what is paler (strings of it; the bone itself), whether it is bone
varying vec4 vLook;
varying vec4 vPale;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vOwn;
varying float vFog;
uniform float uFogNear;
uniform float uFogFar;
void main() {
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix * instanceMatrix) * normal);
  vOwn = position;
  vLook = aLook;
  vPale = aPale;
  vec4 vp = viewMatrix * wp;
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * vp;
}
`;

const FRAG = /* glsl */ `
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform vec3 uLightDir;
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uMarkCharacters;
uniform float uCharacterLight;
varying vec4 vLook;
varying vec4 vPale;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vOwn;
varying float vFog;
${LANTERN_GLSL}
${LAMPS_GLSL}
void main() {
  vec3 n = normalize(vNormal);
  vec3 toLamp = uLanternPos - vWorld;
  float lantern = lanternAt(toLamp);
  vec3 light = uAmbient * (0.75 + 0.25 * n.y) + uLightColor * max(dot(n, uLightDir), 0.0)
    + (uLanternColor * lantern * (0.35 + 0.65 * max(dot(n, normalize(toLamp)), 0.0)) + lampLight(vWorld, n, 1.0)) * uCharacterLight;
  light /= 1.0 + ${GOBBETS.holds.toFixed(2)} * max(light.r, max(light.g, light.b));
  float flecks = fract(sin(dot(floor(vOwn * 5.0), vec3(12.9, 78.2, 37.7))) * 43758.5);
  float strings = step(0.55, sin(vOwn.y * 11.0 + 2.2 * sin(vOwn.x * 2.4) + vOwn.z * 5.0)); // (it tears along its fibres: they run the long way of it)
  float pale = vPale.w > 0.5 ? step(vOwn.y * 0.55 + 0.35 * flecks, 0.3) : strings * step(0.35, flecks); // (bone is bloody at the end that broke)
  vec3 col = mix(vLook.rgb, vPale.rgb, pale) * light;
  vec3 eye = normalize(cameraPosition - vWorld);
  col += uLanternColor * lantern * pow(max(dot(n, normalize(normalize(toLamp) + eye)), 0.0), 24.0) * 0.4 * vLook.w;
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), uMarkCharacters > 0.5 ? 0.75 : 1.0); // (0.75: keeps its colour through the realm's grade, as a creature does)
}
`;

interface Lump extends Thing { size: number; long: number; bone: boolean; blood: Rgb; most: Rgb; pale: Rgb; born: number; landed: boolean }

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

/** A torn lump: a rag of flesh, thick in its middle and drawn out to a shred at one end, wet and without an edge on it; the same every time (each is turned and sized its own way). */
function lumpShape(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const p = geo.getAttribute('position');
  const at = (i: number): string => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(4)).join();
  const place = Array.from({ length: p.count }, (_, i) => at(i)); // (the corners of its faces that are one point of it)
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.26 * Math.sin(x * 4.1 + y * 2.3) * Math.cos(z * 3.7 + x) + 0.12 * Math.sin(z * 8.3 - y * 6.1) * Math.cos(x * 7.7);
    const drawn = Math.max(0, x - 0.2);
    p.setXYZ(i, (x + 0.75 * drawn * drawn) * k * 1.05, y * k * 0.66 * (1 - 0.6 * drawn) - 0.25 * drawn * drawn, z * k * 0.92 * (1 - 0.68 * drawn));
  }
  geo.computeVertexNormals();
  const n = geo.getAttribute('normal');
  const round = new Map<string, THREE.Vector3>();
  for (let i = 0; i < p.count; i++) round.set(place[i], (round.get(place[i]) ?? new THREE.Vector3()).add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i))));
  for (const v of round.values()) v.normalize();
  for (let i = 0; i < p.count; i++) n.setXYZ(i, ...round.get(place[i])!.toArray());
  return geo;
}

/** A splinter: four-sided, thick at one end and broken to a point at the other. */
function splinterShape(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.12, 0.42, 2, 4, 2).toNonIndexed();
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 0.5) p.setX(i, p.getX(i) + 0.14);
  geo.computeVertexNormals();
  return geo;
}

export function createGobbets(scene: THREE.Scene, g: Game, host: PhysicsHost, pools: BloodPools): Gobbets {
  const lumps: Lump[] = [];
  const material = new THREE.ShaderMaterial({ uniforms: { ...worldUniforms }, vertexShader: VERT, fragmentShader: FRAG });
  const batch = (geo: THREE.BufferGeometry): { mesh: THREE.InstancedMesh; look: THREE.InstancedBufferAttribute; pale: THREE.InstancedBufferAttribute } => {
    const its = (name: string): THREE.InstancedBufferAttribute => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(GOBBETS.most * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      return a;
    };
    const [look, pale] = [its('aLook'), its('aPale')];
    const mesh = new THREE.InstancedMesh(geo, material, GOBBETS.most);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.name = 'gobbets';
    scene.add(mesh);
    return { mesh, look, pale };
  };
  const [flesh, bone] = [batch(lumpShape()), batch(splinterShape())];
  const [m4, q, at, by] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  host.onClear(() => (lumps.length = 0));
  const drop = (i: number): void => {
    host.fallen?.remove(lumps[i]);
    lumps.splice(i, 1);
  };

  return {
    get count() { return lumps.length; },
    tear(from, dir, matter, dyed, count, time, times = 1) {
      const [f, kit] = [host.fallen, host.kit];
      if (!f || !kit) return;
      const { ColliderDesc, looseBody } = kit;
      const { meat, pale, fat, hard } = CUTAWAY[matter];
      const { bloody } = GOBBETS;
      for (let i = 0; i < count; i++) {
        if (lumps.length >= GOBBETS.most) drop(0);
        const isBone = Math.random() < GOBBETS.bone;
        const size = rand(...GOBBETS.size) * (isBone ? 0.75 : 1) * times;
        const long = isBone ? rand(...GOBBETS.splinter) : 1;
        const speed = rand(...GOBBETS.speed);
        const [side, turn] = [rand(-0.6, 0.6), new THREE.Quaternion().random()];
        const body: RigidBody = f.world.createRigidBody(looseBody({ x: from.x + rand(-0.06, 0.06), y: from.y + rand(-0.06, 0.06), z: from.z + rand(-0.06, 0.06) }, turn)
          .setLinvel((dir.x - dir.z * side) * speed, rand(...GOBBETS.up), (dir.z + dir.x * side) * speed).setAngvel({ x: rand(-12, 12), y: rand(-12, 12), z: rand(-12, 12) }));
        f.shape((isBone ? ColliderDesc.capsule(size * long * 0.8, size * 0.4) : ColliderDesc.cuboid(size * 0.95, size * 0.6, size * 0.85)).setDensity(isBone ? 1500 : 1050).setFriction(isBone ? 0.5 : 0.95).setRestitution(isBone ? 0.18 : 0.02), body, 'lump');
        const lump: Lump = {
          bodies: [body], matter: 'gobbet', lump: true, size, long, bone: isBone, blood: dyed, born: time, landed: false, soft: () => (lump.landed && !isBone ? 5 : 0),
          most: isBone ? dyed : mixRgb(meat, dyed, bloody.meat), pale: isBone ? mixRgb(hard, dyed, bloody.bone) : mixRgb(Math.random() < 0.3 ? fat : pale, dyed, bloody.pale), // (one here and there has the fat still on it)
        };
        f.add(lump);
        lumps.push(lump);
      }
    },
    update(time) {
      if (!GORE_SETTING.on) while (lumps.length) drop(lumps.length - 1); // (turned off: what lies and what is still in the air goes, and leaves nothing where it would have landed)
      let [nf, nb] = [0, 0];
      for (let i = lumps.length - 1; i >= 0; i--) {
        const l = lumps[i];
        const age = time - l.born;
        if (age > GOBBETS.lie + GOBBETS.going || !l.bodies[0].isValid()) {
          drop(i);
          continue;
        }
        const [p, r] = [l.bodies[0].translation(), l.bodies[0].rotation()];
        if (!l.landed && p.y - g.world.ground(p.x, p.z, p.y) < l.size * 1.6) {
          l.landed = true;
          const v = l.bodies[0].linvel();
          pools.lay({ x: p.x, z: p.z, from: p.y, size: GOBBETS.smear * (l.bone ? 0.5 : 0.6 + l.size / GOBBETS.size[1]), color: l.blood, wet: true, kind: l.bone ? 0 : 1, yaw: Math.atan2(v.x, v.z), grow: 0.1, life: GOBBETS.lie }, time);
        }
        const s = l.size * Math.min(1, Math.max(0.001, (GOBBETS.lie + GOBBETS.going - age) / GOBBETS.going));
        const [to, n] = l.bone ? [bone, nb++] : [flesh, nf++];
        to.mesh.setMatrixAt(n, m4.compose(at.set(p.x, p.y, p.z), q.set(r.x, r.y, r.z, r.w), by.set(s, s * l.long, s)));
        const dry = 1 - 0.35 * Math.min(1, age / GOBBETS.lie);
        to.look.setXYZW(n, l.most[0] * dry, l.most[1] * dry, l.most[2] * dry, l.bone ? 0.25 : dry);
        to.pale.setXYZW(n, l.pale[0] * dry, l.pale[1] * dry, l.pale[2] * dry, l.bone ? 1 : 0);
      }
      for (const [b, n] of [[flesh, nf], [bone, nb]] as const) {
        b.mesh.count = n;
        b.mesh.visible = n > 0;
        b.mesh.instanceMatrix.needsUpdate = b.look.needsUpdate = b.pale.needsUpdate = n > 0;
      }
    },
  };
}
