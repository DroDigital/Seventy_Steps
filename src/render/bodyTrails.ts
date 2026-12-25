/**
 * The sheet a striking limb draws through the air behind it (docs/FX_FIDELITY.md; render only): the investigator's own blade leaves a
 * ribbon (render/swingTrails.ts), and the greatest hands in the game left nothing. What is laid here is matter, not a line of light: each
 * row of it starts on the limb's edge, goes on the way the limb threw it, falls, and tears into strands as it thins, white where it tears.
 * The curtain a hand lifts off the water and the bow wave of a body that drives through it are the same sheet with another start (`lay`'s
 * speeds: render/bodyFx.ts). An ordinary creature's claw, blade, tail or tooth draws the same strip in a grain of its own (`TrailGrain`:
 * render/foeBody.ts): lines, a stitched thread, a clean edge or torn matter. Every track is a strip of one mesh, dithered, its turns
 * rounded between two pictures.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { FX_WATER } from '../data/fxMatter';
import type { Rgb } from './palette';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './shaders/fxMatter';
import { worldUniforms } from './worldMaterial';

const ROWS = 1200; // the most rows of every track together: past them the oldest go
const ACROSS = 4; // vertices across a row
const STILL = 1 / 40; // seconds after which a limb that hardly moves still lays a row: what runs off it falls as a curtain
const SHED = 2.5; // m/s that its strands are drawn out by, at the least

const VERT = /* glsl */ `
${MATTER_VERT_GLSL}
attribute vec4 aMat; // its age (0..1), how far across it (0 the root, 1 the edge), metres along it, how whole it was laid
attribute vec4 aGrain; // the lines it is drawn in (0: a sheet; less than 0: stitched), how clean its edge is (0: torn matter), the light it gives of itself, 1 for a small creature's
attribute vec3 aBody;
attribute vec3 aFoam;
varying vec4 vMat;
varying vec4 vGrain;
varying vec3 vBody;
varying vec3 vFoam;
varying vec3 vLight;
varying vec3 vWorld;
varying float vFog;
varying float vNear;
void main() {
  vec3 wp = displace(position);
  vWorld = position;
  vMat = aMat;
  vGrain = aGrain;
  vBody = aBody;
  vFoam = aFoam;
  vLight = matterLight(position);
  vec4 vp = viewMatrix * vec4(wp, 1.0);
  vFog = matterFog(vp);
  vNear = mix(matterNear(vp), smoothstep(0.8, 2.4, -vp.z), aGrain.w); // (a creature no greater than a man is fought closer to the lens)
  gl_Position = snap(projectionMatrix * vp);
}
`;

const FRAG = /* glsl */ `
${MATTER_FRAG_GLSL}
varying vec4 vMat;
varying vec4 vGrain;
varying vec3 vBody;
varying vec3 vFoam;
varying vec3 vLight;
varying vec3 vWorld;
varying float vFog;
varying float vNear;
void main() {
  float age = clamp(vMat.x, 0.0, 1.0);
  float u = vMat.y;
  // strands, drawn out along the way it was thrown
  float n = 0.55 * vnoise(vec2(vMat.z * 0.38, u * 5.0 + 3.7)) + 0.45 * vnoise(vec2(vMat.z * 1.1 + 11.0, u * 13.0));
  float worn = mix(0.04, 0.95, pow(age, 0.7)) + (1.0 - vMat.w) * 0.3;
  worn += 0.4 * (1.0 - smoothstep(0.0, 0.35, u)); // thinnest at its root
  float ragged = 1.0 - (0.75 * vnoise(vec2(vMat.z * 0.9 + 5.0, age * 2.0)) + 0.35 * vnoise(vec2(vMat.z * 3.1, age * 4.0))) * (0.22 + 0.85 * age); // and its edge comes away in tatters
  float there = smoothstep(worn - 0.04, worn + 0.06, n) * (1.0 - smoothstep(ragged - 0.02, ragged + 0.03, u));
  float foam = 1.0 - smoothstep(worn + 0.02, worn + 0.13, n); // white where it tears...
  foam = max(foam, smoothstep(ragged - 0.2, ragged - 0.06, u)); // ...along the edge that struck...
  foam = max(foam, smoothstep(0.6, 0.72, n) * 0.8 * (1.0 - age)); // ...and, while it is young, down its strands
  if (vGrain.y > 0.0) { // a claw's, a blade's: it keeps its edge, and goes from its root and from its oldest end
    float lines = abs(vGrain.x);
    float keen = smoothstep(age * 0.9 - 0.05, age * 0.9 + 0.3, u) * (0.3 + 0.7 * u * u);
    float edge = smoothstep(0.55, 1.0, u);
    if (lines > 0.5) {
      float off = abs(fract(u * lines) - 0.5) * 2.0; // 0 along the middle of each line
      float thin = mix(0.72, 0.2, age) * (0.55 + 0.45 * vMat.w);
      keen = 1.0 - smoothstep(thin - 0.12, thin + 0.12, off);
      edge = 1.0 - smoothstep(0.0, thin, off);
      if (vGrain.x < 0.0) keen *= smoothstep(0.42, 0.5, abs(fract(vMat.z * 3.4) - 0.5) + 0.22);
    }
    keen *= (1.0 - age * age) * (0.45 + 0.55 * vMat.w);
    there = mix(there, keen, vGrain.y);
    foam = mix(foam, edge * (0.8 - 0.6 * age), vGrain.y);
  }
  float solid = mix(mix(0.78, 0.4, vGrain.w), mix(1.0, 0.78, vGrain.w), foam) * // (a small creature's is a smear in the air, no thing)
    (1.0 - vFog * 0.6) * vNear;
  if (there * solid < bayer4(gl_FragCoord.xy)) discard;
  vec3 face = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  float turn = 0.78 + 0.32 * abs(face.y);
  vec3 col = mix(vBody, vFoam, foam) * (vLight * turn * (1.0 - 0.5 * vGrain.z * vGrain.w) + vGrain.z * (0.6 + 0.8 * foam));
  gl_FragColor = vec4(mix(col, uFogColor, vFog * uFogAmount), 1.0);
}
`;

