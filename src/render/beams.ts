/**
 * Beams (render only; redesigned in round 51): a sweeping beam while it sweeps, and the flash of a
 * horror's beam as it fires, as camera-facing ribbons along their segments. Each is two ribbons: a wide
 * aura that crawls and breathes, and the beam itself with a hot core that holds steady in the horror's
 * own light (`attackLook` `beamLook`); energy runs out along it from its source, and its edge is ragged (2026-12-22:
 * an alchemist's is a jet of real fire about a thread of it: render/fireJet.ts). Hypnos's is a still shaft with no
 * aura, and falls on his own head before he looses it from his brow (`BEAM_FALLS`, `source`); Nodens's leaves his
 * palm in three flat ribbons (`BEAM_FROM`); a Great One's is a look, and comes down out of its eyes on to the line it
 * sweeps (`BEAM_GAZES`, `looking`). What gathers for it and what its ends do are `castFx`'s and `foeCast`'s. Dithered,
 * self-lit. Driven by the sweeping moves and the Shot event. Read-only on the simulation.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { BEAM_FALLS, BEAM_PATTERNS, BEAM_STYLES } from '../data/beamStyles';
import type { MoveDef } from '../data/moves';
import { moveDef } from '../systems/actions';
import { isAbsent, type Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { beamLine } from '../systems/strikes';
import { beamLook } from './attackLook';
import { FEEL } from './feel';
import { fireJet } from './fireJet';
import { hueOf } from './flameRamp';
import { flashLight } from './flashLights';
import { gazeAt, landsOf, type PointOf } from './gazes';
import { LAID_GLSL, LAID_ORDER, standing } from './laidSoft';
import { flicker } from './lightning';
import type { BoltPath } from './lightningPath';
import type { Rgb } from './palette';
import { worldUniforms } from './worldMaterial';

const CAPACITY = 160; // ribbons: two to a beam, two to a segment of a bolt of lightning
const FLASH = 0.42; // seconds a fired beam lingers (round 59: at 0.26 s, thinning from the first frame, it was gone before it was seen)
const HOLD = 0.3; // of which it holds at its full width before it thins
const AURA = 2.8; // how much wider than a beam the glow about it is...
const BEADS = { pattern: BEAM_PATTERNS.indexOf('beads'), aura: 1.7, half: 0.95 }; // ...but about marks that run out along it only so much: each is round, and half so many metres long
const SHAFT = BEAM_PATTERNS.indexOf('shaft');
const RIBBONS = BEAM_PATTERNS.indexOf('ribbons');
const OPENS: readonly number[] = [SHAFT, RIBBONS]; // those with no aura, that open from a brow's or a palm's width to their own (`MOUTH`)
const MOUTH = { width: 0.3, opens: 2.4, steps: 4, below: 0.1, ahead: 0.14 }; // a shaft, solid to its edge, leaves a brow no wider than the brow: metres across there, metres on to its full width, and the ribbons that takes; and the brow, below the top of the head and ahead of it
const SHOT = { wide: 1.5, shaft: 0.75 }; // how wide a fired beam is drawn: most of it a glow that falls away, but a shaft's is all light, so it is as wide as what it strikes
const FALL = { opens: 12, closes: 8, light: 1.3, reach: 0.95, before: 0.4 }; // the light that falls on its caster: frames to open and to close, and the lamp that lights the head alone (its strength, its range, how far before the head it hangs, metres)
const LOOK = { eye: 0.12, wide: 0.55, light: 0.62 }; // a look's rays: metres across at the eyes and where they come down, and their share of the beam's light
const FLAME = BEAM_PATTERNS.indexOf('flame'); // the alchemists': a jet of fire (2026-12-22: render/fireJet.ts)...
const EMBER = 0.4; // ...about a thread of this share of the ribbon's width, which says where it hurts
const SCREEN = 0.012; // the least width of a beam, as a share of its distance: it keeps its width on the screen far off, as a bolt of lightning does

export interface Beams {
  update(alpha: number, time: number, camera: THREE.Camera): void;
  /** A bolt of lightning (round 52): its main line and forks drawn as one flash for `life` seconds, as thick as `width`; `time` is render seconds, as `update`'s. */
  bolt(path: BoltPath, life: number, width: number, color: Rgb, core: Rgb): void;
}

