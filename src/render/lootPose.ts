/**
 * The loot's own life on the ground (2026-12-10; render only): the casket's lid breathes on its hinge and now and then heaves, its light
 * surging and its padlock swinging, while motes climb out of it and fade; the shard turns over it with its chips; a glint runs along the
 * cartridges' noses; oil gathers at a fallen bottle's lip, drops and rings its pool; the keepsake stirs and lifts its lid a crack on a seam
 * of warm light; a Silver Vial hangs turning in its hoops, beating twice and
 * resting, and lets a drop fall now and then (2026-12-28); a light runs along a found blade. The containers never leave the ground. Everything is a function of time and of the figure's own phase, so it cannot drift with the frame rate, and no two finds
 * lying side by side keep step.
 */
import type * as THREE from 'three';
import { live, type Alive } from './errandCurios';
import type { Figure } from './figures';
import { ROUNDS } from './lootSupplies';
import { VIAL_HANG } from '../data/vialTuning';
import { bubbleAt, dripAt, heartbeat, VIAL } from './lootVial';
import { CASKET } from './lootCasket';

interface Rest { o: THREE.Object3D; x: number; y: number; z: number; rx: number; ry: number; rz: number }
type Parts = Record<string, Rest | undefined>;

const NAMES = ['casket-lid', 'casket-lock', 'cache-light', 'cache-orbit', 'casket-halo', 'shard-stone', 'shard-chips', 'ammo-gleam', 'oil-drip', 'oil-ripple', 'oil-gleam', 'errand-alive', 'keep-lid', 'keep-seam', 'keep-halo', 'vial-float', 'vial-arms', 'vial-core', 'vial-top', 'vial-hoop-0', 'vial-hoop-1', 'vial-drip', 'vial-ripple', 'vial-halo', 'arm-gleam'];
const RISE = Array.from({ length: CASKET.rise }, (_, i) => `casket-rise-${i}`);
const BUBBLES = Array.from({ length: VIAL.bubbles }, (_, i) => `vial-bubble-${i}`);
/** The front row of the cartridges, left to right: where the glint stops. */
const ROW = ROUNDS.filter(([, z]) => z < 0).map(([x]) => x).sort((a, b) => a - b);

function parts(f: Figure): Parts {
  const out: Parts = {};
  for (const name of [...NAMES, ...RISE, ...BUBBLES]) {
    const o = f.root.getObjectByName(name);
    if (o) out[name] = { o, x: o.position.x, y: o.position.y, z: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z };
  }
  return out;
}

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const HIDDEN = 1e-3;

/** A sharp swell now and then: 0 most of the time, rising to 1 once in a period of about 2π/`rate` seconds. */
export const heave = (time: number, rate: number, sharp = 14): number => Math.max(0, Math.sin(time * rate)) ** sharp;

/** Where a rising mote of the casket is at `time` (its group `i` of `n`): its height above the lip, its size and its turn. */
export function riseAt(i: number, n: number, time: number): { y: number; size: number; turn: number } {
  const u = (time * 0.3 + i / n) % 1;
  return { y: u * 0.62, size: Math.sin(Math.PI * u) ** 0.7, turn: time * 0.8 + i * 2.1 };
}

/** A find's own phase from where it lies (seconds, 0..17): two finds side by side never keep step, and a find and its taken copy always do. */
export const phaseAt = (p: { x: number; z: number }): number => (((Math.sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453) % 1 + 1) % 1) * 17;

