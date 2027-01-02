/**
 * The world's lights (playtest round 5): every street lamp, fire, torch and lit window that the
 * chunk and dungeon builders report (propMeshes.ts, siteMeshes.ts) is a light spot. Each frame the
 * nearest become the shader's point lights (LAMPS_GLSL), easing to nothing toward the edge of the
 * chosen set so none pops as another takes its place; flames waver. Every spot within reach also
 * wears a soft additive halo (halos.ts), so lights glow through the dark as lights should. The
 * investigator's lantern wears one too. Round 22: `lightAt` tells the simulation how well lit the
 * ground is at a point (the mind mends faster in lamplight; sanity.ts), by the same spots. Round 37:
 * lights beyond a wall stay out (lightSight.ts). Lighting follows the investigator's chest while
 * halo visibility follows the camera: orbiting behind a pillar must not put out a whole room.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { MOON_PANE } from '../data/moonlight';
import { DUNGEON_LIGHT, LAMP_SHADOWS, LIGHTS, SANITY, type LightDef, type LightKind } from '../data/tuning';
import type { CollisionWorld } from '../world/colliders';
import { HEARTH } from '../data/lightSounds';
import { beginHeard, pushHeard } from './audio/heardLights';
import { createEmberBeds } from './emberBed';
import { dance, warmth, wavering } from './flameLight';
import { bedOf, burnsAt, type Burns, footOf, heartOf, layFlames } from './fireSeat';
import { HUE_LIGHT, type FlameHue } from './flameRamp';
import { movedPoint, type Move } from './motion';
import { createFlames } from './flames';
import { createHalos } from './halos';
import { KEY_LIGHT, layFlashes } from './flashLights';
import { createLampTurns } from './lampTurns';
import { kindled } from './looseFires';
import type { Collider } from '../world/colliders';
import { createLightSight, type Home } from './lightSight';
import { MOON_IN } from './moonIn';
import { lampTint } from './lampTint';
import { paneLit } from './paneLife';
import { lightSeed, stairDim, stairFlame, stairWaver } from './stairLights';
import { LAMP_SLOTS } from './shaders/world';
import { worldUniforms } from './worldMaterial';
import { gutterAt } from './blastWaves';

import type { KeySpot } from './keyLights';
import type { Caster } from './lampShadows';

/** How the moon comes in through a window (data/moonlight.ts MOON_PANE). */
export interface Pour {
  readonly in: readonly [x: number, z: number]; // the way the window looks into its room, of length 1
  readonly aside: number; // metres the light goes to the side for each it goes in (toward the left hand of one who looks in with it)
  readonly half: readonly [breadth: number, height: number]; // of the pane: half of each
  readonly round: boolean; // its head
  readonly slats: boolean; // it is boarded up, or a blind is down: the light comes between them
  readonly share: number; // of the whole moon, what this window lets in
}

