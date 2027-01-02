/**
 * What a blow is as a push, and what it meets (docs/IMPACT.md; read by the picture and by the sound, never by the fight). A push is
 * the momentum a person can give, in newton-seconds: he is a scholar with a stick, an axe or a revolver, so nothing he strikes flies.
 * MATTER is what each creature is to the ear and to the hand that strikes it. Pure.
 */

import { assetOwner } from './modelAssets';

export type WeaponPush = 'cane' | 'axe' | 'razor' | 'cutlass' | 'rapier' | 'revolver' | 'limb';

/** Newton-seconds a landed blow gives: a light one, a heavy one. (A felling axe's two kilos at some 15 m/s with the arms behind it; a .38's ten grams at 260 m/s.) */
export const PUSH: Readonly<Record<WeaponPush, readonly [light: number, heavy: number]>> = {
  cane: [10, 18],
  axe: [30, 45],
  razor: [5, 9],
  cutlass: [15, 26],
  rapier: [7, 14],
  revolver: [4, 4],
  limb: [34, 54], // what has come out of his sleeve (docs/OUTSIDENESS.md 7.3): as thick as a wrist and three metres of it, and no weapon of his: nothing he can lift strikes so heavily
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

/** Metres of a limb, bone and all, that a killing blow goes through, by a light one and a heavy one (docs/IMPACT.md §7): a felling axe a man's thigh, a cutlass his arm, the blade in a cane his wrist or a thin
 * forearm, a razor nothing but an ear or a finger. (What it does not go through it opens.) A point and a round part nothing. */
export const SEVERS: Readonly<Record<WeaponPush, readonly [light: number, heavy: number]>> = {
  axe: [0.13, 0.22],
  cutlass: [0.105, 0.155],
  rapier: [0.05, 0.085],
  cane: [0.055, 0.09],
  razor: [0.02, 0.03],
  revolver: [0, 0],
  limb: [0.12, 0.2], // (it cuts nothing: it takes hold and wrenches, and what comes off comes off torn)
};
/** How much harder than flesh each matter is to go through: a limb of it counts for so many times its breadth. */
export const TOUGH: Readonly<Record<Matter, number>> = { flesh: 1, hide: 1.15, wet: 0.95, bone: 1.2, chitin: 1.1, dry: 0.75, slime: 0.5 };
