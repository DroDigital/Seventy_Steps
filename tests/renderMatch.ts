/** WebGL fixture for paletteWebGL.test.ts: the post pass's own `quantize`, cut out of its shader, set beside `matched`, its twin in code, colour by colour. */
import * as THREE from 'three';
import { LOOKS } from '../src/data/looks';
import { FX } from '../src/data/tuning';
import { ANOMALY_HUES, type Rgb } from '../src/render/palette';
import { paletteTexture } from '../src/render/postPass';
import { buildRealmPalette, matched, PALETTE_DEFINES } from '../src/render/realmPalette';
import { POST_FRAG } from '../src/render/shaders/post';

const SIZE = 64;

/** What the shader shows otherwise than the code says: the realm, the colour, and both answers; and how many colours were asked of them. */
export function renderMatch(realms: readonly (keyof typeof LOOKS)[]): { asked: number; wrong: string[] } {
  THREE.ColorManagement.enabled = false;
  const between = (from: string, to: string): string => POST_FRAG.slice(POST_FRAG.indexOf(from), POST_FRAG.indexOf(to));
  const colours = new Float32Array(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const at = (k: number): number => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1; // (the same colours every run)
    const bright = Math.abs(at(4)) ** 1.6;
    for (let k = 0; k < 3; k++) colours[i * 4 + k] = Math.abs(at(k)) * bright;
    colours[i * 4 + 3] = i % 3 ? 0 : 1; // (a third of them a flame's own)
  }
  const asked = new THREE.DataTexture(colours, SIZE, SIZE, THREE.RGBAFormat, THREE.FloatType);
  asked.needsUpdate = true;
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE);
  const wrong: string[] = [];
  for (const realm of realms) {
    const held = paletteTexture(buildRealmPalette(LOOKS[realm]));
    const bytes = held.image.data as unknown as Uint8Array;
    const palette = Array.from({ length: bytes.length / 4 }, (_, i) => [bytes[i * 4]! / 255, bytes[i * 4 + 1]! / 255, bytes[i * 4 + 2]! / 255] as Rgb); // (as the shader has it)
    const material = new THREE.ShaderMaterial({
      uniforms: { tAsked: { value: asked }, tPalette: { value: held }, uTones: { value: LOOKS[realm]!.tones.length }, uDither: { value: 0 }, uHueWidth: { value: FX.hueWidth }, uAnomalyHues: { value: new THREE.Vector3(...ANOMALY_HUES) } },
      defines: { PALETTE_SIZE: palette.length, ...PALETTE_DEFINES },
      vertexShader: 'void main() { gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tAsked; uniform sampler2D tPalette; uniform int uTones; uniform float uDither; uniform float uHueWidth; uniform vec3 uAnomalyHues;
${between('vec3 rgb2hsv(', '// The realm\'s grade')}
${between('float bayer4(', '// 3a.')}
void main() { vec4 c = texelFetch(tAsked, ivec2(gl_FragCoord.xy), 0); gl_FragColor = vec4(quantize(c.rgb, gl_FragCoord.xy, c.a > 0.5), 1.0); }`,
    });
    renderer.setRenderTarget(target);
    renderer.render(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material), new THREE.Camera());
    const shown = new Uint8Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, shown);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const c = [colours[i * 4], colours[i * 4 + 1], colours[i * 4 + 2]] as unknown as Rgb;
      const said = palette[matched(palette, c, colours[i * 4 + 3] > 0.5)];
      if (said.some((v, k) => Math.abs(v * 255 - shown[i * 4 + k]) > 1.01)) wrong.push(`${realm}: ${c.map((v) => v.toFixed(3))} is ${[...shown.slice(i * 4, i * 4 + 3)]}, said ${said.map((v) => Math.round(v * 255))}`);
    }
  }
  return { asked: SIZE * SIZE * realms.length, wrong };
}
