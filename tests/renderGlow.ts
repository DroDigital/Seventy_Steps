/** WebGL fixture for glowWebGL.test.ts: what shines of itself, drawn by the game's own world shader: a ball, plates of it as glyphs lie on a wall and a floor, and a lit window's pane. */
import * as THREE from 'three';
import { propMaterial } from '../src/render/propMeshes';
import { worldUniforms } from '../src/render/worldMaterial';

const SIZE = 192;
const TONE = 0.4; // (dark enough that nothing is clipped at white)

function tinted(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position!.count * 3).fill(TONE), 3));
  geo.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(geo.attributes.position!.count), 1));
  return geo;
}

export function renderGlow(): { ball: { middle: number; rim: number; under: number }; wall: number; aslant: number; floor: number; pane: number; paneAslant: number } {
  THREE.ColorManagement.enabled = false;
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [400, 800];
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  renderer.setClearColor(0x000000, 1);
  const camera = new THREE.PerspectiveCamera(6, 1, 1, 200); // from far off: its lines of sight all but parallel
  camera.position.set(0, 0, 40);
  camera.lookAt(0, 0, 0);
  /** The mean brightness of the pixels within `r` of (x, y), in metres of the plane through the middle. */
  const drawn = (geo: THREE.BufferGeometry, mat: 'glow' | 'pane'): ((x: number, y: number, r: number) => number) => {
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(tinted(geo), propMaterial(mat)));
    renderer.render(scene, camera);
    const raw = new Uint8Array(SIZE * SIZE * 4);
    const gl = renderer.getContext();
    gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    const wide = 2 * 40 * Math.tan((3 * Math.PI) / 180);
    return (x, y, r) => {
      let [sum, n] = [0, 0];
      for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
        const [px, py] = [((i + 0.5) / SIZE - 0.5) * wide, ((j + 0.5) / SIZE - 0.5) * wide];
        if (Math.hypot(px - x, py - y) > r) continue;
        const k = (j * SIZE + i) * 4;
        sum += (raw[k]! + raw[k + 1]! + raw[k + 2]!) / 765, n++;
      }
      return sum / n;
    };
  };
  const ball = drawn(new THREE.IcosahedronGeometry(1.5, 5), 'glow');
  const plate = (): THREE.PlaneGeometry => new THREE.PlaneGeometry(6, 6);
  const turned = (Math.PI / 180) * 70;
  return {
    ball: { middle: ball(0, 0, 0.3), rim: (ball(1.4, 0, 0.05) + ball(-1.4, 0, 0.05)) / 2, under: ball(0, -1.4, 0.05) },
    wall: drawn(plate(), 'glow')(0, 0, 0.5),
    aslant: drawn(plate().rotateY(turned), 'glow')(0, 0, 0.3),
    floor: drawn(plate().rotateX(-turned), 'glow')(0, 0, 0.3), // (as a glyph on the floor is seen from a man's height, a few paces off)
    pane: drawn(plate(), 'pane')(0, 0, 0.5),
    paneAslant: drawn(plate().rotateY(turned), 'pane')(0, 0, 0.3),
  };
}