export interface LightSpot {
  x: number;
  y: number;
  z: number;
  kind: LightKind;
  mendsSanity?: boolean; // defaults to the light kind's recovery rule
  halo?: number;
  haloGain?: number;
  gain?: number; // a light that comes and goes (pharaohLights.ts): its share of its kind's strength
  /** A lit window's pane (playtest round 13: its glow hung half a metre before the window, where the light is cast from): the glow sits on the glass, and fades as the window is seen edge on. */
  glass?: { x: number; y: number; z: number };
  pane?: number; // a lit window's seed: put out now and then, dimmed as someone passes (paneLife.ts; round 18)
  seat?: number; // the distance of its pixel flame's foot from the light (negative, under it), where its kind's `base` does not say
  stairs?: number; // on the Stairs of Slumber's descent, the share of it this light stands at: dimmed by its depth, its flame burning lower, and liable to gutter as the mind fails (render/stairLights.ts; rounds 105, 120)
  burns?: Burns; // what burns here where its kind does not say: a bowl of coals lit as a torch is, a candle's wick (render/fireSeat.ts)
  wicks?: readonly (readonly [number, number, number, number?])[]; // each of its small flames' foot, in the world: a candelabrum's candles, one light among them (the fourth number: how tall it is beside its fellows)
  held?: readonly Collider[]; // the solids it stands within, its own thing's or another's the world holds as one block (a pyre, a bowl in an idol's lap, a censer by a column's shaft and over its foot): they do not hide the light (lightSight.ts)
  own?: number; // the number of the thing it burns within, which throws no shadow of it (a pyre: data/fxTuning.ts BURNS_THROUGH)
  on?: readonly Collider[]; // the solids whose head it burns on, a tower's: they shade what is under them and hide nothing of it, for its flames stand over their edge (2026-12-23, lightSight.ts)
  bed?: number; // how wide its fire and its coals lie, as a share of what a fire of its size does (a narrow basket's, a great bowl's; 0: no coals)
  leans?: readonly [number, number, number]; // the way its flames go, of length 1, where that is not up: out of a carven daemon's mouth
  hue?: FlameHue; // the colour its fire burns in, and lights with, where that is not the common one: Tsath's blue, an engine's flare
  swings?: Move; // the motion of the thing it burns in (a platter in a swaying paw, a censer on its chain), in the world: its flames, its coals and its glow go with it, and its light stays where that hangs at rest
  slight?: true; // a candle's end, a match, a lantern on a rig: it lights what is about it, casts no shadow map (one that is carried would have it drawn anew for every picture) and is not heard to hiss as a street's lamp is
  walled?: true; // a lamp within walls: unlike a street's, one may stand between it and the eye (render/lightSight.ts)
  home?: Home; // the room that what it lights is seen from anywhere in (a window with the moon in it)
  power?: number; // how much of its light it gives now (1): a pool of oil that has flared up, or is burning out (render/looseFires.ts); a candle's end; 0: seen to burn, and lights nothing
  wide?: number; // how far its light reaches, as a multiple of its kind's (1): the moon over a whole monument, which lights it from as much farther off
  pour?: Pour; // the moon through a house's window (kind 'moon'): the light's own place is the middle of its panes (render/roomWindows.ts)
  key?: KeySpot; // a stage's great light (render/keyLights.ts): its own colour, reach and falloff, and nothing burns there
  flame?: number; // the size of its pixel flame, as a multiple of its kind's (`LIGHTS.flames`; round 87, from the cone it replaced: a great brazier burns higher than a candle)
}

/** How far what a light burns in has carried it, at `time`, from where it hangs at rest; `y` is the height of the part of it that is asked for, and `x`, `z` where that is, if not at the light's own middle. */
function borne(s: LightSpot, y: number, time: number, x = s.x, z = s.z): readonly [number, number, number] {
  if (!s.swings) return STILL;
  const p = movedPoint([x, y, z], s.swings, time);
  return [p[0] - x, p[1] - y, p[2] - z];
}

/** How much of a window's glow shows from `eye`: all of it square on, nothing edge on or from behind. */
export function glassFacing(s: LightSpot, eye: { x: number; y: number; z: number }): number {
  const g = s.glass;
  if (!g) return 1;
  const [nx, nz] = [s.x - g.x, s.z - g.z];
  const [ex, ey, ez] = [eye.x - g.x, eye.y - g.y, eye.z - g.z];
  const cos = (nx * ex + nz * ez) / Math.max(1e-6, Math.hypot(nx, nz) * Math.hypot(ex, ey, ez));
  return Math.min(1, Math.max(0, (cos - 0.1) / 0.6));
}

type LightKey = number | symbol;

