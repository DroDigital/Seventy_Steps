/**
 * The dungeons' doors, drawn and moved (round 27; data/doors.ts, render/doorShapes.ts): each stands
 * closed in its doorway (some a little ajar) and opens as the investigator, or any foe, comes
 * near, swinging away from whoever opened it, and closes again behind them. A door is made only
 * while the camera is within reach of it. A door never stops a body: the doorway stays clear
 * (world/dungeonParts.ts), so nothing is caught, the audits' walks stand, and a foe in the
 * way is passed through as a door opens in front of it. 2026-12-15: a drape is not drawn aside as one nears: it hangs as cloth
 * (render/curtainCloth.ts) and whoever walks through it pushes it aside, parting its two leaves about them. Render only.
 */

import * as THREE from 'three';
import type { DoorKind, DoorLook } from '../data/doors';
import { CURTAIN } from '../data/curtainTuning';
import { DOOR_GAIN, doorSound, materialOf } from '../data/doorSounds';
import { SIM } from '../data/tuning';
import { isAbsent, isUnseen, type Game } from '../systems/components';
import { gatePlan, type DoorSpec } from '../world/gatePlan';
import { worldLayout } from '../world/placements';
import type { GameAudio } from './audio/gameAudio';
import { hangCloth, stepCloth, type Cloth, type ClothBody } from './curtainCloth';
import { clothGeometry, layCloth } from './curtainMesh';
import { doorParts, drapeColours } from './doorShapes';
import { casting } from './moonShadow';

const MAKE = 70; // metres: nearer than this a door is made...
const KEEP = 100; // ...and farther than this it is put away
const SWING = 1.6; // radians a leaf opens
/** Metres at which it begins to open, and how long (seconds) it takes. */
export const DOOR_KINDS: Readonly<Record<DoorKind, { reach: number; seconds: number }>> = {
  plank: { reach: 4.2, seconds: 0.8 },
  grille: { reach: 4.2, seconds: 0.6 },
  slab: { reach: 6.5, seconds: 1.5 },
  membrane: { reach: 4.2, seconds: 1.1 },
  curtain: { reach: 3.4, seconds: 0.6 },
};
const DOOR_RANGE = 24; // metres a door is heard from (a room or two off: the walls between are not heard through, but the next room's door is)
const HOLD = 2; // metres farther a door stays open once it is

interface Door {
  spec: DoorSpec;
  group: THREE.Group | null;
  leaves: [THREE.Group, THREE.Group] | null;
  open: number; // 0 shut .. 1 open
  touched: boolean; // approached: an ajar door shuts from then on
  sign: 1 | -1; // which way it swings
  wasShut: boolean;
  quiet: number; // seconds until it may sound again
  dir: -1 | 0 | 1; // the way it moved last frame: a swing's sound is made as one begins, and again if it turns
  cloths: { cloth: Cloth; geo: THREE.BufferGeometry }[] | null; // a drape's two leaves (2026-12-15)
  brushed: boolean; // a body was in the drape last frame (its sound is made as one first pushes into it)
}

/** A body near the doors, in the world: its feet, radius, height and motion. */
interface Mover {
  x: number;
  y: number;
  z: number;
  r: number;
  h: number;
  vx: number;
  vz: number;
}

/** How open a door wants to be: wide when someone is within `reach` (farther than that, while it is open), else shut, or ajar until first approached. */
export function wantOpen(d: { ajar: boolean; touched: boolean }, nearest: number, reach: number, isOpen: boolean): number {
  if (nearest < (isOpen ? reach + HOLD : reach)) return 1;
  return d.ajar && !d.touched ? 0.35 : 0;
}

/** Keep the opening clear even on a sprint, a slow frame or arrival beside a newly streamed door. */
export function minimumOpen(distance: number, reach: number, width: number): number {
  const clearAt = width / 2 + 0.5; // a leaf's sweep and room for the approaching body
  return THREE.MathUtils.smoothstep(reach - distance, 0, reach - clearAt);
}

/** The pose of a door's leaves at `open`, for its look. Pure. */
export function pose(look: DoorLook, open: number, sign: 1 | -1, height: number, width: number, time: number): { left: THREE.Euler; right: THREE.Euler; scaleX: number; scaleZ: number; lift: number; slide: number } {
  const swing = look.kind === 'plank' || look.kind === 'grille' ? open * SWING * sign : 0;
  const draw = look.kind === 'membrane' ? 1 - 0.86 * open : 1; // (a drape is cloth, pushed aside by a body: render/curtainCloth.ts)
  return {
    left: new THREE.Euler(0, swing, 0), right: new THREE.Euler(0, -swing, 0),
    scaleX: draw, scaleZ: look.kind === 'membrane' ? 1 + 0.07 * Math.sin(time * 1.6) : 1,
    lift: look.kind === 'slab' && !look.slide ? -open * (height + 0.3) : 0,
    slide: look.kind === 'slab' && look.slide ? open * (width + 0.5) : 0,
  };
}

