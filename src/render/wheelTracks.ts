/**
 * The tracks a mount leaves (docs/MOUNTS.md; data/trackTuning.ts): a ribbon behind each wheel, laid piece by piece on the ground that keeps one,
 * and a shoe's print under each hoof. Snow is pressed dark between pale banks, mud cut near black with a gleam on it, sand furrowed, grass
 * laid over; rubber leaves its pattern, an iron tyre a narrow plain cut. Like the footprints (footprints.ts) they are a film over the ground,
 * lit as it is, dithered out: in their own time, or as the mount goes on ahead of them, whichever is sooner. One draw. Render only.
 */
import * as THREE from 'three';
import { TRACK_LOOKS, TRACKS, type TrackGround } from '../data/trackTuning';
import type { GroundKind } from '../world/groundKind';
import type { Contact } from './rolling';
import { LANTERN_GLSL } from './shaders/common';
import { FILM_LIGHT_GLSL } from './shaders/shadow';
import { worldUniforms } from './worldMaterial';

const VERT = /* glsl */ `
uniform vec2 uRes;
uniform float uSnap;
uniform float uFogNear;
uniform float uFogFar;
uniform vec4 uNow; // seconds, metres rolled, the metres a track is seen for and those it goes over
attribute vec4 aTrack; // across (-1..1), metres along it, look, pattern (0 iron, 1 rubber, 2 a shoe)
attribute vec4 aLaid; // when, how far on, how long it keeps, how plainly
varying vec2 vP;
varying float vLook;
varying float vKind;
varying float vShown;
varying vec3 vLight;
varying float vFog;
${LANTERN_GLSL}
${FILM_LIGHT_GLSL}
void main() {
  vP = aTrack.xy;
  vLook = aTrack.z;
  vKind = aTrack.w;
  float age = uNow.x - aLaid.x;
  float life = max(aLaid.z, 0.001);
  float byTime = clamp((life - age) / (life * ${TRACKS.fadeOut.toFixed(2)}), 0.0, 1.0);
  float byRoad = clamp((uNow.z - (uNow.y - aLaid.y)) / uNow.w, 0.0, 1.0);
  vShown = aLaid.w * byTime * byRoad * step(0.0, age);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec4 vp = viewMatrix * wp;
  vLight = filmLight(wp.xyz, vec3(0.0, 1.0, 0.0), 0.8);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  vec4 clip = projectionMatrix * vp;
  if (uSnap > 0.0 && clip.w > 0.0) {
    vec2 grid = uRes * 0.5 / uSnap;
    clip.xy = floor(clip.xy / clip.w * grid + 0.5) / grid * clip.w;
  }
  gl_Position = vShown > 0.0 ? clip : vec4(2.0, 2.0, 2.0, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform float uFogAmount;
varying vec2 vP;
varying float vLook;
varying float vKind;
varying float vShown;
varying vec3 vLight;
varying float vFog;
float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}
float rough(float v) { return fract(sin(floor(v) * 91.7) * 4375.5); }
// Each look: the pressed ground's film and how much of it, the bank pushed up beside it, and the wet's gleam.
void lookOf(int l, out vec4 core, out vec4 bank, out float gleam) {
  gleam = 0.0;
  if (l == 0) { core = vec4(0.19, 0.22, 0.30, 0.66); bank = vec4(1.2, 1.22, 1.3, 0.55); return; } // snow
  if (l == 1) { core = vec4(0.055, 0.045, 0.035, 0.88); bank = vec4(0.17, 0.135, 0.105, 0.7); gleam = 0.45; return; } // mud
  if (l == 2) { core = vec4(0.25, 0.20, 0.14, 0.55); bank = vec4(1.08, 0.98, 0.8, 0.42); return; } // sand
  if (l == 3) { core = vec4(0.085, 0.09, 0.05, 0.6); bank = vec4(0.40, 0.44, 0.27, 0.3); return; } // grass, laid over
  if (l == 4) { core = vec4(0.10, 0.08, 0.06, 0.55); bank = vec4(0.52, 0.45, 0.37, 0.34); return; } // earth
  if (l == 5) { core = vec4(0.12, 0.05, 0.06, 0.72); bank = vec4(0.2, 0.1, 0.11, 0.5); gleam = 0.4; return; } // ooze
  core = vec4(0.08, 0.09, 0.12, 0.55); bank = vec4(0.1, 0.11, 0.14, 0.25); gleam = 0.3; // wet
}
void main() {
  vec4 core; vec4 bank; float gleam;
  lookOf(int(vLook + 0.5), core, bank, gleam);
  float x = abs(vP.x);
  float inside, lip;
  if (vKind > 1.5) { // a shoe: a horned ring, open at the heel (-y)
    float r = length(vP * vec2(1.0, 0.92));
    float ring = 1.0 - smoothstep(0.10, 0.20, abs(r - 0.62));
    float heel = smoothstep(-0.75, -0.45, vP.y) + step(0.3, x);
    inside = max(ring * min(1.0, heel), 0.42 * (1.0 - smoothstep(0.45, 0.62, r)));
    lip = smoothstep(0.72, 0.82, r) * (1.0 - smoothstep(0.88, 1.0, r));
  } else {
    float edge = 0.60 + 0.07 * (rough(vP.y * 9.0 + sign(vP.x) * 40.0) - 0.5);
    inside = 1.0 - smoothstep(edge - 0.08, edge, x);
    lip = smoothstep(edge - 0.02, edge + 0.1, x) * (1.0 - smoothstep(0.84, 1.0, x)) * (0.65 + 0.35 * rough(vP.y * 5.0 + sign(vP.x) * 17.0));
    if (vKind > 0.5) { // rubber: bars slanting to a rib between
      float bars = step(0.42, fract(vP.y * 9.0 + x * 0.9));
      float rib = 1.0 - smoothstep(0.08, 0.13, x);
      inside *= mix(1.0, 0.55, max(bars * step(0.13, x), rib * 0.6));
    }
  }
  float a2 = core.a * inside, a1 = bank.a * lip;
  float g = gleam * inside * smoothstep(0.25, 0.55, x) * step(0.0, vP.x);
  float a = a2 + a1 * (1.0 - a2);
  if (a < 0.03) discard;
  if (vShown * (1.0 - vFog * uFogAmount) < bayer4(gl_FragCoord.xy)) discard;
  vec3 rgb = (mix(core.rgb, vec3(0.8, 0.84, 0.9), g * 0.4) * a2 + bank.rgb * a1 * (1.0 - a2)) / a;
  gl_FragColor = vec4(min(rgb * vLight, vec3(1.0)), a);
}
`;