/** Poses a find on the ground at `time` (seconds). */
export function poseGroundPickup(f: Figure, time: number): void {
  const p: Parts = (f.root.userData.loot ??= parts(f));
  const t = time + (f.root.userData.lootPhase ??= phaseAt(f.root.position)); // its own phase, by where it first lies, so the copy drawn in as it is taken keeps step
  const surge = heave(t, 0.55);
  const lid = p['casket-lid'];
  if (lid) lid.o.rotation.x = lid.rx + 0.035 * Math.sin(t * 1.3) - 0.16 * surge; // breathes on its hinge, and is thrown back as the light surges
  const lock = p['casket-lock'];
  if (lock) lock.o.rotation.set(lock.rx + 0.08 * Math.sin(t * 1.9), lock.ry, lock.rz + (0.14 + 0.25 * surge) * Math.sin(t * 2.7));
  const light = p['cache-light'];
  if (light) {
    light.o.scale.setScalar(1 + 0.035 * Math.sin(t * 2.3) + 0.14 * (surge + heave(t, 0.8, 12)));
    light.o.position.y = light.y + 0.012 * Math.sin(t * 1.1);
  }
  for (let i = 0; i < RISE.length; i++) {
    const r = p[RISE[i]];
    if (!r) continue;
    const m = riseAt(i, RISE.length, t);
    r.o.position.set(r.x + 0.03 * Math.sin(t * 0.9 + i), r.y + m.y, r.z + 0.03 * Math.cos(t * 0.7 + i));
    r.o.rotation.y = m.turn;
    r.o.scale.setScalar(Math.max(HIDDEN, m.size * (1 + 0.4 * surge)));
  }
  for (const name of ['casket-halo', 'keep-halo', 'vial-halo'] as const) {
    const h = p[name];
    if (!h) continue;
    const beat = name === 'vial-halo' ? 0.08 * heartbeat(t) : 0.04 * Math.sin(t * 1.45) + 0.08 * surge;
    h.o.scale.set(1 + beat, 1, 1 + beat);
    h.o.rotation.y = h.ry - t * 0.08;
  }
  const orbit = p['cache-orbit'];
  if (orbit) {
    orbit.o.rotation.y = orbit.ry + t * 0.42;
    orbit.o.position.y = orbit.y + 0.02 * Math.sin(t * 1.1 + 0.9);
  }
  const stone = p['shard-stone'];
  if (stone) {
    stone.o.rotation.set(stone.rx + 0.15 * Math.sin(t * 0.7), t * 0.6, stone.rz + 0.1 * Math.sin(t * 0.9));
    stone.o.position.y = stone.y + 0.035 * Math.sin(t * 1.3);
  }
  const chips = p['shard-chips'];
  if (chips) {
    chips.o.rotation.set(0.25 * Math.sin(t * 0.5), -t * 0.9, 0.2 * Math.cos(t * 0.6));
    chips.o.position.y = chips.y + 0.035 * Math.sin(t * 1.3 + 0.4);
  }
  ammo(p, t);
  oil(p, t);
  keepsake(p, t);
  const alive = p['errand-alive']; // what of a thing to be fetched is not quite still (errandCurios.ts)
  if (alive) live(alive.o.userData.way as Alive, alive.o, t);
  vial(p, t);
  blade(p, t);
}

/** The glint runs along the front row of cartridges, flaring at each nose, then rests. */
function ammo(p: Parts, t: number): void {
  const g = p['ammo-gleam'];
  if (!g || ROW.length === 0) return;
  const u = (t / 4.2) % 1;
  if (u > 0.62) return void g.o.scale.setScalar(HIDDEN);
  const s = (u / 0.62) * ROW.length;
  const i = Math.min(ROW.length - 1, Math.floor(s));
  g.o.position.set(ROW[i], g.y, -0.062);
  g.o.scale.setScalar(Math.max(HIDDEN, Math.sin(Math.PI * (s - i)) ** 2));
  g.o.rotation.y = t * 2;
}

/** A drop gathers at the fallen bottle's lip, falls and rings the pool; a catch of light on the standing one's shoulder. */
function oil(p: Parts, t: number): void {
  const [drip, ripple, gleam] = [p['oil-drip'], p['oil-ripple'], p['oil-gleam']];
  const u = (t / 2.6) % 1;
  if (drip) {
    if (u < 0.72) [drip.o.position.y, drip.o.scale.x, drip.o.scale.y, drip.o.scale.z] = [drip.y - 0.004 * (u / 0.72), 0.35 + 0.65 * (u / 0.72), 0.35 + 0.9 * (u / 0.72), 0.35 + 0.65 * (u / 0.72)];
    else if (u < 0.82) {
      const k = (u - 0.72) / 0.1;
      drip.o.position.y = drip.y - 0.004 - (drip.y - 0.008) * k * k;
      drip.o.scale.set(0.9, 1.4, 0.9);
    } else drip.o.scale.setScalar(HIDDEN);
  }
  if (ripple) {
    const k = (u - 0.82) / 0.18;
    ripple.o.visible = k >= 0;
    ripple.o.scale.set(0.3 + 2.2 * k, 1, 0.3 + 2.2 * k);
  }
  if (gleam) gleam.o.scale.setScalar(Math.max(HIDDEN, 0.25 + 0.75 * heave(t, 0.9, 10)));
}

/** The keepsake stirs: its lid lifts a crack and rattles down on a seam of warm light. */
function keepsake(p: Parts, t: number): void {
  const [lid, seam] = [p['keep-lid'], p['keep-seam']];
  const stir = heave(t + 2, 0.75, 10);
  if (lid) lid.o.rotation.x = lid.rx - 0.13 * stir - 0.02 * stir * Math.max(0, Math.sin(t * 31));
  if (seam) seam.o.scale.set(1, 0.4 + 2.4 * stir, 1);
}

