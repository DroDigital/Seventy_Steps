/**
 * The gates' veils (round 60: asked, "all traversable portals ... feature more ambitious, visually compelling animations
 * that enhance aesthetic appeal"; made anew 2026-12-24: "make every portal look significantly better"; docs/PORTALS.md). Each is a window
 * onto the land its gate opens on (render/shaders/portal.ts), in the shape of its frame's opening (render/gateOpenings.ts), with the far
 * realm's mist over it, which draws back from the heart as the investigator comes near. It lights the frame, the ground and the mist about it in the colours of
 * the land beyond, and that land's own air blows out over the threshold (render/portalAir.ts). Stepping in (`GateEntering`), its rim blazes, the land beyond it
 * comes clear to the stone, and the motes are torn in after them; coming through (a gate's `Travelled`), once the veil over the journey lifts, the
 * twin's veil bursts outward and motes blow out of it. Between the two the water draws the same window on (`pane`, `seenBeyond`: render/deep). Read-only on the simulation.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { isGateFrame, GATE_FRAME } from '../data/gateFrames';
import { LOOKS } from '../data/looks';
import { PORTAL } from '../data/portalTuning';
import { gatePlace } from '../systems/checkpoints';
import type { Game } from '../systems/components';
import type { Pane, PaneLight } from './deep/gate';
import { carriedLight } from './flashLights';
import { createPacedClock, type PacedClock } from './pacedClock';
import { ANOMALY, luma, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import { createPortalAir } from './portalAir';
import { openingOf, outlineTexture } from './portalOutline';
import { portalWindow } from './portalWindow';
import { PORTAL_FRAG, PORTAL_VERT } from './shaders/portal';
import type { StepThrough } from './stepThrough';
import { worldUniforms } from './worldMaterial';

export { PORTAL };

export interface PortalViews {
  /** `time`: render seconds; `eye`: the camera; `veiled`: a journey's veil covers the screen (an arrival's burst waits for it to lift). */
  update(time: number, eye: THREE.Vector3, veiled: boolean): void;
  /** How the window of gate `id` is by now (null: it is not there). */
  pane(id: string): Pane | null;
}

interface View {
  gate: string;
  region: string; // the realm beyond
  root: THREE.Group;
  mat: THREE.ShaderMaterial;
  wake: number; // 0 asleep .. 1 wide awake
  seen: number; // 0 .. 1: how far the picture of the land beyond has come in
  pull: { at: number; seconds: number } | null; // stepped into: it blazes until they are through
  push: { at: number } | null; // come through: it bursts outward (`at` NaN: once the journey's veil lifts)
  motes: number; // owed, fractional
  turn: PacedClock; // how far its arms have gone round
  lamp: Rgb;
  light: Rgb; // what it lights the world with
}

const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const v3 = (c: Rgb): THREE.Vector3 => new THREE.Vector3(...c);
const full = (c: Rgb, to = 1): Rgb => scaleRgb(c, to / Math.max(c[0], c[1], c[2], 0.05));

/** The colours of the realm beyond gate `id`: its sky, brought to one brightness so it reads as light and no realm's blows out, its lamps, its mist, and the light the gate gives: the sky's and the lamps' together, paled, so it colours what it falls on and dyes nothing. */
function beyond(id: string): { region: string; sky: Rgb; lamp: Rgb; mist: Rgb; light: Rgb } {
  const region = gatePlace(gatePlace(id)?.to ?? '')?.region ?? 'hub';
  const look = LOOKS[region] ?? LOOKS.hub;
  const sky = full(mixRgb(look.zenith, look.horizon, 0.55), 0.8);
  const lamp = mixRgb(look.grade[3], look.accents[0], 0.25);
  const light = mixRgb(full(mixRgb(look.horizon, look.mist, 0.4)), full(lamp), 0.35);
  return { region, sky, lamp, mist: full(look.mist, 0.62), light: scaleRgb(mixRgb(light, [1, 1, 1], 0.12), 0.7 / Math.max(luma(light), 0.25)) };
}

/** What the window of gate `id` is lit by. */
export function seenBeyond(id: string): PaneLight {
  const { sky, lamp, mist } = beyond(id);
  return { sky, lamp, mist, edge: ANOMALY.purple };
}

