/**
 * The open world's ground mist, thickened in the courts of the horrors it fits (round 78, asked: "add the open world fog to every fitting boss arena as well to enhance
 * atmosphere even more"). The mist of a court is its realm's own (data/fogs.ts), made `density` times as thick and `height` times as deep, drifting in the patches a
 * place wants; it gathers as the camera crosses the wall (render/courtMist.ts) and is whole a few metres inside. It stays a low mist (the roofs, the towers and the sky
 * stand clear above it, as the open world's does) and a fight's ground keeps its contrast, so none is thicker than the Black Man's river, which the round 71 places were
 * made to be seen over (2026-12-25: twice the realm's and pale, it hid the ground, the house and the horror's feet: now a little over the
 * realm's, shallower, in drifts, and in the court's own dark colour, data/courtLooks.ts). Left without: the Colossus (a desert's clear air, only sand blown along its walls) and Yig (a dry plateau, its pits).
 */

export interface ArenaMist {
  density: number; // times the realm's mist at the ground
  height: number; // times the metres over which it thins
  haze?: number; // times its thin haze (the lamps' height)
  patchy?: number; // 0: an even veil; 1: drifts with clear air between (else the realm's)
}

export const ARENA_MISTS: Readonly<Record<string, ArenaMist>> = {
  simon_orne: { density: 1.25, height: 0.85, patchy: 0.85 }, // a burying ground's mist, lying among the stones
  colour_out_of_space: { density: 1.1, height: 0.8, haze: 1, patchy: 0.7 }, // the blasted ground's, a pale ash-fog in the dry basin
  black_man: { density: 1.3, height: 0.85, patchy: 0.85 }, // the black river's, lying on the water and the island
  shub_niggurath: { density: 1.2, height: 0.85, haze: 1.05, patchy: 0.8 }, // the grove's breath, among the pods and spores
  medusa_gorgon: { density: 1.02, height: 0.75, haze: 0.6, patchy: 0.85 }, // smoke and ash over a burned house
  martins_beach_horror: { density: 1.25, height: 0.85, patchy: 0.75 }, // sea fog off the basin
  edward_hutchinson: { density: 1.1, height: 0.85 }, // the keep's: a thin mist under the storm
  nug: { density: 1.2, height: 0.85, patchy: 0.7 }, // the damp of the channels
  bokrug: { density: 1.3, height: 0.85, patchy: 0.85 }, // mist off the lake of Ib
  cthulhu: { density: 1.2, height: 0.85, haze: 1, patchy: 0.7 }, // sea-mist over the lagoon
  hastur: { density: 1.25, height: 0.85, patchy: 0.85 }, // Carcosa's, drifting through the tiers
  zkauba: { density: 1.1, height: 0.85 },
  other_gods: { density: 1.35, height: 0.8, patchy: 0.6 }, // the cloud-sea's edge curling at the ankle
  ancient_ones: { density: 1.1, height: 0.8, patchy: 0.3 }, // a still pale air
  daemon_pipers: { density: 1.2, height: 0.85, patchy: 0.9 }, // swirling to the tune
  yog_sothoth: { density: 1.05, height: 0.9 }, // the oil-bright haze, thin enough that the Gate's light reads from the gate (2026-12-12)
  azathoth: { density: 1.1, height: 0.8, haze: 1 }, // hot ash
  nyarlathotep: { density: 1.15, height: 0.85, patchy: 0.8 }, // ash drifting across the floor
};