/** How a Silver Vial hangs at its own time `t`: metres from its height, how far it leans to either side, and how far round it has turned. */
export function hangAt(t: number): { y: number; x: number; z: number; turn: number } {
  const w = VIAL_HANG.bobHz * Math.PI * 2;
  return {
    y: VIAL_HANG.bob * (0.8 * Math.sin(t * w) + 0.35 * Math.sin(t * w * 0.37 + 1.3)),
    x: VIAL_HANG.lean * Math.sin(t * w * 0.62 + 0.8),
    z: VIAL_HANG.lean * Math.cos(t * w * 0.47),
    turn: t * VIAL_HANG.turn + 0.35 * Math.sin(t * w * 0.5), // it quickens and lingers
  };
}

/** The vial hangs, leans and turns; its Reagent keeps level and beats, the arms take hold at each beat, bubbles climb, the hoops go round each their own way, and a drop falls. */
function vial(p: Parts, t: number): void {
  const float = p['vial-float'];
  if (!float) return;
  const [h, b] = [hangAt(t), heartbeat(t)];
  float.o.position.set(float.x, float.y + h.y, float.z);
  float.o.rotation.set(h.x, h.turn, h.z, 'XZY');
  float.o.scale.setScalar(1);
  const grip = p['vial-arms'];
  if (grip) {
    const squeeze = 1 + 0.025 * Math.sin(t * 1.1) - 0.05 * b;
    grip.o.scale.set(squeeze, 1 + 0.02 * b, squeeze);
    grip.o.rotation.y = 0.07 * Math.sin(t * 0.8) + 0.05 * b;
  }
  const core = p['vial-core'];
  if (core) {
    core.o.scale.set(1 + 0.45 * b, 1 + 0.2 * b, 1 + 0.45 * b);
    core.o.rotation.y = t * 0.7;
  }
  const top = p['vial-top'];
  if (top) { // level, whichever way the glass leans: the lean is taken back out of it, seen from inside the turn
    const [s, c] = [Math.sin(h.turn), Math.cos(h.turn)];
    top.o.rotation.set(-(h.x * c - h.z * s) * 1.25, 0, -(h.x * s + h.z * c) * 1.25);
  }
  for (let i = 0; i < BUBBLES.length; i++) {
    const r = p[BUBBLES[i]];
    if (!r) continue;
    const at = bubbleAt(i, t);
    r.o.position.set(r.x * (1 - 0.3 * at.y / 0.2) + 0.006 * Math.sin(t * 5 + i), r.y + at.y, r.z * (1 - 0.3 * at.y / 0.2));
    r.o.scale.setScalar(Math.max(HIDDEN, at.size));
  }
  p['vial-hoop-0']?.o.rotation.set(1.12 + 0.16 * Math.sin(t * 0.43), t * 0.62, 0.2 * Math.sin(t * 0.31), 'YXZ');
  p['vial-hoop-1']?.o.rotation.set(-0.98 + 0.14 * Math.cos(t * 0.37), -t * 0.47, 0.22 * Math.cos(t * 0.29), 'YXZ');
  for (const k of ['vial-hoop-0', 'vial-hoop-1'] as const) p[k]?.o.scale.setScalar(1);
  const d = dripAt(t);
  const off = hangAt(t - d.since); // where the needle's point was as the drop let go: it falls straight, and the vial swings on
  const [dx, dz] = [-off.z * VIAL.needle, off.x * VIAL.needle];
  const drip = p['vial-drip'];
  if (drip) {
    const from = drip.y + off.y;
    drip.o.position.set(dx, from + (VIAL.floor - from) * d.fall, dz);
    if (d.ring >= 0) drip.o.scale.setScalar(HIDDEN);
    else drip.o.scale.set(0.2 + 0.8 * d.swell, (0.2 + 0.8 * d.swell) * (1 + 0.8 * d.fall), 0.2 + 0.8 * d.swell);
  }
  const ripple = p['vial-ripple'];
  if (ripple) { // it runs out until it is taken up by the ring that lies there
    ripple.o.position.set(dx, ripple.y, dz);
    ripple.o.scale.set(...((d.ring < 0 || d.ring > 0.98 ? [HIDDEN, 1, HIDDEN] : [0.3 + 3.7 * Math.sqrt(d.ring), 1, 0.3 + 3.7 * Math.sqrt(d.ring)]) as [number, number, number]));
  }
}

/** A light runs the length of a found weapon, then rests. */
function blade(p: Parts, t: number): void {
  const g = p['arm-gleam'];
  if (!g) return;
  const [a, b] = (g.o.userData.run as [number, number] | undefined) ?? [g.x, g.x];
  const u = (t / 5) % 1;
  if (u > 0.45) return void g.o.scale.setScalar(HIDDEN);
  const k = u / 0.45;
  g.o.position.x = a + (b - a) * smooth(k);
  g.o.scale.setScalar(Math.max(HIDDEN, Math.sin(Math.PI * k)));
  g.o.rotation.y = t * 3;
}
