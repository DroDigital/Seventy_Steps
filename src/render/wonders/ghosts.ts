/**
 * Ghosts of the game's own creatures (2026-12-31; shaders/ghostBody.ts): a creature's baked model, posed by its own clips through its own player (render/models/modelPlayer.ts), its skirts and
 * its loose parts swinging as they do on the living one, drawn as a thing one sees through. What a ghost needs is made when its land is entered and let go of when it is left: the model is
 * the one the creature itself is drawn from, and is only read here if nobody has read it. Its programs are made while the title is read, with all that stands in the scene (`compile`, main.ts), by a
 * shape of three points that stands in the meshes until then. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import type { GhostLook } from '../../data/wondersFar';
import type { CreatureModel, ModelLod } from '../models/modelFormat';
import { loadCreatureModels, loadedModel } from '../models/modelLoad';
import { MORPHS_OWN, morphOffsets } from '../models/modelMorphs';
import { createModelPlayer, type ModelPlayer } from '../models/modelPlayer';
import { boneMatrices, type ChainState, createChains, createScratch, type Placement, type PoseScratch, skinTexels, swells } from '../models/modelPose';
import { MODELS } from '../models/modelSwitch';
import { pageTexture } from '../models/modelBatch';
import { GHOST_BODY_VERT, GHOST_FRAG, GHOST_HEADER, GHOST_STAGE } from '../shaders/ghostBody';
import { SKIN_BONE } from '../shaders/skin';
import { drawnSoftly } from '../softParticles';
import { worldUniforms } from '../worldMaterial';
import { createGait, type Gait, type GaitDef } from './ghostGait';

/** One of them as it is now. */
export interface Ghost extends V3 {
  yaw: number;
  size: number;
  shown: number; // 0..1: how much of it there is
  fray: number; // 0..1: how far it has gone to pieces
  way: number; // 1: its pieces go off down the wind; -1: they come in on it
  seed: number;
  bright: number;
}

const ORDER = 4.4; // (after the snow and the small lights on the ground, before what shines of itself)

/** The three drawings of a ghost (shaders/ghostBody.ts), which share their uniforms: meshes of no shape yet. */
export function ghostMeshes(scene: THREE.Object3D, vertexShader: string, uniforms: Record<string, THREE.IUniform>, look: GhostLook, defines: Record<string, string>, side: THREE.Side): THREE.Mesh[] {
  const lens = new THREE.Vector2();
  Object.assign(uniforms, {
    uSoftDepth: { value: null }, uSoft: { value: 0 }, uProj: { value: lens }, uCool: { value: new THREE.Vector3(...look.cool) }, uWarm: { value: new THREE.Vector3(...look.warm) },
    uFilm: { value: new THREE.Vector4(look.veil, look.edge, look.own, look.hides) }, uBlown: { value: new THREE.Vector2(look.sand, look.waver) },
  });
  return [GHOST_STAGE.depth, GHOST_STAGE.light, GHOST_STAGE.mist].map((stage) => {
    const material = new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader: GHOST_FRAG, defines: { ...defines, GHOST_STAGE: stage }, side, transparent: true,
      colorWrite: stage === GHOST_STAGE.light, depthWrite: stage !== GHOST_STAGE.light, depthFunc: stage === GHOST_STAGE.mist ? THREE.AlwaysDepth : THREE.LessEqualDepth,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      polygonOffset: stage === GHOST_STAGE.depth, polygonOffsetFactor: 0.5, polygonOffsetUnits: 2,
    });
    const mesh = drawnSoftly(new THREE.Mesh(new THREE.BufferGeometry(), material));
    mesh.frustumCulled = false;
    mesh.renderOrder = ORDER + stage * 0.1;
    mesh.visible = false;
    mesh.onBeforeRender = (_r, _s, camera) => {
      const e = (camera as THREE.PerspectiveCamera).projectionMatrix.elements;
      lens.set(e[10]!, e[14]!);
      material.uniformsNeedUpdate = true;
    };
    scene.add(mesh);
    return mesh;
  });
}

