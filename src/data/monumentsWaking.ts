/**
 * The monuments of the waking world (data/monuments.ts): the university's campanile, rotunda and commencement theatre; Arkham's gallows
 * hill, a nameless tomb and a roofless nave; Dunwich's covered bridge, the Whateleys' barn and the mill at the falls; Innsmouth's dead
 * light, a wreck and the station of its given-up branch line; Providence's observatory and arcade, and the mill on Kingsport Head; Vermont's mine,
 * stone chamber and cold furnace. Sites found by `node tools/monument_sites.mjs`. The lines are the game's own.
 */

import type { MonumentDef } from './monuments';

export const MONUMENTS_WAKING: readonly MonumentDef[] = [
  // The university (within the first hour: its guards are the gentle ones).
  { id: 'hub_campanile', region: 'hub', at: { site: [338, 104, 25] }, monument: { form: 'campanile' }, name: 'The College Campanile', kind: 'tale', story: 'Herbert West—Reanimator',
    line: 'The bell has not been rung since the typhoid summer, when it tolled a week without stopping. Something nests where the ropes hang.', foes: { ids: ['rat_swarm'], n: 3 }, hoard: 300 },
  { id: 'hub_rotunda', region: 'hub', at: { site: [122, 212, 129] }, monument: { form: 'rotunda' }, name: "The Founders' Rotunda", kind: 'hoard', story: 'The Shadow Out of Time',
    line: 'Twelve columns about a founder nobody can name. The inscription was cut away, carefully, from the inside.', foes: { ids: ['reanimated_corpse', 'exham_troglodyte'], n: 3 }, hoard: 340 },
  { id: 'hub_theatre', region: 'hub', at: { site: [350, 308, 204] }, monument: { form: 'theatre' }, name: 'The Commencement Theatre', kind: 'den', story: 'The Thing on the Doorstep',
    line: 'Tiers of brick about a rostrum, where the college held its commencements until the year the audience kept their seats all night.', foes: { ids: ['reanimated_corpse', 'rat_swarm'], n: 4 }, hoard: 360, flasks: 1 },

  // Arkham.
  { id: 'arkham_hangmans_hill', region: 'arkham', at: { site: [326, 470, 238] }, monument: { form: 'gallows_hill' }, name: "Hangman's Hill", kind: 'rite', story: 'The Dreams in the Witch House',
    line: 'They hanged the last of them here in 1692, and built the scaffold to last. The ropes are newer than the wood.', foes: { ids: ['ghoul', 'moon_bog_wraith'], n: 3 }, hoard: 1000,
    fx: { form: 'motes', hue: 'bone' }, aura: -0.25 },
  { id: 'arkham_illegible_tomb', region: 'arkham', at: { site: [284, 170, 293] }, monument: { form: 'mausoleum' }, name: 'The Illegible Tomb', kind: 'den', story: 'The Unnamable',
    line: 'A slate-roofed tomb whose name the frost has taken. What lived behind the attic window was buried here, they say, in pieces.', foes: { ids: ['ghoul', 'reanimated_corpse'], n: 3 }, hoard: 950, flasks: 1 },
  { id: 'arkham_roofless_nave', region: 'arkham', at: { site: [200, 404, 77] }, monument: { form: 'abbey' }, name: 'The Roofless Nave', kind: 'tale', story: 'The Dreams in the Witch House',
    line: 'A church nobody would finish rebuilding. They pray in a cellar across town now, and leave the candles lit here.', again: 'The east window is lit. There is no glass in it, and no lamp.',
    foes: { ids: ['reanimated_corpse', 'rat_swarm', 'moon_bog_wraith'], n: 4 }, hoard: 900 },

  // Dunwich.
  { id: 'dunwich_covered_bridge', region: 'dunwich', at: { site: [208, 262, 194] }, monument: { form: 'covered_bridge' }, name: 'The Tunnel of the Bridge', kind: 'den', story: 'The Dunwich Horror',
    line: 'A covered bridge, black inside at noon. Strangers have never liked the smell of the village street beyond it.', foes: { ids: ['martense_degenerate', 'rat_swarm'], n: 4 }, hoard: 1900 },
  { id: 'dunwich_whateley_barn', region: 'dunwich', at: { site: [370, 136, 172] }, monument: { form: 'great_barn' }, name: 'The Whateley Cattle Barn', kind: 'hoard', story: 'The Dunwich Horror',
    line: 'Boarded to the eaves. They bought cattle year after year, and the herd never grew.', foes: { ids: ['martense_degenerate', 'thousand_young', 'martense_degenerate'], n: 3 }, hoard: 2300, aura: -0.3 },
  { id: 'dunwich_mill', region: 'dunwich', at: { site: [226, 70, 116] }, monument: { form: 'mill' }, name: 'The Mill at the Falls', kind: 'tale', story: 'The Dunwich Horror',
    line: 'The mill failed in 1806, and the wheel still turns when the hills speak. Nobody has seen who feeds the race.', foes: { ids: ['martense_degenerate', 'mi_go'], n: 3 }, hoard: 1800, flasks: 1 },

  // Innsmouth.
  { id: 'innsmouth_bygone_light', region: 'innsmouth', at: { site: [470, 344, 281] }, monument: { form: 'lighthouse', v: 1, glow: 'green' }, name: 'The Bygone Light', kind: 'anomaly', story: 'The Shadow over Innsmouth',
    line: 'The lamp went dark when the trade died. Now and then it answers Devil Reef, in a colour no keeper ever trimmed.', again: 'It is answering again. The reef has asked it something.',
    foes: { ids: ['deep_one', 'innsmouth_hybrid'], n: 4 }, hoard: 2600, fx: { form: 'column', hue: 'green' }, aura: -0.35 },
  { id: 'innsmouth_sumatra_queen', region: 'innsmouth', at: { site: [405, 471, 123] }, monument: { form: 'shipwreck' }, name: 'The Wreck of the Sumatra Queen', kind: 'hoard', story: 'The Shadow over Innsmouth',
    line: "Obed Marsh's barque, thrown up whole on the strand. What she carried home from the islands was never entered in any ledger.", foes: { ids: ['deep_one', 'innsmouth_hybrid', 'dagon_priest'], n: 4 }, hoard: 3000, flasks: 1 },
  { id: 'innsmouth_branch_station', region: 'innsmouth', at: { site: [190, 220, 238] }, monument: { form: 'depot' }, name: 'The Rowley Branch Station', kind: 'den', story: 'The Shadow over Innsmouth',
    line: 'The branch to Rowley was given up with the trade. The rails are rust, a car stands where it stopped, and something on the platform is still waiting for a train.', foes: { ids: ['innsmouth_hybrid', 'deep_one'], n: 4 }, hoard: 2500 },

  // Providence and Kingsport.
  { id: 'providence_observatory', region: 'providence', at: { site: [224, 470, 81] }, monument: { form: 'observatory', glow: 'purple' }, name: 'The Ladd Observatory', kind: 'tale', story: 'The Haunter of the Dark',
    line: 'The refractor still tracks, with no hand on the clockwork. It is trained on a steeple across the city, not on any star.', again: 'The dome has turned since you were last here. The steeple is still in the eyepiece.',
    foes: { ids: ['cthulhu_cultist', 'cthulhu_cultist', 'being_from_beyond', 'cthulhu_cultist'], n: 4 }, hoard: 2100 },
  { id: 'providence_arcade', region: 'providence', at: { site: [440, 338, 238] }, monument: { form: 'arcade' }, name: 'The Old Arcade', kind: 'den', story: 'The Case of Charles Dexter Ward',
    line: 'Granite columns and three tiers of shuttered shops. Ward bought his chemicals here, and the clerks remembered the smell of him.', foes: { ids: ['ghoul', 'cthulhu_cultist'], n: 4 }, hoard: 2300, flasks: 1 },
  { id: 'providence_kingsport_mill', region: 'providence', at: { site: [380, 38, 34] }, monument: { form: 'windmill' }, name: 'The Mill on Kingsport Head', kind: 'anomaly', story: 'The Strange High House in the Mist',
    line: 'The sails turn against the wind. From up here the mist is a sea, and there are lights moving under it.', foes: { ids: ['winged_hybrid'], n: 3 }, hoard: 1900, fx: { form: 'motes', hue: 'bone' }, aura: 0.3 },

  // The Vermont hills.
  { id: 'vermont_mine', region: 'vermont', at: { site: [244, 178, 140] }, monument: { form: 'minehead', glow: 'green' }, name: "The Outer Ones' Mine", kind: 'den', story: 'The Whisperer in Darkness',
    line: 'The shaft was sunk by no company. They come for a metal they cannot get on any other world, and they do not like the lamp.', foes: { ids: ['mi_go', 'martense_degenerate'], n: 3 }, hoard: 2600, aura: -0.25 },
  { id: 'vermont_stone_chamber', region: 'vermont', at: { site: [160, 316, 333] }, monument: { form: 'barrow', glow: 'purple' }, name: 'The Stone Chamber on the Hill', kind: 'rite', story: 'The Whisperer in Darkness',
    line: 'A mound older than the Pennacook, crowned with stones. The folk here cut the same sign on their lintels, and will not say why.', foes: { ids: ['moon_bog_wraith', 'martense_degenerate'], n: 4 }, hoard: 2400,
    fx: { form: 'ring', hue: 'purple' } },
  { id: 'vermont_cold_furnace', region: 'vermont', at: { site: [322, 442, 150] }, monument: { form: 'furnace' }, name: 'The Cold Furnace', kind: 'hoard', story: 'The Whisperer in Darkness',
    line: "An iron furnace out since the flood of '27, and its stack is warm. The charcoal kilns have been swept clean from the inside.", foes: { ids: ['rat_swarm', 'martense_degenerate', 'mi_go'], n: 4 }, hoard: 2500, flasks: 2 },
];
