/**
 * The light of a film's set (2026-12-25): the sun or the moon through its windows, what the air gives back, its lamps with their flames
 * and halos, the air they are seen in, the far haze and the grade of the picture. A set writes these numbers as its scene goes;
 * `apply` puts them where the game's own shaders read them (worldUniforms), whose own values the stage keeps meanwhile
 * (filmStage.ts). Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import { FILM_SHADOWS } from '../../data/filmStock';
import { createFlames, type FlameForm, type FlameHue, type Flames } from '../flames';
import { createHalos, type Halos } from '../halos';
import type { FxParams } from '../fx';
import { LAMP_SLOTS } from '../shaders/common';
import { worldUniforms } from '../worldMaterial';
import { mapsRead, type FilmCaster } from './filmMaps';

export interface FilmLamp {
  at: [number, number, number];
  range: number;
  tone: [number, number, number];
  power: number; // the dial: 0 out, 1 as it was made
  leans?: V3; // the way its flame burns, of length 1, where that is not straight up
  falls?: number; // how fast its light falls off on its way, to a room's lamp, which does slowly (1): a candle's, seen from near, much faster
  flicker?: number; // the share of it that wavers
  shadow?: boolean; // one of the three whose shadows are drawn
  aim?: V3; // the way its map looks (down by default)
  wide?: number; // degrees its map takes in, where all it lights is before it: the narrower, the finer the shadows
  beam?: boolean; // it lights nothing beside that (of the three with shadows): a round beam with a soft edge
  broad?: number; // how broad it is, metres, for the softness of its shadows (of the three with shadows): a window's light is broader than a flame or a bulb, which it is taken for, unsaid (data/filmStock.ts)
  flame?: { tall: number; form?: FlameForm; hue?: FlameHue; at?: V3 }; // the fire seen in it, standing on `at` (its own place by default)
  halo?: number; // the radius of the glow about it
  air?: number; // how much of it is seen in the air: a lamp that burns 1, one that stands for a room's own light none, unless it is said
  sky?: boolean; // it is a whole window's sky, near by (of the three with shadows, and `broad`): what lies close on a cheek throws next to nothing there
  /** A shade over it, open downward (of the three with shadows): how far from straight down its light goes on whole, and where it is shut off, degrees; and the share that comes through the shade. */
  hood?: readonly [whole: number, shut: number, leak: number];
}

export interface FilmLight {
  sun: { to: [number, number, number]; tone: [number, number, number] }; // toward it, and its colour (black: none)
  air: [number, number, number]; // the light from everywhere
  hemi: [down: number, up: number]; // the share of it on what faces down and up
  lamps: FilmLamp[];
  mist: readonly [thick: number, on: number, uneven: number, deep?: number]; // the air its lights are seen in (shaders/filmAir.ts): how thick (a metre), how much of a light goes on the way it was going, how uneven its dust, and how many metres of it there are before the lens
  haze: { tone: [number, number, number]; near: number; far: number; most: number };
  grade: [V3, V3, V3, V3]; // the picture's inks, from its darks to its lights...
  graded: number; // ...and the share of it they take
}

export const newLight = (o: Partial<FilmLight> = {}): FilmLight => ({
  sun: { to: [0, 1, 0], tone: [0, 0, 0] },
  air: [0.1, 0.1, 0.14],
  hemi: [0.55, 1],
  lamps: [],
  mist: [0.014, 0.35, 0.6],
  haze: { tone: [0.02, 0.02, 0.03], near: 30, far: 90, most: 1 },
  grade: [[0.012, 0.012, 0.024], [0.16, 0.17, 0.25], [0.56, 0.52, 0.5], [1, 0.95, 0.84]],
  graded: 0.35,
  ...o,
});

/** A lamp's dial at 1, in the shader's own measure: a room is lit by it as the world's rooms are. */
const LAMP_GAIN = 3.4;

/** The light from everywhere, to what a set says of it: a film is lit by its lamps and its windows, and what they do not reach is dark. */
const AIR = 0.55;

/** A flame's waver, slow and quick together: about 1. */
export const waver = (time: number, seed: number, share: number): number => 1 - share * (0.5 + 0.28 * Math.sin(time * 7.3 + seed * 9) + 0.22 * Math.sin(time * 17.9 + seed * 5) * Math.sin(time * 3.1 + seed));

