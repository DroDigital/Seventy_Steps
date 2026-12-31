/**
 * How the blows sit in the whole sound (2026-12-28; docs/IMPACT.md §6): their own bus, the moment a blow to the head dulls the world, and
 * what gives way under a shot (render/audio/engine.ts), and how far each part of a blow carries (render/audio/blows.ts). Data only.
 */

/**
 * The blows' bus: a compressor one blow hardly touches and a pile of them leans on, then a drive into a soft ceiling, which thickens a crack as
 * a loud one is thick to the ear and lets no pile of them past full scale. `makeUp`: decibels WebAudio adds to a compressor of these numbers
 * unasked, taken off again (measured: tools/impact_ab.mjs --bus). `drive`: how much louder they go in; `straight`: the share of full scale up
 * to which nothing is bent, `ceiling`: the most that comes out.
 */
export const BLOW_BUS = { threshold: -9, knee: 6, ratio: 4, attack: 0.005, release: 0.12, makeUp: 2.9, drive: 1.5, straight: 0.35, ceiling: 0.84 };

/** A blow to the head: the low-pass over the world, Hz open and shut; the seconds (time constants) it takes to shut and to open, and how long the hardest holds it. Shut, a warning is still a warning: nothing under `shut` is lost. */
export const DAZE = { open: 20000, shut: 1500, down: 0.006, hold: 0.22, up: 0.24 };

/** Under a shot: the most the bed and the music give way, and in what time. */
export const DUCK = { most: 0.62, down: 0.008, hold: 0.16, up: 0.32 };

/** What part of a blow a sound is: its crack, what it did to what it met, the weight of it. */
export type Carry = 'crack' | 'matter' | 'body';

/** How far each carries, metres from the ear (the camera, some five behind him): whole to the first, gone at the second. Far off only the weight is left. */
export const CARRY: Readonly<Record<Carry, readonly [whole: number, gone: number]>> = { crack: [7, 19], matter: [7, 28], body: [7, 46] };

/** What the air takes: the low-pass is whole to `from` metres and falls an octave every `octave` more, to `least` Hz. */
export const AIR = { from: 7, octave: 8, top: 18000, least: 700 };

/**
 * How no two blows are alike beyond their takes: each layer's decibels either way and a share of its rate either way, seconds late at most (the
 * first layer never is: the blow is heard as it lands); and the blow's own lean, the same for all of it: decibels taken from its crack and
 * given to its body, or the other way.
 */
export const STRAY = { db: 1.8, rate: 0.045, late: 0.007, lean: 1.2 };
