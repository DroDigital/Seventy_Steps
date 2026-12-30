/**
 * What the things a foe leaves sound like (2026-12-28; docs/LOOT.md): each as it strikes the ground, by what it is made of, and as it goes
 * into a pocket. Recipes, a little different each time (render/audio/vary.ts); `front` is a recording that plays before a recipe where
 * there is one that fits. The rare two ring as they come to rest, and again as they are taken. Data only.
 */
import type { LootMatter } from './foeLootTuning';
import type { SampleSetId } from './samples';
import { noise, tone, type Sound } from './sounds';

export interface LootSound {
  sound: Sound;
  front?: { set: SampleSetId; gain: number; pitch: number };
}

const tick = (hz: number, at: number, gain: number, ring = 0.16): Sound => [noise('bandpass', hz, 0.02, gain * 2.4, { at, q: 6 }), tone('sine', hz * 0.62, ring, gain * 0.5, { at, to: hz * 0.61 })];

/** On the ground: played at each touch, softer at each (render/foeLootPose.ts `touches`). */
export const LOOT_LANDS: Readonly<Record<LootMatter, LootSound>> = {
  glass: { sound: [noise('lowpass', 620, 0.07, 0.5, { to: 240 }), tone('sine', 1650, 0.2, 0.12, { to: 1610 }), tone('sine', 2780, 0.13, 0.06, { at: 0.004 }), noise('bandpass', 3400, 0.025, 0.36, { q: 4 })] }, // a full bottle on earth: a knock, and its own low ring
  tin: { sound: [noise('lowpass', 760, 0.08, 0.46, { to: 260 }), tone('triangle', 342, 0.2, 0.16, { to: 318 }), tone('sine', 1120, 0.13, 0.09, { at: 0.003, to: 1080 }), noise('bandpass', 900, 0.24, 0.16, { at: 0.05, to: 520, q: 1.6, attack: 0.05 })] }, // a thin tin struck, and what is left in it running to the other end
  brass: { sound: [...tick(5200, 0, 0.16), ...tick(6100, 0.035, 0.11), ...tick(4700, 0.085, 0.09), noise('lowpass', 500, 0.04, 0.26, { to: 200 })] },
  crystals: { sound: [noise('bandpass', 1500, 0.08, 0.5, { to: 2600, q: 1.1, attack: 0.004 }), noise('lowpass', 420, 0.07, 0.42, { to: 160 }), ...[0.05, 0.075, 0.1, 0.13, 0.17].map((at, i) => noise('highpass', 5200 + 420 * i, 0.02, 0.26, { at, attack: 0.002 }))] }, // the packet slapped down, torn open, the grains running
  gold: { sound: [...tick(4300, 0, 0.2, 0.34), ...tick(5150, 0.05, 0.14, 0.26), ...tick(3800, 0.11, 0.12, 0.3), ...tick(5600, 0.19, 0.07, 0.2), noise('lowpass', 460, 0.05, 0.3, { to: 180 })], front: { set: 'click', gain: 0.35, pitch: 1.35 } },
  gem: { sound: [...tick(3600, 0, 0.18, 0.4), tone('sine', 1840, 0.3, 0.09, { to: 1825 }), noise('lowpass', 560, 0.045, 0.32, { to: 210 })] },
  leaf: { sound: [noise('bandpass', 2300, 0.16, 0.2, { to: 1500, q: 1.1, attack: 0.05 })] },
  stone: { sound: [noise('lowpass', 520, 0.13, 0.42, { to: 110 }), tone('sine', 128, 0.16, 0.3, { to: 62 }), noise('bandpass', 1500, 0.04, 0.32, { q: 2 })], front: { set: 'stoneJoint', gain: 0.5, pitch: 1.3 } },
  shard: { sound: [tone('sine', 2093, 0.9, 0.07, { to: 2078, attack: 0.05 }), tone('sine', 1480, 1.1, 0.07, { at: 0.06, to: 1466, attack: 0.08 })], front: { set: 'yogGlass', gain: 0.4, pitch: 1.12 } },
};

