/**
 * Pictures of whoever walks into a gate, taken from the living body on its way in (2026-12-30; docs/VEIL.md), so that the water between two places can have them walk on in the gate's
 * window while the land beyond is made (deep/walker.ts says where they are, deep/pane.ts draws them). Each frame of the walk they are drawn once more, whole, by themselves, as they stand in
 * the world and in its light: from where they are seen now, and from a few sides on round to where they will be seen from in that land. What they are shown in (its tone, its realm's
 * share of the grade, the brightness that is set) is laid on here, for the water knows nothing of the world; their few colours are found there, in the grain they are seen in. On the far side,
 * while nothing shows, they are pictured standing at rest, for a wait that is longer than the walk; and as the world has them there, until it is seen again: what is given back to it is what was
 * seen last. The pictures are read back without waiting for the graphics card. Nobody walks where nothing is to move (Settings: Reduced motion). Read-only on the simulation.
 */

import * as THREE from 'three';
import { CAMERA_MODES } from '../data/cameraModes';
import { STEP_THROUGH } from '../data/portalTuning';
import { FX, SIM, WORLD } from '../data/tuning';
import { gatePlace } from '../systems/checkpoints';
import type { Game } from '../systems/components';
import { aboutGate } from '../systems/gateWalk';
import { cyclesFor } from '../systems/mountGait';
import type { GatePlace } from '../world/placements';
import { yawOfDir } from '../world/worldMap';
import type { ActorViews } from './actorViews';
import type { Three, Two } from './deep/moment';
import { type Apart, RISE, type Sheet, type Shot, SLOTS, type Walks } from './deep/walker';
import { LIGHT_KEEP_GLSL } from './shaders/lightKeep';
import { TONE_GLSL } from './shaders/tone';
import { beyondPane, type Side, type StepThrough } from './stepThrough';
import { GAIT } from './stridePhase';
import { worldUniforms } from './worldMaterial';

/**
 * One picture: its pixels, the metres it spans, where its middle is, over the soles and ahead of them (m), and how far from there they reach toward the eye. On foot, and with what carries
 * them: from the tail of a wagon to its horse's nose (data/mounts.ts), and low, for the wheels nearest to an eye above them are seen far under the rest.
 */
interface Frame {
  readonly cell: Two;
  readonly size: Two;
  readonly middle: Two;
  readonly near: number;
}
export const WALK_FRAME: Readonly<Record<'walks' | 'rides', Frame>> = {
  walks: { cell: [224, 276], size: [2.2, 2.71], middle: [1, 0], near: 0.8 },
  rides: { cell: [448, 272], size: [8.8, 5.34], middle: [0.7, 0.4], near: 3.2 },
};
/** The sides they are pictured from lie no farther apart than this (radians), and are no more than so many; closer than `same`, where they are seen from now is where they will be. */
const SIDES = { apart: 0.5, most: 5, same: 0.12 } as const;
/** How far the light of the far land may be from this one's (a channel of it, as they are shown). */
const TINT = [0.5, 2] as const;
/** Metres out from the pane over which that land's ground is measured. */
const GROUND = 8;
/** How high the seat lifts the eye (systems/mountPortal.ts). */
const LIFT = 1.05;
/** Frames after the jump at which the world has done with them: its one step is taken, and it stands still (ui/journeys.ts). */
const DONE = 2;
/** ...and every so many of them after that they are pictured anew: that land's light may still be coming to what it is. */
const AGAIN = 6;

/** What of the water it tells (ui/deep.ts). */
export interface ToldOfThem {
  readonly awake: boolean;
  sheet(s: Sheet): void;
  shot(shot: Shot, pixels: Uint8Array): void;
}

export interface WalkSheet {
  /** Whoever walks into gate `id`, as the world has them (null: nobody is seen to). */
  walks(id: string): Walks | null;
  /** Once a frame of the world is drawn (`time`: render seconds), or would have been: pictures them, where somebody walks into a gate or has just come out of one. */
  take(time: number): void;
  /** What draws their tone, to be made ready ahead. */
  readonly tones: THREE.Object3D;
}