/** What the ground keeps of a wheel: `soaked`, how wet the rain has left it; `dripping`, how much is left of the time since the shallows. */
export function trackOn(ground: GroundKind, soaked: number, dripping: number): TrackGround | null {
  if (ground === 'water') return null;
  const own = TRACKS.on[ground];
  if (own) return own.look === 'earth' && soaked > TRACKS.soaked ? { look: 'mud', life: own.life, alpha: Math.min(1, own.alpha + 0.25) } : own;
  if (dripping > 0.02) return { look: 'wet', life: 8, alpha: TRACKS.dripping.alpha * Math.min(1, dripping * 1.6) };
  return soaked > TRACKS.soaked ? { look: 'wet', life: 4, alpha: 0.4 * soaked } : null;
}

interface Line { x: number; z: number; yaw: number; along: number; left: THREE.Vector3; right: THREE.Vector3; look: number; alpha: number; life: number; when: number; far: number }
export interface WheelTracks {
  /** Carries each wheel's ribbon on to where it stands. `metres`: rolled in all; `time`: render seconds. A wheel that leaps begins anew. */
  roll(wheels: readonly Contact[], time: number, metres: number): void;
  /** A shoe's print. */
  stamp(x: number, z: number, yaw: number, time: number, metres: number): void;
  update(time: number, metres: number): void;
  /** Pieces laid and not yet given over. */
  readonly laid: number;
}

