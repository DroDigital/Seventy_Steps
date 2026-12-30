/** WebGL fixture for paceWebGL.test.ts: what moves the quicker the further on it is (a gate's veil as one comes near and as one steps in, a blow's mark as it fills, a ghost horse's fire as it speeds up, the foam at a boat's stem), filmed by the game's own views. */
import * as THREE from 'three';
import type { Game } from '../src/systems/components';
import { createBowWave } from '../src/render/boats/wake';
import { createDecals } from '../src/render/decals';
import { horseFlame } from '../src/render/mountEffects';
import { createPortalViews } from '../src/render/portalViews';
import { createStepThrough } from '../src/render/stepThrough';
import { poolMesh } from '../src/render/poolMesh';
import { worldUniforms } from '../src/render/worldMaterial';
import { strip } from '../src/world/places/water';

const SIZE = 160;
const PICTURES = 60; // a second of it

export type Subject = 'waking' | 'entering' | 'mark' | 'ghost' | 'bow';
export interface Paced { next: number; most: number }

/** A thing in a scene, how it is brought to `i` pictures on, at `time`, and where in the picture it is looked at (by the share of the picture's half from its middle; everywhere). */
interface Staged { camera: THREE.Camera; at(i: number, time: number): void; from?: readonly [number, number] }

const facing = (fov: number, from: readonly [number, number, number], to: readonly [number, number, number]): THREE.PerspectiveCamera => {
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 200);
  camera.position.set(...from);
  camera.lookAt(...to);
  camera.updateMatrixWorld();
  return camera;
};

/** The one gate there is, and whoever walks up to it (`waking`) or into it. */
function gate(scene: THREE.Scene, entering: boolean): Staged {
  const me = { pos: { x: 0, y: 0, z: entering ? 1 : 16 }, yaw: 0 };
  const heard = new Map<string, (e: unknown) => void>();
  const g = {
    player: { id: 1 },
    events: { on: (name: string, hear: (e: unknown) => void) => void heard.set(name, hear) },
    ecs: { c: { gate: new Map([[2, { id: 'hub_australia' }]]), transform: new Map([[1, me], [2, { pos: { x: 0, y: 0, z: 0 }, yaw: 0 }]]) } },
  } as unknown as Game;
  const views = createPortalViews(scene, g, { spawn: () => undefined, update: () => undefined }, createStepThrough(g, () => [], () => false));
  const camera = facing(40, [0, 2.2, 7], [0, 2, 0]);
  return {
    camera,
    at(i, time) {
      if (i === 0) for (let k = 90; k > 0; k--) views.update(time - k / 60, camera.position, false); // (it has stood there a while)
      if (entering && i === 1) heard.get('GateEntering')!({ gate: 'hub_australia', frames: PICTURES });
      if (!entering) me.pos.z = 16 - (14 * i) / PICTURES;
      views.update(time, camera.position, false);
    },
  };
}

function mark(scene: THREE.Scene): Staged {
  const decals = createDecals(scene);
  const camera = new THREE.OrthographicCamera(-2.2, 2.2, 2.2, -2.2, 0.1, 50);
  camera.position.set(0, 10, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  return {
    camera,
    from: [1.93 / 2.2, 1.97 / 2.2], // its bright edge alone, which beats: what fills it is another picture every time
    at(i, time) {
      decals.begin();
      decals.disc(0, 0, 0, 2, (0.9 * i) / PICTURES, [0.5, 0.2, 0.15]);
      decals.end(time);
    },
  };
}

function ghost(scene: THREE.Scene): Staged {
  const [body, neck] = [new THREE.Group(), new THREE.Group()];
  neck.position.set(0, 0.3, 0.6);
  scene.add(body, neck);
  const fire = horseFlame(body, neck);
  return { camera: facing(40, [2.4, 0.5, 0], [0, 0.3, 0]), at: (i, time) => fire.update(time, (10 * i) / PICTURES) };
}

/** The water a hull throws aside at her stem, at half her speed. */
function bow(scene: THREE.Scene): Staged {
  const wave = createBowWave(6, 1.5, (z) => (6.4 - z) * 0.3);
  wave.set(0.5);
  scene.add(wave.mesh);
  return { camera: facing(40, [7, 2.4, 6.5], [0.8, 0.3, 4]), at: () => undefined };
}

/** How far a picture is from the next, a sixtieth of a second on: the mean over a second from `from` on, and the most (the mean difference of a pixel's three colours). */
export function renderPace(subject: Subject, from: number): Paced {
  THREE.ColorManagement.enabled = false;
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [40, 120];
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE);
  renderer.setRenderTarget(target);
  const scene = new THREE.Scene();
  const staged = subject === 'mark' ? mark(scene) : subject === 'ghost' ? ghost(scene) : subject === 'bow' ? bow(scene) : gate(scene, subject === 'entering');
  const [least, most] = staged.from ?? [0, Infinity];
  const looked = Array.from({ length: SIZE * SIZE }, (_, k) => k).filter((k) => {
    const off = Math.hypot((k % SIZE) + 0.5 - SIZE / 2, Math.floor(k / SIZE) + 0.5 - SIZE / 2) / (SIZE / 2);
    return off >= least && off <= most;
  });
  let was: Uint8Array | null = null;
  const steps: number[] = [];
  for (let i = 0; i <= PICTURES; i++) {
    const time = from + i / 60;
    worldUniforms.uTime.value = time;
    staged.at(i, time);
    renderer.clear();
    renderer.render(scene, staged.camera);
    const now = new Uint8Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, now);
    if (was) {
      let sum = 0;
      for (const k of looked) for (let c = 0; c < 3; c++) sum += Math.abs(now[4 * k + c]! - was[4 * k + c]!);
      steps.push(sum / (looked.length * 3));
    }
    was = now;
  }
  return { next: steps.reduce((s, v) => s + v, 0) / steps.length, most: Math.max(...steps) };
}

/** A channel of glowing slime as Nug and Yeb's court has two (world/places/nug.ts), at `time`: how far a pixel's green is from that of the one over it, in the mean. */
export function renderChannel(time: number): number {
  THREE.ColorManagement.enabled = false;
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [40, 120];
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE);
  renderer.setRenderTarget(target);
  const pts = strip([[-6, 0], [6, 0]], 1.3).map(([x, z]) => ({ x, z }));
  const water = poolMesh({ kind: 'pool', x: 0, z: 0, pts, y: 0, bank: 1.4, tint: [0.28, 0.52, 0.2], foam: [0.72, 0.95, 0.5], flow: { x: 0.5, z: -0.1 }, glow: 0.9 });
  const camera = facing(16, [0, 9, 0.01], [0, 0, 0]); // (the middle of it fills the picture)
  worldUniforms.uCamPos.value.copy(camera.position);
  worldUniforms.uTime.value = time;
  renderer.render(new THREE.Scene().add(water), camera);
  const raw = new Uint8Array(SIZE * SIZE * 4);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, raw);
  let sum = 0;
  for (let k = 0; k < SIZE * (SIZE - 1); k++) sum += Math.abs(raw[4 * k + 1]! - raw[4 * (k + SIZE) + 1]!);
  return sum / (SIZE * (SIZE - 1));
}
