/** WebGL fixture for fireWebGL.test.ts: a heap of coals, a fire standing on it, and the ground a flask of oil burns on, drawn by the game's own shaders into a target that holds more than white and the surface's mark. */
import * as THREE from 'three';
import { createBurntGround } from '../src/render/burntGround';
import { createEmberBeds } from '../src/render/emberBed';
import { loadFireBook } from '../src/render/fireBook';
import { createFlames, FLAME_MARK } from '../src/render/flames';
import type { FlameHue } from '../src/render/flameRamp';
import { worldUniforms } from '../src/render/worldMaterial';

const SIZE = 128;
const STONE = [0.2, 0.2, 0.22] as const; // what stands behind it...
const SKY = [0.44, 0.5, 0.7] as const; // ...or a pale one

export interface Drawn {
  marked: [number, number, number][]; // the colours of what is marked a flame's own
  plain: [number, number, number][]; // ...and of the rest of the thing drawn
}

export async function renderFire(): Promise<Record<'coals' | 'blue' | 'fire' | 'sky' | 'alight' | 'cooling' | 'black', Drawn>> {
  THREE.ColorManagement.enabled = false;
  await loadFireBook();
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [40, 120];
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType });
  renderer.setRenderTarget(target);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 20);
  const draw = (things: THREE.Object3D[], at: [number, number, number], look: number, behind: readonly [number, number, number] = STONE): Drawn => {
    renderer.setClearColor(new THREE.Color(...behind), 1);
    const scene = new THREE.Scene();
    scene.add(...things);
    camera.position.set(...at);
    camera.lookAt(0, look, 0);
    renderer.clear();
    renderer.render(scene, camera);
    const raw = new Uint16Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, raw);
    const out: Drawn = { marked: [], plain: [] };
    for (let i = 0; i < raw.length; i += 4) {
      const [r, g, b, a] = [0, 1, 2, 3].map((k) => THREE.DataUtils.fromHalfFloat(raw[i + k]!)) as [number, number, number, number];
      if (a === FLAME_MARK) out.marked.push([r, g, b]);
      else if (Math.abs(r - behind[0]) + Math.abs(g - behind[1]) + Math.abs(b - behind[2]) > 0.01) out.plain.push([r, g, b]);
    }
    return out;
  };
  const coals = (hue: FlameHue): THREE.Object3D => {
    const beds = createEmberBeds(1);
    beds.begin();
    beds.put(0, 0, 0, 0.3, 0.3, 0.37, hue, 1);
    beds.end();
    return beds.mesh;
  };
  const flames = createFlames(1);
  flames.begin();
  flames.put(0, 0.05, 0, 0.9, 0.2, 1, 'warm', 1, 'hearth');
  flames.end();
  /** The ground a flask burnt, `after` seconds from when its fire went out (0: it still burns). */
  const ground = (after: number): Drawn => {
    const scene = new THREE.Scene();
    const burnt = createBurntGround(scene, () => 0);
    burnt.burn('flask', { x: 0, y: 0, z: 0 }, 0.6, 1, 1, 5);
    burnt.update(5);
    if (after) burnt.update(5.01), burnt.update(5.01 + after);
    return draw([...scene.children], [0, 1.5, 1.2], 0);
  };
  return {
    coals: draw([coals('warm')], [0, 0.62, 0.62], 0), blue: draw([coals('cold')], [0, 0.62, 0.62], 0), fire: draw([coals('warm'), flames.mesh], [0, 0.9, 1.7], 0.4),
    sky: draw([flames.mesh], [0, 0.9, 1.7], 0.4, SKY), alight: ground(0), cooling: ground(1), black: ground(6),
  };
}