interface Walking {
  readonly gate: GatePlace;
  readonly twin: GatePlace;
  readonly side: Side;
  readonly frame: Frame;
  readonly rides: boolean;
  readonly rises: readonly number[];
  readonly rests: Three;
  sheet: Sheet | null;
}

const TONE_VERT = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** As the post pass shows a body (shaders/post.ts), up to its few levels. */
const TONE_FRAG = /* glsl */ `
uniform sampler2D tBody;
uniform float uGamma;
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
void main() {
  vec4 c = texelFetch(tBody, ivec2(gl_FragCoord.xy), 0);
  if (c.a <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec3 t = toneMap(c.rgb);
  float l = dot(t, vec3(0.2126, 0.7152, 0.0722));
  gl_FragColor = vec4(pow(mix(t, l * realmTint(l), uGradeShare * ${FX.charShare.toFixed(3)}), vec3(uGamma)), 1.0);
}
`;

/** The mean of what is seen in the last picture of a strip of so many (its colours as they are shown; every so many of its pixels). */
export function meanOf(pixels: Uint8Array, wide: number, high: number, sides: number): Three | null {
  const sum = [0, 0, 0];
  let n = 0;
  for (let y = 1; y < high; y += 3) {
    for (let x = (sides - 1) * wide + (y % 2); x < sides * wide; x += 3) {
      const at = (y * wide * sides + x) * 4;
      if (pixels[at + 3]! < 128) continue;
      for (const k of [0, 1, 2] as const) sum[k]! += pixels[at + k]!;
      n++;
    }
  }
  return n > 20 ? [sum[0]! / n, sum[1]! / n, sum[2]! / n] : null;
}

/** From how many sides they are pictured, for an eye that is `angle` (radians) off the one that sees them at the last. */
export const sidesFor = (angle: number): number => (angle < SIDES.same ? 1 : Math.min(SIDES.most, 2 + Math.floor(angle / SIDES.apart)));