export function createWheelTracks(scene: THREE.Scene, ground: (x: number, z: number, y?: number) => number, kind: (x: number, z: number) => TrackGround | null): WheelTracks {
  const cap = TRACKS.lengths;
  const make = (size: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(cap * 4 * size), size).setUsage(THREE.DynamicDrawUsage);
  const [position, track, laidAt] = [make(3), make(4), make(4)];
  const index = new Uint16Array(cap * 6);
  for (let i = 0; i < cap; i++) index.set([0, 1, 2, 1, 3, 2].map((k) => i * 4 + k), i * 6);
  const geo = new THREE.BufferGeometry().setAttribute('position', position).setAttribute('aTrack', track).setAttribute('aLaid', laidAt).setIndex(new THREE.BufferAttribute(index, 1));
  const now = { value: new THREE.Vector4(0, 0, TRACKS.reach, TRACKS.fadeOver) };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uNow: now }, vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  mesh.name = 'mount-tracks';
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.visible = false;
  scene.add(mesh);
  let [next, filled, until] = [0, 0, -1];
  const lines: (Line | null)[] = [];

  const point = (x: number, y: number | undefined, z: number): THREE.Vector3 => new THREE.Vector3(x, ground(x, z, y) + TRACKS.lift, z);
  const put = (corners: readonly THREE.Vector3[], across: readonly number[], along: readonly number[], look: number, pattern: number, alphas: readonly [number, number], whens: readonly [number, number], fars: readonly [number, number], life: number): void => {
    const i = next;
    next = (next + 1) % cap;
    filled = Math.min(cap, filled + 1);
    for (let k = 0; k < 4; k++) {
      const v = i * 4 + k, end = k < 2 ? 0 : 1;
      position.setXYZ(v, corners[k].x, corners[k].y, corners[k].z);
      track.setXYZW(v, across[k], along[k], look, pattern);
      laidAt.setXYZW(v, whens[end], fars[end], life, alphas[end]);
    }
    for (const a of [position, track, laidAt]) {
      a.addUpdateRange(i * 4 * a.itemSize, 4 * a.itemSize);
      a.needsUpdate = true;
    }
    until = Math.max(until, whens[1] + life);
    geo.setDrawRange(0, filled * 6);
  };
  geo.setDrawRange(0, 0);

  return {
    get laid() { return filled; },
    roll(wheels, time, metres) {
      lines.length = wheels.length;
      wheels.forEach((w, n) => {
        const last = lines[n];
        const gone = last ? Math.hypot(w.x - last.x, w.z - last.z) : 0;
        const fresh = !last || gone > 3; // begun, or set down somewhere else
        const yaw = fresh || gone < 1e-4 ? last?.yaw ?? 0 : Math.atan2(w.x - last.x, w.z - last.z);
        if (!fresh && gone < TRACKS.least) return;
        if (!fresh && gone < TRACKS.piece && Math.abs(Math.atan2(Math.sin(yaw - last.yaw), Math.cos(yaw - last.yaw))) < TRACKS.bend) return;
        const at = w.y - ground(w.x, w.z, w.y) > 0.25 ? null : kind(w.x, w.z); // (in the air: none)
        const out = w.half * 1.65; // the banks beside it
        const [sx, sz] = [Math.cos(yaw) * out, -Math.sin(yaw) * out]; // to the left
        const line: Line = {
          x: w.x, z: w.z, yaw, along: (last && !fresh ? last.along : 0) + gone, left: point(w.x + sx, w.y, w.z + sz), right: point(w.x - sx, w.y, w.z - sz),
          look: at ? TRACK_LOOKS.indexOf(at.look) : last?.look ?? 0, alpha: at?.alpha ?? 0, life: at?.life ?? last?.life ?? 1, when: time, far: metres,
        };
        lines[n] = line;
        if (fresh || (last.alpha <= 0 && line.alpha <= 0)) return;
        // from one ground to another it runs out in the one and begins in the other
        const from = last.look === line.look ? last.alpha : 0;
        put([last.left, last.right, line.left, line.right], [1, -1, 1, -1], [last.along, last.along, line.along, line.along], line.look, w.rubber ? 1 : 0, [from, line.alpha], [last.when, time], [last.far, metres], Math.max(last.life, line.life));
      });
    },
    stamp(x, z, yaw, time, metres) {
      const at = kind(x, z);
      if (!at) return;
      const [s, c, w, l] = [Math.sin(yaw), Math.cos(yaw), 0.115, 0.13];
      const corner = (a: number, b: number): THREE.Vector3 => point(x + c * a * w + s * b * l, undefined, z - s * a * w + c * b * l);
      put([corner(1, -1), corner(-1, -1), corner(1, 1), corner(-1, 1)], [1, -1, 1, -1], [-1, -1, 1, 1], TRACK_LOOKS.indexOf(at.look), 2, [at.alpha, at.alpha], [time, time], [metres, metres], at.life);
    },
    update(time, metres) {
      now.value.x = time;
      now.value.y = metres;
      mesh.visible = filled > 0 && time < until;
    },
  };
}