export interface WorldLights {
  readonly halos: THREE.Mesh;
  /** The pixel flames at the fires, torches and lamps (round 79: flames.ts). */
  readonly flames: THREE.Mesh;
  add(key: LightKey, spots: readonly LightSpot[]): void;
  remove(key: LightKey): void;
  /** How well lit the ground at a point is by lamps, fires, torches and windows (0..1) at `time`: each counts within its share of its light's range, and the Elder Signs' glow, an Echo's and the lantern's own do not. */
  lightAt(x: number, y: number, z: number, time: number): number;
  /** Calls `fn` with each fire and torch within `reach` metres of `at` (and its distance): what a fire gives off (round 79: fireLife.ts). */
  fires(at: V3, reach: number, fn: (s: LightSpot, d: number) => void): void;
  /** Lights the world about `at` (the investigator's chest); the eye controls halos only, so orbiting the camera never puts out a room's light. Defaults to the eye for scenes without an investigator. `room`: under an ordinary room's roof (not a horror's hall), where what casts a shadow burns a little higher (LAMP_SHADOWS.rooms). */
  update(eye: THREE.Vector3, time: number, lantern: THREE.Vector3 | null, at?: V3, lanternCover?: number, room?: boolean, halo?: { color: readonly [number, number, number]; gain: number }): void;
  /** The lamps among the shader's nearest that may cast a shadow (torches, fires, street lamps and oriented windows), nearest first. */
  readonly casters: readonly Caster[];
}

const MAX_HALOS = 400;
const MAX_FLAMES = 1600; // (2026-12-23: the Gardners' orchard alone, a tongue on every twig, has nine hundred)
const MAX_BEDS = 160;

/** A light spot in reach: how far from the investigator (or the eye), and how much of it shows. */
export interface Lit {
  s: LightSpot;
  d: number;
  v: number;
  by?: number; // of the moon through a window: how far its light in the room is, and not the window it comes in at
  w?: number; // its share of a lamp's strength, as its turn among the shader's lamps goes (render/lampTurns.ts)
}

/**
 * What the last `update` chose, for the atmosphere's own passes to read (round 80: render/lampAim.ts, render/windowSpill.ts), refilled in place:
 * `seen`, the spots lighting the world about the investigator, nearest first (a wide one by so much nearer: `nearness`), whose first `LAMP_SLOTS` are the shader's lamps slot for slot; `visible`, those within the halos' reach of the eye; `flashes`, how many of the farthest slots a flash holds for its moment (they are not `seen`'s).
 */
export const LIGHT_VIEW: { seen: readonly Lit[]; visible: readonly Lit[]; flashes: number; lift: number } = { seen: [], visible: [], flashes: 0, lift: 1 }; // (`lift`: what a room's roof makes of what casts a shadow in it: LAMP_SHADOWS.rooms, and the lantern goes by it too, dungeonLantern.ts)

const [STILL, STEADY] = [[0, 0, 0], [1, 1, 1]] as const;

/** How far the mind has gone (0..1; set each frame by worldLife.ts, round 26): the flames of a failing mind's world waver harder, and some gutter out for a moment. */
export const LIGHT_NERVES = { madness: 0 };

/** A flame's waver: about 1, by `amount` (and a failing mind's), its own rhythm for each spot. */
function waver(s: LightSpot, amount: number, time: number): number {
  if (s.stairs !== undefined) return stairWaver(s, amount, time, LIGHT_NERVES.madness); // (round 105: the stairs' lights keep a steady wobble and their own rare gutters)
  const m = LIGHT_NERVES.madness;
  const a = amount + m * 0.3;
  if (a <= 0) return 1;
  const own = lightSeed(s);
  const phase = own * 40;
  const gutter = m > 0.15 && Math.sin(time * 1.9 + phase * 3.1) > 0.93 ? 1 - 0.75 * m : 1; // a flame that all but goes out, now and again
  return wavering(own, time, a) * gutter;
}

/** The colour a light gives: its kind's in the realm's own lamplight (2026-12-12: render/lampTint.ts), or its fire's own where that is not the common one. */
function toneOf(s: LightSpot): readonly [number, number, number] {
  if (s.hue && s.hue !== 'warm') return HUE_LIGHT[s.hue];
  const [c, t] = [LIGHTS.kinds[s.kind].color, lampTint(s.kind)];
  return t[0] === 1 && t[1] === 1 && t[2] === 1 ? c : [c[0] * t[0], c[1] * t[1], c[2] * t[2]];
}