/** `camera`: what the world is seen by; `gamma`: what its picture is raised to as it is shown; `calm`: nothing is to move. */
export function createWalkSheet(g: Game, renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, step: StepThrough, views: Pick<ActorViews, 'walkers' | 'flame' | 'atRest'>, water: () => ToldOfThem | null, gamma: { readonly value: number }, calm: () => boolean): WalkSheet {
  let on: Walking | null = null;
  let since = -1; // frames since they came out on the far side (below 0: they have not)
  let stood = 0; // the step of the world at which it has done with them
  let mean: Three | null = null; // of the last picture of the walk
  let phase = 0; // where in their stride they were in that
  const eye = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  const [soles, middle, seen, last, way, turn, none] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion()];
  const was = new THREE.Color();
  const snapped = new THREE.Vector2();
  let body: THREE.WebGLRenderTarget | null = null;
  let shown: THREE.WebGLRenderTarget | null = null;
  const tone = new THREE.ShaderMaterial({ uniforms: { tBody: { value: null as THREE.Texture | null }, uGamma: { value: 1 }, uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare }, vertexShader: TONE_VERT, fragmentShader: TONE_FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const tones = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), tone);
  tones.frustumCulled = false;

  /** Where they stand: what carries them, or their own soles. */
  const under = (): THREE.Vector3 | null => {
    const roots = views.walkers();
    const root = (g.player.mount.active && roots[1]) || roots[0];
    return root ? soles.copy(root.position) : null;
  };
  /** A way in the room beyond (across, up, out), in the world on this side. */
  const inWorld = ({ gate, side }: Walking, [across, up, out]: Three, to: THREE.Vector3): THREE.Vector3 => {
    const yaw = yawOfDir(gate.face);
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    return to.set(-side * (out * s + across * c), up, -side * (out * c - across * s));
  };

  /** Who walks into a gate by now, and how they will be seen on the far side of it. */
  function walking(): Walking | null {
    const pass = g.player.gatePass;
    if (!pass || calm()) return null;
    if (on?.gate.id === pass.gate && since < 0) return on;
    const gate = gatePlace(pass.gate);
    const twin = gate && gatePlace(gate.to);
    if (!gate || !twin) return null;
    const rides = !!g.player.mount.active;
    const frame = WALK_FRAME[rides ? 'rides' : 'walks'];
    const tune = CAMERA_MODES[g.camera.mode];
    const [dist, yaw] = [rides ? tune.mountDistance : tune.distance, yawOfDir(twin.face)];
    const rises = Array.from({ length: GROUND / RISE + 1 }, (_, k) => g.world.ground(twin.x + Math.sin(yaw) * k * RISE, twin.z + Math.cos(yaw) * k * RISE) - twin.y);
    const rests: Three = [-tune.shoulder, tune.pivotHeight + (rides ? LIFT : 0) + Math.sin(tune.pitch) * dist - frame.middle[0], -Math.cos(tune.pitch) * dist - frame.middle[1]];
    [since, mean] = [-1, null];
    return { gate, twin, side: aboutGate(gate, pass.from).ahead < 0 ? -1 : 1, frame, rides, rises, rests, sheet: null };
  }

  /** Draws them from each of `ways` (from the middle of their picture, of length 1), `off` metres away, into one strip, and has it read. */
  function pictured({ cell: [w, h], size }: Frame, ways: readonly THREE.Vector3[], off: number, then: (pixels: Uint8Array) => void): void {
    const wide = w * ways.length;
    body ??= new THREE.WebGLRenderTarget(wide, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true });
    shown ??= new THREE.WebGLRenderTarget(wide, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
    body.setSize(wide, h);
    shown.setSize(wide, h);
    eye.fov = (2 * Math.atan(size[1] / 2 / off) * 180) / Math.PI;
    eye.aspect = size[0] / size[1];
    [eye.near, eye.far] = [Math.max(0.1, off - 6), off + 8];
    eye.updateProjectionMatrix();
    const [target, alpha, auto, rows] = [renderer.getRenderTarget(), renderer.getClearAlpha(), renderer.autoClear, worldUniforms.uRes.value];
    renderer.getClearColor(was);
    renderer.setClearColor(0x000000, 0);
    snapped.copy(rows);
    rows.set(w, h); // (their corners are set to the grid of the picture they are in)
    body.viewport.set(0, 0, wide, h);
    renderer.setRenderTarget(body);
    renderer.clear();
    renderer.autoClear = false;
    step.whole((roots) => {
      ways.forEach((from, i) => {
        eye.position.copy(middle).addScaledVector(from, off);
        eye.lookAt(middle);
        eye.updateMatrixWorld();
        body!.viewport.set(i * w, 0, w, h);
        renderer.setRenderTarget(body);
        for (const root of roots) renderer.render(root, eye);
      });
    });
    rows.copy(snapped);
    tone.uniforms.tBody.value = body.texture;
    tone.uniforms.uGamma.value = gamma.value;
    renderer.setRenderTarget(shown);
    renderer.render(tones, eye);
    renderer.autoClear = auto;
    renderer.setClearColor(was, alpha);
    renderer.setRenderTarget(target);
    const pixels = new Uint8Array(wide * h * 4);
    void renderer.readRenderTargetPixelsAsync(shown, 0, 0, wide, h, pixels).then(() => then(pixels), () => undefined);
  }

  /** The flame of their lantern, from their soles, as one looks out of the twin. */
  const wickOf = (from: GatePlace, side: Side): Three => {
    const { flame } = views;
    if (!flame) return [0, 0.9, 0];
    const [a, b] = [beyondPane(from, side, flame), beyondPane(from, side, soles)];
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  };
  const middled = (w: Walking, from: GatePlace, side: Side): void => {
    const yaw = yawOfDir(from.face);
    middle.set(soles.x - side * Math.sin(yaw) * w.frame.middle[1], soles.y + w.frame.middle[0], soles.z - side * Math.cos(yaw) * w.frame.middle[1]);
  };

  /** One frame of the walk. */
  function walked(w: Walking, to: ToldOfThem): void {
    middled(w, w.gate, w.side);
    seen.subVectors(camera.position, middle);
    const off = Math.max(2, seen.length());
    seen.divideScalar(off);
    inWorld(w, w.rests, last).normalize();
    w.sheet ??= ((views): Sheet => {
      const sheet = { cell: w.frame.cell, size: w.frame.size, near: w.frame.near, views, levels: FX.charLevels };
      to.sheet(sheet);
      return sheet;
    })(sidesFor(seen.angleTo(last)));
    const { views: sides } = w.sheet;
    turn.setFromUnitVectors(seen, last);
    const ways = Array.from({ length: sides }, (_, i) => way.clone().copy(seen).applyQuaternion(none.identity().slerp(turn, sides < 2 ? 0 : i / (sides - 1))));
    phase = w.rides ? g.player.mount.phase : GAIT.phase / (2 * Math.PI);
    const shot: Shot = { slot: Math.floor((phase - Math.floor(phase)) * SLOTS) % SLOTS, phase, wick: wickOf(w.gate, w.side) };
    pictured(w.frame, ways, off, (pixels) => {
      if (!to.awake || on !== w) return;
      mean = meanOf(pixels, ...w.frame.cell, sides) ?? mean;
      to.shot(shot, pixels);
    });
  }

  /** On the far side: `slot` says how they are pictured. */
  function there(w: Walking, to: ToldOfThem, slot: Apart): void {
    if (!under()) return;
    middled(w, w.twin, -1);
    seen.subVectors(camera.position, middle);
    const off = Math.max(2, seen.length());
    const shot = { slot, phase, wick: wickOf(w.twin, -1) };
    const before = mean;
    pictured(w.frame, [seen.divideScalar(off).clone()], off, (pixels) => {
      if (!to.awake || on !== w) return;
      const now = slot === 'arrived' && before ? meanOf(pixels, ...w.frame.cell, 1) : null;
      const lit = (k: 0 | 1 | 2): number => Math.min(TINT[1], Math.max(TINT[0], (now![k] + 2) / (before![k] + 2)));
      to.shot(now ? { ...shot, tint: [lit(0), lit(1), lit(2)] } : shot, pixels);
    });
  }

  g.events.on('Travelled', ({ via }) => {
    if (via === 'gate' && on) since = 0;
    else on = null;
  });

  return {
    tones,
    walks(id) {
      const w = (on = walking() ?? (since < 0 ? null : on));
      if (!w || since >= 0 || w.gate.id !== id || !under()) return null;
      if (Math.sign(aboutGate(w.gate, camera.position).ahead || w.side) !== w.side) return null; // (seen from the far side of the gate they are gone where they meet it)
      const tr = g.ecs.c.transform.get(g.player.id)!;
      const pace = Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz;
      const { uWick } = step.through(id);
      const { uLanternColor: light, uLanternRange, uLanternDecay } = worldUniforms;
      return {
        at: beyondPane(w.gate, w.side, soles),
        to: [0, g.world.ground(w.twin.arrive.x, w.twin.arrive.z) - w.twin.y, WORLD.gateArrive],
        rises: w.rises,
        phase: w.rides ? g.player.mount.phase : GAIT.phase / (2 * Math.PI),
        hz: w.rides ? cyclesFor(pace / SIM.hz, pace) * SIM.hz : GAIT.hz,
        pace,
        middle: w.frame.middle,
        rests: w.rests,
        wick: [...wickOf(w.gate, w.side), views.flame ? uWick.value.w : 0],
        light: [light.value.x, light.value.y, light.value.z],
        reach: [uLanternRange.value, uLanternDecay.value],
        dark: STEP_THROUGH.dark[w.rides ? 'rides' : 'walks'],
      };
    },
    take(time) {
      const to = water();
      if (!to?.awake) {
        [on, since] = [null, -1];
        return;
      }
      if (since < 0) {
        on = walking();
        if (on && under()) walked(on, to);
        return;
      }
      if (!on?.sheet) return;
      since++;
      if (since === DONE) stood = g.frame;
      if (since > DONE && g.frame !== stood) { // (the world goes on: it has them again)
        [on, since] = [null, -1];
        return;
      }
      if (since === DONE) views.atRest(time, () => there(on!, to, 'stands'));
      else if (since > DONE && (since - DONE) % AGAIN === 1) there(on, to, 'arrived');
    },
  };
}
