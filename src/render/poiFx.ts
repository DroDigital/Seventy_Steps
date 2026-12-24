/**
 * The phenomena of the points of interest (round 61; data/pois.ts `fx`): what is wrong about a place, drawn where it stands in one of
 * the anomaly hues (nothing else is saturated; bone is the one pale form) and seen from POI.see metres, fading as it is left. A column
 * is a shimmering rod of light; a ring a wheel of dashes and thin rays turning on the ground; motes a drift of sparks rising and falling
 * about it; a sheet a curtain of streaks hung round it like an aurora: each follows the rise and fall of the land it is on. They sit over
 * the ground and the mist, as the beacons do. Render only.
 */

import * as THREE from 'three';
import { POI } from '../data/tuning';
import type { PoiFx as Fx } from '../data/pois';
import type { Game } from '../systems/components';
import { poiSitesOf, type PoiSite } from '../world/poiSites';
import { ground } from '../world/terrain';
import { ADDED } from './blend';
import { ANOMALY, BASE, type Rgb } from './palette';

const HUES: Record<Fx['hue'], Rgb> = { magenta: ANOMALY.magenta, purple: ANOMALY.purple, green: ANOMALY.green, bone: BASE.bone };
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const HEAD = 'uniform vec3 uColor; uniform float uAlpha; uniform float uTime; varying vec2 vUv;\n';
const FRAG: Record<'column' | 'ring' | 'sheet', string> = {
  column: HEAD + `void main() {
  float side = smoothstep(0.5, 0.08, abs(vUv.x - 0.5));
  float rise = pow(1.0 - vUv.y, 0.7) * smoothstep(0.0, 0.03, vUv.y);
  float bands = 0.65 + 0.35 * sin(vUv.y * 48.0 - uTime * 3.2);
  gl_FragColor = vec4(uColor, uAlpha * 0.7 * side * rise * bands);
}`,
  ring: HEAD + `float line(float off, float wide) { return 1.0 - smoothstep(0.0, wide, abs(off)); }
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float turn = atan(p.y, p.x) / 6.283185; // (a whole number of dashes and rays to the turn, so none is cut at its seam)
  float outer = line(r - 0.9, 0.035) * step(0.45, fract(turn * 15.0 + uTime * 0.22));
  float inner = line(r - 0.62, 0.03) * step(0.5, fract(turn * 23.0 - uTime * 0.3));
  float spokes = line(0.5 - abs(fract(turn * 6.0 + uTime * 0.05) - 0.5), 0.02) * step(0.62, r) * step(r, 0.9);
  float pulse = 0.7 + 0.3 * sin(uTime * 1.6);
  gl_FragColor = vec4(uColor, uAlpha * 0.85 * pulse * clamp(outer + inner + spokes * 0.6, 0.0, 1.0));
}`,
  sheet: HEAD + `void main() {
  float x = vUv.x * 64.0;
  float streak = 0.5 + 0.5 * sin(x + sin(uTime * 0.6 + vUv.y * 5.0 + x * 0.21) * 2.0);
  float fine = 0.5 + 0.5 * sin(x * 2.7 - uTime * 1.1);
  float hem = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
  gl_FragColor = vec4(uColor, uAlpha * 0.6 * hem * pow(streak, 2.0) * (0.55 + 0.45 * fine));
}`,
};
const MOTE_VERT = `attribute float aSeed; uniform float uTime; uniform float uHeight; uniform float uSize; varying float vTw;
void main() {
  vec3 p = position;
  float t = fract(aSeed + uTime * (0.025 + 0.03 * fract(aSeed * 7.0)));
  p.y += t * uHeight;
  p.x += sin(uTime * 0.5 + aSeed * 40.0) * 0.8;
  p.z += cos(uTime * 0.43 + aSeed * 31.0) * 0.8;
  vTw = sin(t * 3.14159) * (0.6 + 0.4 * sin(uTime * 3.0 + aSeed * 90.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = clamp(uSize * 260.0 / max(1.0, -mv.z), 1.5, 9.0);
  gl_Position = projectionMatrix * mv;
}`;
const MOTE_FRAG = 'uniform vec3 uColor; uniform float uAlpha; varying float vTw;\nvoid main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uColor, uAlpha * vTw * smoothstep(1.0, 0.2, d)); }';

/** How much of a phenomenon shows at `distance` metres: full within a third of POI.see, none beyond it. */
export const poiFxAlpha = (distance: number): number => Math.min(1, Math.max(0, (POI.see - distance) / (POI.see * 0.65)));

interface Shown {
  group: THREE.Group;
  alpha: { value: number };
  site: PoiSite;
  billboard: boolean;
}