/** Metres farther off than its kind that a light is chosen from: a wide one's, that has as much more to light (2026-12-25). */
const farther = (s: LightSpot): number => LIGHTS.kinds[s.kind].range * ((s.wide ?? 1) - 1) * LIGHTS.farther;
/** How near a light is for the choosing: its place in the line for the shader's lamps, whether it is in reach, and how much of it shows go by this one measure, or a wide one is put out at its whole strength by a nearer lamp come into line. */
const nearness = (n: Lit): number => (n.by ?? n.d) - farther(n.s);

/** The lamps, torches and fires about (x, z) that something in the hall has put out: `left`, how much of each is still lit (render/pharaohLights.ts; 1: nobody has). */
export const LAMPS_OUT = { x: 0, z: 0, reach: 0, left: 1 };
/** What says to the shader that a light is the moon's, for the realm's grade to take as it takes the moon's own (shaders/common.ts `lampMoon`): the height of a window's pane, under nothing. */
export const moonlit = (s: LightSpot | undefined): number => (s?.kind === 'moon' ? -1 : 0);
/** What a slot's `uLampWindows` holds for a light that is no window: a great light's beam (shaders/windowLight.ts `beamAt`), or nothing but whether it is the moon's. */
/** (and of the moon through a window: which way it goes and the size of its panes: `moonPane` there) */
export const layBeam = (s: LightSpot | undefined, out: THREE.Vector4): THREE.Vector4 => (s?.pour ? out.set(s.pour.aside, MOON_PANE.falls, s.pour.half[0] * (s.pour.round ? -1 : 1), (s.pour.slats ? -12 : -2) - s.pour.half[1]) : s?.key ? out.set(s.key.way.x, s.key.way.z, s.key.edge, 0) : out.set(0, 0, 0, moonlit(s)));
const stillLit = (s: LightSpot): number => (LAMPS_OUT.left < 1 && s.kind !== 'window' && s.kind !== 'sigil' && s.kind !== 'ship' && s.kind !== 'moon' && Math.hypot(s.x - LAMPS_OUT.x, s.z - LAMPS_OUT.z) < LAMPS_OUT.reach ? LAMPS_OUT.left : 1);

/** Round 116: the share of its light a flame keeps as a blast's front passes it (render/blastWaves.ts): an open fire or torch gutters wholly, a lamp behind its glass half as much, a window and a sign not at all. */
const guttered = (s: LightSpot, time: number): number => stillLit(s) * (s.kind === 'fire' || s.kind === 'torch' ? gutterAt(s.x, s.z, time) : s.kind === 'lamp' ? 0.5 + 0.5 * gutterAt(s.x, s.z, time) : 1);

/** A stage's great light (keyLights.ts) in the shader's slot `i`, `share` of it showing: whole however far off it hangs. */
function layKey(s: LightSpot, key: KeySpot, share: number, i: number, time: number, casters: Caster[]): void {
  const { uLamps, uLampColors, uLampPlane } = worldUniforms;
  uLamps.value[i].set(s.x, s.y, s.z, share > 0 ? key.reach : 0);
  uLampPlane.value[i].set(0, key.spared, 0, 0);
  uLampColors.value[i].set(...key.colour).multiplyScalar(share * (key.waver > 0 ? waver(s, key.waver, time) : 1));
  if (share > 0) casters.push({ slot: i, x: s.x, y: s.y, z: s.z, key: `${KEY_LIGHT}${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)}`, far: key.reach, broad: LAMP_SHADOWS.broad.great, ...(key.edge > 0 && { aim: key.way, open: key.edge }) });
}

/** The way the moon comes in through a window, of length 1. */
export function pourWay({ in: [x, z], aside }: Pour): V3 {
  const n = Math.hypot(1, aside, MOON_PANE.falls);
  return { x: (x - z * aside) / n, y: -MOON_PANE.falls / n, z: (z + x * aside) / n };
}

