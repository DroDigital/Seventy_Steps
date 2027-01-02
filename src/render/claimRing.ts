/**
 * The ring that is left where the investigator stood under the thing in the night sky (docs/OUTSIDENESS.md 4.3): the one proof of it, there for the whole journey. All that grows lies straight
 * outward from where his feet were (shaders/world.ts, the SWAY block: every stem knows for itself, so it is there from any distance and never rises); and where nothing grows, on a street,
 * on sand or snow, whatever lay loose lies in fine lines outward, as filings lie about a magnet. It comes with the one breath in the dark, or behind the back of whoever looked away, and is
 * never seen to come. Render only: the rules keep where it is (systems/claim.ts, `ringKey`).
 */

import * as THREE from 'three';
import { RING_KEY } from '../data/outsideKeys';
import type { Game } from '../systems/components';
import { groundAt, type GroundKind } from '../world/groundKind';
import { LAYERS } from './groundLayers';
import { worldUniforms } from './worldMaterial';

export const CLAIM_RING = {
  reach: 2.45, // metres: how far about him it lies
  sight: 70, // ...and from how far off it is seen
  lift: 0.03, // what is drawn of it on bare ground, over that
  // how plainly the lines stand out of each ground (a light one keeps a shallow mark as well as a dark one a deep)
  on: { grass: 0.34, leaves: 0.5, road: 0.62, cobble: 0.66, slab: 0.62, stone: 0.62, boards: 0.6, dirt: 0.66, mud: 0.6, gravel: 0.66, sand: 0.5, snow: 0.4 } as Partial<Record<GroundKind, number>>,
} as const;

const [RINGS, SIDES] = [10, 40];
const SPREAD = 1.16; // the lines' ends reach a little past the edge of it
const STEP = 0.5; // metres: how far above or below the middle the ground is followed

const VERT = /* glsl */ `
attribute vec2 aAt; // metres from the middle
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vAt;
varying float vFog;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  vAt = aAt;
  vFog = clamp((length(mv.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform vec4 uLines; // how far they have run out (metres), how plain they are, their seed, how far they go
varying vec2 vAt;
varying float vFog;
float own(float n) { return fract(sin(n * 12.9898 + uLines.z * 78.233) * 43758.5453); }
// One growth of lines, n of them about the middle: each begins and ends where it likes between the two (shares of the way out), leans a little, and thins toward both ends.
float lines(float turn, float r, float n, vec2 begins, vec2 ends, float wide, float pixel) {
  float s = turn * n, id = mod(floor(s), n) + n * 3.0;
  vec3 h = vec3(own(id), own(id + 0.37), own(id + 0.71));
  float from = mix(begins.x, begins.y, h.x) * uLines.w, to = min(mix(ends.x, ends.y, h.y * h.y) * uLines.w, uLines.x);
  float along = clamp((r - from) / max(to - from, 0.01), 0.0, 1.0);
  float share = n / max(6.2832 * r, 0.05); // of a line's own sector, to a metre
  float beside = abs(fract(s) - 0.5 - (h.z - 0.5) * 0.5 - (along - 0.5) * (h.x - 0.5) * 0.3);
  float half_ = wide * (0.5 + 0.5 * h.y) * smoothstep(0.0, 0.16, along) * (1.0 - smoothstep(0.55, 1.0, along)) * share;
  float soft = max(pixel * share, 0.001);
  float line = mix(clamp((half_ - beside) / soft + 0.5, 0.0, 1.0), min(half_ * 2.0, 1.0), smoothstep(0.45, 1.2, soft)); // (too fine for the picture's points: as dark as they are together)
  return line * step(from, r) * step(r, to);
}
void main() {
  float r = length(vAt), turn = atan(vAt.x, vAt.y) / 6.2832 + 0.5;
  float pixel = length(vec2(length(dFdx(vAt)), length(dFdy(vAt)))) * 0.7;
  float dark = lines(turn, r, 37.0, vec2(0.16, 0.34), vec2(0.72, 1.08), 0.021, pixel);
  dark = max(dark, 0.9 * lines(turn + 0.013, r, 83.0, vec2(0.3, 0.58), vec2(0.84, 1.02), 0.017, pixel));
  dark = max(dark, 0.8 * lines(turn + 0.031, r, 171.0, vec2(0.56, 0.8), vec2(0.9, 1.0), 0.013, pixel));
  float a = dark * uLines.y * (1.0 - vFog);
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}
`;

