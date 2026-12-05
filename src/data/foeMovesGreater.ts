/**
 * The greater tier's own blows (data/foeMoves.ts says what a standard enemy's own blows are and gathers this table). By roster id, each
 * creature's tale quoted above its blows; their sources, numbers and parts are in docs/creature_models/movesets_phase3.md. Pure data: no
 * Three.js.
 */

import { own, type OwnTable } from './bossMoveKit';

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
} as const satisfies OwnTable;