/** How far `at` is from the moon's light through a window, between its glass and the floor: standing in it one may be ten metres from the window (2026-12-31: it gave way to torches farther off than its light was). */
function toPour(s: LightSpot, pour: Pour, at: V3): number {
  const way = pourWay(pour);
  const long = Math.min(MOON_PANE.range, (s.home ? Math.max(0, s.y - s.home.y) : MOON_PANE.range) / -way.y);
  const [x, y, z] = [at.x - s.x, at.y - s.y, at.z - s.z];
  const t = Math.min(long, Math.max(0, x * way.x + y * way.y + z * way.z));
  return Math.hypot(x - way.x * t, y - way.y * t, z - way.z * t);
}

/** The moon through a window in the shader's slot `i`, `share` of it showing: as bright however far in it falls, for it comes from no nearer than the moon. */
function layPour(s: LightSpot, pour: Pour, share: number, i: number, casters: Caster[]): void {
  const { uLamps, uLampColors, uLampPlane } = worldUniforms;
  const [nx, nz] = pour.in;
  uLamps.value[i].set(s.x, s.y, s.z, share > 0 ? MOON_PANE.range : 0);
  uLampPlane.value[i].set(nx, 1, nz, MOON_PANE.out - (nx * s.x + nz * s.z));
  const tone = lampTint('moon');
  uLampColors.value[i].set(tone[0], tone[1], tone[2]).multiplyScalar(share * pour.share * MOON_PANE.strength * MOON_IN.now);
  if (share > 0) casters.push({ slot: i, x: s.x, y: s.y, z: s.z, key: `${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)}`, aim: pourWay(pour), open: MOON_PANE.open, far: MOON_PANE.range, broad: LAMP_SHADOWS.broad.window });
}

