/**
 * The shapes in the dark (data/darkDancers.ts): from a phase of its fight on, others like the horror are seen all round its place, out beyond
 * the crags, twice as tall, in the sky's own dark. They are drawn after the sky and before the world, with no depth, so whatever stands in the
 * place covers their feet; all in one pose, since they keep one time: the horror's own act as its phase begins (they stop on the foot it stops
 * on, and step when it steps), its stamp when it stamps, and the dance between. Behind them a cold rim of light goes round the summit and
 * closes, and what is left of it is what they are seen against. Read-only on the simulation.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { DARK_DANCERS, type DarkDancers } from '../data/darkDancers';
import { SIM } from '../data/tuning';
import type { Game } from '../systems/components';
import { actBegins } from '../systems/fightPhase';
import { shownFrame } from '../systems/heldBlows';
import { FAR_ORDER } from './far/curtain';
import type { CreatureModel } from './models/modelFormat';
import { loadedModel } from './models/modelLoad';
import { boneMatrices, createPose, createScratch, mixPose, sampleClip, skinTexels, swells } from './models/modelPose';
import { FAR_PLACE_GLSL } from './shaders/farPlace';
import { SKIN_BONE, SKIN_HEADER } from './shaders/skin';

const FADE = 1.2; // seconds they take to go
const JOIN = 0.14; // seconds they take from one motion into the next
const RIM = { ring: 104, sides: 72 };
const HERE = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };

const VERT = /* glsl */ `
attribute vec4 aSkinIndex, aSkinWeight, aStand; // aStand: where it stands, and the way it faces
uniform sampler2D uBones;
uniform float uTall;
varying float vUp;
${FAR_PLACE_GLSL}
vec3 turned(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 carried(float bone) {
  int x = ${SKIN_HEADER} + int(bone + 0.5) * STEP;
  vec4 q = texelFetch(uBones, ivec2(x, 0), 0);
  vec4 t = texelFetch(uBones, ivec2(x + 1, 0), 0);
  vec3 p = position;
#if STEP == ${SKIN_BONE.swollen}
  p = texelFetch(uBones, ivec2(x + 2, 0), 0).xyz * p + texelFetch(uBones, ivec2(x + 3, 0), 0).xyz;
#endif
  return t.w * turned(q, p) + t.xyz;
}
void main() {
  vec3 p = aSkinWeight.x * carried(aSkinIndex.x) + aSkinWeight.y * carried(aSkinIndex.y) + aSkinWeight.z * carried(aSkinIndex.z) + aSkinWeight.w * carried(aSkinIndex.w);
  vUp = p.y;
  float s = sin(aStand.w), c = cos(aStand.w);
  p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x) * uTall;
  gl_Position = farClip(vec4(p + aStand.xyz, 1.0));
}`;
const FRAG = /* glsl */ `
uniform vec3 uHorizon;
uniform float uShown;
varying float vUp;
void main() { gl_FragColor = vec4(uHorizon * 0.10, uShown * smoothstep(0.5, 2.9, vUp)); }`; // the sky's dark, and no light on it: its legs are lost in it, and only the top of it is seen

