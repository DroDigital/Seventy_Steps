/**
 * The greater tier's own blows (data/foeMoves.ts says what a standard enemy's own blows are and gathers this table). By roster id, each
 * creature's tale quoted above its blows; their sources, numbers and parts are in docs/creature_models/movesets_phase3.md. Pure data: no
 * Three.js.
 */

import { link, own, type OwnTable } from './bossMoveKit';

export const GREATER_FOE_MOVES = {
  // The Being from Beyond ("From Beyond"): "Foremost among the living objects were inky, jellyish monstrosities which flabbily quivered in
  // harmony with the vibrations from the machine", "semi-fluid and capable of passing through one another and through what we knew as
  // solids", "never still, but seemed ever floating about with some malignant purpose", "Sometimes they appeared to devour one another, the
  // attacker launching itself at its victim and instantaneously obliterating the latter from sight"; and Tillinghast, of his servants: "They
  // didn't hurt the servants - it was the seeing that made the poor devils scream so." It works on the mind (its dread, to a mind sunk far
  // enough to see it at all); to that mind it launches itself and closes over (the old grab), and its filaments quiver out all round it (the
  // old burst of tentacles); nothing more is forced on it (tests/foeMovesets.test.ts, its exception).
  being_from_beyond: {
    being_devour: own('grab', { windup: 36, active: 8, recovery: 44, power: 1.4, poise: 0.6, range: [0, 2.8], reach: 1, radius: 0.65, height: 0.5, arc: [25, -25], lunge: 1.4, by: 'mass' }, 'It launches itself and closes over you, as the things beyond devour one another. No guard holds it; roll as it gathers.'),
    being_quiver: own('tentacle_burst', { windup: 40, active: 18, recovery: 32, power: 1.2, poise: 1, range: [0, 2], reach: 0.9, radius: 0.85, arc: [180, -180], by: 'mass' }, 'Its whole mass quivers out all round it at once. Step back past its reach, or roll through it.'), // "flabbily quivered" (2026-12-04: it was its filaments, which the tale never gives it; the reach is the jelly's own)
  },
  // The Thousand Young of Shub-Niggurath ("The Whisperer in Darkness"; docs/creature_models/thousand_young.md, decided 2026-12-08, Phase
  // 11): the tale names them only in the May-Eve chant, "Iä! Shub-Niggurath! The Black Goat of the Woods with a Thousand Young!", and gives
  // nothing of their body or harm (`canonLooks: false`), so every blow is invented, fitting the game's own low black quadruped: the hidden
  // maw snaps (the old bite), the four tentacles of its back whip wide across its front (the old burst), a cloven forefoot slams and it
  // rears and crashes down on both (a chain of two), it charges with its brow low (the old charge); from afar it retches a black gout of
  // ichor that lies a while, and it brays out of the dark woods, the Goat's own call.
  thousand_young: {
    young_snap: own('bite', { windup: 18, active: 5, recovery: 20, power: 0.65, poise: 0.5, range: [0, 2], reach: 1.3, radius: 0.42, height: 0.42, arc: [10, -10], lunge: 0.6, by: 'jaw' }, 'Its blunt front darts at you and the hidden maw snaps shut. Guard it; it is quick, not heavy.'),
    young_lash: own('tentacle_burst', { windup: 32, active: 12, recovery: 32, power: 1.1, poise: 0.9, range: [0, 3.2], reach: 1.5, radius: 0.8, height: 0.8, arc: [100, -100], by: 'tentacles' }, 'It braces on all four legs and the tentacles on its back whip wide across its front. Step back, or roll under.'),
    young_trample: own('combo', { windup: 24, recovery: 8, power: 0.55, poise: 0.5, range: [0, 2.4], reach: 1.0, radius: 0.5, height: 0.2, arc: [0, 0], lunge: 0.5, follow: 'young_trample_2', by: 'foreR' }, 'A cloven forefoot slams down, then it rears and crashes down on both. Guard the first; roll the second.'),
    young_trample_2: link('combo_3', { windup: 30, recovery: 38, power: 0.85, poise: 0.9, reach: 1.25, radius: 0.75, height: 0.2, arc: [0, 0], lunge: 0.9, by: 'fores' }, 'It rears after the first hoof and comes down on both, a breath late. Roll it, then strike its flank.'),
    young_charge: own('charge', { windup: 34, active: 18, recovery: 38, power: 1.1, poise: 1.6, range: [3.4, 9], reach: 1.2, radius: 0.75, height: 0.65, arc: [0, 0], lunge: 7, by: 'head' }, 'Its brow drops, the tentacles lie back, and it charges on its hooves. Roll aside late, and it thunders past.'),
    young_ichor: own('spit', { windup: 44, recovery: 38, power: 0.45, poise: 0.3, range: [2.4, 9], bolts: { speed: 7, radius: 0.32 }, pool: { radius: 1.3, life: 180, power: 0.15 }, by: 'jaw', from: 'mouth' }, 'It hunkers low and retches black ichor at you, which lies a while where it falls. Keep moving, and keep out of it.'),
    young_bleat: own('roar', { windup: 52, active: 22, recovery: 30, range: [2.4, 9], sanity: 0.35, by: 'head', from: 'mouth' }, 'It lifts its front, gapes and brays, the call of the Black Goat of the Woods. Get behind stone, or strike it quiet.'),
  },
} as const satisfies OwnTable;
