/**
 * The sounds that are drawn in code, each by its name (2026-12-28; docs/TITLE.md): the rain, the beds of closed places, a wheel on each ground, an
 * engine, a light's flame. A drawing is always the same, and all of them together are a second and a half of work, half a second of which stood
 * between the choice in the menu and the world. So they are drawn ahead, off the page's own thread (render/madeAhead.ts), and one that is wanted
 * before it has come is drawn where it is wanted. Pure.
 */

import { HEARTH } from '../../data/lightSounds';
import { bedTexture } from './bedTextures';
import { flameTexture } from './hearthTexture';
import { dropTexture, washTexture, type Samples, type Texture } from './rainTexture';
import { engineTexture, wheelTexture } from './rideTextures';

/** The rain's samples a second (it was the sound card's own, which is not known before there is one; the others have always had theirs). */
export const RAIN_RATE = 48000;

const both = ({ left, right }: Texture): Samples[] => [left, right];
const flame = (kind: keyof typeof HEARTH.flames): Samples[] => [flameTexture(HEARTH.flames[kind], HEARTH.texture.rate, HEARTH.texture.seconds, HEARTH.level)];

const DRAW = {
  'rain:wash': () => both(washTexture(RAIN_RATE, 7, 1)),
  'rain:drops': () => both(dropTexture(RAIN_RATE, 9, 11, 1)),
  'rain:shower': () => both(dropTexture(RAIN_RATE, 11, 34, 2)),
  'bed:still': () => [bedTexture('still')],
  'bed:trickle': () => [bedTexture('trickle')],
  'bed:embers': () => [bedTexture('embers')],
  'bed:hum': () => [bedTexture('hum')],
  'bed:abyss': () => [bedTexture('abyss')],
  'wheel:dirt': () => [wheelTexture('dirt')],
  'wheel:road': () => [wheelTexture('road')],
  'wheel:stone': () => [wheelTexture('stone')],
  'wheel:water': () => [wheelTexture('water')],
  'engine:1': () => [engineTexture(1)],
  'engine:2': () => [engineTexture(2)],
  'engine:3': () => [engineTexture(3)],
  'engine:4': () => [engineTexture(4)],
  'flame:fire': () => flame('fire'),
  'flame:torch': () => flame('torch'),
  'flame:lamp': () => flame('lamp'),
} satisfies Record<string, () => Samples[]>;

export type DrawnSound = keyof typeof DRAW;
export const DRAWN_SOUNDS = Object.keys(DRAW) as DrawnSound[];

/** Draws it: its samples, a list to a channel. */
export const drawSound = (name: DrawnSound): Samples[] => DRAW[name]();

const kept = new Map<DrawnSound, Samples[]>();
const asked = new Set<DrawnSound>();

/** Its samples, a list to a channel, for one who lays them in the sound card's own memory: they are not kept here beyond that. */
export function soundOf(name: DrawnSound): Samples[] {
  const had = kept.get(name);
  kept.delete(name);
  asked.add(name);
  return had ?? drawSound(name);
}

/** One drawn off the page's thread, kept unless it was wanted before it came. */
export function keepSound(name: DrawnSound, channels: Samples[]): void {
  if (!asked.has(name)) kept.set(name, channels);
}
