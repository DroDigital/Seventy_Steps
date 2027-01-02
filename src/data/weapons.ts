/**
 * Arms (playtest round 4): the investigator's melee weapons, each a light and a heavy chain over
 * the shared swings (render/swings.ts). The sword-cane they carry from the start; the others lie in
 * the dream's houses (dungeons.ts, lairs.ts), and are taken up from the card that says they are found or from the pause menu (round 60); round 12 adds
 * Obed Marsh's cutlass (found in Y'ha-nthlei) and Zamacona's espada (his thanks, in K'n-yan). Data only.
 */

import { PLAYER_MOVES, type MoveDef, type MoveSet, type SwingAnim } from './moves';
import type { DamageType } from './schema';

/** Its critical strikes (2026-12-27, asked; systems/keen.ts): how many blows in one find their mark, and what one that does weighs, times itself. */
export interface Keen {
  chance: number;
  weight: number;
}

/** The wounds its edge opens (2027-01-02, asked; systems/edgeWounds.ts): how many of its light blows in one do, and how much of the gauge of bleeding one of those fills (data/afflictions.ts). */
export interface Wounding {
  chance: number;
  load: number;
}

/** ...and what a heavy blow makes of both. */
export const WOUND = { heavy: { chance: 1.5, load: 1.35 } } as const;

export interface WeaponDef {
  name: string;
  note: string; // how it handles, in a line
  keen: Keen;
  wound: Wounding;
  kinds: readonly DamageType[]; // what sort of blow its swings are (data/affinities.ts): where there are two, the one that serves it better counts. A point put straight in is a thrust, whatever the arm (THRUSTS)
  moves: MoveSet; // its light1… and heavy1… chains
}

type Arc = readonly [number, number];

/** An axe blow: a long wind-up, a heavy bite that staggers. */
const chop = (arc: Arc, light: string, anim: SwingAnim, damage: number, windup: number): MoveDef => ({
  frames: windup + 28,
  anim,
  stamina: 20,
  cancel: windup + 16,
  release: windup + 18,
  combo: { light, heavy: 'heavy1' },
  track: { window: [0, windup - 4], rate: 6 },
  motion: { window: [windup - 10, windup + 3], distance: 0.7, dir: 'facing', ease: [0.35, 0.4] },
  hit: { window: [windup, windup + 5], damage, poise: 26, guard: 30, hitstop: 3, reach: 1.5, radius: 0.5, height: 1.15, arc },
});

const fell = (arc: Arc, heavy: string, anim: SwingAnim, damage: number, windup: number, step: Omit<NonNullable<MoveDef['motion']>, 'distance' | 'dir'> = { window: [windup - 12, windup + 3], ease: [0.35, 0.4] }): MoveDef => ({
  frames: windup + 36,
  anim,
  stamina: 32,
  cancel: windup + 22,
  release: windup + 24,
  combo: { light: 'light1', heavy },
  track: { window: [0, windup - 8], rate: 4 },
  motion: { ...step, distance: 1.0, dir: 'facing' },
  hit: { window: [windup, windup + 6], damage, poise: 58, guard: 60, hitstop: 5, reach: 1.6, radius: 0.6, height: 1.1, arc },
});

/** A razor's cut: out almost at once, light, and short. */
const cut = (arc: Arc, light: string, anim: SwingAnim, damage: number): MoveDef => ({
  frames: 24,
  anim,
  stamina: 9,
  cancel: 14,
  release: 16,
  combo: { light, heavy: 'heavy1' },
  track: { window: [0, 6], rate: 10 },
  motion: { window: [1, 9], distance: 0.45, dir: 'facing', ease: [0.2, 0.5] },
  hit: { window: [7, 10], damage, poise: 7, guard: 10, hitstop: 1, reach: 1.05, radius: 0.4, height: 1.2, arc },
});

/** An espada's thrust: long and straight, and back at once; nothing at the sides. */
const pierce = (light: string, anim: SwingAnim, damage: number, windup: number): MoveDef => ({
  frames: windup + 20,
  anim,
  stamina: 13,
  cancel: windup + 9,
  release: windup + 11,
  combo: { light, heavy: 'heavy1' },
  track: { window: [0, windup - 2], rate: 9 },
  motion: { window: [windup - 8, windup + 1], distance: 0.8, dir: 'facing', ease: [0.3, 0.4] },
  hit: { window: [windup, windup + 3], damage, poise: 10, guard: 14, hitstop: 2, reach: 1.75, radius: 0.32, height: 1.2, arc: [0, 0], thrust: true },
});