/** Into the pocket. */
export const LOOT_TAKES: Readonly<Record<LootMatter, LootSound>> = {
  glass: { sound: [noise('bandpass', 1300, 0.09, 0.4, { to: 800, q: 1, attack: 0.02 }), tone('sine', 2350, 0.24, 0.1, { at: 0.05, to: 2320 }), noise('bandpass', 4300, 0.022, 0.4, { at: 0.05, q: 6 })] }, // cloth, and glass against glass
  tin: { sound: [noise('bandpass', 1200, 0.09, 0.4, { to: 760, q: 1, attack: 0.02 }), tone('triangle', 356, 0.16, 0.12, { at: 0.05, to: 338 }), noise('bandpass', 820, 0.26, 0.2, { at: 0.07, to: 480, q: 1.5, attack: 0.06 })] }, // cloth, the tin, and its petrol after it
  brass: { sound: [noise('bandpass', 1400, 0.08, 0.36, { to: 900, q: 1, attack: 0.02 }), ...tick(5400, 0.05, 0.15), ...tick(4900, 0.09, 0.13), ...tick(5900, 0.14, 0.09)] },
  crystals: { sound: [noise('bandpass', 2700, 0.08, 0.46, { to: 1900, q: 1.5, attack: 0.012 }), noise('bandpass', 1800, 0.06, 0.34, { at: 0.08, q: 1.7 }), ...[0.05, 0.08, 0.12].map((at, i) => noise('highpass', 5000 + 400 * i, 0.02, 0.2, { at, attack: 0.002 }))] },
  gold: { sound: [...tick(4400, 0, 0.19, 0.32), ...tick(5000, 0.06, 0.16, 0.3), ...tick(4100, 0.13, 0.14, 0.34)] },
  gem: { sound: [tone('sine', 1760, 0.4, 0.13, { to: 1772 }), tone('sine', 2637, 0.3, 0.06, { at: 0.05 }), ...tick(3900, 0, 0.12, 0.2)] },
  leaf: { sound: [noise('bandpass', 2300, 0.18, 0.42, { to: 1500, q: 1.2, attack: 0.03 }), noise('bandpass', 3200, 0.07, 0.24, { at: 0.12, q: 2.5 })], front: { set: 'page', gain: 0.9, pitch: 1.05 } },
  stone: { sound: [noise('lowpass', 700, 0.09, 0.45, { to: 200 }), tone('sine', 196, 0.6, 0.18, { to: 194, attack: 0.02 }), tone('sine', 1174, 0.9, 0.08, { at: 0.05, attack: 0.04 }), tone('sine', 1760, 0.8, 0.05, { at: 0.12, attack: 0.04 })] },
  shard: { sound: [tone('sine', 1396, 1, 0.09, { to: 1385, attack: 0.03 }), tone('sine', 2093, 0.9, 0.07, { at: 0.08, to: 2070, attack: 0.04 }), tone('sine', 98, 0.9, 0.18, { attack: 0.08, to: 92 })], front: { set: 'yogGlass', gain: 0.5, pitch: 0.92 } },
};

/** The rare two, as they come to rest: four notes going up, each let ring, that nothing else in the world plays; heard from farther off than the rest. */
export const LOOT_RARE: Sound = [587.3, 880, 1174.7, 1760].flatMap((hz, i) => [tone('sine', hz, 1.5 - i * 0.12, 0.085, { at: 0.08 + i * 0.13, attack: 0.012 }), tone('sine', hz * 2.005, 0.8, 0.02, { at: 0.08 + i * 0.13, attack: 0.01 })]);

/** How loud: on the ground, into the pocket; and how far off each is heard, metres. */
export const LOOT_LEVEL = { lands: 0.6, takes: 0.75, rare: 0.95, near: 18, far: 38 } as const;
