/** WebGL fixture for shadedWebGL.test.ts: what lies flat on the ground, seen from straight above on a black floor, and the foot of a body that stands on it, by one light at a time: how much of that light still comes to it when the light's own map of shadows says that something stands between. */
import * as THREE from 'three';
import { LAMP_SHADOWS, LANTERN_SHADOW } from '../src/data/fxTuning';
import { createBloodPools } from '../src/render/bloodPools';
import { createCreatureTracks } from '../src/render/creatureTracks';
import { createFootprints } from '../src/render/footprints';
import { SPRITE_FRAG, SPRITE_VERT } from '../src/render/shaders/sprite';
import { spatPool, type Stuff } from '../src/render/spatPools';
import { createSheetMaterial, waterDisc } from '../src/render/waterSheet';
import { createWheelTracks } from '../src/render/wheelTracks';
import { comparisonMap, worldUniforms as w } from '../src/render/worldMaterial';
import type { Game } from '../src/systems/components';

const SIZE = 240;
const ACROSS = 6; // metres of floor from side to side of the picture
const HIGH = 20;
const VENOM: Stuff = { ink: [0.12, 0.2, 0.08], shine: [0.5, 0.7, 0.35] };
const LIGHTS = ['lantern', 'lamp', 'moon'] as const;
type Light = (typeof LIGHTS)[number];
/** Of a light's share in the picture (0: nothing of it), what is left of it behind what hides it; and that share, against the picture without it. */
export type Shaded = Record<string, Partial<Record<Light, { through: number; gives: number }>>>;