const VERT = /* glsl */ `
uniform float uFogNear;
uniform float uFogFar;
attribute vec4 aColor;
attribute vec3 aCore;
attribute vec2 aAcross; // x: -1..1 across the ribbon; y: metres along it from its source
attribute vec3 aStyle; // z: the pattern drawn in it (data/beamStyles.ts); x: how much of the fog's colour it takes at a distance (a beam a half, a bolt of lightning none); y: how much of its width is white-hot (a beam an eighth, a bolt a third)
varying vec4 vColor;
varying vec3 vCore;
varying vec2 vAcross;
varying float vFog;
varying vec3 vStyle;
void main() {
  vStyle = aStyle;
  vColor = aColor;
  vCore = aCore;
  vAcross = aAcross;
  vec4 vp = viewMatrix * vec4(position, 1.0);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * vp;
}
`;

const FRAG = /* glsl */ `
uniform vec3 uFogColor;
uniform float uFogAmount;
uniform float uMarkCharacters;
uniform float uTime;
varying vec4 vColor;
varying vec3 vCore;
varying vec2 vAcross;
varying float vFog;
varying vec3 vStyle;
${LAID_GLSL}
const float BEAD = ${BEADS.half.toFixed(2)};
void main() {
  float along = vAcross.y;
  float x = vAcross.x;
  float pat = vStyle.z;
  float rag = 0.09 * sin(along * 7.3 - uTime * 41.0) + 0.06 * sin(along * 13.1 + uTime * 57.0);
  float beads = 1.0;
  if (pat > 0.5 && pat < 1.5) { // braid: two strands that cross
    float ph = along * 2.2 - uTime * 8.0;
    x = min(abs(x - 0.55 * sin(ph)), abs(x + 0.55 * sin(ph))) * 2.1;
  } else if (pat > 1.5 && pat < 2.5) { // beads: marks running out along it on a thread, each round and falling away on every side (2027-01-02: cut across its whole width, they were squares)
    float bead = length(vec2(x, (fract((along * 2.4 - uTime * 15.0) / 6.2832) - 0.5) * 2.618 / BEAD));
    float thread = abs(x) * 3.4;
    beads = bead < thread ? 1.0 : 0.7;
    x = min(bead, thread);
  } else if (pat > 2.5 && pat < 3.5) { // arc: a crackle that jumps
    x += 0.5 * sin(along * 5.1 + uTime * 61.0) * sin(along * 2.3 - uTime * 43.0);
    rag *= 3.0;
  } else if (pat > 3.5 && pat < 4.5) { // wave: one fat strand that swims
    x = (x - 0.5 * sin(along * 0.8 - uTime * 4.5)) * 1.5;
  } else if (pat > 5.5 && pat < 6.5) { // flame: a tongue that licks
    rag = 0.3 * sin(along * 3.1 - uTime * 33.0) + 0.2 * sin(along * 7.7 + uTime * 47.0);
  } else if (pat > 6.5 && pat < 7.5) { // frost: splinters of ice, one behind another, each run out to a point at both its ends (2027-01-02: they were cut off square)
    float on = (fract(along * 0.7 - uTime * 1.5) - 0.3) / 0.7;
    beads = step(0.0, on) * (0.7 + 0.3 * sin(along * 30.0));
    x /= max(0.02, smoothstep(0.0, 0.35, on) * (1.0 - smoothstep(0.55, 1.0, on)));
  } else if (pat > 8.5 && pat < 9.5) { // fracture: broken strands shift in and out of registration
    x += 0.16 * sin(floor(along * 1.8) * 2.7 + floor(uTime * 3.0));
    beads = 0.45 + 0.55 * step(0.32, fract(along * 0.75 - uTime * 0.8 + abs(x) * 0.65));
  } else if (pat > 9.5 && pat < 10.5) rag = 0.0; // shaft: its edge is still
  else if (pat > 10.5) { // ribbons: three flat bands, each swinging across at its own pace and turning over as it runs, flat and edge on by turns, the nearest drawn
    vec3 swing = vec3(0.62 * sin(along * 1.3 - uTime * 6.0), 0.56 * sin(along * 1.05 - uTime * 6.0 + 2.1), 0.5 * sin(along * 1.55 - uTime * 6.0 + 4.2));
    vec3 wide = 0.045 + 0.135 * abs(cos(along * vec3(0.75, 0.62, 0.88) - uTime * 4.0 + vec3(0.0, 2.1, 4.2)));
    vec3 off = abs(vec3(x) - swing) / wide;
    float near = min(off.x, min(off.y, off.z));
    beads = near == off.x ? 1.0 : near == off.y ? 0.86 : 0.72; // (one behind another: a little less of each)
    x = near;
    rag = 0.0;
  }
  float d = clamp(abs(x) + rag * abs(x), 0.0, 1.0);
  float run = 0.5 + 0.5 * sin(along * 1.1 - uTime * 16.0); // energy running out from the source
  float breath = 0.82 + 0.18 * sin(uTime * 23.0 + along * 0.4);
  float core = (1.0 - smoothstep(vStyle.y, vStyle.y + 0.22, d)) * breath;
  float glow = pow(1.0 - d, 1.6) * (0.65 + 0.35 * run);
  if (pat > 9.5 && pat < 10.5) { // shaft: an even light to a hard edge, that hardly stirs
    run = 0.5 + 0.08 * sin(along * 0.7 - uTime * 1.3);
    core = 1.0 - smoothstep(0.1, 0.75, d);
    glow = 1.0 - smoothstep(0.7, 0.98, d);
  } else if (pat > 10.5) { // ribbons: flat, each to a clean edge
    core = (1.0 - smoothstep(0.1, 0.45, d)) * breath;
    glow = 1.0 - smoothstep(0.78, 1.0, d);
  }
  float a = vColor.a * max(core, glow) * beads;
  lay(a, pat > 9.5 && pat < 10.5 && uMarkCharacters > 0.5 ? 0.75 : 1.0); // (a shaft is marked as a creature is and keeps its colour: no realm's 64 colours hold its red and gold)
  vec3 tint = vColor.rgb * (0.9 + 0.35 * run);
  vec3 c = mix(tint, vCore, core);
  if (pat > 4.5 && pat < 5.5) { // prism: bands of colour across it
    float k = vAcross.x * 7.0 + uTime * 5.0;
    vec3 band = 0.5 + 0.5 * vec3(sin(k), sin(k + 2.1), sin(k + 4.2));
    c = mix(mix(tint, band, 0.55), vCore, core * 0.7);
  } else if (pat > 5.5 && pat < 6.5) c = mix(tint * vec3(1.0, 0.62, 0.38), vCore, core); // flame: red at its edge
  else if (pat > 7.5 && pat < 8.5) c = mix(tint, vec3(0.02, 0.01, 0.04), core * 0.9); // void: a dark core
  else if (pat > 8.5 && pat < 9.5) c = mix(tint * vec3(0.85, 0.55, 1.0), vCore, core * 0.8);
  else if (pat > 9.5 && pat < 10.5) c = tint * mix(vec3(0.9, 0.5, 0.42), vec3(1.0, 1.42, 1.3), core * (0.75 + 0.25 * run)); // shaft: red at its edge, gold at its heart, never white
  else if (pat > 10.5) c = mix(tint * 0.8, vCore, core * 0.45); // ribbons: gold through, only a little paler down the middle
  gl_FragColor = vec4(mix(c, uFogColor, vFog * uFogAmount * vStyle.x), min(a, 1.0));
}
`;