/** `step`: who goes through, for the windows to show (stepThrough.ts). */
export function createPortalViews(scene: THREE.Scene, g: Game, particles: Particles, step: Pick<StepThrough, 'through'>): PortalViews {
  const views = new Map<Entity, View>();
  const byGate = new Map<string, View>();
  const air = createPortalAir(particles);
  const panes = new Map<string, { geo: THREE.PlaneGeometry; box: THREE.Vector4; tex: THREE.DataTexture }>();
  const nothing = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  let last = 0;

  /** The pane of a frame's opening, and the outline it is cut by: made once a frame. */
  function paneOf(frame: string): { geo: THREE.PlaneGeometry; box: THREE.Vector4; tex: THREE.DataTexture } {
    let p = panes.get(frame);
    if (!p) {
      const f = openingOf(isGateFrame(frame) ? frame : 'miskatonic');
      const geo = new THREE.PlaneGeometry(f.w, f.h).translate(f.x0 + f.w / 2, f.y0 + f.h / 2, 0);
      panes.set(frame, (p = { geo, box: new THREE.Vector4(f.x0, f.y0, 1 / f.w, 1 / f.h), tex: outlineTexture(f) }));
    }
    return p;
  }

  function build(e: Entity, gate: string): View {
    const tr = g.ecs.c.transform.get(e)!;
    const root = new THREE.Group();
    root.position.set(tr.pos.x, tr.pos.y, tr.pos.z);
    root.rotation.y = tr.yaw;
    const { region, sky, lamp, mist, light } = beyond(gate);
    const pane = paneOf(GATE_FRAME[gate] ?? 'miskatonic');
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...worldUniforms, uTime: { value: 0 }, uTurn: { value: 0 }, uWake: { value: 0 }, uFlare: { value: 0 }, uTouch: { value: 0 }, uBurst: { value: 0 }, uSeen: { value: 0 },
        uSky: { value: v3(sky) }, uLamp: { value: v3(lamp) }, uMist: { value: v3(mist) }, uEdge: { value: v3(ANOMALY.purple) },
        uBody: { value: new THREE.Vector3() }, uOutline: { value: pane.box }, tOutline: { value: pane.tex }, tView: { value: nothing }, ...step.through(gate),
      },
      vertexShader: PORTAL_VERT,
      fragmentShader: PORTAL_FRAG,
      side: THREE.DoubleSide,
    });
    root.add(new THREE.Mesh(pane.geo, mat));
    scene.add(root);
    return { gate, region, root, mat, wake: 0, seen: 0, pull: null, push: null, motes: 0, turn: createPacedClock(), lamp, light };
  }

  function sync(): void {
    for (const [e, t] of g.ecs.c.gate) {
      if (views.has(e) || !g.ecs.c.transform.has(e)) continue;
      const v = build(e, t.id);
      views.set(e, v);
      byGate.set(t.id, v);
    }
  }

  /** A point on the veil, `across` and `up` from its foot's middle, `out` metres in front of it. */
  const on = (v: View, across: number, up: number, out = 0): { x: number; y: number; z: number } => {
    const [p, yaw] = [v.root.position, v.root.rotation.y];
    return { x: p.x + Math.cos(yaw) * across + Math.sin(yaw) * out, y: p.y + up, z: p.z - Math.sin(yaw) * across + Math.cos(yaw) * out };
  };
  /** Where a point of the world is in the gate's own frame: across, and out in front of it. */
  const off = (v: View, x: number, z: number): [across: number, out: number] => {
    const [dx, dz, yaw] = [x - v.root.position.x, z - v.root.position.z, v.root.rotation.y];
    return [Math.cos(yaw) * dx - Math.sin(yaw) * dz, Math.sin(yaw) * dx + Math.cos(yaw) * dz];
  };
  const heartOf = (v: View): { x: number; y: number; z: number } => on(v, 0, PORTAL.heart);

  /** A mote drawn in to the heart from about the frame (`k`: how hard), or blown out of it (negative): on past those come through, who stand facing away from it, into their sight. */
  function mote(v: View, k: number): void {
    const h = heartOf(v);
    const a = Math.random() * Math.PI * 2;
    const r = rand(1.9, 3.0) * (k < 0 ? 0.15 : 1);
    const from = on(v, Math.cos(a) * r, PORTAL.heart + Math.sin(a) * r, rand(0.15, 1.1) * (Math.random() < 0.5 ? -1 : 1));
    const life = rand(0.9, 1.5) / (1 + Math.abs(k) * 0.4);
    const out = k < 0;
    const spill = on(v, Math.cos(a) * r * 4, PORTAL.heart + Math.sin(a) * r * 3 + rand(0, 1.2), rand(5, 9));
    const [tx, ty, tz] = out ? [spill.x, spill.y, spill.z] : [h.x, h.y, h.z];
    particles.spawn({
      ...from, vx: (tx - from.x) / life, vy: (ty - from.y) / life, vz: (tz - from.z) / life,
      life, size: rand(0.035, 0.085) * (1 + Math.abs(k) * 0.4), grow: out ? 0.8 : 0.2, color: mixRgb(v.lamp, [1, 1, 1], rand(0.2, 0.7)), colorEnd: ANOMALY.purple,
      glow: true, alpha: 0.95, drag: out ? 1.2 : 0, shape: Math.random() < 0.45 ? 'streak' : 'disc', stretch: 0.1, hold: 0.5,
    });
  }
  /** A flare's ring of light at the heart, opening. */
  const ring = (v: View, big: number): void => void particles.spawn({ ...heartOf(v), life: 0.7, size: 0.6 * big, grow: 5, color: v.lamp, colorEnd: ANOMALY.purple, glow: true, shape: 'ring', thick: 0.1, alpha: 0.9 });

  g.events.on('GateEntering', ({ gate, frames }) => {
    const v = byGate.get(gate);
    if (!v) return;
    v.pull = { at: NaN, seconds: frames / 60 };
    for (let i = 0; i < PORTAL.burst; i++) mote(v, 2);
  });
  g.events.on('Travelled', ({ via, to }) => {
    const v = via === 'gate' ? byGate.get(to) : undefined;
    for (const x of views.values()) x.pull = null; // through
    if (v) [v.push, v.wake] = [{ at: NaN }, 1];
  });

  return {
    update(time, eye, veiled) {
      sync();
      const dt = Math.min(0.1, Math.max(0, time - last));
      last = time;
      const me = g.ecs.c.transform.get(g.player.id)?.pos;
      for (const v of views.values()) {
        const p = v.root.position;
        const u = v.mat.uniforms;
        v.root.visible = p.distanceTo(eye) < PORTAL.reach;
        if (!v.root.visible) continue;
        const picture = portalWindow(v.gate); // the land beyond, asked for as one comes within sight of the gate
        if (picture) {
          u.tView.value = picture;
          v.seen = veiled ? 1 : Math.min(1, v.seen + dt * 0.8);
        }
        const d = me ? Math.hypot(me.x - p.x, me.z - p.z) : Infinity;
        const want = Math.min(1, Math.max(0, (PORTAL.wake[1] - d) / (PORTAL.wake[1] - PORTAL.wake[0])));
        v.wake += Math.sign(want - v.wake) * Math.min(Math.abs(want - v.wake), dt * PORTAL.ease);
        let [flare, touch, burst] = [0, 0, 0];
        if (v.pull) {
          if (Number.isNaN(v.pull.at)) v.pull.at = time;
          flare = Math.min(1.4, ((time - v.pull.at) / v.pull.seconds) * 1.4);
          touch = (time - v.pull.at) * PORTAL.touch;
          v.motes += dt * PORTAL.motes * 2.5;
          for (; v.motes >= 1; v.motes--) mote(v, 2);
        }
        if (v.push && !veiled) {
          if (Number.isNaN(v.push.at)) {
            v.push.at = time;
            for (let i = 0; i < PORTAL.burst; i++) mote(v, -2);
            ring(v, 1.6);
          }
          const t = (time - v.push.at) / PORTAL.out;
          flare = Math.max(flare, 1.3 * Math.max(0, 1 - t) ** 2);
          burst = Math.min(1, t * 1.8);
          if (t >= 1) v.push = null;
        }
        [u.uTime.value, u.uWake.value, u.uFlare.value, u.uTouch.value, u.uBurst.value, u.uSeen.value] = [time, v.wake, flare, touch, burst, v.seen];
        u.uTurn.value = v.turn(time, PORTAL.turn.asleep + PORTAL.turn.awake * v.wake + PORTAL.turn.flare * flare);
        if (me) {
          const [across, out] = off(v, me.x, me.z);
          u.uBody.value.set(across, me.y - p.y + 1.1, Math.max(0, 1 - Math.abs(out) / 3) * Math.max(0, 1 - Math.max(0, Math.abs(across) - 1.6) / 1.5));
        }
        // What it lights: from out of the pane, on the side it is seen from; it breathes slowly, and leaps as one goes through
        const side = off(v, eye.x, eye.z)[1] < 0 ? -1 : 1;
        const breath = 1 + 0.07 * Math.sin(time * 1.3 + p.x) + 0.05 * Math.sin(time * 3.1 + p.z);
        const l = PORTAL.light;
        carriedLight(`gate:${v.gate}`, on(v, 0, l.up, l.out * side), v.light, (l.asleep + (l.awake - l.asleep) * v.wake + l.flare * flare) * breath, l.range * (1 + 0.25 * Math.min(1, flare)));
        air.update(v.region, dt, v.wake, flare, (across, up, out) => on(v, across, up, out * side), v.root.rotation.y + (side < 0 ? Math.PI : 0), p.y);
        if (v.pull || v.wake < 0.15) continue;
        v.motes += dt * PORTAL.motes * v.wake * v.wake;
        for (; v.motes >= 1; v.motes--) mote(v, 1);
      }
    },
    pane(id) {
      const u = byGate.get(id)?.mat.uniforms;
      if (!u) return null;
      const { x, y, z } = u.uBody.value as THREE.Vector3;
      return { time: u.uTime.value, turn: u.uTurn.value, wake: u.uWake.value, flare: u.uFlare.value, touch: u.uTouch.value, seen: u.uSeen.value, body: [x, y, z] };
    },
  };
}
