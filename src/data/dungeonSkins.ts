/**
 * Each dungeon's own skin over its kit (2026-11-29, asked: the dungeons' insides "exhibit significant repetition and lack regional
 * distinction or inspiration"): seven houses wore the one plank wall and floor and five crypts the one block and flagstone, so the
 * Witch House's garret, the Whateleys' farmhouse, the Waite house in Innsmouth and a lodging in the Rue d'Auseil were one room.
 * Each now has the walls, floor and stone of its tale and its land: plaster over lath in Arkham's garret and the Paris lodging,
 * salt-greened in Innsmouth; raw boards and a floor of trodden earth at Dunwich; pine panelling in Vermont and dark oak by the
 * sea at Kingsport; a brownstone's cold tiles; Dutch brick under the Holland churchyard, moss-black stone in the swamp, nitre-
 * white catacombs in Pawtuxet. Only how a room looks: its kit's shapes, sound, trim and gloom are unchanged (data/kits.ts `kitOf`).
 */

import type { DungeonKit } from './kits';

export type DungeonSkin = Partial<Pick<DungeonKit, 'wall' | 'floor' | 'tone' | 'mix'>>;

export const DUNGEON_SKINS: Readonly<Record<string, DungeonSkin>> = {
  // the waking world's houses
  library: { wall: 'panel', floor: 'parquet', tone: [0.84, 0.72, 0.58], mix: 0.4 }, // oak panelling and walnut herringbone
  witch_house: { wall: 'plaster', floor: 'wood', tone: [0.7, 0.64, 0.56], mix: 0.45 }, // Gilman's garret: grimed plaster on lath, the bare boards
  deserted_house: { wall: 'boards', floor: 'wood', tone: [0.56, 0.52, 0.48], mix: 0.6 }, // silvered, rotten boards
  whateley_farm: { wall: 'boards', floor: 'mud', tone: [0.64, 0.54, 0.42], mix: 0.6 }, // raw boards over trodden earth, the upper storey gutted
  waite_house: { wall: 'paper', floor: 'wood', tone: [0.6, 0.7, 0.66], mix: 0.55 }, // a shipowner's parlour, its damask salt-greened and coming off the wall
  akeley: { wall: 'panel', floor: 'wood', tone: [0.86, 0.76, 0.6], mix: 0.45 }, // pine panelling of a Vermont farmhouse
  old_man_house: { wall: 'panel', floor: 'wood', tone: [0.62, 0.56, 0.5], mix: 0.55 }, // a sea-captain's dark oak, Kingsport
  rue_dauseil: { wall: 'plaster', floor: 'tomette', tone: [0.8, 0.66, 0.54], mix: 0.45 }, // a Paris lodging: plaster and terracotta tomettes
  munoz_rooms: { wall: 'paper', floor: 'parquet', tone: [0.8, 0.86, 0.9], mix: 0.45 }, // the brownstone's chilled rooms, papered and laid with parquet in a better day (2026-12-23: a kitchen's tiles ran under the damask)
  shunned_cellar: { wall: 'brick', floor: 'mud', tone: [0.72, 0.62, 0.54], mix: 0.45 }, // the shunned house's earthen cellar
  // the crypts and vaults
  curwen_catacombs: { wall: 'stone', floor: 'slab', tone: [0.86, 0.88, 0.82], mix: 0.5 }, // nitre-white, under the Pawtuxet farm
  outsider_crypt: { wall: 'rock', floor: 'slab', tone: [0.6, 0.62, 0.6], mix: 0.55 }, // hewn from the living rock under the castle
  hound_churchyard: { wall: 'brick', floor: 'mud', tone: [0.68, 0.56, 0.5], mix: 0.5 }, // a Dutch churchyard's brick vaults
  swamp_tomb: { wall: 'rubble', floor: 'mud', tone: [0.5, 0.58, 0.46], mix: 0.6 }, // the swamp's tomb, moss-black and seeping
  alchemist_cellars: { wall: 'rubble', floor: 'cobble', tone: [0.74, 0.66, 0.56], mix: 0.45 }, // the old château's cellars, warm limestone
  red_hook_vaults: { wall: 'brick', floor: 'cobble', tone: [0.64, 0.54, 0.5], mix: 0.5 }, // sooted brick under Red Hook
  starry_wisdom: { wall: 'stone', floor: 'encaustic', tone: [0.52, 0.52, 0.58], mix: 0.5 }, // the church's dark stone and its encaustic tiles
  sculptor_studio: { wall: 'marble', floor: 'mosaic', tone: [0.92, 0.9, 0.86], mix: 0.35 }, // pale stone over a mosaic floor in the Dreamlands
};
