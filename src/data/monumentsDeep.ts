/**
 * The monuments of the realms beyond the waking world (data/monuments.ts): the Mountains' five-pointed tower, bridged towers and ring
 * of needles; Pnakotus's vaulted hall, platform and avenue of kings; K'n-yan's temple, amphitheatre and sealed gate; Mu's
 * copper temple, hall of pillars and wrong-angled spire; Yuggoth's bridge, windowless tower and cylinder works; and beyond the Gate the
 * coffin-shaped clock, the titan arch and the spires of Kythanil. Sites found by `node tools/monument_sites.mjs`. The lines are the game's own.
 */

import type { MonumentDef } from './monuments';

export const MONUMENTS_DEEP: readonly MonumentDef[] = [
  // The Mountains of Madness.
  { id: 'mountains_star_tower', region: 'mountains', at: { site: [334, 178, 255] }, monument: { form: 'star_tower', glow: 'green' }, name: 'The Five-Pointed Tower', kind: 'anomaly', story: 'At the Mountains of Madness',
    line: 'Five ribs of stone to a point no theodolite agrees on. The Old Ones raised it before there was anything alive to see it.', foes: { ids: ['elder_thing', 'gnoph_keh'], n: 5 }, hoard: 4400,
    fx: { form: 'column', hue: 'green' }, aura: -0.3 },
  { id: 'mountains_bridged_towers', region: 'mountains', at: { site: [160, 112, 150] }, monument: { form: 'bridge_towers', glow: 'green' }, name: 'The Bridged Towers', kind: 'den', story: 'At the Mountains of Madness',
    line: 'Two towers joined far overhead by a span no wind has broken in fifty million years. Something still crosses it.', foes: { ids: ['elder_thing', 'albino_penguin', 'gnoph_keh'], n: 6 }, hoard: 4800 },
  { id: 'mountains_needles', region: 'mountains', at: { site: [244, 316, 176] }, monument: { form: 'elder_spires', glow: 'purple' }, name: 'The Cluster of Needles', kind: 'rite', story: 'At the Mountains of Madness',
    line: 'Needle spires in a ring of five, as in the murals. The court between them is worn smooth by feet that were not feet.', foes: { ids: ['elder_thing'], n: 4 }, hoard: 4200 },

  // Pnakotus.
  { id: 'pnakotus_vaulted_hall', region: 'pnakotus', at: { site: [358, 130, 71] }, monument: { form: 'great_dome', glow: 'green' }, name: 'The Vaulted Hall of the Great Race', kind: 'tale', story: 'The Shadow Out of Time',
    line: 'A dome you remember from a body that was not yours. Your own handwriting is somewhere under this floor.', again: 'You knew which arch to take. You did not learn that here.',
    foes: { ids: ['yithian', 'hybrid_mummy'], n: 5 }, hoard: 4600 },
  { id: 'pnakotus_platform', region: 'pnakotus', at: { site: [430, 262, 239] }, monument: { form: 'ziggurat', glow: 'green' }, name: "The Watchers' Platform", kind: 'rite', story: 'The Shadow Out of Time',
    line: 'Three terraces to a roofed altar. They kept watch from it on the sealed trapdoors, and at the last they left it in a hurry.', foes: { ids: ['nameless_city_reptile', 'hybrid_mummy'], n: 6 }, hoard: 5000, aura: -0.25 },
  { id: 'pnakotus_crawling_kings', region: 'pnakotus', at: { site: [202, 208, 72] }, monument: { form: 'pylon_avenue', glow: 'green' }, name: 'The Avenue of the Crawling Kings', kind: 'den', story: 'The Nameless City',
    line: 'Kings enthroned in rows before a gate. Look at the hands: they were never made to hold a sceptre, only to crawl.', foes: { ids: ['nameless_city_reptile', 'hybrid_mummy'], n: 6 }, hoard: 4800 },

  // K'n-yan.
  { id: 'knyan_temple_tulu', region: 'kn_yan', at: { site: [196, 94, 104] }, monument: { form: 'temple', glow: 'green' }, name: 'The Temple of Tulu', kind: 'rite', story: 'The Mound',
    line: 'Columns of blue-lit stone about an idol with a beard of feelers. The gold on the altar is real. That is the bait.', foes: { ids: ['serpent_man', 'kn_yan_dweller'], n: 6 }, hoard: 5200, aura: -0.3 },
  { id: 'knyan_amphitheatre', region: 'kn_yan', at: { site: [214, 316, 246] }, monument: { form: 'arena' }, name: 'The Amphitheatre of Tsath', kind: 'den', story: 'The Mound',
    line: 'Tiers for an audience that could no longer be amused by anything else. The sand has been raked this morning.', foes: { ids: ['ym_bhi', 'gyaa_yothn', 'kn_yan_dweller'], n: 7 }, hoard: 4800 },
  { id: 'knyan_sealed_gate', region: 'kn_yan', at: { site: [346, 142, 267] }, monument: { form: 'sealed_gate', glow: 'green' }, name: 'The Sealed Gate of Yoth', kind: 'anomaly', story: 'The Mound',
    line: 'They walled the way down to red-litten Yoth after what came up from under it. The door is one leaf of their metal, chained, and it is warm.', foes: { ids: ['kn_yan_dweller', 'serpent_man'], n: 6 }, hoard: 4400,
    fx: { form: 'ring', hue: 'green' }, aura: -0.3 },

  // Mu and R'lyeh.
  { id: 'rlyeh_copper_temple', region: 'rlyeh', at: { site: [416, 200, 273] }, monument: { form: 'copper_temple', glow: 'green' }, name: 'The Copper Temple of the Goat', kind: 'anomaly', story: 'Out of the Aeons',
    line: "T'yog wrote his scroll here against the god on the mountain. The copper has gone green, and the horns on the roof have grown.", again: 'The horns are longer. Copper does not grow.',
    foes: { ids: ['deep_one', 'cthulhu_cultist'], n: 6 }, hoard: 6400, fx: { form: 'column', hue: 'green' }, aura: -0.4 },
  { id: 'rlyeh_hundred_pillars', region: 'rlyeh', at: { site: [256, 226, 186] }, monument: { form: 'hypostyle', glow: 'green' }, name: 'The Hall of a Hundred Pillars', kind: 'den', story: 'Out of the Aeons',
    line: "Mu's priests walked this aisle to a king who did not rise for them. Count the pillars twice and you will have two numbers.", foes: { ids: ['cthulhu_cultist', 'dagon_priest', 'deep_one'], n: 7 }, hoard: 6800 },
  { id: 'rlyeh_wrong_spire', region: 'rlyeh', at: { site: [184, 70, 275] }, monument: { form: 'twisted_spire', glow: 'green' }, name: 'The Spire of Wrong Angles', kind: 'rite', story: 'The Call of Cthulhu',
    line: 'Each course is turned a little on the one below, and it never comes round. A sailor climbed it once. He is still climbing.', foes: { ids: ['deep_one', 'innsmouth_hybrid'], n: 5 }, hoard: 6000, aura: -0.35 },

  // Yuggoth.
  { id: 'yuggoth_pitch_bridge', region: 'yuggoth', at: { site: [244, 244, 155] }, monument: { form: 'great_bridge', glow: 'green' }, name: 'The Bridge over the Pitch', kind: 'tale', story: 'The Whisperer in Darkness',
    line: 'A cyclopean bridge over a black river, built by a race gone before the fungi came. They use it. They do not look down.', foes: { ids: ['mi_go', 'venusian_man_lizard'], n: 6 }, hoard: 6600 },
  { id: 'yuggoth_windowless_tower', region: 'yuggoth', at: { site: [400, 280, 271] }, monument: { form: 'terraced_tower', glow: 'green' }, name: 'The Tower of Black Tiers', kind: 'den', story: 'The Whisperer in Darkness',
    line: 'Tier on tier of black stone and not one window. They need no light. What is kept at the top is kept in the dark for its own good.', foes: { ids: ['mi_go', 'yekubian'], n: 5 }, hoard: 7000, aura: -0.3 },
  { id: 'yuggoth_cylinder_works', region: 'yuggoth', at: { site: [98, 326, 227] }, monument: { form: 'alien_works', glow: 'magenta' }, name: 'The Cylinder Works', kind: 'hoard', story: 'The Whisperer in Darkness',
    line: 'Rows of bright metal cylinders, each with three sockets. One of them says your name as you pass, in a voice you know.', again: 'It asks to be taken home. It does not say where that is.',
    foes: { ids: ['mi_go', 'being_from_beyond'], n: 6 }, hoard: 7200 },

  // Beyond the Gate.
  { id: 'beyond_coffin_clock', region: 'beyond', at: { site: [268, 268, 119] }, monument: { form: 'great_clock', glow: 'purple' }, name: 'The Coffin-Shaped Clock', kind: 'rite', story: 'Through the Gates of the Silver Key',
    line: 'A clock the height of a tower, with four hands that keep no hour of this earth. The lesser ones about it all disagree, and one of them is counting down.', foes: { ids: ['yekubian', 'cat_from_saturn'], n: 5 }, hoard: 7000,
    fx: { form: 'ring', hue: 'purple' }, aura: -0.3 },
  { id: 'beyond_titan_arch', region: 'beyond', at: { site: [370, 340, 279] }, monument: { form: 'titan_arch', glow: 'purple' }, name: 'The Titan Arch', kind: 'anomaly', story: 'Through the Gates of the Silver Key',
    line: 'A carven arch with a hand cut on its keystone, reaching. Beyond it the land is the same land. You are not quite the same.', foes: { ids: ['being_from_beyond'], n: 4 }, hoard: 6600,
    fx: { form: 'sheet', hue: 'purple' } },
  { id: 'beyond_kythanil_spires', region: 'beyond', at: { site: [118, 94, 122] }, monument: { form: 'needle_towers', glow: 'purple' }, name: 'The Spires of Kythanil', kind: 'den', story: 'Through the Gates of the Silver Key',
    line: 'Needle towers bridged at the sky, raised on the double world that once went round Arcturus. Nobody is left on the bridges. The lamps are lit.', foes: { ids: ['yekubian', 'being_from_beyond', 'cat_from_saturn'], n: 6 }, hoard: 7400 },
];
