/** WebGL fixture for groundLie.test.ts: a mark laid on a hillside, seen from straight above. */
import * as THREE from 'three';
import { createDecals } from '../src/render/decals';
import { worldUniforms } from '../src/render/worldMaterial';

const SIZE = 400;
const [R, HALF] = [3.4, 5];

/** The share of a ring's round that is seen, on the side of it uphill and on the side downhill: on level ground, on a slope that steepens, and on a hill's round top. */
export function renderMark(): Record<'level' | 'slope' | 'crown', { up: number; down: number }> {
  THREE.ColorManagement.enabled = false;
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [400, 800];
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  renderer.setClearColor(0x000000, 1);
  const camera = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 100);
  camera.position.set(0, 40, 0);
  camera.up.set(0, 0, -1); // (+x to the right of the picture)
  camera.lookAt(0, 0, 0);
  const seen = (height: (x: number, z: number) => number): { up: number; down: number } => {
    const land = new THREE.PlaneGeometry(HALF * 2, HALF * 2, 40, 40).rotateX(-Math.PI / 2);
    const at = land.getAttribute('position');
    for (let i = 0; i < at.count; i++) at.setY(i, height(at.getX(i), at.getZ(i)));
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(land, new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0, 0.0, 1.0, 1.0); }' })));
    const decals = createDecals(scene, { at: height });
    decals.begin();
    decals.ring(0, height(0, 0), 0, R, 0.5, [0.2, 1, 0.2]);
    decals.end(0);
    renderer.render(scene, camera);
    const raw = new Uint8Array(SIZE * SIZE * 4);
    const gl = renderer.getContext();
    gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    const side = (from: number): number => { // of the round's half about the bearing `from`, how much is lit: by degrees, any pixel of the ring's breadth
      let lit = 0;
      for (let k = 0; k < 170; k++) {
        const a = from + ((k - 84.5) * Math.PI) / 180;
        let on = false;
        for (let r = R - 0.45; r < R; r += 0.02) {
          const [i, j] = [Math.floor((0.5 + (Math.cos(a) * r) / (2 * HALF)) * SIZE), Math.floor((0.5 + (Math.sin(a) * r) / (2 * HALF)) * SIZE)];
          if (raw[(j * SIZE + i) * 4 + 1]! > 60) on = true;
        }
        if (on) lit++;
      }
      return lit / 170;
    };
    return { up: side(0), down: side(Math.PI) };
  };
  return { level: seen(() => 0), slope: seen((x) => 0.35 * x + 0.02 * x * x), crown: seen((x, z) => -0.04 * (x * x + z * z)) };
}
