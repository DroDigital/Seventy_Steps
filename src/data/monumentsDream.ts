/**
 * The monuments of the dream and the Outer Dark (data/monuments.ts): Baharna's beacons, a palace of rose crystal, Inganok's temple and
 * Sarkomand's lions in the Dreamlands; the gods' stair, an empty throne and a bell on the Cloud Summit; the Black Wood's ribs, mother
 * tree and effigy; the Pale Lattice's nave, gnomon and cage; the Piping Dark's organ, horn and chimes; the Gate of Spheres' engine,
 * ring and congeries; the Court's dancers, pyramid and spiral. Sites found by `node tools/monument_sites.mjs`. The lines are the game's own.
 */

import type { MonumentDef } from './monuments';

export const MONUMENTS_DREAM: readonly MonumentDef[] = [
  // The Dreamlands (four: it is four realms broad).
  { id: 'dream_thon_and_thal', region: 'dreamlands', at: { site: [260, 38, 10] }, monument: { form: 'twin_beacons' }, name: 'Thon and Thal', kind: 'tale', story: 'The Dream-Quest of Unknown Kadath',
    line: 'The twin beacons of Baharna, lit for ships that sail off the edge of the map. The keepers went aboard one, long ago.', foes: { ids: ['gnorri', 'night_gaunt'], n: 5 }, hoard: 4400 },
  { id: 'dream_rose_palace', region: 'dreamlands', at: { site: [688, 562, 302] }, monument: { form: 'domed_palace', tint: [0.66, 0.52, 0.58], glow: 'magenta' }, name: 'The Palace of the Seventy Delights', kind: 'hoard', story: 'Celephaïs',
    line: 'Rose-crystal domes over a throne kept for a dreamer who died in a garret. Time has no power here. Nobody has dusted, either.', foes: { ids: ['man_of_leng', 'ghast'], n: 6 }, hoard: 5400 },
  { id: 'dream_sixteen_sided', region: 'dreamlands', at: { site: [664, 208, 38] }, monument: { form: 'polygon_temple', tint: [0.3, 0.3, 0.36], glow: 'purple' }, name: 'The Sixteen-Sided Temple', kind: 'rite', story: 'The Dream-Quest of Unknown Kadath',
    line: 'Sixteen walls of onyx under a flattened dome. When the bell sounds, masked priests walk out in a column that has more than one end.', foes: { ids: ['man_of_leng', 'moon_beast'], n: 6 }, hoard: 5200, aura: -0.3 },
  { id: 'dream_winged_lions', region: 'dreamlands', at: { site: [850, 148, 307] }, monument: { form: 'guardian_stair', glow: 'purple' }, name: 'The Winged Lions of Sarkomand', kind: 'anomaly', story: 'The Dream-Quest of Unknown Kadath',
    line: 'Two lions of diorite with a stair going down between them into the Great Abyss. The ghouls come up it. Nothing goes down twice.', again: 'There is a wind out of the stair now, and it is warm.',
    foes: { ids: ['ghoul', 'ghast', 'night_gaunt'], n: 6 }, hoard: 4800, fx: { form: 'column', hue: 'purple' } },

  // The Cloud Summit.
  { id: 'cloud_gods_stair', region: 'cloud_summit', at: { site: [202, 268, 124] }, monument: { form: 'sky_stair', glow: 'purple' }, name: 'The Stair Cut for Gods', kind: 'tale', story: 'The Other Gods',
    line: 'Each step is the height of a man. Barzai went up them laughing. The last one opens on the sky, and something answered him there.', foes: { ids: ['night_gaunt', 'moon_beast'], n: 5 }, hoard: 7200 },
  { id: 'cloud_empty_throne', region: 'cloud_summit', at: { site: [406, 346, 315] }, monument: { form: 'throne' }, name: 'The Empty Throne', kind: 'rite', story: 'The Other Gods',
    line: "A seat for one of earth's mild gods, who came here to dance and remember. They were fetched away. The braziers are kept burning for them.", foes: { ids: ['night_gaunt', 'shantak'], n: 4 }, hoard: 7600, aura: -0.3 },
  { id: 'cloud_bell', region: 'cloud_summit', at: { site: [94, 154, 136] }, monument: { form: 'bell_frame', glow: 'purple' }, name: 'The Bell above the Cloud', kind: 'anomaly', story: 'The Other Gods',
    line: 'A bell between two piers, with no rope. It rang once, the night the moon was eclipsed out of its time. It is still ringing, very slowly.', foes: { ids: ['being_from_beyond', 'night_gaunt'], n: 4 }, hoard: 7000,
    fx: { form: 'ring', hue: 'purple' } },

  // The Black Wood.
  { id: 'wood_rib_vault', region: 'black_wood', at: { site: [358, 220, 237] }, monument: { form: 'rib_vault', glow: 'magenta' }, name: 'The Vault of Ribs', kind: 'den', story: 'The Thing on the Doorstep',
    line: 'A nave of ribs, each taller than an elm. Whatever they were cut from did not die of it. The wood grew it another set.', foes: { ids: ['thousand_young', 'rat_swarm'], n: 6 }, hoard: 7600 },
  { id: 'wood_mother_tree', region: 'black_wood', at: { site: [184, 406, 230] }, monument: { form: 'mother_tree', glow: 'magenta' }, name: 'The Mother of the Wood', kind: 'anomaly', story: 'The Whisperer in Darkness',
    line: 'One tree, and every other is its child. The pods on its boughs are the size of a kneeling man, and one of them is knocking.', foes: { ids: ['thousand_young'], n: 4 }, hoard: 7000,
    fx: { form: 'motes', hue: 'magenta' }, aura: -0.4 },
  { id: 'wood_goat_effigy', region: 'black_wood', at: { site: [292, 100, 45] }, monument: { form: 'effigy', glow: 'magenta' }, name: 'The Effigy of the Black Goat', kind: 'rite', story: 'The Whisperer in Darkness',
    line: 'Logs bound into a horned figure with its arms held out. The totems round it face inward. The offerings are fresh.', foes: { ids: ['thousand_young', 'mi_go'], n: 5 }, hoard: 7400 },

  // The Pale Lattice.
  { id: 'lattice_nave_of_prisms', region: 'pale_lattice', at: { site: [304, 82, 287] }, monument: { form: 'crystal_nave', glow: 'purple' }, name: 'The Nave of Prisms', kind: 'tale', story: 'Through the Gates of the Silver Key',
    line: 'Walls of crystal that hold the light of an hour that never ended. Your reflection in them is a little ahead of you.', foes: { ids: ['yithian', 'being_from_beyond'], n: 5 }, hoard: 7200 },
  { id: 'lattice_gnomon', region: 'pale_lattice', at: { site: [418, 334, 291] }, monument: { form: 'gnomon', glow: 'green' }, name: 'The Gnomon of the Stilled Hour', kind: 'anomaly', story: 'The Shadow Out of Time',
    line: "A dial the size of a field. The gnomon's shadow has not moved since the hour was stopped, and it is not cast by any light here.", foes: { ids: ['yekubian', 'yithian'], n: 4 }, hoard: 7000,
    fx: { form: 'sheet', hue: 'green' } },
  { id: 'lattice_cage', region: 'pale_lattice', at: { site: [310, 442, 124] }, monument: { form: 'lattice', glow: 'purple' }, name: 'The Cage of the Fourth Angle', kind: 'rite', story: 'The Dreams in the Witch House',
    line: 'A lattice of beams with another turned inside it, and inside that an angle that is neither. Gilman drew this on a blackboard, once.', foes: { ids: ['being_from_beyond', 'yekubian'], n: 5 }, hoard: 7400, aura: -0.3 },

  // The Piping Dark.
  { id: 'flute_great_organ', region: 'piping_dark', at: { site: [232, 184, 306] }, monument: { form: 'great_organ', glow: 'green' }, name: 'The Organ of the Blind', kind: 'rite', story: 'The Music of Erich Zann',
    line: 'Pipes rank on rank and no bellows. It plays when no one is seated, to keep something outside the window where it is.', foes: { ids: ['night_gaunt', 'flying_polyp'], n: 5 }, hoard: 7400, aura: -0.3 },
  { id: 'flute_listening_horn', region: 'piping_dark', at: { site: [412, 352, 308] }, monument: { form: 'great_horn', glow: 'green' }, name: 'The Listening Horn', kind: 'anomaly', story: 'The Music of Erich Zann',
    line: 'A horn of bronze as long as a ship, turned to the dark. It was not made to sound. Put your ear to it, if you must.', again: 'It has learned the sound of your breathing.',
    foes: { ids: ['night_gaunt'], n: 4 }, hoard: 7000, fx: { form: 'ring', hue: 'green' } },
  { id: 'flute_chime_henge', region: 'piping_dark', at: { site: [82, 172, 126] }, monument: { form: 'chime_henge', glow: 'green' }, name: 'The Henge of Chimes', kind: 'den', story: 'The Music of Erich Zann',
    line: 'Eight gates hung with chimes about a drum. There is no wind in the Piping Dark. They are struck from the inside.', foes: { ids: ['night_gaunt', 'flying_polyp'], n: 5 }, hoard: 7200 },

  // The Gate of Spheres.
  { id: 'spheres_engine', region: 'spheres', at: { site: [334, 226, 303] }, monument: { form: 'orrery', glow: 'purple' }, name: 'The Engine of Conjunctions', kind: 'tale', story: 'The Dunwich Horror',
    line: 'Rings within rings, turning to a calendar of when the spheres meet. The next date is engraved already. It is soon.', foes: { ids: ['being_from_beyond', 'cat_from_saturn'], n: 5 }, hoard: 7400 },
  { id: 'spheres_ring_gate', region: 'spheres', at: { site: [160, 166, 127] }, monument: { form: 'ring_gate', glow: 'purple' }, name: 'The Ring That Is a Gate', kind: 'anomaly', story: 'The Dunwich Horror',
    line: 'This is only where they practised: a ring on the level, a film of light, and on the far side of it your own back.', foes: { ids: ['being_from_beyond'], n: 4 }, hoard: 7000,
    fx: { form: 'sheet', hue: 'purple' }, aura: -0.35 },
  { id: 'spheres_congeries', region: 'spheres', at: { site: [418, 358, 294] }, monument: { form: 'congeries', glow: 'purple' }, name: 'The Congeries', kind: 'rite', story: 'The Horror in the Museum',
    line: 'Globes hung over a pit, drifting together and apart. When enough of them touch they are one thing, and it looks down.', foes: { ids: ['cat_from_saturn', 'being_from_beyond'], n: 5 }, hoard: 7600 },

  // The Court at the Centre.
  { id: 'court_dance', region: 'court_centre', at: { site: [314, 164, 239] }, monument: { form: 'dancers', glow: 'magenta' }, name: 'The Dance of the Other Gods', kind: 'rite', story: 'The Dream-Quest of Unknown Kadath',
    line: 'Colossi caught mid-step about a drum. They are not statues. They are dancing, and a step takes them a thousand years.', foes: { ids: ['night_gaunt', 'being_from_beyond'], n: 5 }, hoard: 7600, aura: -0.4 },
  { id: 'court_black_pyramid', region: 'court_centre', at: { site: [178, 70, 87] }, monument: { form: 'black_pyramid', glow: 'magenta' }, name: 'The Pyramid of the Black Pharaoh', kind: 'den', story: 'The Haunter of the Dark',
    line: 'Nephren-Ka built a windowless crypt about a shining stone. The Messenger kept the design, and built it larger here.', foes: { ids: ['yekubian', 'night_gaunt'], n: 6 }, hoard: 7800 },
  { id: 'court_spiral', region: 'court_centre', at: { site: [418, 88, 275] }, monument: { form: 'spiral_court', glow: 'magenta' }, name: 'The Spiral of Rising Pillars', kind: 'anomaly', story: 'The Dream-Quest of Unknown Kadath',
    line: 'Pillars winding inward, each taller than the last, to a stone in the middle that the eye will not hold. Do not count them aloud.', foes: { ids: ['being_from_beyond'], n: 4 }, hoard: 7200,
    fx: { form: 'column', hue: 'magenta' } },
];
