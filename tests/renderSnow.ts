/** WebGL fixture for snowWebGL.test.ts: the open land's own ground material, snow, drawn by the game's world shader under a low light, before and after something is pressed into it. */
import * as THREE from 'three';
import { nearMaterial } from '../src/render/displaceField';
import { snowAbout, snowSend, snowTick } from '../src/render/snow';
import { snowField } from '../src/render/snowField';
import { pressBoot } from '../src/render/snowPrints';
import { groundMaterial, laidMaterial } from '../src/render/terrainMesh';
import { worldUniforms } from '../src/render/worldMaterial';

const SIZE = 256;
const WIDE = 2; // metres across the picture

function sheet(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(12, 12, 24, 24).rotateX(-Math.PI / 2);
  const n = g.attributes.position!.count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.6), 3));
  for (const k of ['aSway', 'aSplat', 'aEdge', 'aPatch', 'aOver']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('nearFace', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
}

export interface Seen {
  alone: boolean; // the snow alone is drawn by the short shader
  mixed: boolean; // and what has snow among other ground is not
  whole: number; // the mean brightness of snow no one has trodden (0..1)
  still: number; // how far the picture of it changes, at the most, by a print elsewhere
  changed: number; // how far, on the mean, where it is trodden
  dark: number; // the darkest of the print, against the snow about it
  linked: string[]; // of the near field's shaders for it, those that were refused
}

export function renderSnow(): Seen {
  THREE.ColorManagement.enabled = false;
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [400, 800];
  worldUniforms.uLightDir.value.set(0.8, 0.45, 0.2).normalize();
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  const gl = renderer.getContext();
  const camera = new THREE.OrthographicCamera(-WIDE / 2, WIDE / 2, WIDE / 2, -WIDE / 2, 0.1, 20);
  camera.position.set(0, 8, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  const [snow, mixed] = [groundMaterial('snow', 'snow'), laidMaterial({ texture: 'snow', over: 'crag', patches: 0 })];
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(sheet(), snow);
  scene.add(mesh);
  const draw = (): Uint8Array => {
    snowAbout(0, 0, true, 0, 1);
    snowSend(renderer);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    const raw = new Uint8Array(SIZE * SIZE * 4);
    gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    return raw;
  };
  snowAbout(0, 0, true, 0, 1);
  snowTick(Infinity);
  const before = draw();
  pressBoot(0.5, 0.5, 0.4, 0.09, 0.09); // right of the middle and below it
  for (let k = 0; k < 8; k++) snowField.settle();
  const after = draw();
  const grey = (raw: Uint8Array, i: number, j: number): number => (raw[(j * SIZE + i) * 4]! + raw[(j * SIZE + i) * 4 + 1]! + raw[(j * SIZE + i) * 4 + 2]!) / 765;
  let [whole, still, changed, trodden, dark, about] = [0, 0, 0, 0, 1, 0];
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    const [x, z] = [((i + 0.5) / SIZE - 0.5) * WIDE, (0.5 - (j + 0.5) / SIZE) * WIDE];
    const [a, b] = [grey(before, i, j), grey(after, i, j)];
    whole += a / (SIZE * SIZE);
    const off = Math.hypot(x - 0.5, z - 0.5);
    if (off > 0.45) still = Math.max(still, Math.abs(a - b));
    if (off < 0.06) [changed, trodden] = [changed + Math.abs(a - b), trodden + 1];
    if (off < 0.16) dark = Math.min(dark, b);
    if (off < 0.16) about = Math.max(about, a);
  }
  // every other material made of it: laid beside rock, cut away for the near field, and the near field's own two
  mesh.material = mixed;
  draw();
  const linked: string[] = [];
  const near = nearMaterial(snow);
  const cut = snow.clone();
  cut.defines = { ...snow.defines, NEAR_CUT: '' };
  for (const [name, m] of [['cut', cut], ['told', near.told], ['lit', near.lit]] as const) {
    const of = new THREE.Scene();
    of.add(new THREE.Mesh(mesh.geometry, m));
    renderer.compile(of, camera);
    const program = (renderer.properties.get(m) as { currentProgram?: { program: WebGLProgram } }).currentProgram?.program;
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) linked.push(`${name}: ${program ? gl.getProgramInfoLog(program) : 'none'}`);
  }
  return { alone: 'SNOW_ALONE' in (snow.defines ?? {}), mixed: !('SNOW_ALONE' in (mixed.defines ?? {})) && 'SNOW' in (mixed.defines ?? {}), whole, still, changed: changed / trodden, dark: dark / about, linked };
}
