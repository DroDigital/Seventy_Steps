/**
 * The moon in the dust of a house's rooms (2026-12-31; docs/ATMOSPHERE.md "The moon as the one light"): at each window it comes in at (render/roomWindows.ts) its light
 * stands in the air between the glass and the floor. All of it goes one way, so its body is the window's own shape drawn out aslant, a leaning box
 * and not a cone; within it the glazing bars leave their thin sheets of dark, and whoever walks through is cut out of it, by the same shadow that lies behind
 * them on the floor (render/lampShadows.ts). Looked at against the window it is bright, and hardly seen from beside the glass. Drawn after the world with the
 * halos, over it, in the game's own picture alone, for the windows the frame lights (render/worldLights.ts `LIGHT_VIEW`). Render only.
 */

import * as THREE from 'three';
import { MOON_PANE } from '../data/moonlight';
import { softBatch } from './halos';
import { LAMP_SLOTS } from './shaders/common';
import { LAMP_FACE_GLSL } from './shaders/lampShadow';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { WINDOW_LIGHT_GLSL } from './shaders/windowLight';
import { SOFT_GLSL } from './softParticles';
import { LIGHT_VIEW } from './worldLights';
import { worldUniforms } from './worldMaterial';

const MOST = LAMP_SLOTS; // (it was six: the seventh window's beam was cut off at its whole strength)
/** Metres in from the wall at which even the light from the top of a tall window has come down to the floor. */
const FAR = 10;

const f = (n: number): string => n.toFixed(4);

const VERT = /* glsl */ `
attribute vec4 aAt; // the pane's middle, and the shadow map of its light (under 0: none)
attribute vec4 aInto; // the way it looks into the room (xz), and how far its light goes aside and down for each metre in
attribute vec4 aPane; // the pane (shaders/windowLight.ts paneShape: z and w), and one to spare
attribute vec3 aTone;
uniform float uSoft;
varying vec3 vWorld;
varying vec4 vAt;
varying vec4 vInto;
varying vec2 vPane;
varying vec3 vTone;
void main() {
  vec2 size = vec2(abs(aPane.x), -aPane.y - (aPane.y < -11.0 ? 12.0 : 2.0)) + 0.12;
  float in1 = mix(${f(-MOON_PANE.out)}, ${f(FAR)}, position.z);
  // (2026-12-31: right hand, up and in make a left-handed frame, which turned the box inside out: BackSide drew its near faces, and as the lens stepped into the
  // light there was none before it any more, and the whole beam went out between two pictures. So its breadth is laid the other way about: it is as broad to either side.)
  float across = -position.x * size.x + in1 * aInto.z;
  vec3 at = aAt.xyz + vec3(-aInto.y, 0.0, aInto.x) * across + vec3(aInto.x, 0.0, aInto.y) * in1 + vec3(0.0, position.y * size.y - in1 * aInto.w, 0.0);
  vWorld = at;
  vAt = aAt;
  vInto = aInto;
  vPane = aPane.xy;
  vTone = aTone;
  gl_Position = uSoft > 0.0 ? projectionMatrix * viewMatrix * vec4(at, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); // (no depth to end it by: not drawn)
}
`;

