/**
 * What hangs in the air of the rooms of Tsath, the Stairs of Slumber, Ulthar to Kadath, risen R'lyeh, the Mi-Go cities, the Ultimate Void (2026-12-12; data/roomAir.ts has the type, world/roomAir.ts
 * places them, render/courtLife.ts lets them go): by 'dungeon' (every room of it that has none of its own) or 'dungeon/room'. Data only.
 *
 * Tsath: "the blue-litten caverns" of K'n-yan's under-city, a fine blue luminous dust, and in red Yoth and black N'kai the dark grows
 * thick, a soot that falls rather than drifts and slime that drips. R'lyeh: the drowned city newly up, steaming and dripping, weed
 * spores and a green-grey reek seeping from its crypts and, in Mu's court, from the pit Yaddith-Gho kept. Yuggoth: "fungous" and
 * lightless, spores on the black air, the cylinders' ivory sparks, the cold of space at the towers' feet. The Void: pale motes that do
 * not fall, runes "of no world" turning, the light of the Ultimate Gate. Ulthar to Kadath: dust of the road and Ulthar's warm hearths,
 * the brine of the wharves, Leng's yellow smoke, the cold of Kadath's height. The Stairs of Slumber: the priests' cavern of flame, its
 * censers' smoke; the threshold's still motes; the enchanted wood's pale spores (Dream-Quest).
 */

import type { RoomAir } from '../roomAir';

const BLUE = [0.42, 0.56, 0.95] as const; // K'n-yan's blue light (data/hallLore: the stalagmites' glow)
const SOOT = [0.12, 0.11, 0.13] as const;
const REEK = [0.5, 0.6, 0.52] as const; // R'lyeh's green-grey: a mist, never the anomaly's green
const SPORE = [0.62, 0.6, 0.5] as const;
const IVORY = [0.95, 0.86, 0.66] as const;
const PALE = [0.8, 0.86, 1.0] as const;
const DUST = [0.66, 0.6, 0.5] as const;
const EMBER = [1.0, 0.62, 0.28] as const;
const SMOKE = [0.42, 0.4, 0.4] as const;