/** `world`: what stands between the eye and a light (none: every light shows); `keys`: the great lights of the place a boss is fought in, about a point (none: keyLights.ts). */
export function createWorldLights(world: () => CollisionWorld | null = () => null, keys: (at: V3) => readonly Lit[] = () => []): WorldLights {
  const spots = new Map<LightKey, readonly LightSpot[]>();
  const batch = createHalos(MAX_HALOS, LIGHTS.haloFog, true);
  const halos = batch.mesh;
  const flameBatch = createFlames(MAX_FLAMES);
  const beds = createEmberBeds(MAX_BEDS);
  flameBatch.mesh.add(beds.mesh); // (drawn with the solids, before any flame)
  const sight = createLightSight(world);
  const haloSight = createLightSight(world);
  const turns = createLampTurns();
  const near: Lit[] = []; // in reach of the investigator, nearest first
  const visible: typeof near = []; // halo visibility belongs to the eye; lighting belongs to the investigator
  const seen: typeof near = [];
  const casters: Caster[] = [];
  let [roofed, last] = [0, -1]; // how far a room's roof has taken over from the sky, as its light does (nightFx.ts), and when that was
  LIGHT_VIEW.seen = seen;
  LIGHT_VIEW.visible = visible;
  return {
    halos,
    flames: flameBatch.mesh,
    casters,
    add(key, list) {
      if (list.length) spots.set(key, list);
    },
    remove(key) {
      spots.delete(key);
    },
    fires(at, reach, fn) {
      for (const list of spots.values()) {
        for (const s of list) {
          if (s.kind !== 'fire' && s.kind !== 'torch') continue;
          const d = Math.hypot(s.x - at.x, s.y - at.y, s.z - at.z);
          if (d < reach) fn(s, d);
        }
      }
    },
    lightAt(x, y, z, time) {
      let sum = 0;
      const count = (s: LightSpot): void => {
        if (s.mendsSanity === false || s.power === 0) return; // (what lights nothing is no comfort)
        const share = SANITY.mend.light[s.kind];
        if (share <= 0) return;
        const reach = LIGHTS.kinds[s.kind].range * SANITY.mend.reach;
        const d = Math.hypot(s.x - x, s.z - z); // along the ground: a lamp's pool lies under it, whatever height it hangs at (but not a floor above or below)
        if (d < reach && Math.abs(s.y - y) < 6) sum += share * (1 - d / reach) ** SANITY.mend.curve * (s.pane === undefined ? 1 : paneLit(s.pane, time));
      };
      for (const list of spots.values()) for (const s of list) count(s);
      for (const s of kindled()) if (s.mendsSanity) count(s); // (2026-12-29: the lantern of somebody who waits, which goes where their hand does; not what somebody has thrown)
      return Math.min(1, sum);
    },
    update(eye, time, lantern, at = eye, lanternCover = 0, room = false, halo) {
      roofed += ((room ? 1 : 0) - roofed) * (last < 0 ? 1 : Math.min(1, Math.max(0, time - last) * DUNGEON_LIGHT.ease));
      last = time;
      const lift = (LIGHT_VIEW.lift = THREE.MathUtils.lerp(1, LAMP_SHADOWS.rooms, roofed));
      near.length = 0;
      visible.length = 0;
      const consider = (s: LightSpot): void => {
        const d = Math.hypot(s.x - at.x, s.y - at.y, s.z - at.z);
        if (room && s.kind === 'moon' && !s.pour && d > LIGHTS.kinds.moon.range * (s.wide ?? 1)) return; // (2026-12-31: a scene's moon out on the land, wide as it is, took a place among the lamps from the room one stands in)
        if (d - Math.max(0, farther(s)) < LIGHTS.haloReach && s.power !== 0) near.push({ s, d, v: 1, ...(s.pour && { by: toPour(s, s.pour, at) }) }); // (what lights nothing takes no lamp)
        const hd = Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z);
        if (hd < LIGHTS.haloReach) visible.push({ s, d: hd, v: 1 });
      };
      for (const list of spots.values()) for (const s of list) consider(s);
      for (const s of kindled()) consider(s); // (what burns for a while and belongs to no place: a spilt flask's oil)
      near.sort((a, b) => a.d - b.d);
      sight.update(near, at, time);
      visible.sort((a, b) => a.d - b.d);
      haloSight.update(visible, eye, time);
      seen.length = 0;
      for (const n of near) if (n.v > 0.02) seen.push(n); // the lamps are for the lights that show: one in the next room takes none
      seen.sort((a, b) => nearness(a) - nearness(b));
      seen.unshift(...keys(at)); // (first of all: the light a place is seen by does not give way to a torch come near)
      beginHeard(); // round 80: the nearest in earshot, for the sound of them (audio/hearth.ts); one in the next room is heard dulled, so these are `near`, not `seen`
      for (const n of near) {
        if (n.d > HEARTH.reach) break;
        const { kind } = n.s;
        if (kind !== 'window' && kind !== 'ship' && kind !== 'moon' && !n.s.slight && !pushHeard({ x: n.s.x, y: n.s.y, z: n.s.z, kind }, n.d, n.v, waver(n.s, LIGHTS.kinds[kind].flicker, time))) break; // (a lit window is mute, and a ship's lantern)
      }
      const reach = Math.min(LIGHTS.reach, seen.length > LAMP_SLOTS ? nearness(seen[LAMP_SLOTS]) : Infinity); // the next in line is at nothing
      const fade = Math.max(1, 0.3 * Math.abs(reach)); // metres over which the last of them go out (never none: among many wide ones the next in line may be nearer than nothing)
      turns.take(seen, (n) => (n.s.key ? 1 : 1 - THREE.MathUtils.smoothstep(nearness(n), reach - fade, reach)), LAMP_SLOTS, time, at); // (2026-12-31: by and by, whatever comes into line at once)
      casters.length = 0;
      const lamps = worldUniforms.uLamps.value;
      const colors = worldUniforms.uLampColors.value;
      const planes = worldUniforms.uLampPlane.value;
      for (let i = 0; i < LAMP_SLOTS; i++) {
        const n = seen[i];
        layBeam(n?.s, worldUniforms.uLampWindows.value[i]); // the atmosphere fills window projection data after this selection
        const k = n ? LIGHTS.kinds[n.s.kind] : null;
        planes[i].set(0, 0, 0, 0);
        if (n?.s.key) {
          layKey(n.s, n.s.key, n.v * stillLit(n.s), i, time, casters);
          continue;
        }
        const weight = n?.w ?? 0;
        if (n?.s.pour) {
          layPour(n.s, n.s.pour, n.v * weight, i, casters);
          continue;
        }
        if (!n || !k || weight <= 0) {
          lamps[i].w = 0;
          continue;
        }
        // Open fires radiate over their burning area. Grow reach more slowly than power
        // and leave the simulation's sanity radius and the depth of the stairs alone.
        const scale = n.s.kind === 'fire' ? THREE.MathUtils.clamp(n.s.flame ?? 1, 1, 4) : 1;
        const strays = LIGHTS.sway[n.s.kind] ?? 0; // (2026-12-22: a flame does not stand still, nor what it throws on the wall)
        const [dx, dy, dz] = strays ? dance(lightSeed(n.s), time) : STILL;
        const [x, y, z] = [n.s.x + dx * strays, n.s.y + dy * strays, n.s.z + dz * strays];
        const burns = !n.s.slight && (n.s.kind === 'torch' || n.s.kind === 'fire' || n.s.kind === 'lamp') ? n.s.kind : null;
        lamps[i].set(x, y, z, k.range * scale ** 0.65 * (n.s.wide ?? 1) * (burns ? THREE.MathUtils.lerp(1, DUNGEON_LIGHT.fires.reach, roofed) : 1));
        if (burns) planes[i].y = DUNGEON_LIGHT.fires.spared * roofed;
        const g = n.s.glass;
        if (g) {
          const [dx, dz] = [n.s.x - g.x, n.s.z - g.z];
          const d = Math.hypot(dx, dz);
          if (d > 1e-6) planes[i].set(dx / d, 0, dz / d, -(dx * g.x + dz * g.z) / d);
        }
        const paneGain = n.s.pane === undefined ? 1 : paneLit(n.s.pane, time);
        if (burns) casters.push({ slot: i, x, y, z, key: `${n.s.x.toFixed(2)},${n.s.y.toFixed(2)},${n.s.z.toFixed(2)}`, far: lamps[i].w + LAMP_SHADOWS.reach, broad: LAMP_SHADOWS.broad[burns] * scale ** 0.5, own: n.s.own });
        if (n.s.kind === 'window' && n.s.glass && paneGain > 0.03) {
          const dx = n.s.x - n.s.glass.x, dz = n.s.z - n.s.glass.z;
          const offset = Math.hypot(dx, dz);
          if (offset > 1e-4) casters.push({ slot: i, x: n.s.x, y: n.s.y, z: n.s.z, key: `${n.s.x.toFixed(2)},${n.s.y.toFixed(2)},${n.s.z.toFixed(2)}`, aim: { x: dx / offset, y: 0, z: dz / offset }, far: lamps[i].w + LAMP_SHADOWS.reach, broad: LAMP_SHADOWS.broad.window });
        }
        const [tone, now] = [toneOf(n.s), waver(n.s, k.flicker, time)];
        const hot = k.flicker > 0 ? warmth(now) : STEADY;
        colors[i].set(tone[0] * hot[0], tone[1] * hot[1], tone[2] * hot[2]).multiplyScalar(k.strength * scale * scale * weight * n.v * now * paneGain * stairDim(n.s) * guttered(n.s, time) * (n.s.power ?? 1) * (n.s.gain ?? 1) * (burns ? lift : 1));
      }
      const flashes = layFlashes(lamps, colors, casters, time, at, worldUniforms.uLampSteps.value.fill(0)); // a shot, a blow, a bolt in flight take the farthest slots for their moment (round 83)
      for (let k = 0; k < flashes; k++) planes[LAMP_SLOTS - 1 - k].set(0, 0, 0, 0); // (all round: no window's glass to clip a flash against)
      // Include flashes (even when there are empty slots before them). Beyond this box
      // every lamp's diffuse and specular falloffs are zero. Sea glints and fog extend farther.
      const bounds = worldUniforms.uLampBounds.value.set(1e9, 1e9, -1e9, -1e9);
      for (const l of lamps) {
        if (l.w <= 0) continue;
        const r = l.w + 0.01; // allow for conversion to shader floats
        bounds.x = Math.min(bounds.x, l.x - r);
        bounds.y = Math.min(bounds.y, l.z - r);
        bounds.z = Math.max(bounds.z, l.x + r);
        bounds.w = Math.max(bounds.w, l.z + r);
      }
      LIGHT_VIEW.flashes = flashes; // (and none of the mist's aim of the light it displaced: lampAim.ts)
      batch.begin();
      if (lantern && lanternCover < 1) { // (a seat back between the eye and it takes its halo: round 57)
        const shines = halo?.gain ?? waver({ x: 0, y: 0, z: 0, kind: 'torch' }, 0.05, time); // (2026-12-28: `halo`: of its own oil's light, dancing with its own flame)
        batch.put(lantern.x, lantern.y, lantern.z, LIGHTS.lantern.halo, halo?.color ?? LIGHTS.lantern.color, LIGHTS.lantern.haloGain * (1 - lanternCover) * shines);
      }
      for (const { s, v } of visible) {
        if (v <= 0.02) continue;
        const k: LightDef = LIGHTS.kinds[s.kind];
        const glow = s.hue ? toneOf(s) : k.haloColor ?? toneOf(s); // (one that burns in a colour of its own hazes in it: 2026-12-25)
        if (s.glass) {
          const face = glassFacing(s, eye) * v * (s.pane === undefined ? 1 : paneLit(s.pane, time));
          if (face > 0 && !batch.put(s.glass.x, s.glass.y, s.glass.z, LIGHTS.paneHalo, glow, k.haloGain * face)) break;
          continue;
        }
        const heart = heartOf(s);
        const [hx, hy, hz] = borne(s, heart.y, time);
        if (!batch.put(heart.x + hx, heart.y + hy, heart.z + hz, s.halo ?? k.halo, glow, (s.haloGain ?? k.haloGain) * v * waver(s, k.flicker, time) * stairDim(s) * guttered(s, time) * (s.power ?? 1))) break;
      }
      batch.end();
      flameBatch.begin(eye);
      beds.begin();
      for (const { s, d, v } of visible) {
        const bed = bedOf(s);
        if ((!burnsAt(s) && !bed.reach) || v <= 0.02 || d > LIGHTS.flameReach) continue;
        const seed = lightSeed(s); // its own beat, turn and ground
        const low = guttered(s, time); // (round 116: a passing front bows it down and dims it)
        const now = Math.min(1.2, waver(s, LIGHTS.kinds[s.kind].flicker, time));
        const gain = v * stairDim(s) * (0.7 + 0.3 * now) * low;
        const size = (s.flame ?? 1) * (0.4 + 0.6 * low) * stairFlame(s) * (0.8 + 0.2 * now); // (it bows in place: its foot never lifts off the fuel)
        const [bx, by, bz] = borne(s, footOf(s), time);
        if (bed.reach > 0) beds.put(s.x + bx, footOf(s) - 0.12 * bed.reach + by, s.z + bz, bed.reach, bed.heap, seed, s.hue ?? 'warm', gain);
        const full = !layFlames(s, size, seed, (x, y, z, height, form, own, whole) => {
          const [fx, fy, fz] = borne(s, y, time, x, z); // (each by its own foot, 2026-12-23: the tips of one twitching bough do not go one way)
          return flameBatch.put(x + fx, y + fy, z + fz, height, own, (own * 11) % 2 < 1 ? 1 : -1, s.hue ?? 'warm', gain, form, undefined, s.leans, undefined, undefined, whole);
        });
        if (full) break;
      }
      flameBatch.end();
      beds.end();
    },
  };
}