export interface PoiFx {
  update(camera: THREE.Camera, time: number, hidden: boolean): void;
}

/**
 * A ring of radius `R` laid on the ground, `over(x, z)` the ground's height about its middle (2026-12-23: it was a level sheet, half of it in the hillside and half hung over
 * the slope): the band its lines and rays are in, in steps of a metre or less, `RING_LIFT` over the land.
 */
const RING_LIFT = 0.15;
function ringOn(R: number, over: (x: number, z: number) => number): THREE.BufferGeometry {
  const geo = new THREE.RingGeometry(R * 0.58, R * 0.94, Math.ceil(R * 6.3), Math.ceil(R * 0.4)).rotateX(-Math.PI / 2);
  const [at, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
  for (let i = 0; i < at.count; i++) {
    const [x, z] = [at.getX(i), at.getZ(i)];
    at.setY(i, over(x, z) + RING_LIFT);
    uv.setXY(i, (x / R + 1) / 2, (1 - z / R) / 2);
  }
  return geo;
}

/** A phenomenon about the origin, `R` its reach, `over(x, z)` the height of the ground about it; `billboard`: it is to be kept turned to the eye. */
export function phenomenon(fx: Fx, R: number, alpha: { value: number }, uTime: { value: number }, over: (x: number, z: number) => number): { group: THREE.Group; billboard: boolean } {
  const group = new THREE.Group();
  const uColor = { value: new THREE.Vector3(...HUES[fx.hue]) };
  const uniforms = { uColor, uAlpha: alpha, uTime };
  const sheet = (geo: THREE.BufferGeometry, form: 'column' | 'ring' | 'sheet'): THREE.Mesh =>
    new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG[form], transparent: true, depthWrite: false, ...ADDED, side: THREE.DoubleSide }));
  let billboard = false;
  if (fx.form === 'column') {
    group.add(sheet(new THREE.PlaneGeometry(3.2, 52).translate(0, 26, 0), 'column'));
    billboard = true;
  } else if (fx.form === 'ring') {
    group.add(sheet(ringOn(R, over), 'ring'));
  } else if (fx.form === 'sheet') {
    const hung = new THREE.CylinderGeometry(R, R, 24, 40, 1, true).translate(0, 12, 0);
    const at = hung.getAttribute('position');
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + over(at.getX(i), at.getZ(i)));
    group.add(sheet(hung, 'sheet'));
  } else {
    const n = 90;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const [a, d] = [(k * 2.399963) % 6.2832, Math.sqrt((k + 0.5) / n) * R];
      const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
      [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], seed[k]] = [x, over(x, z), z, ((k * 0.618034) % 1)];
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: { ...uniforms, uHeight: { value: 14 }, uSize: { value: 3.4 } }, vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, transparent: true, depthWrite: false, ...ADDED }));
    m.frustumCulled = false;
    group.add(m);
  }
  for (const c of group.children) c.frustumCulled = false;
  return { group, billboard };
}

function build(site: PoiSite, fx: Fx, uTime: { value: number }): Shown {
  const alpha = { value: 0 };
  const y = ground(site.x, site.z);
  const { group, billboard } = phenomenon(fx, Math.max(5, Math.min(site.r * 0.7, 16)), alpha, uTime, (x, z) => ground(site.x + x, site.z + z) - y);
  group.position.set(site.x, y, site.z);
  group.visible = false;
  return { group, alpha, site, billboard };
}

export function createPoiFx(scene: THREE.Scene, g: Game): PoiFx {
  const uTime = { value: 0 };
  const made = new Map<string, Shown>(); // by place, made the first time its region is stood in
  const seen = new Set<string>();
  let last = -1;
  return {
    update(camera, time, hidden) {
      const dt = last < 0 ? 1 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      uTime.value = time;
      const region = g.overworld?.region;
      if (region && !seen.has(region)) {
        seen.add(region);
        for (const s of poiSitesOf(region)) {
          if (!s.def.fx) continue;
          const shown = build(s, s.def.fx, uTime);
          scene.add(shown.group);
          made.set(s.def.id, shown);
        }
      }
      for (const m of made.values()) {
        const d = Math.hypot(m.site.x - camera.position.x, m.site.z - camera.position.z);
        const want = hidden || !g.overworld || g.overworld.region !== m.site.def.region ? 0 : poiFxAlpha(d);
        m.alpha.value += (want - m.alpha.value) * Math.min(1, dt / 1.5);
        m.group.visible = m.alpha.value > 0.01;
        if (m.group.visible && m.billboard) m.group.rotation.y = Math.atan2(camera.position.x - m.site.x, camera.position.z - m.site.z);
      }
    },
  };
}