const RIM_VERT = /* glsl */ `
varying vec2 vUv;
${FAR_PLACE_GLSL}
void main() { vUv = uv; gl_Position = farClip(modelMatrix * vec4(position, 1.0)); }`;
const RIM_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uRound, uLevel;
varying vec2 vUv;
void main() {
  float far = abs(vUv.x - 0.5) * 2.0; // it starts behind the horror's back and comes round both ways
  float lit = smoothstep(far - 0.02, far + 0.06, uRound * 1.08);
  float edge = exp(-pow((far - uRound * 1.08) / 0.05, 2.0)) * step(uRound, 0.999); // the bright ends of it as they come
  float up = smoothstep(0.0, 0.35, vUv.y) * pow(1.0 - vUv.y, 1.3);
  gl_FragColor = vec4(uColor * up * uLevel * (lit + edge), 1.0);
}`;

interface Ring {
  readonly row: DarkDancers;
  readonly model: CreatureModel;
  readonly group: THREE.Group;
  /** Posed as `clip` at `frame`, eased from what they were doing. */
  pose(clip: string, frame: number, dt: number): void;
  readonly shapes: THREE.ShaderMaterial;
  readonly rim: THREE.ShaderMaterial;
}

export function createRing(scene: THREE.Scene, row: DarkDancers, model: CreatureModel, sky: Record<string, THREE.IUniform>): Ring {
  const lod = model.lods[model.lods.length - 1];
  const step = swells(model) ? SKIN_BONE.swollen : SKIN_BONE.plain;
  const texels = new Float32Array((SKIN_HEADER + model.bones.length * step) * 4);
  const bones = new THREE.DataTexture(texels, texels.length / 4, 1, THREE.RGBAFormat, THREE.FloatType);
  bones.magFilter = bones.minFilter = THREE.NearestFilter;
  bones.generateMipmaps = false;
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(lod.pos, 3));
  geo.setAttribute('aSkinIndex', new THREE.BufferAttribute(lod.bones, 4, false));
  geo.setAttribute('aSkinWeight', new THREE.BufferAttribute(lod.weights, 4, true));
  geo.setIndex(new THREE.BufferAttribute(lod.index, 1));
  geo.instanceCount = row.many;
  geo.setAttribute('aStand', new THREE.InstancedBufferAttribute(new Float32Array(row.many * 4), 4));
  const shapes = new THREE.ShaderMaterial({
    uniforms: { uBones: { value: bones }, uTall: { value: row.tall }, uHorizon: sky.uHorizon, uShown: { value: 0 } },
    defines: { STEP: step }, vertexShader: VERT, fragmentShader: FRAG,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // (drawn with the opaque, in its order, as the far land is: render/skyline.ts)
    depthTest: false, depthWrite: false,
  });
  const rim = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Vector3(...row.rim.colour) }, uRound: { value: 0 }, uLevel: { value: 0 } },
    vertexShader: RIM_VERT, fragmentShader: RIM_FRAG, side: THREE.BackSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    depthTest: false, depthWrite: false,
  });
  const group = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(RIM.ring, RIM.ring, row.rim.high, RIM.sides, 1, true), rim);
  const mesh = new THREE.Mesh(geo, shapes);
  for (const [m, order] of [[band, FAR_ORDER.curtain - 2], [mesh, FAR_ORDER.curtain - 1]] as const) {
    m.renderOrder = order;
    m.frustumCulled = false;
    group.add(m);
  }
  group.visible = false;
  scene.add(group);
  const [now, was, next, scratch] = [createPose(model.bones.length), createPose(model.bones.length), createPose(model.bones.length), createScratch(model.bones.length)];
  const mats = new Float32Array(model.bones.length * 12);
  let [playing, since] = ['', 1];
  return {
    row, model, group, shapes, rim,
    pose(name, frame, dt) {
      const clip = model.clips.get(name);
      if (!clip) return;
      if (playing !== name) {
        mixPose(now, now, 0, was);
        [since, playing] = [playing ? 0 : 1, name];
      }
      since = Math.min(1, since + dt / JOIN);
      sampleClip(clip, clip.loop ? frame % clip.frames : Math.min(clip.frames, frame), next);
      mixPose(was, next, since, now);
      boneMatrices(model, now, HERE, scratch, mats, 0);
      skinTexels(model, scratch, HERE, texels, SKIN_HEADER * 4);
      bones.needsUpdate = true;
    },
  };
}

/** Where `row`'s shapes stand about (x, z), each facing it: four numbers each (its place, and its bearing). `back` is the way the horror's place lies open behind it. */
export function standsOf(row: DarkDancers, x: number, y: number, z: number, back: number, out: Float32Array): void {
  for (let i = 0; i < row.many; i++) {
    const at = back + ((i + 0.5) / row.many) * Math.PI * 2;
    const ring = row.ring * (1 + 0.05 * Math.sin(i * 2.4)); // (no two quite as far)
    out.set([x + Math.sin(at) * ring, y + row.lift, z + Math.cos(at) * ring, at + Math.PI], i * 4);
  }
}

export interface DarkDancersView {
  update(time: number, alpha: number, hidden: boolean): void;
}

export function createDarkDancers(scene: THREE.Scene, g: Game, sky: THREE.Mesh): DarkDancersView {
  const rings = new Map<Entity, { ring: Ring; shown: number }>();
  const u = (sky.material as THREE.ShaderMaterial).uniforms;
  let last = -1;
  /** The fights that have come to the phase their shapes are seen from. */
  const begin = (): void => {
    for (const [id, f] of g.ecs.c.fight) {
      const row = DARK_DANCERS[f.id];
      if (!row || rings.has(id) || !f.engaged || f.phase < row.phase || g.ecs.c.dead.has(id)) continue;
      const model = loadedModel(row.asset); // (none while its sprite is what is drawn: docs/CREATURE_MODELS.md)
      const [home, t] = [g.ecs.c.home.get(id), g.ecs.c.transform.get(id)];
      if (!model || !t) continue;
      const [x, z] = [home?.x ?? t.pos.x, home?.z ?? t.pos.z];
      const ring = createRing(scene, row, model, u);
      const stands = (ring.group.children[1] as THREE.Mesh).geometry.getAttribute('aStand') as THREE.InstancedBufferAttribute;
      const back = (home?.yaw ?? t.yaw) + Math.PI;
      standsOf(row, x, g.world.ground(x, z, t.pos.y), z, back, stands.array as Float32Array);
      ring.group.children[0].position.set(x, g.world.ground(x, z, t.pos.y) + row.rim.from + row.rim.high / 2, z);
      ring.group.children[0].rotation.y = back + Math.PI;
      rings.set(id, { ring, shown: 0 });
    }
  };
  return {
    update(time, alpha, hidden) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      begin();
      for (const [id, r] of rings) {
        const { row, model, shapes, rim, group } = r.ring;
        const f = g.ecs.c.fight.get(id);
        const on = !!f && f.engaged && f.phase >= row.phase && !g.ecs.c.dead.has(id);
        const since = f && on ? f.frames + alpha - actBegins(f) : Infinity;
        r.shown = on ? Math.min(1, r.shown + (dt * SIM.hz) / row.rim.closes) : Math.max(0, r.shown - dt / FADE);
        group.visible = r.shown > 0 && !hidden;
        if (r.shown <= 0 && !on) {
          scene.remove(group);
          for (const m of group.children as THREE.Mesh[]) m.geometry.dispose();
          (shapes.uniforms.uBones.value as THREE.DataTexture).dispose();
          shapes.dispose();
          rim.dispose();
          rings.delete(id);
          continue;
        }
        const act = model.clips.get('phase');
        const a = g.ecs.c.actor.get(id);
        const move = a?.move ? row.together[a.move] : undefined;
        if (act && since < act.frames) r.ring.pose('phase', Math.max(0, since), dt);
        else if (move && a) r.ring.pose(move, shownFrame(a, alpha), dt);
        else r.ring.pose(row.dances, time * SIM.hz, dt);
        const k = r.shown * r.shown * (3 - 2 * r.shown);
        shapes.uniforms.uShown.value = k;
        rim.uniforms.uRound.value = on ? k : 1;
        const over = act ? Math.min(1, Math.max(0, (since - act.frames * 0.7) / (act.frames * 0.3))) : 1; // it burns while they stand stopped, and sinks as they step
        rim.uniforms.uLevel.value = (on ? 1 : k) * (1 + (row.rim.left - 1) * over);
      }
    },
  };
}