export interface ClaimRing {
  /** Each drawn frame. `comes`: where it lies already though the rules have not kept it yet, and how much of it (0 to 1: it runs outward from his feet); null: only what they have kept. */
  update(eye: { x: number; z: number }, comes: { x: number; z: number; share: number } | null): void;
}

/** Where the ring of this journey is, as the rules keep it. */
export function ringOf(told: ReadonlySet<string>): { x: number; z: number } | null {
  for (const k of told) {
    if (!k.startsWith(RING_KEY)) continue;
    const [x, z] = k.slice(RING_KEY.length).split(',').map(Number);
    if (Number.isFinite(x) && Number.isFinite(z)) return { x: x!, z: z! };
  }
  return null;
}

function net(): { at: Float32Array; index: number[] } {
  const at: number[] = [0, 0];
  const index: number[] = [];
  for (let r = 1; r <= RINGS; r++) for (let k = 0; k < SIDES; k++) at.push(Math.sin((k / SIDES) * Math.PI * 2) * (r / RINGS), Math.cos((k / SIDES) * Math.PI * 2) * (r / RINGS));
  const of = (r: number, k: number): number => (r === 0 ? 0 : 1 + (r - 1) * SIDES + (k % SIDES));
  for (let r = 0; r < RINGS; r++) {
    for (let k = 0; k < SIDES; k++) {
      if (r > 0) index.push(of(r, k), of(r + 1, k), of(r, k + 1));
      index.push(of(r, k + 1), of(r + 1, k), of(r + 1, k + 1));
    }
  }
  return { at: new Float32Array(at.map((v) => v * CLAIM_RING.reach * SPREAD)), index };
}

export function createClaimRing(scene: THREE.Scene, g: Game): ClaimRing {
  const w = worldUniforms;
  let mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  let lies: { x: number; y: number; z: number; plain: number } | null = null;
  let told = -1; // how much had been told when it was last looked for
  let kept: { x: number; z: number } | null = null;

  const make = (): NonNullable<typeof mesh> => {
    const { at, index } = net();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((at.length / 2) * 3), 3));
    geo.setAttribute('aAt', new THREE.BufferAttribute(at, 2));
    geo.setIndex(index);
    const material = new THREE.ShaderMaterial({
      uniforms: { uFogNear: w.uFogNear, uFogFar: w.uFogFar, uLines: { value: new THREE.Vector4(0, 0, 0, CLAIM_RING.reach) } },
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, // (it takes from what is under it, and the ground keeps its own tag)
      blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    const made = new THREE.Mesh(geo, material);
    made.name = 'claim ring';
    made.frustumCulled = false;
    made.renderOrder = LAYERS.ring;
    scene.add(made);
    return made;
  };
  /** Lays it over the ground about (x, z), as that lies. */
  const lay = (x: number, z: number): void => {
    const y = g.world.ground(x, z);
    lies = { x, y, z, plain: CLAIM_RING.on[groundAt(g, x, y, z)] ?? 0 };
    mesh ??= make();
    const [p, at] = [mesh.geometry.getAttribute('position') as THREE.BufferAttribute, mesh.geometry.getAttribute('aAt')];
    for (let i = 0; i < p.count; i++) {
      const [px, pz] = [x + at.getX(i), z + at.getY(i)];
      const h = g.world.ground(px, pz);
      p.setXYZ(i, px, (Math.abs(h - y) > STEP ? y : h) + CLAIM_RING.lift, pz);
    }
    p.needsUpdate = true;
    mesh.material.uniforms.uLines!.value.z = Math.abs(Math.sin(x * 12.9898 + z * 78.233)) % 1;
  };
  const away = (): void => {
    w.uRingLaid.value.w = 0;
    if (mesh) mesh.visible = false;
  };

  return {
    update(eye, comes) {
      const known = g.overworld?.told;
      if (!known) return away();
      if (known.size !== told) [told, kept] = [known.size, ringOf(known)]; // (nothing that has been told is taken back but by another journey)
      const at = comes ?? kept;
      if (!at || Math.hypot(at.x - eye.x, at.z - eye.z) > CLAIM_RING.sight) return away();
      if (!lies || Math.hypot(lies.x - at.x, lies.z - at.z) > 0.2) lay(at.x, at.z); // (kept to the tenth of a metre)
      const out = (comes?.share ?? 1) * CLAIM_RING.reach;
      w.uRingLaid.value.set(lies!.x, lies!.y, lies!.z, out);
      mesh!.visible = out > 0.05 && lies!.plain > 0;
      mesh!.material.uniforms.uLines!.value.x = out * 1.1;
      mesh!.material.uniforms.uLines!.value.y = lies!.plain;
    },
  };
}