/** A level of `model` with no point shared between two triangles, so that each may come loose by itself; without the parts named. */
export function flakedGeometry(model: CreatureModel, level: number, without: readonly string[]): THREE.InstancedBufferGeometry {
  const lod: ModelLod = model.lods[level]!;
  const left = new Set(model.parts.flatMap((p, i) => (without.includes(p.name) ? [i] : [])));
  const from: number[] = [];
  for (let t = 0; t < lod.index.length; t += 3) if (!left.has(lod.part[lod.index[t]!]!)) from.push(lod.index[t]!, lod.index[t + 1]!, lod.index[t + 2]!);
  const geo = new THREE.InstancedBufferGeometry();
  const take = <A extends Float32Array | Int8Array | Uint8Array | Uint16Array>(data: A, out: A, size: number): A => {
    from.forEach((v, i) => {
      for (let c = 0; c < size; c++) out[i * size + c] = data[v * size + c]!;
    });
    return out;
  };
  const n = from.length;
  const pos = take(lod.pos, new Float32Array(n * 3), 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(take(lod.nrm, new Int8Array(n * 4), 4), 4, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(take(lod.uv, new Uint16Array(n * 2), 2), 2, true));
  geo.setAttribute('aSkinIndex', new THREE.BufferAttribute(take(lod.bones, new Uint8Array(n * 4), 4), 4, false));
  geo.setAttribute('aSkinWeight', new THREE.BufferAttribute(take(lod.weights, new Uint8Array(n * 4), 4), 4, true));
  const flake = new Float32Array(n * 4);
  for (let t = 0; t < n; t += 3) {
    const chance = ((t / 3) * 0.6180339887) % 1;
    for (let k = 0; k < 3; k++) {
      for (let c = 0; c < 3; c++) flake[(t + k) * 4 + c] = (pos[t * 3 + c]! + pos[t * 3 + 3 + c]! + pos[t * 3 + 6 + c]!) / 3;
      flake[(t + k) * 4 + 3] = chance;
    }
  }
  geo.setAttribute('aFlake', new THREE.BufferAttribute(flake, 4));
  morphOffsets(model, level).slice(0, MORPHS_OWN).forEach((m, i) => void geo.setAttribute(`aMorph${i}`, new THREE.BufferAttribute(take(m, new Float32Array(n * 3), 3), 3)));
  geo.instanceCount = 0;
  return geo;
}

interface Body { player: ModelPlayer; gait: Gait | null; chains: ChainState; was: { x: number; z: number; yaw: number }; live: boolean }
interface Made { model: CreatureModel; levels: { geo: THREE.InstancedBufferGeometry; row: THREE.InstancedBufferAttribute }[]; bodies: Body[]; rows: Float32Array; stride: number; bones: THREE.DataTexture; page: THREE.DataTexture; scratch: PoseScratch; mats: Float32Array }

export interface Ghosts {
  /** Said every frame its land is about: what it is drawn with is made, a piece in a frame, once the model is there. */
  wake(): void;
  /** Its land is left: that is let go of. */
  rest(): void;
  /** Whether they can be seen yet. */
  readonly ready: () => boolean;
  /** How high the living one is, metres (0 until it is there). */
  readonly high: () => number;
  /** The `k`th begins anew where it is next put: nothing of how it went before is carried over. */
  begin(k: number): void;
  /** All of them as they are this frame, by number; null for one that is nowhere. */
  draw(all: readonly (Ghost | null)[], eye: V3, wind: { x: number; z: number }, dt: number, time: number): void;
}

const FAR = [11, 24] as const; // metres from the eye over which the coarser levels do

/** `finest`: the level of detail the near ones are drawn at; `gait`: what its walk has over the living one's. */
export function createGhosts(scene: THREE.Object3D, asset: string, most: number, look: GhostLook, without: readonly string[], finest = 1, gait?: GaitDef): Ghosts {
  const uniforms: Record<string, THREE.IUniform> = { ...worldUniforms, uBones: { value: null }, uStep: { value: SKIN_BONE.plain }, uPage: { value: null } };
  const levels = [0, 1].map(() => ghostMeshes(scene, GHOST_BODY_VERT, uniforms, look, {}, THREE.FrontSide));
  // three points that lie as a body's do: the programs are made by them
  const stand = new THREE.InstancedBufferGeometry();
  for (const [name, size] of Object.entries({ position: 3, normal: 4, uv: 2, aSkinIndex: 4, aSkinWeight: 4, aFlake: 4 })) stand.setAttribute(name, new THREE.BufferAttribute(new Float32Array(3 * size), size));
  stand.setAttribute('aRow', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
  stand.instanceCount = 0;
  for (const m of levels.flat()) m.geometry = stand;
  let made: Made | null = null;
  let wanted = false;
  let model: CreatureModel | undefined;
  const cut: THREE.InstancedBufferGeometry[] = []; // the levels made so far, one in a frame
  const place: Placement = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const bodyOf = (model: CreatureModel, phase: number): Body => ({ player: createModelPlayer(model), gait: gait ? createGait(model, gait) : null, chains: createChains(model, phase), was: { x: 0, z: 0, yaw: 0 }, live: false });
  const make = (model: CreatureModel, shapesOf: readonly THREE.InstancedBufferGeometry[]): Made => {
    const stride = (GHOST_HEADER + model.bones.length * (swells(model) ? SKIN_BONE.swollen : SKIN_BONE.plain)) * 4;
    const rows = new Float32Array(stride * most);
    const bones = new THREE.DataTexture(rows, stride / 4, most, THREE.RGBAFormat, THREE.FloatType);
    bones.magFilter = bones.minFilter = THREE.NearestFilter;
    bones.generateMipmaps = false;
    const page = pageTexture(model, (model.skins.base ?? [0])[0]!, 'bilinear');
    Object.assign(uniforms.uBones!, { value: bones });
    Object.assign(uniforms.uStep!, { value: swells(model) ? SKIN_BONE.swollen : SKIN_BONE.plain });
    Object.assign(uniforms.uPage!, { value: page });
    const shapes = levels.map((meshes, k) => {
      const geo = shapesOf[k]!;
      const row = new THREE.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aRow', row);
      for (const m of meshes) m.geometry = geo;
      return { geo, row };
    });
    const bodies = Array.from({ length: most }, (_, k) => bodyOf(model, (k * 0.618) % 1));
    return { model, levels: shapes, bodies, rows, stride, bones, page, scratch: createScratch(model.bones.length), mats: new Float32Array(model.bones.length * 12) };
  };
  const hide = (): void => {
    for (const m of levels.flat()) m.visible = false;
  };
  return {
    ready: () => made !== null,
    high: () => made?.model.height ?? 0,
    wake() {
      if (made || !MODELS.on) return; // (with the creatures drawn as pictures there is no body to remember)
      if (!wanted) {
        wanted = true;
        model = loadedModel(asset);
        if (!model) void loadCreatureModels([asset]).then(() => void (model = loadedModel(asset)));
      }
      if (!model) return;
      if (cut.length < levels.length) cut.push(flakedGeometry(model, Math.min(cut.length + finest, model.lods.length - 1), without));
      else made = make(model, cut);
    },
    rest() {
      wanted = false;
      hide();
      for (const m of levels.flat()) m.geometry = stand;
      for (const geo of cut.splice(0)) geo.dispose();
      model = undefined;
      if (!made) return;
      made.bones.dispose();
      made.page.dispose();
      uniforms.uBones!.value = uniforms.uPage!.value = null;
      made = null;
    },
    begin(k) {
      const m = made;
      if (!m) return;
      m.bodies[k] = bodyOf(m.model, (k * 0.618 + 0.37) % 1);
    },
    draw(all, eye, wind, dt, time) {
      if (!made) return hide();
      const { model, bodies, rows, stride, scratch, mats } = made;
      const counts = made.levels.map(() => 0);
      for (let k = 0; k < all.length; k++) {
        const ghost = all[k];
        const body = bodies[k]!;
        if (!ghost || ghost.shown <= 0) {
          body.live = false;
          continue;
        }
        const turned = body.live ? Math.atan2(Math.sin(ghost.yaw - body.was.yaw), Math.cos(ghost.yaw - body.was.yaw)) : 0;
        const travelled = body.live ? Math.hypot(ghost.x - body.was.x, ghost.z - body.was.z) : 0;
        [body.was.x, body.was.z, body.was.yaw, body.live] = [ghost.x, ghost.z, ghost.yaw, true];
        const moved = body.player.update({ time, dt, kind: 'carried', move: null, frame: 0, frames: 1, travelled: travelled / ghost.size, turned, seed: ghost.seed });
        const pose = body.gait ? body.gait(moved, dt, time, ghost.seed) : moved;
        [place.x, place.y, place.z, place.yaw, place.scale] = [ghost.x, ghost.y, ghost.z, ghost.yaw, ghost.size];
        boneMatrices(model, pose, place, scratch, mats, 0, body.chains, dt, time);
        const o = k * stride;
        skinTexels(model, scratch, place, rows, o + GHOST_HEADER * 4);
        rows.set([ghost.x, ghost.y, ghost.z, ghost.seed, ghost.shown, ghost.fray, model.height * ghost.size, ghost.way], o);
        for (let i = 0; i < 4; i++) rows[o + 8 + i] = pose.morph[i]!;
        rows.set([wind.x, wind.z, ghost.bright, 0], o + 12);
        const far = Math.hypot(ghost.x - eye.x, ghost.y - eye.y, ghost.z - eye.z);
        const level = made.levels[far < FAR[0] + (FAR[1] - FAR[0]) * 0.5 * MODELS.detail ? 0 : 1]!;
        const at = made.levels.indexOf(level);
        level.row.setX(counts[at]!++, k);
      }
      made.levels.forEach((l, k) => {
        l.geo.instanceCount = counts[k]!;
        for (const m of levels[k]!) m.visible = counts[k]! > 0;
        if (counts[k]) l.row.needsUpdate = true;
      });
      if (counts.some((c) => c > 0)) made.bones.needsUpdate = true;
    },
  };
}
