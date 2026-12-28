/**
 * WebGL fixture for spillWebGL.test.ts: the game's own pipeline (the scene's float target, the bloom gathered from it, the post pass), shown what a night on
 * snow is as the world shader draws it: pale ground in the moon, a lantern's pool on it, brighter than the bloom's threshold, and over it the dark with one lamp.
 */
import * as THREE from 'three';
import { createPipeline } from '../src/render/pipeline';
import { toneScale } from '../src/render/shaders/tone';

const MOON = [0.66, 0.7, 0.74], LAMP = [0.85, 0.7, 0.5], RIPPLE = 0.06; // (as read off the Mountains' snow: 0.74 in the moon, 1.5 at the lantern's foot; and how much its drifts vary)
const DARK = 0.02; // the night about the lamp
const STRIPE = 8; // pixels wide

export interface Spilled {
  heart: number[]; // the brightest channel along the pool's middle, pixel by pixel...
  toned: number[]; // ...and as the tone curve alone would have it
  moonlit: number; // the same, of the ground outside it
  glow: number[]; // the brightest channel over the dark, 4 and 8 pixels from the lamp...
  dark: number; // ...and as the dark is drawn
}

export function renderSpill(): Spilled {
  const pipe = createPipeline(document.body);
  const { width: w, height: h } = pipe.shot();
  const u = pipe.post.uniforms;
  u.uVig.value = 0; // (the light alone: no dark corners, and the ground is flat, so the grounding leaves it as it is: groundedWebGL.test.ts)
  u.uGamma.value = 1;
  u.uRes.value.set(w, h);
  const n = (v: readonly number[]): string => `vec3(${v.map((x) => x.toFixed(4)).join(', ')})`;
  const ground = new THREE.ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4(position.xy * 2.0, 0.5, 1.0); }',
    fragmentShader: `void main() {
      vec2 p = gl_FragCoord.xy, at = p / vec2(${w.toFixed(1)}, ${h.toFixed(1)});
      float pool = 1.0 - smoothstep(0.0, 1.0, length((at - vec2(0.5, 0.35)) / vec2(0.36, 0.3)));
      vec3 c = (${n(MOON)} + ${n(LAMP)} * pool) * (1.0 + ${RIPPLE.toFixed(3)} * (mod(floor(p.x / ${STRIPE.toFixed(1)}), 2.0) * 2.0 - 1.0));
      if (at.y > 0.75) c = distance(p, vec2(${(w / 2).toFixed(1)}, ${Math.round(h * 0.9).toFixed(1)})) < 2.5 ? vec3(3.0, 2.1, 1.0) : vec3(${DARK.toFixed(3)});
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
  const scene = new THREE.Scene();
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ground);
  plane.frustumCulled = false;
  scene.add(plane);
  pipe.render(scene, new THREE.PerspectiveCamera(60, w / h, 0.1, 100));
  const shown = pipe.shot().getContext('2d')!.getImageData(0, 0, w, h).data; // (its rows from the top)
  const at = (x: number, y: number): number => { const i = ((h - 1 - y) * w + x) * 4; return Math.max(shown[i]!, shown[i + 1]!, shown[i + 2]!) / 255; };
  const xs = Array.from({ length: Math.round(w * 0.12) }, (_, i) => Math.round(w * 0.44) + i), y = Math.round(h * 0.35);
  const toned = xs.map((x) => { const p = (MOON[0]! + LAMP[0]!) * (1 + RIPPLE * ((Math.floor(x / STRIPE) % 2) * 2 - 1)); return p * toneScale(p); });
  const lamp = [Math.round(w / 2), Math.round(h * 0.9)] as const;
  return { heart: xs.map((x) => at(x, y)), toned, moonlit: at(Math.round(w * 0.03), Math.round(h * 0.6)), glow: [4, 8].map((d) => at(lamp[0] + d, lamp[1])), dark: DARK };
}