/** One row of a track as it is laid: its edge, the speeds its ends go on at (m/s), and what brings them down (m/s²). */
export interface TrailRow {
  tip: V3; base: V3;
  tipGoes: V3; baseGoes: V3;
  tipFalls: number; baseFalls: number;
  life: number; // seconds
  whole: number; // 0..1: how much of a sheet it is
  floor: number; // the height it falls to: the water's, the ground's
}
/** What a track is made of, where it is not a horror's water. */
export interface TrailGrain {
  lines: number; // the lines it is drawn in: three for a hand of claws, one for a tail; 0 a whole sheet; less than 0: so many, stitched
  clean: number; // 0: matter that tears; 1: a clean edge
  glow: number; // the light it gives of itself
}
export interface TrailTone { body: Rgb; foam: Rgb; grain?: TrailGrain }

export interface BodyTrails {
  /** Lays a row on track `key`, at `time`: one laid in no picture before this one begins a sheet of its own. */
  lay(key: string, row: TrailRow, tone: TrailTone, step: number, drag: number, time: number): void;
  update(time: number): void;
  /** How many rows are in the air. */
  count(): number;
}

interface Laid extends TrailRow { at: number; along: number }
interface Track { rows: Laid[]; tone: TrailTone; drag: number; fed: number; ends: [Laid?, Laid?]; parts: number } // (`ends`: the rows of the two pictures before the last; `parts`: the rows from one to the last)
type Edge = Pick<TrailRow, 'tip' | 'base'>;

const mix = (a: V3, b: V3, t: number): V3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
/** The point `t` of the way from `b` to `c` on the curve that comes from `a` and goes on to `d` (Catmull and Rom's). */
export const curve = (a: V3, b: V3, c: V3, d: V3, t: number): V3 => {
  const on = (p: number, q: number, r: number, s: number): number => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
  return { x: on(a.x, b.x, c.x, d.x), y: on(a.y, b.y, c.y, d.y), z: on(a.z, b.z, c.z, d.z) };
};
const past = (b: V3, c: V3): V3 => ({ x: 2 * c.x - b.x, y: 2 * c.y - b.y, z: 2 * c.z - b.z });
/** The edge as far behind `at` as `on` is before it. */
const back = (at: Edge, on: Edge): Edge => ({ tip: past(on.tip, at.tip), base: past(on.base, at.base) });
/** The row a share `k` of the way from `a` to `b`. */
const between = (a: Laid, b: Laid, k: number): Laid => {
  const n = (p: number, q: number): number => p + (q - p) * k;
  return {
    tip: mix(a.tip, b.tip, k), base: mix(a.base, b.base, k), tipGoes: mix(a.tipGoes, b.tipGoes, k), baseGoes: mix(a.baseGoes, b.baseGoes, k),
    tipFalls: b.tipFalls, baseFalls: b.baseFalls, life: n(a.life, b.life), whole: n(a.whole, b.whole), floor: n(a.floor, b.floor), at: n(a.at, b.at), along: n(a.along, b.along),
  };
};
/** Lays the rows of `t` from picture `b` to picture `c`, its last, along the curve that comes from `a` and goes on to `d`. */
export function bend(t: Pick<Track, 'rows' | 'parts'>, a: Edge | undefined, b: Edge | undefined, c: Edge, d: Edge): void {
  if (!a || !b) return;
  for (let k = 1; k < t.parts; k++) {
    const r = t.rows[t.rows.length - 1 - t.parts + k]; // (the oldest of them may be gone)
    if (r) [r.tip, r.base] = [curve(a.tip, b.tip, c.tip, d.tip, k / t.parts), curve(a.base, b.base, c.base, d.base, k / t.parts)];
  }
}