/**
 * `head`, `eyes`: where a body drawn as its model has its head and its eyes now (render/models/modelViews.ts); any other's are told by its height.
 * `mouth`: where such a body's beams leave it, if it has a point for them (data/beamStyles.ts `BEAM_FROM`).
 */
export function createBeams(scene: THREE.Scene, g: Game, head: PointOf = () => undefined, eyes: PointOf = () => undefined, mouth: PointOf = () => undefined): Beams {
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(CAPACITY * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const col = new THREE.BufferAttribute(new Float32Array(CAPACITY * 4 * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const core = new THREE.BufferAttribute(new Float32Array(CAPACITY * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const across = new THREE.BufferAttribute(new Float32Array(CAPACITY * 4 * 2), 2).setUsage(THREE.DynamicDrawUsage);
  const style = new THREE.BufferAttribute(new Float32Array(CAPACITY * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const index: number[] = [];
  for (let i = 0; i < CAPACITY; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  geo.setAttribute('position', pos);
  geo.setAttribute('aColor', col);
  geo.setAttribute('aCore', core);
  geo.setAttribute('aAcross', across);
  geo.setAttribute('aStyle', style);
  geo.setIndex(index);
  const uTime = { value: 0 };
  const worn = standing({ uniforms: { ...worldUniforms, uTime }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }, [1, 0.75]); // (2026-12-06: a beam writes its depth, so a court's mist is laid over it by how far off the beam is, not by the ground behind it: in the Colour's yard the shaft was lost in the mist)
  worn.forEach((_, i) => geo.addGroup(0, Infinity, i));
  const mesh = new THREE.Mesh(geo, worn);
  mesh.renderOrder = LAID_ORDER;
  mesh.frustumCulled = false;
  scene.add(mesh);

  const flashes: { id: number; from: V3; to: V3; at: number; color: Rgb; core: Rgb; pat: number }[] = [];
  const bolts: { path: BoltPath; at: number; life: number; width: number; color: Rgb; core: Rgb }[] = [];
  let now = 0;
  g.events.on('Shot', ({ shooter, from, to }) => {
    if (shooter === g.player.id) return;
    const look = beamLook(g, shooter);
    const pat = patternOf(shooter);
    flashes.push({ id: shooter, from: { ...source(shooter, from, to, pat) }, to: { ...to }, at: now, color: look.line, core: look.core, pat });
  });

  const patternOf = (id: number): number => BEAM_PATTERNS.indexOf(BEAM_STYLES[creatureOf(g, id)?.id ?? ''] ?? 'plain');

  /** Where the head of `id` is: its model's, any other body's by its height. */
  const headAt = (id: number): Readonly<V3> | undefined => {
    const p = g.ecs.c.transform.get(id)?.pos;
    return p && (head(id) ?? { x: p.x, y: p.y + (g.ecs.c.body.get(id)?.height ?? 1.8) * 0.9, z: p.z });
  };
  /** Where a beam along `from`-`to` is seen to leave `id`: a shaft its caster's brow (the blow's own line runs lower, from its axis, to the same end), a model's by its own point for it, any other the line's start. */
  const source = (id: number, from: V3, to: V3, pat: number): V3 => {
    const out = mouth(id);
    if (out) return out;
    const at = pat === SHAFT ? headAt(id) : undefined;
    if (!at) return from;
    const k = MOUTH.ahead / (Math.hypot(to.x - from.x, to.z - from.z) || 1);
    return { x: at.x + (to.x - from.x) * k, y: at.y - MOUTH.below, z: at.z + (to.z - from.z) * k };
  };

  const eye = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const side = new THREE.Vector3();
  const view = new THREE.Vector3();
  let n = 0;
  /** `start`: its width at `a`, where it is another's than at `b`. `run`: metres of its beam before `a`, so that its pattern runs on over a join. */
  const ribbon = (a: V3, b: V3, width: number, color: Rgb, white: Rgb, alpha: number, mix = 0.5, hot = 0.08, pat = 0, start = width, run = 0): void => {
    if (n >= CAPACITY) return;
    dir.set(b.x - a.x, b.y - a.y, b.z - a.z);
    const length = dir.length();
    dir.normalize();
    view.set((a.x + b.x) / 2 - eye.x, (a.y + b.y) / 2 - eye.y, (a.z + b.z) / 2 - eye.z);
    side.crossVectors(dir, view).normalize().multiplyScalar(width / 2);
    const k = n * 4;
    const at = start / width;
    pos.setXYZ(k, a.x - side.x * at, a.y - side.y * at, a.z - side.z * at);
    pos.setXYZ(k + 1, a.x + side.x * at, a.y + side.y * at, a.z + side.z * at);
    pos.setXYZ(k + 2, b.x - side.x, b.y - side.y, b.z - side.z);
    pos.setXYZ(k + 3, b.x + side.x, b.y + side.y, b.z + side.z);
    for (let i = 0; i < 4; i++) {
      col.setXYZW(k + i, color[0], color[1], color[2], alpha);
      core.setXYZ(k + i, white[0], white[1], white[2]);
      across.setXY(k + i, i % 2 === 0 ? -1 : 1, i < 2 ? run : run + length);
      style.setXYZ(k + i, mix, hot, pat);
    }
    n++;
  };
  /** A beam's two ribbons: its aura, wide and faint, and the beam (a shaft has no aura: "no glow to disperse the darkness"; nor have ribbons, flat and clean at their edges). */
  const beam = (a: V3, b: V3, width: number, look: { line: Rgb; core: Rgb }, alpha: number, mix = 0.5, hot = 0.08, pat = 0): void => {
    if (!OPENS.includes(pat)) ribbon(a, b, width * (pat === BEADS.pattern ? BEADS.aura : AURA), look.line, look.core, alpha * (hot > 0.2 ? 0.6 : 0.45), mix, hot, pat);
    ribbon(a, b, width, look.line, look.core, alpha, mix, hot, pat);
  };
  /** A beam as it leaves its caster: a shaft or ribbons open from a brow's or a palm's width to their own (`MOUTH`), any other is as wide from the first. */
  const leaving = (a: V3, b: V3, width: number, look: { line: Rgb; core: Rgb }, alpha: number, mix: number, hot: number, pat: number): void => {
    const length = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (!OPENS.includes(pat) || length < 0.1 || width <= MOUTH.width) return beam(a, b, width, look, alpha, mix, hot, pat);
    const opens = Math.min(MOUTH.opens, length);
    let from = a;
    let was = MOUTH.width;
    for (let i = 1; i <= MOUTH.steps; i++) {
      const t = i / MOUTH.steps;
      const k = (opens * t) / length;
      const to = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
      const is = MOUTH.width + (width - MOUTH.width) * t * (2 - t);
      ribbon(from, to, is, look.line, look.core, alpha, mix, hot, pat, was, k * length - opens / MOUTH.steps);
      from = to;
      was = is;
    }
    if (opens < length) ribbon(from, b, width, look.line, look.core, alpha, mix, hot, pat, width, opens);
  };
  /** The rays of a look, out of the eyes of `id` to where on its line each comes down, and where the nearest does: the line's light begins there. */
  const looking = (id: number, from: V3, to: V3, look: { line: Rgb; core: Rgb }, alpha: number): V3 => {
    const at = gazeAt(g, id, eyes);
    const lands = landsOf(g, id);
    if (!at || !lands) return from;
    const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) || 1;
    const on = (far: number): V3 => {
      const k = Math.min(1, far / length);
      return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k };
    };
    for (const [i, far] of lands.entries()) if (i === 0 || far < length) ribbon(at, on(far), LOOK.wide, look.line, look.core, alpha * LOOK.light, 0.4, 0.12, 0, LOOK.eye); // (whole threads of light, whatever runs along the line)
    return on(lands[0]!);
  };
  /** How wide a beam is drawn: its own width, or at a distance the width that keeps it on the screen (from the nearer of its ends, and its middle). */
  const seen = (a: V3, b: V3, width: number): number => {
    const near = Math.min(...[a, b, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }].map((p) => Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z)));
    return Math.max(width, SCREEN * near);
  };

  /** The light that falls on a caster before its beam goes out of it (data/beamStyles.ts `BEAM_FALLS`): from early in the wind-up until the beam is loosed, and all through a sweep. It lights the head it falls on, and nothing else. */
  const falling = (id: number, def: MoveDef, frame: number): void => {
    const fall = BEAM_FALLS[creatureOf(g, id)?.id ?? ''];
    const until = def.sweep?.window[1] ?? def.shot?.frame;
    if (!fall || until === undefined) return;
    const open = Math.min(1, (frame - fall.after) / FALL.opens, (until + FALL.closes - frame) / FALL.closes);
    const to = headAt(id);
    if (open <= 0 || !to) return;
    const from = { x: to.x + fall.east, y: to.y + fall.up, z: to.z + fall.north };
    const look = beamLook(g, id);
    beam(from, to, seen(from, to, fall.width * (0.3 + 0.7 * open)), look, open, 0.2, 0.14, patternOf(id));
    const k = FALL.before / Math.hypot(fall.east, fall.up, fall.north);
    flashLight({ x: to.x + fall.east * k, y: to.y + fall.up * k, z: to.z + fall.north * k }, look.line, FALL.light * open, FALL.reach, 0.1, -1 - id); // (kept up each frame; a bolt's light is keyed by its entity, from 0 up)
  };

  return {
    bolt(path, life, width, color, core) {
      if (bolts.length >= 6) bolts.shift();
      bolts.push({ path, at: now, life, width, color, core });
    },
    update(alpha, time, camera) {
      now = time;
      uTime.value = time;
      eye.setFromMatrixPosition(camera.matrixWorld);
      n = 0;
      for (const [id, a] of g.ecs.c.actor) {
        const def = moveDef(a);
        if (!def || isAbsent(g, id)) continue;
        falling(id, def, a.frame + alpha);
        const sw = def.sweep;
        if (!sw || a.frame < sw.window[0] || a.frame >= sw.window[1]) continue;
        const flicker = 0.85 + 0.15 * Math.sin(time * 70 + id);
        const into = Math.min(1, (a.frame + alpha - sw.window[0]) / 6); // it opens over a tenth of a second, from a thread to its width
        for (let arm = 0; arm < (sw.arms ?? 1); arm++) {
          const { from, to } = beamLine(g, id, sw, a.frame + alpha, arm);
          const [pat, look] = [patternOf(id), beamLook(g, id)];
          if (pat === FLAME) fireJet(from, to, { width: (sw.width + 0.7) * (0.35 + 0.65 * into), lift: 0, hue: hueOf(look.line), seed: id + arm * 0.37 });
          const out = looking(id, source(id, from, to, pat), to, look, flicker * into);
          leaving(out, to, seen(from, to, (1.05 * sw.width + 0.6) * (0.35 + 0.65 * into) * (pat === FLAME ? EMBER : 1)), look, flicker, 0.4, 0.12, pat);
        }
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        const t = (time - f.at) / FLASH;
        if (t >= 1 || t < 0) {
          flashes.splice(i, 1);
          continue;
        }
        const thin = t < HOLD ? 0 : (t - HOLD) / (1 - HOLD); // full, then thinning to a thread as it fades
        const wide = f.pat === SHAFT ? SHOT.shaft : SHOT.wide;
        const from = mouth(f.id) ?? f.from; // (it stays in the hand it leaves, as that is driven back)
        if (f.pat === FLAME) fireJet(from, f.to, { width: 1.4 * (1 - 0.7 * thin), lift: 0.35, hue: hueOf(f.color), gain: 1 - 0.6 * thin, seed: f.at });
        leaving(from, f.to, seen(from, f.to, (wide * (1 - thin) + 0.18) * (f.pat === FLAME ? EMBER : 1)), { line: f.color, core: f.core }, 1 - thin * thin, 0.4, 0.14, f.pat);
      }
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i]!;
        const t = (time - b.at) / b.life;
        if (t >= 1) {
          bolts.splice(i, 1);
          continue;
        }
        if (t < 0) continue;
        const k = Math.max(0.2, flicker(time - b.at, FEEL.flashes)) * (1 - t * 0.5); // a few quick pulses (a swell under the Flashes setting), thinning as it goes
        const line = { line: b.color, core: b.core };
        const wide = (p: V3, w: number): number => Math.max(w, 0.018 * Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z)); // a bolt does not thin to a hair with the distance: it keeps its width on the screen
        for (let j = 0; j + 1 < b.path.main.length; j++) beam(b.path.main[j]!, b.path.main[j + 1]!, wide(b.path.main[j]!, b.width * (0.6 + 0.4 * (j / b.path.main.length))), line, k, 0, 0.36);
        for (const fork of b.path.forks) for (let j = 0; j + 1 < fork.length; j++) beam(fork[j]!, fork[j + 1]!, wide(fork[j]!, b.width * 0.45 * (1 - j / fork.length)), line, k * 0.85, 0, 0.3);
      }
      geo.setDrawRange(0, n * 6);
      pos.needsUpdate = true;
      col.needsUpdate = true;
      core.needsUpdate = true;
      across.needsUpdate = true;
      style.needsUpdate = true;
    },
  };
}
