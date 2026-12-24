/**
 * Every shot's body (round 69; data/shotForms.ts) and how it flies: the geometry of each form, and whether it points where it goes,
 * turns over, or spins as it goes, how fast, and how large it is drawn against the bolt's radius. Render only.
 */

import type * as THREE from 'three';
import type { ShotForm } from '../data/shotForms';
import * as cast from './shotShapesCast';
import * as life from './shotShapesLife';
import * as work from './shotShapesWork';

export const SHAPES: Readonly<Record<ShotForm, () => THREE.BufferGeometry>> = {
  shard: life.shard, glob: life.glob,
  fish: life.fish, blast: life.blast, bubbles: life.bubbles, gout: life.gout,
  ooze: life.ooze, blister: life.blister, eyeglob: life.eyeglob, viper: life.viper, fang: life.fang, venom: life.venom, hand: life.hand, pod: life.pod, bone: life.bone,
  eyeball: life.eyeball, trilobe: life.trilobe,
  globes: cast.globes, pentastar: cast.pentastar, helix: cast.helix, flare: cast.flare, crag: cast.crag,
  page: cast.page, flask: cast.flask, phial: cast.phial, urn: cast.urn, salts: cast.salts,
  chainlink: work.chainlink, coin: work.coin, cipherhook: work.cipherhook, cipherfork: work.cipherfork, ciphereye: work.ciphereye, brand: work.brand,
  crescent: work.crescent, note: work.note, ripple: work.ripple, skirl: work.skirl, panpipe: work.panpipe, ankh: work.ankh, poppy: work.poppy, sign: work.sign, tablet: work.tablet,
  masonry: work.masonry, cranium: life.cranium, lantern: work.lantern, carrion: life.carrion, loam: cast.loam, ichor: life.ichor, ice: cast.ice, sandstone: cast.sandstone, canopic: cast.canopic, squall: cast.squall, lozenge: cast.lozenge, paving: cast.paving, splinter: life.splinter, fieldstone: cast.fieldstone, javelin: work.javelin,
  muck: life.muck, meander: work.meander, flame: cast.flame, menhir: cast.menhir, slime: life.slime, nitre: cast.nitre, // (2026-12-21, Phase 16b)
  blowdart: work.blowdart, spark: cast.spark, glint: cast.glint, // (2026-12-22, Phase 18a)
};

/**
 * `point`: nose along its flight, rolling about that line at `rate` rad/s; `tumble`: over and over about a slanting axis;
 * `flip`: end over end, as a coin; `turn`: upright, turning about its own vertical; `float`: upright, drifting round.
 * `size` is its length against the bolt's radius (the old solids were 1.45 radius across).
 */
export interface Flight {
  mode: 'point' | 'tumble' | 'flip' | 'turn' | 'float';
  rate: number;
  size: number;
}

const f = (mode: Flight['mode'], rate: number, size = 1.45): Flight => ({ mode, rate, size });

export const FLIGHT: Readonly<Record<ShotForm, Flight>> = {
  shard: f('tumble', 7), glob: f('float', 1.5),
  fish: f('point', 0, 1.5), blast: f('point', 5, 1.35), bubbles: f('float', 1.2, 1.5), gout: f('point', 0, 1.5),
  ooze: f('float', 1.6, 1.5), blister: f('float', 1.4, 1.45), eyeglob: f('float', 1.2, 1.45), viper: f('point', 0, 1.35), fang: f('point', 5, 1.5), venom: f('point', 0, 1.4), hand: f('point', 1.5, 1.5), pod: f('tumble', 2, 1.4), bone: f('flip', 9, 1.5),
  eyeball: f('point', 0.8, 1.45), trilobe: f('point', 4.5, 1.4),
  globes: f('tumble', 2.4, 1.4), pentastar: f('point', 6, 1.4), helix: f('point', 8, 1.35), flare: f('tumble', 5, 1.45), crag: f('tumble', 3.2, 1.35),
  page: f('tumble', 5.5, 1.5), flask: f('flip', 6, 1.4), phial: f('tumble', 6, 1.35), urn: f('tumble', 3.2, 1.35), salts: f('float', 2.2, 1.5),
  chainlink: f('point', 5, 1.4), coin: f('flip', 11, 1.5), cipherhook: f('point', 0.9, 1.45), cipherfork: f('point', 0.7, 1.45), ciphereye: f('point', 1.1, 1.45), brand: f('point', 0, 1.4),
  crescent: f('point', 9, 1.45), note: f('turn', 5, 1.5), ripple: f('point', 2, 1.5), skirl: f('point', 2.6, 1.5), panpipe: f('point', 1.2, 1.35), ankh: f('turn', 6, 1.5), poppy: f('point', 2.4, 1.5), sign: f('point', 7, 1.45), tablet: f('tumble', 2.6, 1.4),
  masonry: f('tumble', 3.6, 1.4), cranium: f('tumble', 4.2, 1.4), lantern: f('tumble', 3, 1.4), carrion: f('tumble', 1.4, 1.45), loam: f('tumble', 2.6, 1.4), ichor: f('float', 1.3, 1.45), ice: f('tumble', 3.4, 1.4), sandstone: f('tumble', 3.4, 1.4), canopic: f('tumble', 4.2, 1.35), squall: f('point', 10, 1.45), lozenge: f('point', 6, 1.45), paving: f('flip', 6, 1.4), splinter: f('tumble', 5, 1.4), fieldstone: f('tumble', 2.4, 1.4), javelin: f('point', 0, 1.35),
  muck: f('tumble', 2, 1.4), meander: f('tumble', 2.8, 1.4), flame: f('point', 1.5, 1.5), menhir: f('tumble', 2.2, 0.9), slime: f('point', 0, 1.5), nitre: f('tumble', 5, 1.4),
  blowdart: f('point', 9, 1), spark: f('point', 13, 2.4), glint: f('point', 0.7, 1.5), // (a dart about 0.45 m long, a thread of lightning about 0.7)
};
