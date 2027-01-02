/**
 * The rain's own picture (2026-12-31; docs/RAIN.md). Rain was a few hundred lines drawn into the world's picture, and the mist was laid over them by the depth of
 * what stood behind each: a drop two metres off before a misty street was all but gone. It is drawn here once the world is, against the world's depth, into
 * a picture as large, and the post pass lays that over the mist (shaders/post.ts). What falls, what leaps up and what drips are placed in the vertex shader
 * (shaders/rain.ts); the processor carries three boxes along and tells the ground's height to the cells that come in sight. Nothing is drawn in the dry.
 */

import * as THREE from 'three';
import { RAIN, RINGS } from '../data/rainTuning';
import { createRng } from '../core/rng';
import type { DungeonLayout } from '../world/dungeonKit';
import { anyOverMist, overMist, tellOverMist } from './overMist';
import { createRainShelter } from './rainShelter';
import { rainState } from './rainState';
import { RAIN_DRIP_VERT, RAIN_FALL_FRAG, RAIN_FALL_VERT, RAIN_LAND_FRAG, RAIN_LAND_VERT } from './shaders/rain';
import { worldUniforms } from './worldMaterial';

type Uniforms = Record<string, THREE.IUniform>;

export interface RainPass {
  /** What is drawn, for the shaders compiled ahead. */
  readonly scenes: readonly THREE.Scene[];
  readonly texture: THREE.Texture;
  /** Whether there is any in the picture now. */
  readonly shown: boolean;
  /** Before the world is drawn: the map of what keeps it off. */
  shelter(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void;
  /** After it: the rain, against the world's depth; `under`, what else is laid over the mist, drawn into the same picture first (2027-01-01: the lights of eyes, eyeLights.ts; the post pass has no room for another picture to read). */
  draw(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, under?: (() => void) | null): void;
  /** Asks where the dungeons are, whose roofs keep it off. */
  roofs(all: () => readonly { layout: DungeonLayout }[]): void;
  setSize(w: number, h: number): void;
}

/** A quad's two triangles: x -1..1 across, y 0..1 along. */
function quad(): THREE.InstancedBufferGeometry {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  return geo;
}

const wrap = (x: number, by: number): number => ((x % by) + by) % by;

/** A square of cells about a place, each of the world's cells always in the same slot, so that only those that come in are asked for as it moves. */
export class CellField {
  readonly cells: Float32Array;
  private readonly told: Int32Array;
  constructor(readonly across: number) {
    this.cells = new Float32Array(across * across * 2).fill(NaN);
    this.told = new Int32Array(across * across * 2).fill(0x7fffffff);
  }
  /** Asks `tell` for the cells about cell (i, j) that are new, `most` of them at the most; how many it was asked for. */
  update(i: number, j: number, most: number, tell: (slot: number, i: number, j: number) => void): number {
    const n = this.across;
    let asked = 0;
    for (let b = j - (n >> 1); b < j - (n >> 1) + n; b++) {
      for (let a = i - (n >> 1); a < i - (n >> 1) + n; a++) {
        const slot = wrap(b, n) * n + wrap(a, n);
        if (this.told[slot * 2] === a && this.told[slot * 2 + 1] === b) continue;
        if (asked >= most) return asked;
        asked++;
        this.told[slot * 2] = a;
        this.told[slot * 2 + 1] = b;
        this.cells[slot * 2] = a;
        this.cells[slot * 2 + 1] = b;
        tell(slot, a, b);
      }
    }
    return asked;
  }
  /** Forgets them all: the land has changed under them. */
  clear(): void {
    this.told.fill(0x7fffffff);
  }
}

export function createRainPass(depth: THREE.DepthTexture, post: Uniforms, width: number, height: number): RainPass {
  const w = worldUniforms;
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
  const shelter = createRainShelter();
  const shared: Uniforms = {
    tDepth: { value: depth },
    uPixels: { value: new THREE.Vector2(height, height) },
    uCamPos: { value: new THREE.Vector3() },
    uFog: post.uFog!,
    uFogAir: post.uFogAir!,
    uFogStart: post.uFogStart!,
  };
  for (const name of ['uTime', 'uAmbient', 'uLightDir', 'uLightColor', 'uMoonRound', 'uFogColor', 'uLamps', 'uLampColors', 'uLampWindows', 'uLampPlane', 'uLanternPos', 'uLanternColor', 'uLanternRange', 'uLanternDecay', 'uShelterMap', 'uShelterMat', 'uShelter', 'uWet', 'uSoak', 'uDamp', 'uRain', 'uWindDir'] as const) shared[name] = w[name];
  const material = (vertexShader: string, fragmentShader: string, own: Uniforms = {}): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({
      uniforms: { ...shared, ...own },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthTest: false, // (against the world's own depth, which is a texture here)
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending, // (its colour is weighed by its alpha already)
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
  const scene = new THREE.Scene();
  const add = (geo: THREE.InstancedBufferGeometry, m: THREE.ShaderMaterial, name: string): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.name = name;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };

  // What falls.
  const { layers, speeds, land, drip } = RAIN;
  const total = layers.reduce((n, l) => n + Math.ceil(l.drops * RAIN.storm), 0);
  const seeds = new Float32Array(total * 4);
  const kinds = new Float32Array(total * 2);
  const rng = createRng(0x7a19);
  let at = 0;
  layers.forEach((l, k) => {
    const n = Math.ceil(l.drops * RAIN.storm);
    for (let i = 0; i < n; i++, at++) {
      seeds.set([rng(), rng(), rng(), rng()], at * 4);
      kinds.set([k, (i + 0.5) / l.drops], at * 2); // (past 1: a thunderstorm's)
    }
  });
  const fallGeo = quad();
  fallGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  fallGeo.setAttribute('aLayer', new THREE.InstancedBufferAttribute(kinds, 2));
  fallGeo.instanceCount = total;
  const boxes = layers.map((l) => new THREE.Vector4(0, 0, 0, l.box));
  const shifts = layers.flatMap(() => speeds.map(() => new THREE.Vector3()));
  const fallen = layers.flatMap(() => speeds.map(() => new THREE.Vector3())); // how far they have fallen, within a box's side
  const streaks = speeds.map(() => new THREE.Vector3());
  const falling = { value: 0 };
  const fall = add(fallGeo, material(RAIN_FALL_VERT, RAIN_FALL_FRAG, { uBox: { value: boxes }, uShift: { value: shifts }, uStreak: { value: streaks }, uDrop: { value: layers.map((l) => new THREE.Vector2(l.wide, l.alpha)) }, uFalling: falling }), 'rain');

  // Where it lands: a square of the rings' cells for each of the grids it is seen to fall in.
  const n = land.across ** 2;
  const fields = land.grids.map(() => new CellField(land.across));
  const cells = new Float32Array(fields.length * n * 3);
  const grounds = new Float32Array(fields.length * n * 4);
  const landGeo = quad();
  const [cellAttr, groundAttr] = [new THREE.InstancedBufferAttribute(cells, 3).setUsage(THREE.DynamicDrawUsage), new THREE.InstancedBufferAttribute(grounds, 4).setUsage(THREE.DynamicDrawUsage)];
  landGeo.setAttribute('aCell', cellAttr);
  landGeo.setAttribute('aGround', groundAttr);
  landGeo.instanceCount = fields.length * n;
  const lands = add(landGeo, material(RAIN_LAND_VERT, RAIN_LAND_FRAG), 'rain landing');

  // What drips from the eaves.
  const eaves = new CellField(drip.across);
  const under = new Float32Array(drip.across ** 2 * 3).fill(-999);
  const dripGeo = quad();
  const underAttr = new THREE.InstancedBufferAttribute(under, 3).setUsage(THREE.DynamicDrawUsage);
  dripGeo.setAttribute('aCell', underAttr);
  dripGeo.instanceCount = drip.across ** 2;
  const dripping = { value: 1 };
  const drips = add(dripGeo, material(RAIN_DRIP_VERT, RAIN_FALL_FRAG, { uDripping: dripping }), 'rain drip');

  const [eye, last, way, went, black] = [new THREE.Vector3(), new THREE.Vector3(NaN, 0, 0), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color(0, 0, 0)];
  const cleared = new THREE.Color();
  let [then, shown, told] = [0, false, rainState.land];

  /** The boxes carried to the lens, and the drops down in them. */
  const carry = (dt: number): void => {
    went.set(0, 0, 0);
    if (dt > 0 && !Number.isNaN(last.x)) went.subVectors(eye, last).divideScalar(dt);
    if (went.length() > RAIN.run) went.set(0, 0, 0);
    const { slant, speed } = rainState;
    speeds.forEach((s, c) => streaks[c]!.set(-slant.x * speed * s, speed * s, -slant.z * speed * s).add(went).multiplyScalar(RAIN.shutter));
    layers.forEach((l, k) => {
      const corner = boxes[k]!;
      corner.set(way.x * RAIN.ahead * l.box - l.box / 2, way.y * RAIN.ahead * l.box - l.box / 2, way.z * RAIN.ahead * l.box - l.box / 2, l.box);
      speeds.forEach((s, c) => {
        const fell = fallen[k * speeds.length + c]!;
        fell.set(wrap(fell.x + slant.x * speed * s * dt, l.box), wrap(fell.y - speed * s * dt, l.box), wrap(fell.z + slant.z * speed * s * dt, l.box));
        shifts[k * speeds.length + c]!.set(wrap(fell.x - eye.x - corner.x, l.box), wrap(fell.y - eye.y - corner.y, l.box), wrap(fell.z - eye.z - corner.z, l.box));
      });
    });
  };

  /** The ground told to the cells that have come in about the lens. */
  const tell = (): void => {
    const ground = rainState.land;
    if (ground !== told) for (const field of [...fields, eaves]) field.clear();
    told = ground;
    if (!ground) return;
    const level = Math.hypot(way.x, way.z) || 1;
    const [x, z] = [eye.x + (way.x / level) * land.ahead, eye.z + (way.z / level) * land.ahead];
    let asked = 0;
    fields.forEach((field, k) => {
      const { cell, turn } = RINGS.layers[land.grids[k]!]!;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      asked += field.update(Math.floor((c * x + s * z) / cell), Math.floor((c * z - s * x) / cell), land.each, (slot, i, j) => {
        const [u, v] = [(i + 0.5) * cell, (j + 0.5) * cell];
        const g = ground(c * u - s * v, s * u + c * v);
        cells.set([i, j, k], (k * n + slot) * 3);
        grounds.set(g ? [g.y, g.hold, g.up, g.hard] : [0, 0, 0, 0], (k * n + slot) * 4);
      });
    });
    if (asked) cellAttr.needsUpdate = groundAttr.needsUpdate = true;
    if (eaves.update(Math.floor(x / drip.cell), Math.floor(z / drip.cell), land.each, (slot, i, j) => under.set([i, j, ground((i + 0.5) * drip.cell, (j + 0.5) * drip.cell)?.y ?? -999], slot * 3))) underAttr.needsUpdate = true;
  };

  return {
    scenes: [scene, overMist],
    texture: target.texture,
    get shown() {
      return shown;
    },
    roofs: shelter.roofs,
    shelter(renderer, world, camera) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      shelter.update(renderer, world, eye, rainState.fall > 0.01 || rainState.wet > 0.03);
    },
    draw(renderer, camera, under = null) {
      const now = w.uTime.value;
      const dt = Math.min(0.1, Math.max(0, now - then));
      then = now;
      const { fall: rain, wet } = rainState;
      const drops = wet > 0.12 && w.uShelter.value.x > 0.5;
      const falls = rain > 0.01 || drops;
      const laid = anyOverMist(); // (2027-01-01: whatever else hangs in the air before the mist is in the same picture: render/overMist.ts)
      shown = falls || laid;
      post.uRainLaid!.value = shown || under ? 1 : 0;
      if (!falls) last.x = NaN;
      if (!shown && !under) return;
      if (falls) {
        eye.setFromMatrixPosition(camera.matrixWorld);
        camera.getWorldDirection(way);
        carry(dt);
        last.copy(eye);
        tell();
        fall.visible = lands.visible = rain > 0.01;
        drips.visible = drops;
        falling.value = rain;
        dripping.value = THREE.MathUtils.lerp(drip.every[1], drip.every[0], Math.min(1, Math.max(rain, (wet - 0.12) * 0.8)));
        (shared.uCamPos!.value as THREE.Vector3).copy(eye);
        (shared.uPixels!.value as THREE.Vector2).y = 0.5 * target.height * camera.projectionMatrix.elements[5]!;
      }
      renderer.getClearColor(cleared);
      const alpha = renderer.getClearAlpha();
      renderer.setClearColor(black, 0);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.setClearColor(cleared, alpha);
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      if (laid) {
        tellOverMist(depth, post, camera);
        renderer.render(overMist, camera);
      }
      under?.(); // (the lights of eyes over what hangs in the air: they add to it, and would be dulled by it)
      if (falls) renderer.render(scene, camera);
      renderer.autoClear = clear;
    },
    setSize(a, b) {
      target.setSize(a, b);
      (shared.uPixels!.value as THREE.Vector2).x = b;
    },
  };
}