const FRAG = /* glsl */ `
#include <packing>
varying vec3 vWorld;
varying vec4 vAt;
varying vec4 vInto;
varying vec2 vPane;
varying vec3 vTone;
uniform float uTime;
uniform vec3 uAhead; // the way the lens looks
${SOFT_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${LAMP_FACE_GLSL}
${WINDOW_LIGHT_GLSL}
float dustAt(vec3 p) {
  vec3 i = floor(p);
  vec3 g = fract(p);
  g = g * g * (3.0 - 2.0 * g);
  vec4 h = i.x + i.y * 57.0 + i.z * 113.0 + vec4(0.0, 1.0, 57.0, 58.0);
  vec4 low = fract(sin(h) * 43758.5453);
  vec4 high = fract(sin(h + 113.0) * 43758.5453);
  vec4 z = mix(low, high, g.z);
  vec2 y = mix(z.xy, z.zw, g.y);
  return mix(y.x, y.y, g.x);
}
void main() {
  vec3 way = normalize(vWorld - cameraPosition);
  vec4 window = vec4(vInto.zw, vPane);
  vec3 o = paneSpace(cameraPosition - vAt.xyz, vInto.xy, vInto.zw);
  vec3 d = paneSpace(way, vInto.xy, vInto.zw);
  d = mix(d, vec3(1e-5), lessThan(abs(d), vec3(1e-5)));
  vec3 size = vec3(abs(vPane.x), -vPane.y - (vPane.y < -11.0 ? 12.0 : 2.0), 0.0) + vec3(0.12, 0.12, 0.0);
  vec3 a = (vec3(-size.xy, ${f(0.04 - MOON_PANE.out)}) - o) / d;
  vec3 b = (vec3(size.xy, ${f(FAR)}) - o) / d;
  vec3 near3 = min(a, b);
  vec3 far3 = max(a, b);
  float wall = sceneMetres() / max(dot(way, uAhead), 0.05);
  float t0 = max(max(near3.x, near3.y), max(near3.z, 0.0));
  float t1 = min(min(far3.x, far3.y), min(far3.z, wall));
  if (t1 <= t0) discard;
  const int LOOKS = ${MOON_PANE.shaft.looks};
  float step1 = (t1 - t0) / float(LOOKS);
  float begin = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  float between = step1 * length(d.xy) * 1.3; // (what lies between two looks, across the panes: boards nearer together than that are drawn as the mean of them, or they would come out as a comb)
  float lit = 0.0;
  for (int i = 0; i < LOOKS; i++) {
    float t = t0 + (float(i) + begin) * step1;
    vec3 q = o + d * t;
    float soft = ${f(MOON_PANE.soft[0])} + ${f(MOON_PANE.soft[1] * 1.4)} * q.z;
    float shape = paneShape(q.x, q.y, soft, soft + between, window);
    if (shape <= 0.004) continue;
    shape *= smoothstep(${f(MOON_PANE.shaft.near[0])}, ${f(MOON_PANE.shaft.near[1])}, t);
    vec3 p = cameraPosition + way * t;
    if (vAt.w > -0.5) shape *= lampReaches(int(vAt.w + 0.5), p);
    float dust = dustAt(p * 0.9 + vec3(uTime * 0.05, uTime * -0.03, uTime * 0.04)) * 0.65 + dustAt(p * 2.7 + vec3(uTime * -0.07, uTime * 0.05, uTime * 0.03)) * 0.35;
    lit += shape * (0.35 + 1.3 * dust * dust * 1.6) * mix(1.25, 0.7, min(q.z * 0.25, 1.0));
  }
  lit *= step1;
  // The light goes on the way it came: bright to one who looks up it at the window, faint to one who stands beside the glass.
  vec3 goes = normalize(vec3(vInto.x - vInto.y * vInto.z, -vInto.w, vInto.y + vInto.x * vInto.z));
  float toward = 0.5 - 0.5 * dot(goes, way);
  float seen = mix(${f(MOON_PANE.shaft.least)}, ${f(MOON_PANE.shaft.most)}, toward * toward);
  vec3 air = vTone * seen * (1.0 - exp(-lit * 0.55));
  gl_FragColor = vec4(keepWhole(vec3(0.0), air, scenePerson()), 1.0);
}
`;

export interface PaneShafts {
  readonly mesh: THREE.Mesh;
  /** Each frame, once its lights are chosen (worldLights.ts) and their shadows are known (lampShadows.ts). */
  update(time: number, camera: THREE.Camera): void;
}

export function createPaneShafts(): PaneShafts {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.BoxGeometry(2, 2, 1).translate(0, 0, 0.5) as unknown as THREE.InstancedBufferGeometry);
  const attribute = (n: number): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n);
  const [at, into, pane, tone] = [attribute(4), attribute(4), attribute(4), attribute(3)];
  geo.setAttribute('aAt', at);
  geo.setAttribute('aInto', into);
  geo.setAttribute('aPane', pane);
  geo.setAttribute('aTone', tone);
  geo.instanceCount = 0;
  const w = worldUniforms;
  const uniforms = {
    uSoftDepth: { value: null as THREE.Texture | null }, uSoft: { value: 0 }, uTime: { value: 0 }, uAhead: { value: new THREE.Vector3(0, 0, -1) },
    uLSAtlas: w.uLSAtlas, uLSAt: w.uLSAt, uLSInfo: w.uLSInfo, uLSBias: w.uLSBias,
    uSpriteTints: w.uSpriteTints, uGradeShare: w.uGradeShare,
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: VERT, fragmentShader: FRAG,
    side: THREE.BackSide, // (one may stand in it: its far faces are there wherever in it one stands)
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    transparent: true, depthWrite: false, depthTest: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3; // under the halos
  softBatch(mesh);
  return {
    mesh,
    update(time, camera) {
      const { uLamps, uLampColors, uLampPlane, uLampWindows, uLampSlot } = w;
      const last = uLamps.value.length - LIGHT_VIEW.flashes; // (the farthest slots are a flash's for its moment: flashLights.ts)
      let n = 0;
      for (let i = 0; i < last && n < MOST; i++) {
        const [l, c, p, o] = [uLamps.value[i]!, uLampColors.value[i]!, uLampPlane.value[i]!, uLampWindows.value[i]!];
        if (l.w <= 0 || o.w > -1.5 || c.x + c.y + c.z < 0.01) continue;
        at.setXYZW(n, l.x, l.y, l.z, uLampSlot.value[i]!);
        into.setXYZW(n, p.x, p.z, o.x, o.y);
        pane.setXYZW(n, o.z, o.w, 0, 0);
        tone.setXYZ(n, c.x * MOON_PANE.shaft.gain, c.y * MOON_PANE.shaft.gain, c.z * MOON_PANE.shaft.gain);
        n++;
      }
      geo.instanceCount = n;
      mesh.visible = n > 0;
      if (n) for (const a of [at, into, pane, tone]) a.needsUpdate = true;
      uniforms.uTime.value = time;
      camera.getWorldDirection(uniforms.uAhead.value);
    },
  };
}