/** A cutlass's cut: wide, and a little slower than the cane's. */
const hew = (arc: Arc, light: string, anim: SwingAnim, damage: number, windup: number): MoveDef => ({
  frames: windup + 20,
  anim,
  stamina: 15,
  cancel: windup + 11,
  release: windup + 13,
  combo: { light, heavy: 'heavy1' },
  track: { window: [0, windup - 3], rate: 8 },
  motion: { window: [windup - 9, windup + 2], distance: 0.55, dir: 'facing', ease: [0.3, 0.5] },
  hit: { window: [windup, windup + 4], damage, poise: 14, guard: 18, hitstop: 2, reach: 1.25, radius: 0.5, height: 1.15, arc },
});

const pick = (ids: readonly string[]): MoveSet => Object.fromEntries(ids.map((id) => [id, (PLAYER_MOVES as MoveSet)[id]]));

export const WEAPONS = {
  cane: {
    name: 'Sword-cane',
    note: 'A blade in a walking stick. Quick enough, and it reaches.',
    keen: { chance: 0.08, weight: 1.6 },
    wound: { chance: 0.25, load: 34 }, // a slim blade, made to be hidden and not to hew
    kinds: ['slash'],
    moves: pick(['light1', 'light2', 'light3', 'heavy1', 'heavy2']),
  },
  axe: {
    name: "Woodsman's Axe",
    note: 'From the Whateley woodpile. Slow to lift; what it bites, it staggers.',
    keen: { chance: 0.06, weight: 2 }, // seldom, and terribly
    wound: { chance: 0.3, load: 46 }, // it crushes as often as it opens; what it opens is wide
    kinds: ['slash', 'blunt'], // an edge with three pounds of iron behind it
    moves: {
      light1: chop([60, -80], 'light2', 'overhead', 34, 19),
      light2: chop([-70, 70], 'light1', 'backhand', 38, 19),
      heavy1: fell([110, -70], 'heavy2', 'cleave', 74, 34),
      heavy2: fell([100, -100], 'heavy1', 'wheel', 66, 32, { window: [7, 38], ease: [0.4, 0.35] }), // a flat forehand (round 13; the arc sets the sweep's way)
    },
  },
  razor: {
    name: 'Straight Razor',
    note: "A barber's razor from the Witch House. Four cuts before a cane finishes two; mind the short reach.",
    keen: { chance: 0.15, weight: 1.6 }, // many small cuts, and one in seven finds a vein
    wound: { chance: 0.45, load: 30 }, // nothing is keener: shallow, and everywhere
    kinds: ['slash'],
    moves: {
      light1: cut([60, -60], 'light2', 'slash', 15),
      light2: cut([-60, 60], 'light3', 'backhand', 15),
      light3: cut([50, -50], 'light4', 'slash', 16), // round 38: 13, 13, 14 and 20: a chain of 60 in 96 frames, 1.5 a stamina, against the cane's 41 a second and 1.6, and a shorter reach: nothing a person would keep it for
      light4: {
        frames: 32,
        anim: 'thrust',
        stamina: 12,
        cancel: 21,
        release: 23,
        combo: { light: 'light1', heavy: 'heavy1' },
        track: { window: [0, 9], rate: 8 },
        motion: { window: [3, 12], distance: 0.85, dir: 'facing', ease: [0.3, 0.4] },
        hit: { window: [11, 14], damage: 22, poise: 12, guard: 14, hitstop: 2, reach: 1.25, radius: 0.35, height: 1.2, arc: [0, 0] },
      },
      heavy1: {
        frames: 42,
        anim: 'lunge',
        stamina: 18,
        cancel: 29,
        release: 31,
        combo: { light: 'light1', heavy: 'heavy2' },
        track: { window: [0, 8], rate: 7 },
        motion: { window: [2, 16], distance: 2.2, dir: 'facing', ease: [0.2, 0.4] }, // a lunge
        hit: { window: [13, 17], damage: 30, poise: 16, guard: 20, hitstop: 3, reach: 1.3, radius: 0.4, height: 1.2, arc: [0, 0] },
      },
      heavy2: {
        frames: 46,
        anim: 'whirl',
        stamina: 20,
        cancel: 32,
        release: 34,
        combo: { light: 'light1', heavy: 'heavy1' },
        track: { window: [0, 10], rate: 6 },
        motion: { window: [1, 23], distance: 0.6, dir: 'facing', ease: [0.3, 0.4] },
        hit: { window: [16, 21], damage: 32, poise: 18, guard: 22, hitstop: 3, reach: 1.2, radius: 0.5, height: 1.1, arc: [-120, 120] },
      },
    },
  },
  cutlass: {
    name: "Obed Marsh's Cutlass",
    note: 'Off the Sumatra Queen, rusted at the basket. Wide cuts that find more than one foe.',
    keen: { chance: 0.08, weight: 1.6 },
    wound: { chance: 0.35, load: 36 }, // a curved edge draws as it cuts
    kinds: ['slash'],
    moves: {
      light1: hew([80, -80], 'light2', 'slash', 25, 13),
      light2: hew([-80, 80], 'light3', 'backhand', 25, 13),
      light3: hew([10, -10], 'light1', 'overhead', 34, 17),
      heavy1: fell([150, -150], 'heavy2', 'whirl', 48, 28, { window: [8, 34], ease: [0.35, 0.4] }),
      heavy2: fell([0, 0], 'heavy1', 'cleave', 58, 30, { window: [6, 36], ease: [0.4, 0.35] }),
    },
  },
  rapier: {
    name: "Zamacona's Espada",
    note: 'A Spanish sword of 1541, from the depths of K\'n-yan. It reaches past a foe\'s guard; mind its narrow line.',
    keen: { chance: 0.12, weight: 1.8 }, // a point, put where it is meant to go
    wound: { chance: 0.2, load: 34 }, // a narrow hole, that closes on itself
    kinds: ['thrust'],
    moves: {
      light1: pierce('light2', 'thrust', 22, 11),
      light2: pierce('light1', 'thrust', 24, 11),
      heavy1: {
        ...pierce('light1', 'lunge', 46, 23),
        frames: 52,
        stamina: 22,
        combo: { light: 'light1', heavy: 'heavy1' },
        motion: { window: [11, 27], distance: 2.8, dir: 'facing', ease: [0.35, 0.4] }, // the lunge
        hit: { window: [23, 27], damage: 46, poise: 22, guard: 26, hitstop: 3, reach: 1.8, radius: 0.34, height: 1.2, arc: [0, 0], thrust: true },
      },
    },
  },
} satisfies Record<string, WeaponDef>;