export interface DoorViews {
  update(camera: THREE.Camera, time: number, hidden: boolean): void;
}

export function createDoors(scene: THREE.Scene, g: Game, audio: GameAudio): DoorViews {
  const doors: Door[] = gatePlan(worldLayout()).doors.map((spec) => ({ spec, group: null, leaves: null, open: spec.ajar ? 0.35 : 0, touched: false, sign: 1, wasShut: true, quiet: 0, dir: 0, cloths: null, brushed: false }));
  let last = -1;

  const make = (d: Door): void => {
    const { spec } = d;
    const parts = doorParts(spec.look, spec.width, spec.height);
    const group = new THREE.Group();
    group.position.set(spec.x, spec.y, spec.z);
    group.rotation.y = spec.yaw;
    const leaf = (part: { geo: THREE.BufferGeometry; glow?: THREE.BufferGeometry }, x: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.x = x;
      pivot.add(casting(new THREE.Mesh(part.geo, parts.solid)));
      if (part.glow) pivot.add(new THREE.Mesh(part.glow, parts.shine));
      group.add(pivot);
      return pivot;
    };
    const slab = spec.look.kind === 'slab';
    d.leaves = [leaf(parts.left, slab ? 0 : -spec.width / 2), leaf(parts.right, spec.width / 2)];
    if (spec.look.kind === 'curtain') d.cloths = hangDrape(spec, group, parts.solid);
    if (slab) d.leaves[1].visible = false;
    if (parts.frame) group.add(casting(new THREE.Mesh(parts.frame, parts.solid)));
    scene.add(group);
    d.group = group;
  };
  const drop = (d: Door): void => {
    if (d.group) scene.remove(d.group); // its geometry and materials are shared, so nothing is disposed...
    for (const c of d.cloths ?? []) c.geo.dispose(); // ...but a drape's cloth, its own
    d.group = d.leaves = d.cloths = null;
  };

  /** The sound of a door going `swing` seconds, opening or closing, where it stands. */
  const sound = (d: Door, swing: number, closing: boolean): void => {
    const { spec } = d;
    const at = { x: spec.x, y: spec.y + spec.height * 0.5, z: spec.z };
    const made = doorSound(spec.look, swing, closing, Math.random);
    const gain = DOOR_GAIN[materialOf(spec.look)];
    const key = `door:${materialOf(spec.look)}:${closing ? 'close' : 'open'}`;
    audio.recipe(key, made.sound, { at, range: DOOR_RANGE, gain, vary: 0.5, fit: swing }); // (a recording of the door, once there is one, is played to last the swing)
    if (!audio.recordedFor(key)) for (const u of made.under) audio.sampleAt(u.set, at, { gain: u.gain * gain, pitch: u.pitch, range: DOOR_RANGE, delay: u.at }); // (and brings its own stop)
  };

  return {
    update(camera, time, hidden) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const c = g.ecs.c;
      const me = c.transform.get(g.player.id)?.pos;
      const movers: Mover[] = []; // who may open a door: anything awake that is about
      for (const [e, br] of c.brain) {
        const p = c.transform.get(e)?.pos;
        if (p && br.state !== 'hidden' && !c.dead.has(e) && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < MAKE + 20 && present(g, e)) movers.push(moverOf(g, e));
      }
      if (me && present(g, g.player.id)) movers.push(moverOf(g, g.player.id));
      const mate = g.coop?.seat.id; // (the companion has no brain: it walks through as the investigator does)
      if (mate !== undefined && mate !== g.player.id && c.transform.has(mate) && present(g, mate)) movers.push(moverOf(g, mate));
      for (const d of doors) {
        const { spec } = d;
        const far = Math.hypot(spec.x - camera.position.x, spec.z - camera.position.z);
        if (hidden || far > KEEP) {
          if (d.group) drop(d);
          continue;
        }
        if (!d.group) {
          if (far > MAKE) continue;
          make(d);
        }
        if (d.cloths) { // a drape: its cloth stepped among the bodies by it, and a rustle as one first pushes into it
          const bodies = movers.map((m) => inFrame(spec, m));
          let touched: boolean | null = null; // (null: no step was taken this frame, at a high frame rate; the touch is as it was)
          for (const { cloth, geo } of d.cloths) {
            const was = cloth.awake < CURTAIN.rest;
            const t = stepCloth(cloth, bodies, dt, time);
            if (t !== null) touched = touched || t;
            if (t !== null && (was || cloth.awake < CURTAIN.rest)) layCloth(geo, cloth); // (whenever it stepped, the step it fell asleep on too)
          }
          touched ??= d.brushed;
          if (touched && !d.brushed && d.quiet <= 0) {
            d.quiet = 0.8;
            sound(d, DOOR_KINDS.curtain.seconds, false);
          }
          d.brushed = touched;
          d.quiet -= dt;
          continue;
        }
        const k = DOOR_KINDS[spec.look.kind];
        let near = Infinity;
        for (const m of movers) near = Math.min(near, Math.hypot(m.x - spec.x, m.z - spec.z));
        const want = wantOpen({ ajar: spec.ajar, touched: d.touched }, near, k.reach, d.open > 0.5);
        if (want === 1 && near < k.reach) d.touched = true;
        if (want > 0 && d.open < 0.05 && me) { // it begins to open: away from the investigator
          const [nx, nz] = [Math.sin(spec.yaw), Math.cos(spec.yaw)];
          d.sign = (me.x - spec.x) * nx + (me.z - spec.z) * nz > 0 ? 1 : -1;
        }
        const was = d.open;
        d.open += Math.sign(want - d.open) * Math.min(Math.abs(want - d.open), dt / k.seconds);
        d.open = Math.max(d.open, minimumOpen(near, k.reach, spec.width));
        d.quiet -= dt;
        const dir = Math.sign(d.open - was) as -1 | 0 | 1;
        if (dir !== 0 && dir !== d.dir && d.quiet <= 0) { // a swing begins (or turns): its sound is made for the swing it has to go, and heard where the door stands
          const swing = Math.abs(want - was) * k.seconds;
          if (swing >= 0.2) {
            d.quiet = 0.4;
            sound(d, swing, dir < 0);
          }
        }
        d.dir = dir;
        const p = pose(spec.look, d.open, d.sign, spec.height, spec.width, time);
        const [l, r] = d.leaves!;
        l.rotation.copy(p.left);
        r.rotation.copy(p.right);
        for (const leaf of [l, r]) leaf.scale.set(p.scaleX, 1, p.scaleZ);
        if (spec.look.kind === 'slab') {
          l.position.set(p.slide, p.lift, 0);
          l.rotation.z = spec.look.tilt ?? 0;
        }
      }
    },
  };
}

