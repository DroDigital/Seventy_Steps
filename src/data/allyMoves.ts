/**
 * The allies' own blows (2026-12-24, Phase 21; docs/CREATURE_REVIEWS.md "Phase 21 on paper", decision 9). An ally drew its blows from the
 * shared library as the rank and file once did; each written here fights as itself, near and far, with the horrors' kit
 * (data/bossMoveKit.ts). They stand apart from the standard enemies' (data/foeMoves.ts), which are paced and take turns in a pack as
 * enemies do: an ally's brain is its own (systems/brain.ts `steady`), and the forty-four standard enemies stay forty-four. An ally's
 * marks, waves and bolts carry its faction and never strike the investigator; its voice pushes and never touches the mind. The line on
 * how each is met says what it does for the one it walks beside. By roster id. Pure data: no Three.js.
 */

import { link, own, type OwnTable } from './bossMoveKit.ts';

export const ALLY_MOVES = {
  // Nodens ("The Strange High House in the Mist": "upon dolphins' backs was balanced a vast crenulate shell wherein rode the grey and awful
  // form of primal Nodens", who "reached forth a wizened hand"; The Dream-Quest: "bellowing his guidance", "ribbons of light", "the echoes
  // of thunder"; docs/creature_models/nodens.md). No weapon: the trident is Neptune's. His hand sweeps (`nodens_hand`) or comes down flat
  // (`nodens_palm`), the dolphins strike from under the rim, one, the other and both with the shell (`nodens_dolphins`..`_3`), his light
  // goes out in ribbons (`nodens_ribbons`), his voice throws back (`nodens_bellow`), the shell's fall runs along the ground (`nodens_thunder`).
  nodens: {
    nodens_hand: own('sweep', { windup: 26, active: 6, recovery: 24, power: 0.8, poise: 0.8, range: [0, 2.2], reach: 1.3, radius: 0.5, height: 0.55, arc: [50, -45], lunge: 0.3, by: 'handR' }, 'A long wizened hand goes out over the rim of the shell and across. It is no foe of yours; what it brushes aside is.'),
    nodens_palm: own('slam', { windup: 44, active: 5, recovery: 34, power: 1.25, poise: 1.6, range: [0, 2.3], reach: 1.35, radius: 0.85, height: 0.35, arc: [0, 0], by: 'handL' }, 'The hand opens above his head, the flames run up his beard, and the palm comes down flat. Leave him that ground.'),
    nodens_dolphins: own('combo', { windup: 26, active: 6, recovery: 8, power: 0.45, poise: 0.6, range: [0, 2.2], reach: 1.2, radius: 0.4, height: 0.3, arc: [40, -10], lunge: 0.6, follow: 'nodens_dolphins_2', by: 'dolphinR' }, 'One dolphin drives in under the rim, then the other, then both go down and the shell falls. Strike when it has fallen.'),
    nodens_dolphins_2: link('combo_2', { windup: 18, active: 6, recovery: 10, power: 0.45, poise: 0.6, reach: 1.2, radius: 0.4, height: 0.3, arc: [-40, 10], lunge: 0.6, follow: 'nodens_dolphins_3', by: 'dolphinL' }),
    nodens_dolphins_3: link('combo_3', { windup: 40, active: 6, recovery: 38, power: 1, poise: 1.6, reach: 0.9, radius: 1, height: 0.25, arc: [0, 0], lunge: 1, by: 'shell' }),
    nodens_ribbons: own('beam', { windup: 60, active: 1, recovery: 40, power: 1.4, poise: 1, range: [2.6, 22], shot: 28, by: 'handR', from: 'palmR' }, 'He turns his palm out, and ribbons of light beat back the fiends from outside. They run in one line: keep it clear.'),
    nodens_bellow: own('wind_push', { windup: 42, active: 10, recovery: 30, power: 0.4, poise: 2, range: [1.6, 3.9], reach: 2.6, radius: 1.2, height: 0.7, arc: [30, -30], push: 4, by: 'head', from: 'mouth' }, 'He draws breath, and bellows as he did from unhinted deeps. What stood before you is flung back; use the room.'),
    nodens_thunder: own('quake', { windup: 48, active: 1, recovery: 42, power: 0.9, poise: 1.4, range: [0, 7.9], wave: { speed: 6.5, width: 0.9, reach: 10 }, by: 'shell' }, 'The shell is lifted and set down, and echoes of thunder go out along the ground. They pass under your feet, not theirs.'),
  },
  // The tritons of his train (the same tale: "sportive tritons", "the conches of the tritons gave weird blasts", "conches in seaweed cities
  // blow wild tunes learned from the Elder Ones"; docs/creature_models/tritons.md). A man above and a fish below, he slaps with the fluke
  // (`triton_fluke`), brings the conch's point down (`triton_conch`), plays (`triton_sport`..`_3`) and darts (`triton_dart`); the conch he
  // blows and never throws: one blast of it (`triton_blast`) and a long wild phrase (`triton_tune`).
  tritons: {
    triton_fluke: own('sweep', { windup: 20, active: 6, recovery: 22, power: 0.75, poise: 0.7, range: [0, 2.1], reach: 1.4, radius: 0.45, height: 0.45, arc: [-95, 60], by: 'fluke' }, 'His tail comes round from behind him, low and wide. Stand at his shoulder, not at his heels: he has none.'),
    triton_conch: own('slam', { windup: 36, active: 5, recovery: 30, power: 1.15, poise: 1.5, range: [0, 2.1], reach: 1, radius: 0.5, height: 0.6, arc: [0, 0], lunge: 0.4, by: 'conch' }, 'Both hands lift the conch over his head and bring its point down. It is the one blow he is in earnest about.'),
    triton_sport: own('combo', { windup: 22, active: 6, recovery: 6, power: 0.5, poise: 0.5, range: [0, 2.4], reach: 1.3, radius: 0.45, height: 0.35, arc: [90, -50], lunge: 0.6, follow: 'triton_sport_2', by: 'fluke' }, 'He rolls and slaps, rolls back and slaps higher, then turns over and brings the whole tail down. To him it is play.'),
    triton_sport_2: link('combo_2', { windup: 16, active: 6, recovery: 8, power: 0.5, poise: 0.5, reach: 1.3, radius: 0.45, height: 0.75, arc: [-90, 50], lunge: 0.6, follow: 'triton_sport_3', by: 'fluke' }),
    triton_sport_3: link('combo_3', { windup: 34, active: 8, recovery: 34, power: 0.95, poise: 1.4, reach: 1.15, radius: 0.75, height: 0.6, arc: [20, -20], lunge: 0.9, by: 'fluke' }),
    triton_dart: own('lunge', { windup: 36, active: 12, recovery: 32, power: 1, poise: 1, range: [2, 5], reach: 0.7, radius: 0.5, height: 0.6, arc: [0, 0], lunge: 3.6, by: 'chest' }, 'He folds his arms back and goes through them like a fish, shoulders first. Follow him in while they are scattered.'),
    triton_blast: own('projectile', { windup: 46, active: 1, recovery: 36, power: 0.9, poise: 0.5, range: [3.4, 18], bolts: { speed: 11, radius: 0.38, at: [-0.11, 1.78, 0.68] }, by: 'conch', from: 'conchMouth' }, 'One weird blast of the conch, and a knot of air and spray goes where he points it. The note begins before the blow.'),
    triton_tune: own('wind_push', { windup: 48, active: 14, recovery: 30, power: 0.4, poise: 2, range: [1.4, 3.4], reach: 2.2, radius: 1, height: 0.6, arc: [35, -35], push: 2.6, by: 'conch', from: 'conchMouth' }, 'A long wild tune, learned, they say, from the Elder Ones. All that stands before it gives ground.'),
  },
  // The old general of Ulthar's cats (The Dream-Quest: "the call of the clan had been given", "a cloud of smothering fur and a phalanx of
  // murderous claws", "They would leap seven strong at the throat of an almost-human", "the leap of the cats through space was very swift";
  // docs/creature_models/cats_of_ulthar.md). A cat throws nothing: he bites low (`ulthar_bite`), goes up at the throat (`ulthar_throat`), cuffs
  // left, right and with all of him (`ulthar_cuff`..`_3`), springs flat along the ground (`ulthar_spring`) or drops from above
  // (`ulthar_leap`), and from afar gives the call the whole clan answers (`ulthar_clan`): one far blow where the brief asks two, as written.
  cats_of_ulthar: {
    ulthar_bite: own('bite', { windup: 18, active: 4, recovery: 18, power: 0.75, poise: 0.5, range: [0, 1.7], reach: 0.8, radius: 0.3, height: 0.8, arc: [0, 0], lunge: 0.6, by: 'jaws' }, 'He goes in low and nips, and is out again. While they look down at him, strike high.'),
    ulthar_throat: own('seize', { windup: 30, active: 8, recovery: 32, power: 1.05, poise: 0.8, range: [0, 1.9], reach: 0.8, radius: 0.4, height: 1.3, arc: [0, 0], lunge: 0.9, by: 'forepaws' }, 'He goes up them at the throat and holds on an instant. That instant is yours.'),
    ulthar_cuff: own('combo', { windup: 18, active: 4, recovery: 6, power: 0.35, poise: 0.4, range: [0, 1.8], reach: 0.8, radius: 0.35, height: 0.8, arc: [-45, 20], lunge: 0.5, follow: 'ulthar_cuff_2', by: 'forepawL' }, 'A cuff, a faster cuff, and then all of him at once. Come in behind the third.'),
    ulthar_cuff_2: link('combo_2', { windup: 14, active: 4, recovery: 6, power: 0.35, poise: 0.4, reach: 0.8, radius: 0.35, height: 0.8, arc: [45, -20], lunge: 0.4, follow: 'ulthar_cuff_3', by: 'forepawR' }),
    ulthar_cuff_3: link('combo_3', { windup: 26, active: 5, recovery: 30, power: 0.9, poise: 1, reach: 0.9, radius: 0.45, height: 0.9, arc: [0, 0], lunge: 1, by: 'body' }),
    ulthar_spring: own('lunge', { windup: 30, active: 12, recovery: 32, power: 1.3, poise: 1, range: [1.6, 5.3], reach: 0.8, radius: 0.4, height: 0.7, arc: [0, 0], lunge: 3.8, by: 'forepaws' }, 'His haunches tread, and he goes flat along the ground faster than you can follow. He will be there first.'),
    ulthar_leap: own('dive', { windup: 36, active: 14, recovery: 34, power: 1.5, poise: 1.4, range: [3, 8.1], reach: 0.6, radius: 0.7, height: 0.6, arc: [0, 0], lunge: 6.5, by: 'forepaws' }, 'The leap of the cats is very swift, and comes down from above. What it lands on is looking the wrong way.'),
    ulthar_clan: own('eruption', { windup: 48, active: 1, recovery: 40, power: 0.3, poise: 0.4, range: [1.5, 9], marks: { count: 7, ring: [0.4, 1.8], delay: 40, stagger: 6, radius: 0.75, look: 'cats' }, by: 'head', from: 'mouth' }, 'One long yowl, and seven cats come out of the dark at one throat. They leave you alone: this is Ulthar.'),
  },
  // Richard Upton Pickman (The Dream-Quest: "that proud and influential ghoul", "at a brisk meep from Pickman the whole shocking army rose",
  // "javelins began to fly from both sides", three ghouls working "a tombstone lever"; docs/creature_models/pickman.md). One of the moon-beasts'
  // iron javelins is in his hand: its butt clubs (`pickman_butt`), it comes down in both fists (`pickman_lever`), it jabs before a hook and a
  // bite (`pickman_gnaw`..`_3`), it is run in with (`pickman_thrust`) and thrown (`pickman_javelin`); at his meep his ghouls throw (`pickman_meep`).
  pickman: {
    pickman_butt: own('sweep', { windup: 20, active: 5, recovery: 20, power: 0.75, poise: 0.7, range: [0, 2.1], reach: 1.4, radius: 0.35, height: 0.5, arc: [-70, 45], by: 'spear' }, 'He clubs across with the butt of the javelin, and thinks nothing of it. Keep to his other side.'),
    pickman_lever: own('slam', { windup: 40, active: 5, recovery: 34, power: 1.2, poise: 1.5, range: [0, 2.6], reach: 1.6, radius: 0.5, height: 0.35, arc: [0, 0], lunge: 0.3, by: 'spear' }, 'Both hands go up, and the iron comes down as on a tombstone. It splits what it falls on.'),
    pickman_gnaw: own('combo', { windup: 24, active: 6, recovery: 6, power: 0.45, poise: 0.5, range: [0, 2.4], reach: 1.5, radius: 0.3, height: 0.55, arc: [20, -20], lunge: 0.5, follow: 'pickman_gnaw_2', by: 'spear' }, 'A jab, a hook of the claws, and then he remembers what he is, and bites. Do not look at the third.'),
    pickman_gnaw_2: link('combo_2', { windup: 16, active: 6, recovery: 8, power: 0.45, poise: 0.5, reach: 1.1, radius: 0.45, height: 0.6, arc: [-60, 40], lunge: 0.5, follow: 'pickman_gnaw_3', by: 'clawL' }),
    pickman_gnaw_3: link('combo_3', { windup: 34, active: 5, recovery: 36, power: 1, poise: 1.4, reach: 1, radius: 0.45, height: 0.65, arc: [0, 0], lunge: 0.9, by: 'jaw' }),
    pickman_thrust: own('lunge', { windup: 30, active: 8, recovery: 32, power: 1, poise: 1, range: [1.8, 4.6], reach: 1.8, radius: 0.3, height: 0.55, arc: [0, 0], lunge: 2.4, by: 'spear' }, 'Two running steps, and the javelin at the length of his arm. Leave him the straight line.'),
    pickman_javelin: own('projectile', { windup: 48, active: 1, recovery: 40, power: 0.9, poise: 0.6, range: [4, 17], bolts: { speed: 12, radius: 0.28, at: [-0.1, 1.6, 1.62] }, by: 'handR', from: 'spearTip' }, 'He sights along the javelin like a man measuring with a pencil, and throws. He was always exact.'),
    pickman_meep: own('eruption', { windup: 46, active: 1, recovery: 38, power: 0.4, poise: 0.6, range: [2.4, 14], marks: { count: 3, ring: [0.4, 1.1], delay: 42, stagger: 10, radius: 0.6, look: 'javelin' }, by: 'head', from: 'mouth' }, 'A brisk meep, and three javelins come down out of the dark, from ghouls nobody sees. They know you for his friend.'),
  },
  // Nasht and Kaman-Thah (The Dream-Quest: "the bearded priests Nasht and Kaman-Thah, whose cavern-temple with its pillar of flame lies not far
  // from the gates of the waking world"; docs/creature_models/nasht_kaman_thah.md). No weapon, no blow of the body and no chain: the pillar's
  // fire answers them. It goes from Nasht's palm (`nasht_flame`), stands up at Kaman-Thah's arms (`nasht_pillar`), opens low about the two of them
  // (`nasht_ward`) and carries them (`nasht_step`); their four palms together turn back what comes on (`nasht_palms`).
  nasht_kaman_thah: {
    nasht_flame: own('projectile', { windup: 44, active: 1, recovery: 36, power: 0.9, poise: 0.5, range: [2.8, 18], bolts: { speed: 10, radius: 0.36, at: [0.21, 1.33, 0.57] }, by: 'nasht', from: 'palmNasht' }, "Nasht opens his hand, and a tongue of the pillar's flame goes out from it, unhurried. Keep out of its line."),
    nasht_pillar: own('great_mark', { windup: 48, active: 1, recovery: 40, power: 0.75, poise: 1, range: [2.8, 16], marks: { count: 1, delay: 44, radius: 1.2, look: 'flame' }, by: 'kaman', from: 'kaman' }, 'Kaman-Thah lifts both arms, and a pillar of flame stands up under the enemy. Hold them there, and step back.'),
    nasht_ward: own('aoe_ring', { windup: 38, active: 6, recovery: 34, power: 0.9, poise: 1.4, range: [0, 2.2], reach: 0, radius: 1.9, height: 0.4, arc: [180, -180], by: 'nasht' }, 'They turn back to back and lower their hands, and low fire opens round them. It is for what came too near, not for you.'),
    nasht_palms: own('wind_push', { windup: 40, active: 8, recovery: 30, power: 0.4, poise: 2, range: [0, 3.3], reach: 2, radius: 1, height: 0.6, arc: [45, -45], push: 3, by: 'palms', from: 'palms' }, 'Four palms come up together, and what is before them is put gently back, as they would turn a dreamer round.'),
    nasht_step: own('teleport', { windup: 24, active: 1, recovery: 22, range: [6, 30], by: 'nasht' }, 'The flame takes them, and sets them down at your back. They would rather you had turned round yourself.'),
  },
  // The Yithian archivist (The Shadow out of Time: "getting books from the shelves and taking them to the great tables", "the huge nippers were
  // used in carrying books and in conversation", books "kept in individual cases of a strange, extremely light rustless metal", "a queer mixture
  // of rods, wheels, and mirrors", "the central mirror was circular and convex"; docs/creature_models/yithian_archivist.md). No weapon of the
  // race's army: the free nipper raps (`archive_nip`), the book in its case comes down (`archive_case`), the two make a remark in their own
  // clicking (`archive_clack`..`_3`, each from its own side), a limb goes out to its whole length (`archive_reach`), and from afar the machine in
  // his front satchel throws a glint (`archive_thought`). None has the shape of the Yithian's own (`yith_*`, data/foeMovesGreater.ts).
  yithian_archivist: {
    archive_nip: own('sweep', { windup: 22, active: 6, recovery: 22, power: 0.85, poise: 0.7, range: [0, 1.9], reach: 1.3, radius: 0.4, height: 0.45, arc: [-60, 30], by: 'clawL' }, 'The free nipper comes across him, shut, and raps as on a desk. What it turns aside is looking away from you.'),
    archive_case: own('slam', { windup: 42, active: 5, recovery: 36, power: 1.2, poise: 1.6, range: [0, 1.9], reach: 1.15, radius: 0.6, height: 0.35, arc: [0, 0], by: 'case' }, 'The book goes up in its case, and comes down flat. The metal is very light; what is written in it is not.'),
    archive_clack: own('combo', { windup: 24, active: 6, recovery: 8, power: 0.5, poise: 0.5, range: [0, 2], reach: 1.25, radius: 0.4, height: 0.4, arc: [-50, 20], lunge: 0.3, follow: 'archive_clack_2', by: 'clawL' }, 'A click from one side, the case from the other, and both together for the full stop. Let him finish.'),
    archive_clack_2: link('combo_2', { windup: 18, active: 6, recovery: 10, power: 0.5, poise: 0.5, reach: 1.25, radius: 0.4, height: 0.4, arc: [50, -20], lunge: 0.3, follow: 'archive_clack_3', by: 'case' }),
    archive_clack_3: link('combo_3', { windup: 40, active: 6, recovery: 38, power: 1.05, poise: 1.5, reach: 1.3, radius: 0.55, height: 0.6, arc: [0, 0], lunge: 0.4, by: 'case' }),
    archive_reach: own('tentacle_burst', { windup: 36, active: 8, recovery: 32, power: 1.1, poise: 1, range: [1.2, 2.5], reach: 1.95, radius: 0.35, height: 0.5, arc: [0, 0], by: 'clawL' }, 'He puts out one limb to all its length, as to a high shelf. It goes past any blade, and in a straight line.'),
    archive_thought: own('projectile', { windup: 48, active: 1, recovery: 38, power: 0.9, poise: 0.5, range: [2.4, 18], bolts: { speed: 10, radius: 0.3, at: [0.07, 1.51, 0.33] }, by: 'machine', from: 'mirror' }, 'A satchel opens, wheels turn, and the round mirror throws one hard glint. Do not stand where it is looking.'),
  },
} as const satisfies OwnTable;