/** How much of each lamp is seen in the air (shaders/filmAir.ts). */
export const lampAir = { value: new Array<number>(LAMP_SLOTS).fill(0) };
/** Each lamp's shade: the cosines of the two angles its light ends between, and what comes through it (1: it has none). */
export const lampHoods: readonly THREE.Vector3[] = Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector3(-1, -2, 1));
/** The way a lamp's map looks where nothing is said. */
const DOWN: V3 = [0.01, -1, 0.02];
const cosOf = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);
/** A lamp's light in the air, to what it throws on a wall: enough for a glow about it, and not so much that the darks of the room behind it are lost. */
const AIR_GAIN = 0.012;

export interface FilmLamps {
  readonly flames: Flames;
  readonly halos: Halos;
  /** Lays this frame's light. Answers the lamps whose shadows are drawn, in the order of their maps. */
  apply(l: FilmLight, time: number, camera: THREE.PerspectiveCamera): FilmCaster[];
}

export function createFilmLamps(): FilmLamps {
  const [flames, halos] = [createFlames(24), createHalos(32, 0.4, true)];
  return {
    flames,
    halos,
    apply(l, time, camera) {
      const u = worldUniforms;
      u.uLightDir.value.set(...l.sun.to).normalize();
      u.uLightColor.value.set(...l.sun.tone);
      u.uAmbient.value.set(...l.air).multiplyScalar(AIR);
      u.uHemi.value.set(...l.hemi);
      u.uFill.value.set(0, 0, 0);
      u.uFogColor.value.set(...l.haze.tone);
      u.uGlowColor.value.set(0, 0, 0);
      u.uLanternColor.value.set(0, 0, 0);
      const casters: FilmCaster[] = [];
      const maps = u.uLampSlot.value;
      maps.fill(-1);
      u.uFilmBeams.value.set(0, 0, 0);
      flames.begin(camera.position);
      halos.begin();
      let slot = 0;
      l.lamps.forEach((lamp, i) => {
        const power = lamp.power * waver(time, i, lamp.flicker ?? 0);
        const [x, y, z] = lamp.at;
        const tone = lamp.tone;
        if (power > 0.004) {
          if (lamp.flame) {
            const f = lamp.flame;
            const [fx, fy, fz] = f.at ?? lamp.at;
            flames.put(fx, fy, fz, f.tall * Math.min(1, 0.35 + 0.65 * lamp.power), (i * 0.37) % 1, i % 2 ? -1 : 1, f.hue ?? 'warm', Math.min(1, lamp.power * 1.4), f.form ?? 'wick', -1, lamp.leans, 1, undefined, f.tall);
          }
          if (lamp.halo) halos.put(x, y, z, lamp.halo, tone, 0.1 * Math.min(1.4, power)); // (the rest of it is the air's)
        }
        if (slot >= LAMP_SLOTS) return;
        u.uLamps.value[slot].set(x, y, z, power > 0.004 ? lamp.range : 0);
        u.uLampColors.value[slot].set(tone[0] * power, tone[1] * power, tone[2] * power).multiplyScalar(LAMP_GAIN);
        lampAir.value[slot] = AIR_GAIN * (lamp.air ?? (lamp.flame || lamp.halo ? 1 : 0));
        if (lamp.hood) lampHoods[slot].set(cosOf(lamp.hood[0]), cosOf(lamp.hood[1]), lamp.hood[2]);
        else lampHoods[slot].set(-1, -2, 1);
        u.uLampPlane.value[slot].set(0, 1 - (lamp.falls ?? 1), 0, 0); // (shaders/common.ts lampDecay)
        u.uLampWindows.value[slot].set(0, 0, 0, 0);
        if (lamp.shadow && power > 0.004 && casters.length < FILM_SHADOWS.lamps.count) {
          maps[slot] = casters.length;
          mapsRead.uLampSky.value.setComponent(casters.length, lamp.sky ? 1 : 0);
          if (lamp.beam) u.uFilmBeams.value.setComponent(casters.length, 1);
          casters.push({ at: lamp.at, aim: lamp.aim ?? DOWN, wide: lamp.wide, beam: lamp.beam, broad: lamp.broad, far: lamp.range + 2 });
        }
        slot++;
      });
      for (; slot < LAMP_SLOTS; slot++) {
        u.uLamps.value[slot].set(0, 0, 0, 0);
        u.uLampColors.value[slot].set(0, 0, 0);
      }
      flames.end();
      halos.end();
      return casters;
    },
  };
}

/** What the world's shaders are told of a film's picture: no madness in it, its haze the set's. */
export function filmFx(fx: FxParams, { haze }: FilmLight): FxParams {
  return { ...fx, fogNear: haze.near, fogFar: haze.far, fogAmount: haze.most };
}