export function createBodyTrails(scene: THREE.Scene): BodyTrails {
  const n = ROWS * ACROSS;
  const attr = (size: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage);
  const [pos, mat, grain, body, foam] = [attr(3), attr(4), attr(4), attr(3), attr(3)];
  const index = new THREE.BufferAttribute(new Uint16Array(ROWS * (ACROSS - 1) * 6), 1).setUsage(THREE.DynamicDrawUsage);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', pos);
  geo.setAttribute('aMat', mat);
  geo.setAttribute('aGrain', grain);
  geo.setAttribute('aBody', body);
  geo.setAttribute('aFoam', foam);
  geo.setIndex(index);
  const material = new THREE.ShaderMaterial({ uniforms: worldUniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'fx:trails'; // (counted by tools/fx_shots.mjs)
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);

  const live = new Map<string, Track>(); // the track each limb is laying
  const tracks: Track[] = []; // and every one still in the air, the oldest first
  let shown = -1; // the time of the last picture

  /** Where the end of a row is, `age` seconds after it was laid. */
  const goes = (p: V3, v: V3, falls: number, drag: number, floor: number, age: number, out: number[]): void => {
    const k = drag > 0 ? (1 - Math.exp(-drag * age)) / drag : age;
    out[0] = p.x + v.x * k;
    out[1] = Math.max(Math.min(p.y, floor), p.y + v.y * k - 0.5 * falls * age * age);
    out[2] = p.z + v.z * k;
  };

  return {
    lay(key, row, tone, step, drag, time) {
      let t = live.get(key);
      if (!t || t.fed < shown - 1e-6 || !t.rows.length) {
        t = { rows: [], tone, drag, fed: time, ends: [], parts: 0 };
        live.set(key, t);
        tracks.push(t);
      }
      t.fed = time;
      const last = t.rows[t.rows.length - 1];
      if (!last) return void t.rows.push({ ...row, at: time, along: 0 });
      const far = Math.max(Math.hypot(row.tip.x - last.tip.x, row.tip.y - last.tip.y, row.tip.z - last.tip.z), Math.hypot(row.base.x - last.base.x, row.base.y - last.base.y, row.base.z - last.base.z));
      if (far < 0.01 && time - last.at < STILL) return;
      const here: Laid = { ...row, at: time, along: last.along + Math.max(far, SHED * (time - last.at)) };
      const [first, from] = t.ends;
      bend(t, first ?? (from && back(from, last)), from, last, here); // (where it went on to from there is known now)
      const parts = Math.min(12, Math.max(1, Math.round(far / step)));
      for (let k = 1; k < parts; k++) t.rows.push(between(last, here, k / parts));
      t.rows.push(here);
      t.parts = parts;
      t.ends = [from, last];
      bend(t, from ?? back(last, here), last, here, back(here, last));
    },
    update(time) {
      shown = time;
      for (const [key, t] of live) if (t.fed < time - 1e-6) live.delete(key);
      let rows = 0;
      for (let i = tracks.length - 1; i >= 0; i--) {
        const t = tracks[i];
        while (t.rows.length && time - t.rows[0].at >= t.rows[0].life) t.rows.shift();
        rows += t.rows.length;
        if (!t.rows.length && t.fed < time - 1e-6) tracks.splice(i, 1);
      }
      for (const t of tracks) { // (past what the strip holds the oldest go)
        const over = Math.min(t.rows.length, rows - ROWS);
        if (over <= 0) break;
        t.rows.splice(0, over);
        rows -= over;
      }
      let [v, f] = [0, 0];
      const [p, q] = [[0, 0, 0], [0, 0, 0]];
      for (const t of tracks) {
        t.rows.forEach((r, i) => {
          const age = time - r.at;
          goes(r.base, r.baseGoes, r.baseFalls, t.drag, r.floor, age, p);
          goes(r.tip, r.tipGoes, r.tipFalls, t.drag, r.floor, age, q);
          for (let c = 0; c < ACROSS; c++) {
            const u = c / (ACROSS - 1);
            const o = v + c;
            for (let k = 0; k < 3; k++) {
              pos.array[o * 3 + k] = p[k] + (q[k] - p[k]) * u;
              body.array[o * 3 + k] = t.tone.body[k];
              foam.array[o * 3 + k] = t.tone.foam[k];
            }
            mat.array[o * 4] = Math.max(0, age) / r.life;
            mat.array[o * 4 + 1] = u;
            mat.array[o * 4 + 2] = r.along;
            mat.array[o * 4 + 3] = r.whole;
            const of = t.tone.grain;
            grain.array[o * 4] = of?.lines ?? 0;
            grain.array[o * 4 + 1] = of?.clean ?? 0;
            grain.array[o * 4 + 2] = of?.glow ?? FX_WATER.glow;
            grain.array[o * 4 + 3] = of ? 1 : 0;
            if (i && c) {
              const [a, b, d, e] = [o - ACROSS - 1, o - ACROSS, o - 1, o];
              for (const x of [a, b, d, b, e, d]) index.array[f++] = x;
            }
          }
          v += ACROSS;
        });
      }
      mesh.visible = f > 0;
      if (!mesh.visible) return;
      geo.setDrawRange(0, f);
      pos.needsUpdate = mat.needsUpdate = grain.needsUpdate = body.needsUpdate = foam.needsUpdate = index.needsUpdate = true;
    },
    count: () => tracks.reduce((s, t) => s + t.rows.length, 0),
  };
}