export const AIR: Readonly<Record<string, readonly RoomAir[]>> = {
  // ── Tsath ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  tsath: [
    { y: [0.4, 5], rate: 0.5, life: [6, 10], size: [0.05, 0.1], colour: BLUE, alpha: 0.7, rise: 0.04, drift: 0.12, shape: 'spark', glow: true },
    { y: [0.2, 2], rate: 0.14, life: [7, 11], size: [2.2, 3.6], grow: 1.4, colour: [0.24, 0.28, 0.4], alpha: 0.1, drift: 0.15, shape: 'wisp' },
  ],
  'tsath/red_yoth': [
    { y: [0.4, 5], rate: 0.45, life: [6, 10], size: [0.05, 0.1], colour: [0.95, 0.42, 0.3], alpha: 0.6, rise: 0.05, drift: 0.12, shape: 'spark', glow: true },
    { y: [0.2, 1.6], rate: 0.12, life: [7, 11], size: [2.2, 3.6], grow: 1.4, colour: [0.34, 0.18, 0.15], alpha: 0.12, drift: 0.15, shape: 'wisp' },
  ],
  'tsath/nkai': [ // black N'kai: soot sinking out of the dark, a slow ooze of mist over the floor, a faint blue that is all the light there is
    { y: [6, 14], rate: 0.12, life: [8, 13], size: [0.06, 0.12], colour: SOOT, alpha: 0.85, gravity: 0.12, drag: 0.6, drift: 0.08, shape: 'disc' },
    { y: [0.1, 1.2], rate: 0.08, life: [9, 14], size: [3, 5], grow: 1.3, colour: [0.1, 0.11, 0.14], alpha: 0.22, drift: 0.1, shape: 'wisp' },
    { y: [0.5, 6], rate: 0.08, life: [6, 9], size: [0.05, 0.09], colour: BLUE, alpha: 0.6, rise: 0.03, drift: 0.1, shape: 'spark', glow: true },
  ],
  'tsath/temple': [ // the temple of Tsathoggua: gold dust in the lamps, incense
    { y: [1, 7], rate: 0.12, life: [6, 10], size: [0.05, 0.09], colour: [1.0, 0.82, 0.42], alpha: 0.7, rise: 0.05, drift: 0.1, shape: 'spark', glow: true },
    { y: [0.3, 3], rate: 0.06, life: [8, 12], size: [2.4, 4], grow: 1.5, colour: SMOKE, alpha: 0.12, rise: 0.12, drift: 0.12, shape: 'wisp' },
  ],
  'tsath/serpent_vault': [
    { y: [0.4, 5], rate: 0.45, life: [6, 10], size: [0.05, 0.1], colour: BLUE, alpha: 0.7, rise: 0.04, drift: 0.12, shape: 'spark', glow: true },
    { y: [5, 7], rate: 0.3, life: [1.2, 1.8], size: [0.04, 0.07], colour: [0.4, 0.46, 0.5], alpha: 0.7, gravity: 6, shape: 'streak' }, // what drips off the serpents' coils
  ],

  // ── risen R'lyeh ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  risen_rlyeh: [
    { y: [0.1, 1.4], rate: 0.18, life: [8, 12], size: [2.6, 4.4], grow: 1.4, colour: REEK, alpha: 0.12, rise: 0.05, drift: 0.12, shape: 'wisp' }, // the steam of what was drowned
    { y: [4.5, 6.2], rate: 0.4, life: [1.2, 1.8], size: [0.04, 0.07], colour: [0.6, 0.7, 0.66], alpha: 0.7, gravity: 6, shape: 'streak' }, // the walls still running with the sea
    { y: [0.3, 4], rate: 0.25, life: [6, 9], size: [0.05, 0.08], colour: SPORE, alpha: 0.55, rise: 0.03, drift: 0.12, shape: 'spark' },
  ],
  'risen_rlyeh/tide_pools': [
    { y: [0.05, 0.4], rate: 0.5, life: [1.4, 2.4], size: [0.06, 0.14], colour: [0.64, 0.78, 0.72], alpha: 0.6, rise: 0.4, shape: 'bubble' },
    { y: [0.1, 1.2], rate: 0.16, life: [8, 12], size: [2.6, 4.4], grow: 1.4, colour: REEK, alpha: 0.12, drift: 0.12, shape: 'wisp' },
  ],
  'risen_rlyeh/mu': [ // Mu's court before the trap-door: a reek off the black stone, the dead sea's drips, weed spores, the court's slow steam
    { y: [0.1, 1.6], rate: 0.08, life: [9, 14], size: [3.4, 5.6], grow: 1.4, colour: REEK, alpha: 0.14, rise: 0.04, drift: 0.14, shape: 'wisp' },
    { y: [0.5, 9], rate: 0.1, life: [7, 11], size: [0.05, 0.09], colour: SPORE, alpha: 0.55, rise: 0.04, drift: 0.12, shape: 'spark' },
    { y: [5, 6.5], rate: 0.1, life: [1.2, 1.8], size: [0.04, 0.07], colour: [0.6, 0.7, 0.66], alpha: 0.7, gravity: 6, shape: 'streak' },
  ],
  'risen_rlyeh/antechamber': [ // before the great door: the "stench" from beneath it
    { at: [0, 4], r: 3.5, y: [0.1, 2], rate: 0.9, life: [8, 12], size: [2.8, 4.6], grow: 1.5, colour: [0.42, 0.5, 0.42], alpha: 0.16, rise: 0.12, drift: 0.12, shape: 'wisp' },
    { y: [4.5, 6.2], rate: 0.4, life: [1.2, 1.8], size: [0.04, 0.07], colour: [0.6, 0.7, 0.66], alpha: 0.7, gravity: 6, shape: 'streak' },
  ],
  'risen_rlyeh/crypts': [
    { y: [0.1, 1], rate: 0.3, life: [9, 14], size: [2.2, 3.8], grow: 1.3, colour: [0.36, 0.42, 0.38], alpha: 0.18, drift: 0.08, shape: 'wisp' },
    { y: [0.3, 3], rate: 0.12, life: [5, 8], size: [0.05, 0.08], colour: [0.66, 0.9, 0.5], alpha: 0.5, rise: 0.04, drift: 0.08, shape: 'spark', glow: true }, // the phosphor of the crypts' slime
  ],

  // ── the Mi-Go's cities on Yuggoth ──────────────────────────────────────────────────────────────────────────────────────────────────────
  migo_cities: [
    { y: [0.2, 5], rate: 0.4, life: [7, 11], size: [0.05, 0.1], colour: SPORE, alpha: 0.6, rise: 0.04, drift: 0.14, shape: 'spark' },
    { y: [0.1, 1.2], rate: 0.12, life: [8, 12], size: [2.4, 4], grow: 1.4, colour: [0.22, 0.24, 0.3], alpha: 0.14, drift: 0.2, flow: { x: 0.2, z: 0.1 }, shape: 'wisp' },
  ],
  'migo_cities/fungus': [
    { y: [0.2, 3], rate: 1.0, life: [7, 11], size: [0.06, 0.12], colour: [0.7, 0.64, 0.5], alpha: 0.6, rise: 0.06, drift: 0.12, shape: 'spark' },
    { y: [0.1, 1], rate: 0.2, life: [8, 12], size: [2.4, 4], grow: 1.4, colour: [0.34, 0.32, 0.26], alpha: 0.14, rise: 0.06, drift: 0.1, shape: 'wisp' },
  ],
  'migo_cities/spore_field': [
    { y: [0.2, 3], rate: 1.2, life: [7, 11], size: [0.06, 0.12], colour: [0.7, 0.64, 0.5], alpha: 0.65, rise: 0.08, drift: 0.14, shape: 'spark' },
    { y: [0.2, 2], rate: 0.12, life: [5, 8], size: [0.05, 0.08], colour: [0.6, 0.78, 0.9], alpha: 0.6, rise: 0.05, drift: 0.1, shape: 'spark', glow: true },
  ],
  'migo_cities/surgery': [ // where brains are lifted out: a cold hiss of vapour, the instruments' sparks
    { y: [0.6, 2.2], rate: 0.25, life: [3, 5], size: [1.4, 2.4], grow: 1.6, colour: [0.7, 0.76, 0.82], alpha: 0.12, rise: 0.15, drift: 0.2, shape: 'wisp' },
    { y: [1, 4], rate: 0.3, life: [0.4, 0.8], size: [0.03, 0.06], colour: IVORY, alpha: 0.9, drift: 0.8, gravity: 2, shape: 'spark', glow: true },
  ],
  'migo_cities/brain_rack': [
    { y: [0.5, 5], rate: 0.25, life: [3, 6], size: [0.04, 0.07], colour: IVORY, alpha: 0.8, rise: 0.08, drift: 0.1, shape: 'spark', glow: true },
    { y: [0.1, 1.2], rate: 0.12, life: [8, 12], size: [2.4, 4], grow: 1.4, colour: [0.22, 0.24, 0.3], alpha: 0.14, drift: 0.15, shape: 'wisp' },
  ],
  'migo_cities/cylinders': [ // the hall of the cylinders: spores in the black air, the sockets' ivory sparks rising toward the throne, a cold low reek
    { y: [0.3, 12], rate: 0.12, life: [7, 11], size: [0.05, 0.1], colour: SPORE, alpha: 0.6, rise: 0.05, drift: 0.12, shape: 'spark' },
    { y: [1, 10], rate: 0.08, life: [3, 6], size: [0.04, 0.08], colour: IVORY, alpha: 0.85, rise: 0.25, drift: 0.12, shape: 'spark', glow: true },
    { y: [0.1, 1.4], rate: 0.05, life: [9, 14], size: [3.4, 5.6], grow: 1.4, colour: [0.2, 0.22, 0.28], alpha: 0.16, drift: 0.16, flow: { x: 0.15, z: 0.1 }, shape: 'wisp' },
  ],

  // ── the Ultimate Void ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  ultimate_void: [
    { y: [0.3, 8], rate: 0.4, life: [8, 13], size: [0.05, 0.1], colour: PALE, alpha: 0.75, drift: 0.06, shape: 'spark', glow: true }, // motes that neither rise nor fall
    { y: [1, 6], rate: 0.04, life: [6, 10], size: [0.4, 0.7], colour: PALE, alpha: 0.35, drift: 0.05, spin: 0.3, shape: 'rune', glow: true },
  ],
  'ultimate_void/mirrors': [
    { y: [0.3, 8], rate: 0.4, life: [8, 13], size: [0.05, 0.1], colour: PALE, alpha: 0.75, drift: 0.06, shape: 'spark', glow: true },
    { y: [1, 6], rate: 0.05, life: [5, 8], size: [0.5, 0.9], colour: [0.9, 0.92, 1.0], alpha: 0.3, drift: 0.04, spin: -0.4, shape: 'ring', glow: true },
  ],
  'ultimate_void/ultimate': [ // before the Ancient Ones on their pedestals: their light's motes, runes turning slowly, rings let go off the Gate
    { y: [0.3, 14], rate: 0.12, life: [9, 14], size: [0.05, 0.1], colour: PALE, alpha: 0.8, drift: 0.05, shape: 'spark', glow: true },
    { y: [1.5, 10], rate: 0.02, life: [7, 11], size: [0.5, 0.9], colour: [0.86, 0.8, 1.0], alpha: 0.35, drift: 0.04, spin: 0.25, shape: 'rune', glow: true },
    { at: [0, 18], r: 5, y: [4, 12], rate: 0.25, life: [5, 8], size: [0.8, 1.4], grow: 2, colour: PALE, alpha: 0.25, drift: 0.05, flow: { x: 0, z: -0.3 }, shape: 'ring', glow: true },
  ],

  // ── Ulthar to Kadath ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  ulthar_kadath: [
    { y: [0.2, 4], rate: 0.25, life: [6, 10], size: [0.04, 0.08], colour: DUST, alpha: 0.5, rise: 0.03, drift: 0.2, flow: { x: 0.2, z: 0 }, shape: 'spark' },
  ],
  'ulthar_kadath/ulthar': [ // Ulthar's hearths: a warm thread of smoke, the chimney's sparks, the cats' quiet dust
    { y: [0.2, 4], rate: 0.25, life: [6, 10], size: [0.04, 0.08], colour: DUST, alpha: 0.5, rise: 0.03, drift: 0.15, shape: 'spark' },
    { y: [5.5, 7], rate: 0.08, life: [3, 5], size: [0.04, 0.07], colour: EMBER, alpha: 0.8, rise: 0.5, drift: 0.2, shape: 'spark', glow: true },
  ],
  'ulthar_kadath/wharf': [
    { y: [0.1, 1.4], rate: 0.2, life: [7, 11], size: [2.4, 4], grow: 1.4, colour: [0.56, 0.6, 0.64], alpha: 0.12, drift: 0.3, flow: { x: 0.3, z: 0.1 }, shape: 'wisp' }, // the brine's haze off Dylath-Leen's water
  ],
  'ulthar_kadath/docks': [
    { y: [0.1, 1.4], rate: 0.2, life: [7, 11], size: [2.4, 4], grow: 1.4, colour: [0.56, 0.6, 0.64], alpha: 0.12, drift: 0.3, flow: { x: 0.3, z: 0.1 }, shape: 'wisp' },
  ],
  'ulthar_kadath/galleys': [ // the black galleys' moon-beasts: a reek off their holds
    { y: [0.1, 1.4], rate: 0.2, life: [7, 11], size: [2.4, 4], grow: 1.4, colour: [0.36, 0.38, 0.4], alpha: 0.14, drift: 0.3, flow: { x: 0.3, z: 0.1 }, shape: 'wisp' },
  ],
  'ulthar_kadath/leng': [ // the monastery on Leng: the yellow silk's smoke, its lamp's sparks
    { y: [0.3, 4], rate: 0.14, life: [8, 12], size: [2.4, 4.2], grow: 1.5, colour: [0.62, 0.56, 0.32], alpha: 0.12, rise: 0.1, drift: 0.12, shape: 'wisp' },
    { y: [0.5, 9], rate: 0.12, life: [5, 8], size: [0.04, 0.08], colour: [1.0, 0.86, 0.42], alpha: 0.7, rise: 0.06, drift: 0.1, shape: 'spark', glow: true },
  ],
  'ulthar_kadath/monastery': [
    { y: [0.3, 4], rate: 0.25, life: [8, 12], size: [2.4, 4.2], grow: 1.5, colour: [0.62, 0.56, 0.32], alpha: 0.12, rise: 0.1, drift: 0.12, shape: 'wisp' },
  ],
  'ulthar_kadath/gug_city': [
    { y: [0.2, 4], rate: 0.3, life: [6, 10], size: [0.05, 0.1], colour: [0.4, 0.38, 0.36], alpha: 0.5, gravity: 0.05, drift: 0.1, shape: 'spark' },
    { y: [0.1, 1.4], rate: 0.12, life: [8, 12], size: [2.6, 4.4], grow: 1.4, colour: [0.2, 0.2, 0.22], alpha: 0.16, drift: 0.12, shape: 'wisp' },
  ],
  'ulthar_kadath/kadath': [ // the onyx castle on Kadath's height: snow on the cold wind, the towers' lamps' gold
    { y: [6, 16], rate: 0.12, life: [6, 10], size: [0.05, 0.1], colour: [0.9, 0.92, 0.98], alpha: 0.75, gravity: 0.5, drag: 0.6, drift: 0.3, flow: { x: 0.6, z: 0.2 }, shape: 'disc' },
    { y: [0.1, 1.4], rate: 0.05, life: [8, 12], size: [3, 5], grow: 1.4, colour: [0.6, 0.62, 0.7], alpha: 0.12, drift: 0.3, flow: { x: 0.5, z: 0.2 }, shape: 'wisp' },
    { y: [2, 14], rate: 0.05, life: [5, 8], size: [0.04, 0.08], colour: [1.0, 0.84, 0.5], alpha: 0.7, rise: 0.08, drift: 0.12, shape: 'spark', glow: true },
  ],
  'ulthar_kadath/kadath_climb': [
    { y: [6, 12], rate: 0.6, life: [6, 10], size: [0.05, 0.1], colour: [0.9, 0.92, 0.98], alpha: 0.75, gravity: 0.5, drag: 0.6, drift: 0.3, flow: { x: 0.6, z: 0.2 }, shape: 'disc' },
  ],

  // ── the Stairs of Slumber ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  'slumber/threshold': [ // the seventy steps' head: motes hanging as in sleep
    { y: [0.5, 5], rate: 0.4, life: [9, 14], size: [0.05, 0.09], colour: [0.86, 0.8, 0.66], alpha: 0.6, rise: 0.02, drift: 0.05, shape: 'spark', glow: true },
  ],
  'slumber/cavern': [ // the cavern of flame: the censers' smoke and embers, where Nasht and Kaman-Thah keep the way
    { y: [0.5, 4], rate: 0.3, life: [3, 6], size: [0.04, 0.08], colour: EMBER, alpha: 0.85, rise: 0.6, drift: 0.2, shape: 'spark', glow: true },
    { y: [1, 5], rate: 0.12, life: [8, 12], size: [2.4, 4.4], grow: 1.6, colour: SMOKE, alpha: 0.1, rise: 0.25, drift: 0.12, shape: 'wisp' },
  ],
  'slumber/deeper': [ // the enchanted wood below: the fungi's pale spores, the zoogs' wood
    { y: [0.2, 4], rate: 0.5, life: [7, 11], size: [0.05, 0.1], colour: [0.72, 0.9, 0.95], alpha: 0.55, rise: 0.04, drift: 0.1, shape: 'spark', glow: true },
    { y: [0.1, 1.2], rate: 0.12, life: [8, 12], size: [2.4, 4], grow: 1.4, colour: [0.3, 0.36, 0.34], alpha: 0.12, drift: 0.1, shape: 'wisp' },
  ],
};
