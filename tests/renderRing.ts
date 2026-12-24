/** WebGL fixture for poiFx.test.ts: the ring about a secret, seen from straight above. */
import * as THREE from 'three';
import { phenomenon } from '../src/render/poiFx';

const SIZE = 400;
const R = 10;

/** The shares lit: of the band between its two lines (`between`), of its outer line's round (`outer`) and of all within its inner line; and how many rays cross the band. */
export function renderRing(): { between: number; outer: number; within: number; spokes: number } {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  renderer.setClearColor(0x000000, 1);
  const camera = new THREE.OrthographicCamera(-R, R, R, -R, 1, 100);
  camera.position.set(0, 40, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  const scene = new THREE.Scene();
  scene.add(phenomenon({ form: 'ring', hue: 'green' }, R, { value: 1 }, { value: 0 }, () => 0).group);
  renderer.render(scene, camera);
  const raw = new Uint8Array(SIZE * SIZE * 4);
  const gl = renderer.getContext();
  gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, raw);
  const lit = (r: number, a: number): boolean => {
    const [i, j] = [Math.floor((0.5 + (Math.sin(a) * r) / 2) * SIZE), Math.floor((0.5 + (Math.cos(a) * r) / 2) * SIZE)];
    return raw[(j * SIZE + i) * 4 + 1]! > 40;
  };
  const round = (r: number): boolean[] => Array.from({ length: 1440 }, (_, k) => lit(r, (k / 1440) * Math.PI * 2));
  const share = (of: boolean[]): number => of.filter(Boolean).length / of.length;
  const mid = round(0.76);
  return {
    between: share([0.68, 0.72, 0.76, 0.8, 0.84].flatMap(round)),
    outer: share(round(0.9)),
    within: share([0.1, 0.3, 0.5].flatMap(round)),
    spokes: mid.filter((v, k) => v && !mid[(k + 1439) % 1440]).length,
  };
}
