/**
 * What a blow is as a push, and what it meets (docs/IMPACT.md; read by the picture and by the sound, never by the fight). A push is
 * the momentum a person can give, in newton-seconds: he is a scholar with a stick, an axe or a revolver, so nothing he strikes flies.
 * MATTER is what each creature is to the ear and to the hand that strikes it. Pure.
 */

import { assetOwner } from './modelAssets';

export type WeaponPush = 'cane' | 'axe' | 'razor' | 'cutlass' | 'rapier' | 'revolver';

/** Newton-seconds a landed blow gives: a light one, a heavy one. (A felling axe's two kilos at some 15 m/s with the arms behind it; a .38's ten grams at 260 m/s.) */
export const PUSH: Readonly<Record<WeaponPush, readonly [light: number, heavy: number]>> = {
  cane: [10, 18],
  axe: [30, 45],
  razor: [5, 9],
  cutlass: [15, 26],
  rapier: [7, 14],
  revolver: [4, 4],
};

/** What a foe's own blow gives, by the metres it is broad (its capsule's radius): what lands on the investigator, and what breaks a cask. */
export const foePush = (radius: number, heavy: boolean): number => Math.min(160, (18 + 60 * Math.max(0, radius - 0.3)) * (heavy ? 1.6 : 1));

/** What a creature is made of, to the ear and the hand. */
export type Matter = 'flesh' | 'hide' | 'wet' | 'bone' | 'chitin' | 'dry' | 'slime';

/** What is not flesh. (One table by the creature's id, which the demo's build prunes: tools/demo/rules.) */
const MATTERS: Readonly<Record<string, Matter>> = {
  gug: 'hide', ghast: 'hide', gnoph_keh: 'hide', gyaa_yothn: 'hide', shantak: 'hide', dhole: 'hide', wamp: 'hide', nameless_city_reptile: 'hide', serpent_man: 'hide', venusian_man_lizard: 'hide',
  night_gaunt: 'hide', moon_beast: 'hide', yig: 'hide', child_of_yig: 'hide', colossus_pyramids: 'hide', tsathoggua: 'hide',
  deep_one: 'wet', innsmouth_hybrid: 'wet', being_of_ib: 'wet', gnorri: 'wet', father_dagon: 'wet', mother_hydra: 'wet', martins_beach_horror: 'wet', star_spawn: 'wet', cthulhu: 'wet', bokrug: 'wet',
  tritons: 'wet', yithian: 'wet', yithian_archivist: 'wet', elder_thing: 'wet',
  mi_go: 'chitin', whisperer: 'chitin', zkauba: 'chitin', yekubian: 'chitin', rhan_tegoth: 'chitin',
  hybrid_mummy: 'dry', joseph_curwen: 'dry', reanimated_corpse: 'dry', the_outsider: 'dry', ym_bhi: 'dry', hypnos: 'dry', great_ones: 'dry',
  the_hound: 'bone', high_priest: 'bone',
  shoggoth: 'slime', formless_spawn: 'slime', flying_polyp: 'slime', being_from_beyond: 'slime', nug: 'slime', yeb: 'slime', thousand_young: 'slime', shub_niggurath: 'slime', hastur: 'slime',
  dunwich_horror: 'slime', the_unnamable: 'slime', shunned_house_entity: 'slime', curwen_pit_thing: 'slime', dr_munoz: 'slime', ghatanothoa: 'slime', azathoth: 'slime',
};

/** The matter of a creature by its key (`id` or `id#variant`): flesh, if nothing says otherwise. */
export const matterOf = (key: string): Matter => MATTERS[assetOwner(key.split('#')[0])] ?? 'flesh';

/** How much of a body a killing cut may take off, as a share of its weight, by a light blow and a heavy one: an axe takes a leg or a head, a sword-cane a hand or an arm, a razor a finger's breadth. (What it cannot take off it opens.) */
export const TAKES: Readonly<Record<WeaponPush, readonly [light: number, heavy: number]>> = {
  axe: [0.24, 0.6],
  cutlass: [0.16, 0.34],
  rapier: [0.05, 0.13],
  cane: [0.05, 0.13],
  razor: [0.015, 0.035],
  revolver: [0, 0],
};
