/** WebGL fixture for spatWebGL.test.ts: what a blow leaves lying and the round a lamp guards, seen from straight above on a floor of one colour, in the game's own kind of picture (half floats). */
import * as THREE from 'three';
import { lampRound } from '../src/render/lampRound';
import { spatPool, type Stuff } from '../src/render/spatPools';
import { worldUniforms as w } from '../src/render/worldMaterial';

const SIZE = 240;
const ACROSS = 6; // metres of floor from side to side of the picture
const HIGH = 20;
export const FLOOR = 0.1;
export const REACH = 2; // metres: how wide both are drawn here
const VENOM: Stuff = { ink: [0.12, 0.2, 0.08], shine: [0.5, 0.7, 0.35] };

/** Between two distances from the middle of the picture: its mean brightness, that of its brightest hundredth and of its darkest, and the least and the most of its alpha. */
type Seen = (from: number, to: number) => { bright: number; high: number; low: number; alpha: [number, number] };

export function renderSpat(): { pool: Record<'middle' | 'edge' | 'soaked' | 'beyond' | 'dust' | 'underLamp' | 'gleam' | 'spent', number>; round: Record<'within' | 'hem' | 'beyond' | 'onBlack', number>; alpha: [number, number] } {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType });
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(ACROSS / 2 / HIGH)), 1, 1, 40);
  camera.up.set(0, 0, -1);
  camera.position.set(0, HIGH, 0);
  camera.lookAt(0, 0, 0);
  w.uCamPos.value.copy(camera.position);
  [w.uFogNear.value, w.uFogFar.value] = [400, 800];
  w.uRes.value.set(SIZE, SIZE);
  w.uAmbient.value.setScalar(0.05); // a dark hall: no moon in it, no lantern
  w.uLightColor.value.setScalar(0);
  w.uLanternColor.value.setScalar(0);
  const lamp = (bright: number): void => {
    w.uLamps.value.forEach((l) => l.set(0, 0, 0, 0));
    w.uLamps.value[0]!.set(0.6, 2.4, 0.6, bright > 0 ? 10 : 0);
    w.uLampColors.value.forEach((c) => c.setScalar(0));
    w.uLampColors.value[0]!.set(bright, bright * 0.75, bright * 0.45);
  };
  const seen = (what: THREE.Object3D, floor = FLOOR): Seen => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0);
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(floor, floor, floor) })), what);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    const raw = new Uint16Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, raw);
    return (from, to) => {
      let [least, most] = [Infinity, -Infinity];
      const all: number[] = [];
      for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
        const far = Math.hypot(i + 0.5 - SIZE / 2, j + 0.5 - SIZE / 2) * (ACROSS / SIZE);
        if (far < from || far >= to) continue;
        const [r, g, b, a] = [0, 1, 2, 3].map((c) => THREE.DataUtils.fromHalfFloat(raw[(j * SIZE + i) * 4 + c]!)) as [number, number, number, number];
        all.push((r + g + b) / 3);
        [least, most] = [Math.min(least, a), Math.max(most, a)];
      }
      all.sort((p, q) => p - q);
      const mean = (some: readonly number[]): number => some.reduce((sum, v) => sum + v, 0) / some.length;
      const some = Math.ceil(all.length / 100);
      return { bright: mean(all), high: mean(all.slice(-some)), low: mean(all.slice(0, some)), alpha: [least, most] };
    };
  };
  lamp(0);
  const wet = seen(spatPool(REACH, VENOM, 0.4, false));
  const onBlack = seen(spatPool(REACH, VENOM, 0.4, false), 0);
  const dust = seen(spatPool(REACH, { ...VENOM, dust: true }, 0.4, false));
  const gone = spatPool(REACH, VENOM, 0.4, false);
  (gone.material.uniforms.uPool!.value as THREE.Vector4).y = 0;
  const spent = seen(gone);
  lamp(1.2);
  const lit = seen(spatPool(REACH, VENOM, 0.4, false));
  lamp(0);
  const round = seen(lampRound(REACH));
  const dark = seen(lampRound(REACH), 0);
  return {
    pool: {
      middle: wet(0, REACH * 0.6).bright, edge: onBlack(REACH * 0.85, REACH * 1.3).high, soaked: wet(REACH * 0.95, REACH * 1.4).low, beyond: wet(REACH * 1.7, REACH * 2.1).bright,
      dust: dust(0, REACH * 0.6).bright, underLamp: lit(0, REACH * 0.6).bright, gleam: lit(0, REACH * 0.8).high, spent: spent(0, REACH).bright,
    },
    round: { within: round(0, REACH * 0.6).bright, hem: round(REACH - 0.3, REACH - 0.1).bright, beyond: round(REACH + 0.05, REACH + 0.6).bright, onBlack: dark(0, REACH * 0.6).bright },
    alpha: [Math.min(wet(0, 2.9).alpha[0], round(0, 2.9).alpha[0]), Math.max(wet(0, 2.9).alpha[1], round(0, 2.9).alpha[1])],
  };
}