export type WeaponId = keyof typeof WEAPONS;
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];
export const isWeapon = (id: string): id is WeaponId => Object.hasOwn(WEAPONS, id);

/** The swings that put a point straight in: the cane's lunge, the razor's thrust and lunge, the espada's every blow. */
const THRUSTS: ReadonlySet<string> = new Set<SwingAnim>(['thrust', 'lunge']);

/** What sort of blow `move` is, struck with `id` in hand. */
export const kindsOf = (id: WeaponId, move: MoveDef | undefined): readonly DamageType[] => (move?.anim && THRUSTS.has(move.anim) ? ['thrust'] : WEAPONS[id].kinds);

/** The investigator's moves with `id` in hand: the sword-cane's chains give way to the weapon's. */
export function armedMoves(id: WeaponId): MoveSet {
  const rest = Object.entries(PLAYER_MOVES).filter(([k]) => !k.startsWith('light') && !k.startsWith('heavy'));
  return { ...Object.fromEntries(rest), ...WEAPONS[id].moves };
}

/** Where each weapon is to be had, as the rumour the Arms page tells of one not yet found (round 60). The sword-cane is carried from the start. */
export const WEAPON_WHERE: Readonly<Record<Exclude<WeaponId, 'cane'>, string>> = {
  axe: 'It lies in the kitchen of the Whateley farmhouse, in Dunwich.',
  razor: 'It lies in the parlour of the Witch House, in Arkham.',
  cutlass: "It lies in the cells off the Drowned Hall of Y'ha-nthlei, beneath Innsmouth.",
  rapier: "Zamacona gives it, in K'n-yan, once Tsathoggua is stilled.",
};