/** Whether a body is there to be felt: not away, and not unseen (a drape parting for Dunwich's horror would give it away, as the grass would). */
const present = (g: Game, e: number): boolean => !isAbsent(g, e) && !isUnseen(g, e);

/** A body as the doors see it: where it stands, how broad and tall it is, and how it moves (metres a second, over its last step). */
function moverOf(g: Game, e: number): Mover {
  const c = g.ecs.c;
  const tr = c.transform.get(e)!;
  const body = c.body.get(e);
  const [dx, dz] = [tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z];
  const leap = Math.hypot(dx, dz) > 2; // (a journey's jump is no motion)
  return { x: tr.pos.x, y: tr.pos.y, z: tr.pos.z, r: Math.min(1.2, body?.radius ?? 0.4), h: body?.height ?? CURTAIN.stand, vx: leap ? 0 : dx * SIM.hz, vz: leap ? 0 : dz * SIM.hz };
}

/** A body in a doorway's frame (x across, y up from its floor, z through; the door's group is turned by its yaw). */
export function inFrame(spec: { x: number; y: number; z: number; yaw: number }, m: Mover): ClothBody {
  const [cos, sin] = [Math.cos(spec.yaw), Math.sin(spec.yaw)];
  const [dx, dz] = [m.x - spec.x, m.z - spec.z];
  return { x: cos * dx - sin * dz, y: m.y - spec.y, z: sin * dx + cos * dz, r: m.r, h: m.h, vx: cos * m.vx - sin * m.vz, vz: sin * m.vx + cos * m.vz };
}

/** A drape's two leaves hung in its doorway's group, each from its jamb to the middle, drawn back toward the jamb if it was left ajar. */
function hangDrape(spec: DoorSpec, group: THREE.Group, material: THREE.Material): { cloth: Cloth; geo: THREE.BufferGeometry }[] {
  const { tone, trim } = drapeColours(spec.look);
  const half = spec.width / 2;
  const top = spec.height - CURTAIN.hang;
  return ([-1, 1] as const).map((s) => {
    const cloth = hangCloth(s * half, s * CURTAIN.gap / 2, top, half, spec.ajar ? CURTAIN.gather : 1);
    const geo = clothGeometry(cloth, tone, trim);
    group.add(new THREE.Mesh(geo, material));
    return { cloth, geo };
  });
}