export function renderShaded(): Shaded {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType });
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(ACROSS / 2 / HIGH)), 1, 1, 40);
  camera.up.set(0, 0, -1);
  camera.position.set(0, HIGH, 0);
  camera.lookAt(0, 0, 0);
  w.uCamPos.value.copy(camera.position);
  [w.uFogNear.value, w.uFogFar.value] = [400, 800];
  w.uRes.value.set(SIZE, SIZE);
  w.uAmbient.value.setScalar(0.05);
  w.uTime.value = 1;

  // The lantern and a lamp over it, each with a map in which something stands right before the flame, and the moon with one in which all is behind something.
  const nothing = new THREE.DataTexture(new Float32Array(1), 1, 1, THREE.RedFormat, THREE.FloatType);
  nothing.needsUpdate = true;
  const lens = new THREE.PerspectiveCamera(LANTERN_SHADOW.fov, 1, LANTERN_SHADOW.near, 13);
  lens.position.set(0.5, 1.6, 0.4);
  lens.up.set(0, 0, -1);
  lens.lookAt(0.5, 0, 0.4);
  lens.updateMatrixWorld(true);
  w.uLanternPos.value.copy(lens.position);
  w.uLanternRange.value = 11;
  w.uLShadowMap.value = nothing;
  w.uLShadowView.value.copy(lens.matrixWorldInverse);
  w.uLShadowProj.value.copy(lens.projectionMatrix);
  w.uLShadowNF.value.set(lens.near, lens.far);
  w.uLamps.value.forEach((l) => l.set(0, 0, 0, 0));
  w.uLampColors.value.forEach((c) => c.setScalar(0));
  w.uLampBounds.value.set(-50, -50, 50, 50);
  w.uLSAtlas.value = nothing;
  w.uLSAt.value[0]!.set(-0.4, 2.4, 0.6, 1);
  w.uLSInfo.value[0]!.set(LAMP_SHADOWS.near, 10, 0.05, 0);
  w.uLSBias.value.set(1, 0.03, 0.02, 0);
  w.uLightDir.value.set(0.3, 0.9, 0.2).normalize();
  const full = new THREE.WebGLRenderTarget(4, 4, { depthTexture: comparisonMap(4) });
  renderer.setRenderTarget(full);
  renderer.state.buffers.depth.setClear(0);
  renderer.clear(false, true, false);
  renderer.state.buffers.depth.setClear(1);
  w.uShadowMap.value = full.depthTexture!;
  w.uShadowMat.value.set(0, 0, 0, 0.5, 0, 0, 0, 0.5, 0, 0, 0, 0.5, 0, 0, 0, 1); // (every point falls into the middle of it)
  const shine = (light?: Light, hidden = false): void => {
    w.uLanternColor.value.setScalar(0);
    w.uLightColor.value.setScalar(0);
    w.uLampColors.value[0]!.setScalar(0);
    if (light === 'lantern') w.uLanternColor.value.set(1.5, 1.1, 0.7);
    if (light === 'moon') w.uLightColor.value.setScalar(0.6);
    w.uLamps.value[0]!.set(-0.4, 2.4, 0.6, light === 'lamp' ? 10 : 0);
    if (light === 'lamp') w.uLampColors.value[0]!.set(1.5, 1.1, 0.7);
    w.uLShadow.value.set(hidden ? 1 : 0, 1 / LANTERN_SHADOW.size, LANTERN_SHADOW.bias, LANTERN_SHADOW.offset);
    w.uLampSlot.value[0] = hidden ? 0 : -1;
    w.uShadow.value.set(hidden ? 1 : 0, 1 / 1536, 0.001, 0.02);
  };

  const flat = (): number => 0;
  const scene = (fill: (s: THREE.Scene) => void): THREE.Scene => {
    const s = new THREE.Scene();
    s.background = new THREE.Color(0);
    fill(s);
    return s;
  };
  const foot = new THREE.PerspectiveCamera(2, 1, 1, 40); // (from the side, the lowest hand's breadth of what stands there)
  foot.position.set(0, 0.07, 4);
  foot.lookAt(0, 0.07, 0);
  const things: Record<string, [THREE.Scene, readonly Light[], THREE.Camera?]> = {
    pool: [scene((s) => s.add(spatPool(2, VENOM, 0.4, true))), LIGHTS],
    dust: [scene((s) => s.add(spatPool(2, { ...VENOM, dust: true }, 0.4, true))), LIGHTS],
    blood: [scene((s) => {
      const pools = createBloodPools(s, flat);
      for (const kind of [0, 1] as const) pools.lay({ x: kind * 1.2 - 0.6, z: 0, size: 2.4, color: [0.5, 0.1, 0.08], wet: true, kind, yaw: 0, grow: 0.01, life: 100 }, 0);
      pools.update(1);
    }), LIGHTS],
    print: [scene((s) => {
      const prints = createFootprints(s, flat);
      prints.lay({ x: 0, z: 0, yaw: 0, foot: 1, bare: false, scale: 6, fadeIn: 0.01, print: { look: 0, life: 100, alpha: 1 } }, 0);
      prints.update(1);
    }), ['lantern', 'moon']],
    beast: [scene((s) => { // (a creature's print, set down by hand: nothing walks here)
      createCreatureTracks(s, {} as Game);
      const prints = s.children[0] as THREE.InstancedMesh;
      prints.setMatrixAt(0, new THREE.Matrix4().makeScale(1.2, 1, 1.8));
      (prints.geometry.getAttribute('aAlpha') as THREE.BufferAttribute).setX(0, 1);
      (prints.geometry.getAttribute('aTint') as THREE.BufferAttribute).setXYZ(0, 0.2, 0.23, 0.34);
      prints.count = 1;
    }), ['lantern', 'moon']],
    track: [scene((s) => {
      const tracks = createWheelTracks(s, flat, () => ({ look: 'snow', life: 100, alpha: 1 }));
      for (let k = 0; k <= 12; k++) tracks.roll([{ x: 0, y: 0, z: k * 0.3 - 1.8, half: 0.3, rubber: false, hind: true }], 0, k * 0.3);
      tracks.update(1, 3.6);
    }), ['lantern', 'moon']],
    water: [scene((s) => s.add(new THREE.Mesh(waterDisc(2, 0, 0, 0, [0.1, 0.2, 0.2], 1), createSheetMaterial()))), ['lantern', 'lamp']],
    body: [scene((s) => { // (a creature's picture, one plain colour: at its foot it takes the light the ground throws back)
      const picture = new THREE.DataTexture(new Uint8Array([190, 150, 120, 255]), 1, 1);
      picture.needsUpdate = true;
      const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
      const as: Record<string, number[]> = { aCell: [0, 0, 1, 1], aInfo: [0, 1, 0, 0] };
      for (const name of ['aCell', 'aInfo', 'aFx', 'aWound', 'aGlint', 'aCut', 'aPiece', 'aGround', 'aTone']) quad.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(as[name] ?? 4), 4));
      const body = new THREE.InstancedMesh(quad, new THREE.ShaderMaterial({ uniforms: { ...w, uAtlas: { value: picture }, uReviewed: { value: 0 } }, vertexShader: SPRITE_VERT, fragmentShader: SPRITE_FRAG }), 1);
      body.setMatrixAt(0, new THREE.Matrix4().makeScale(0.6, 0.9, 1));
      s.add(body);
    }), LIGHTS, foot],
  };
  const light = (s: THREE.Scene, from: THREE.Camera): number => { // all that comes from it to the eye
    renderer.setRenderTarget(target);
    renderer.render(s, from);
    const raw = new Float32Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, raw);
    let sum = 0;
    for (let i = 0; i < raw.length; i += 4) sum += raw[i]! + raw[i + 1]! + raw[i + 2]!;
    return sum;
  };
  const out: Shaded = {};
  for (const [name, [s, by, from = camera]] of Object.entries(things)) {
    shine();
    const none = light(s, from);
    out[name] = {};
    for (const l of by) {
      shine(l);
      const lit = light(s, from);
      shine(l, true);
      out[name]![l] = { through: (light(s, from) - none) / (lit - none), gives: lit / none - 1 };
    }
  }
  return out;
}
