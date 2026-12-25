/**
 * The changes of phase of the sea's, the Dreamlands' and the Beyond's horrors, each with a scene of its own (2026-12-25; the waking world's
 * are data/cutscenesPhaseEarth.ts, and what is said there holds here). A colossus is looked at from near its foot and from the investigator's
 * side, never from so far that the fog about its arena stands between. Data only (data/cutscenesPhaseKit.ts).
 */

import { to, type Scene } from './cutscenes';
import { behind } from './cutscenesBoss';
import { about, at, beyond, change } from './cutscenesPhaseKit';

export const DEEP_CHANGES: Readonly<Record<string, readonly Scene[]>> = {
  // The folded wings come away from his back, and as he stands up into them there is no more sky; then what comes out between his feet.
  cthulhu: [
    change('cthulhu', 1, [
      about(1.6, to(50, 40), to(1, 0.95), to(0.16, 0.24), to(0.3, 0.42), to(60, 54), { sway: 0.15 }),
      behind(1.45, to(150, 160), to(2.6, 3.6), to(0.5, 0.8), to(0.55, 0.78), to(74, 80), { sway: 0.15 }),
      behind(1.75, to(204, 194), to(3, 3.8), to(0.7, 1.2), to(0.1, 0.32), to(66, 72), { sway: 0.25 }),
    ], [
      { at: at(28), set: 'rumble', gain: 0.7, pitch: 0.4, shake: 0.25, hold: 1.6 },
      { at: at(96), shake: 0.35, hold: 1.4, caption: 'The folded wings come away, and there is no sky.', burst: { kind: 'ash', on: 'player', count: 24 } },
      { at: at(120), sound: 'swept', gain: 0.7 },
      { at: at(180), burst: { kind: 'brine', on: 'target', count: 40 }, set: 'croak', gain: 0.6, pitch: 0.4 },
    ]),
    // The court goes from under him: down past the lens to his claws, and up again out of the water.
    change('cthulhu', 2, [
      behind(1.3, to(156, 162), to(2.8, 3.4), to(1, 1.2), to(0.7, 0.4), to(68, 72), { roll: to(-3, 3), sway: 0.3 }),
      about(1, to(-46, -40), to(0.8, 0.75), to(0.08, 0.1), to(0.18, 0.14), to(64, 60), { roll: to(3, -2), sway: 0.3 }),
      about(1.8, to(42, 32), to(0.95, 1.05), to(0.1, 0.24), to(0.22, 0.5), to(62, 56), { sway: 0.2 }),
    ], [
      { at: at(6), sound: 'quaked', gain: 0.8, shake: 0.5, hold: 1.6 },
      { at: at(54), caption: 'The stones give way under him. He does not.', hold: 2.6 },
      { at: at(112), burst: { kind: 'brine', on: 'target', count: 50 }, sound: 'plunge', gain: 0.8 },
      { at: at(134), shake: 0.45, hold: 1.6, set: 'whale', gain: 0.8, pitch: 0.45 },
    ]),
  ],

  // "With only a slight churning to mark its rise": he comes up out of the flood to his height, and calls three times.
  father_dagon: [
    change('father_dagon', 1, [
      about(0.95, to(44, 38), to(1.15, 1.05), to(0.1, 0.14), to(0.4, 0.45), to(58, 54)),
      behind(0.95, to(152, 160), to(2.6, 3.2), to(0.6, 0.8), to(0.45, 0.8), to(70, 74), { sway: 0.3 }),
      about(1.5, to(-34, -29), to(0.9, 0.78), to(0.58, 0.64), to(0.76, 0.8), to(50, 43), { roll: to(-2, 1) }),
    ], [
      { at: 0.1, set: 'gurgle', gain: 0.6, pitch: 0.4 },
      { at: at(57), burst: { kind: 'brine', on: 'target', count: 44 }, shake: 0.3, hold: 1.2, caption: 'Only a slight churning marks its rise.' },
      { at: at(105), shake: 0.14, hold: 0.5 },
      { at: at(117), shake: 0.18, hold: 0.5 },
      { at: at(129), shake: 0.22, hold: 0.8 },
    ]),
  ],

  // Out of her back and flanks, one after another, each throwing her from it; then all of them at once, under her own cry.
  mother_hydra: [
    change('mother_hydra', 1, [
      about(0.6, to(48, 42), to(1.15, 1.05), to(0.3, 0.36), to(0.55, 0.58), to(56, 52)),
      about(0.95, to(-72, -60), to(1.05, 1), to(0.45, 0.5), to(0.6, 0.66), to(58, 54), { roll: to(4, -3), sway: 0.4 }),
      behind(1.9, to(156, 166), to(2.6, 3.4), to(0.7, 1), to(0.55, 0.74), to(68, 74), { sway: 0.4 }),
    ], [
      { at: at(37), shake: 0.18, hold: 0.4 },
      { at: at(49), shake: 0.18, hold: 0.4 },
      { at: at(61), shake: 0.18, hold: 0.4, caption: 'There is more of her than there was.', burst: { kind: 'brine', on: 'target', count: 24 } },
      { at: at(73), shake: 0.18, hold: 0.4 },
      { at: at(98), shake: 0.35, hold: 1.2 },
    ]),
  ],

  // Cassilda: "No mask? No mask!" The cloth stops; the lens goes in under the hood as something pale comes up to meet it.
  hastur: [
    change('hastur', 1, [
      behind(1.05, to(156, 160), to(2.4, 2.8), to(0.9, 1.1), to(0.6, 0.75), to(62, 60), { sway: 0.1 }),
      about(2.35, to(33, 28), to(0.95, 0.5), to(0.74, 0.8), to(0.84, 0.86), to(46, 30), { sway: 0.05, ease: 'glide' }),
      about(1.2, to(-40, -34), to(1.3, 1.5), to(0.2, 0.26), to(0.62, 0.66), to(58, 62), { sway: 0.3 }),
    ], [
      { at: at(137), caption: 'No mask? No mask!', hold: 2.4, shake: 0.08 },
      { at: at(146), burst: { kind: 'ash', on: 'target', count: 30 } },
    ]),
    // "Where flap the tatters of the King": he parts the mantle, and goes on parting it.
    change('hastur', 2, [
      about(1.35, to(-36, -31), to(1.1, 0.8), to(0.5, 0.56), to(0.6, 0.64), to(50, 42), { sway: 0.1 }),
      about(0.85, to(30, 28), to(0.75, 0.5), to(0.52, 0.56), to(0.56, 0.58), to(44, 32), { sway: 0.05, ease: 'in' }),
      behind(2.3, to(154, 166), to(2.6, 3.8), to(0.5, 1), to(0.55, 0.66), to(72, 80), { roll: to(-3, 2), sway: 0.5 }),
    ], [
      { at: at(80), fade: 'gold', over: 0.7 },
      { at: at(126), fade: 'clear', over: 0.8 },
      { at: at(132), shake: 0.3, hold: 1.4, caption: 'Where flap the tatters of the King.', burst: { kind: 'stars', on: 'target', count: 40 } },
    ]),
  ],

  // The forefeet go wide, the head goes down between them, and the dark on the floor of his hall stands up.
  tsathoggua: [
    change('tsathoggua', 1, [
      about(1, to(38, 33), to(1.5, 1.25), to(0.3, 0.32), to(0.56, 0.5), to(52, 46)),
      behind(1.25, to(208, 205), to(2.4, 3), to(0.5, 0.7), to(0.3, 0.45), to(64, 70)),
      about(1.1, to(-33, -29), to(1.7, 1.25), to(0.4, 0.46), to(0.62, 0.64), to(46, 40), { sway: 0.1, ease: 'glide' }),
    ], [
      { at: at(50), shake: 0.25, hold: 1 },
      { at: at(64), caption: 'The dark on the floor gets up.', hold: 2.6, burst: { kind: 'smoke', on: 'target', count: 30 } },
    ]),
    change('tsathoggua', 2, [
      about(1.25, to(-48, -40), to(1.35, 1.2), to(0.1, 0.14), to(0.45, 0.66), to(60, 56)),
      about(0.6, to(32, 30), to(1.75, 1.55), to(0.7, 0.72), to(0.74, 0.76), to(42, 38), { sway: 0.1 }),
      behind(1.3, to(148, 153), to(2.4, 3.1), to(0.8, 1.1), to(0.6, 0.55), to(66, 70)),
    ], [
      { at: 0.7, caption: 'Now he is awake. He had not troubled to be, before.', hold: 2.6 },
      { at: at(104), shake: 0.5, hold: 1.4, sound: 'quaked', gain: 0.7, burst: { kind: 'ash', on: 'target', count: 34 } },
    ]),
  ],

  // A shudder climbs it; four arms go down through the floor; and the trunk goes up, and there are the lids, opening.
  ghatanothoa: [
    change('ghatanothoa', 1, [
      about(1.7, to(46, 38), to(1.4, 1.2), to(0.2, 0.28), to(0.42, 0.46), to(58, 52), { sway: 0.15 }),
      about(0.6, to(-62, -56), to(1.5, 1.4), to(0.1, 0.12), to(0.2, 0.18), to(56, 52), { roll: to(-3, 2), sway: 0.3 }),
      behind(2.2, to(154, 164), to(2.6, 3.8), to(0.6, 1), to(0.45, 0.68), to(70, 78), { sway: 0.25 }),
    ], [
      { at: at(20), shake: 0.15, hold: 1.2 },
      { at: at(106), shake: 0.4, hold: 0.7, burst: { kind: 'ash', on: 'target', count: 40 } },
      { at: at(121), shake: 0.4, hold: 0.8 },
      { at: at(146), shake: 0.4, hold: 1.6, caption: 'The lids are dragged wide. Do not meet them.' },
    ]),
  ],

  // Close on the hide in his claws, wrung and wrung; then the head going up, and the trumpet out of it.
  rhan_tegoth: [
    change('rhan_tegoth', 1, [
      about(1.6, to(38, 32), to(1.25, 0.95), to(0.5, 0.54), to(0.5, 0.52), to(48, 40)),
      about(0.95, to(-40, -35), to(1.3, 1.15), to(0.16, 0.22), to(0.66, 0.78), to(58, 52), { roll: to(-3, 2) }),
      behind(1.5, to(150, 155), to(2.1, 2.8), to(1, 1.4), to(0.55, 0.62), to(62, 66), { sway: 0.4 }),
    ], [
      { at: 0.3, caption: 'It has fed. The hide it holds is flat, and bloodless.', hold: 2.6 },
      { at: at(104), shake: 0.28, hold: 1.2 },
      { at: at(136), shake: 0.18, hold: 0.6, burst: { kind: 'ash', on: 'target', count: 18 } },
    ]),
  ],

  // Down with him as he goes down into the coil, to where the rattle is and the grass begins to answer.
  yig: [
    change('yig', 1, [
      about(1.15, to(44, 37), to(1.35, 1.15), to(0.6, 0.3), to(0.8, 0.42), to(52, 48)),
      about(1.1, to(-33, -29), to(1.25, 1), to(0.3, 0.4), to(0.6, 0.72), to(48, 40), { sway: 0.1, ease: 'glide' }),
      behind(1.15, to(206, 201), to(2.3, 2.9), to(0.4, 0.6), to(0.4, 0.6), to(62, 68)),
    ], [
      { at: at(6), set: 'rattle', gain: 0.8, pitch: 0.7 },
      { at: 0.9, caption: 'The rattling is in the grass, all round you.', hold: 2.6 },
      { at: at(116), set: 'hiss', gain: 0.6, pitch: 0.6 },
    ]),
  ],

  // Green stone again, all but the shudder in it; then the jaws break open, and the colour runs back over him.
  bokrug: [
    change('bokrug', 1, [
      about(1, to(38, 33), to(1.7, 1.35), to(0.5, 0.55), to(0.4, 0.44), to(48, 40), { sway: 0.05, ease: 'glide' }),
      about(1, to(-46, -38), to(1.3, 1.2), to(0.14, 0.2), to(0.55, 0.62), to(60, 54), { roll: to(3, -2) }),
      behind(1.65, to(156, 164), to(2.4, 3.2), to(0.7, 1), to(0.5, 0.6), to(64, 70)),
    ], [
      { at: 0.1, caption: 'The green stone idol of Ib opens its mouth.', hold: 2.6 },
      { at: at(61), shake: 0.3, hold: 1, burst: { kind: 'spores', on: 'target', count: 30 } },
      { at: at(81), shake: 0.15, hold: 0.4 },
      { at: at(96), shake: 0.15, hold: 0.4 },
    ]),
  ],

  // The one half of the pair draws itself in and holds; from low in the mound's mouth.
  nug: [
    change('nug', 1, [
      about(1.3, to(42, 34), to(1.35, 1), to(0.12, 0.24), to(0.5, 0.52), to(58, 48), { sway: 0.15 }),
      about(0.8, to(-34, -31), to(0.85, 0.75), to(0.5, 0.52), to(0.56, 0.56), to(44, 38), { roll: to(-3, 3), sway: 0.5 }),
      behind(1.1, to(160, 168), to(2.4, 3), to(1, 1.4), to(0.45, 0.5), to(62, 66)),
    ], [
      { at: at(20), set: 'groan', gain: 0.6, pitch: 0.45, shake: 0.14, hold: 1.4 },
      { at: 0.6, caption: 'The mound breathes in, and does not breathe out.', hold: 2.6 },
      { at: at(100), burst: { kind: 'embers', on: 'target', count: 26 }, shake: 0.2, hold: 0.8 },
    ]),
  ],

  // The other half folds over its eye; and lets it be seen again, by a little.
  yeb: [
    change('yeb', 1, [
      about(1.2, to(-40, -33), to(1.5, 1.15), to(0.5, 0.56), to(0.58, 0.6), to(50, 42), { sway: 0.15 }),
      about(0.95, to(46, 40), to(1.2, 1.1), to(0.1, 0.16), to(0.4, 0.5), to(60, 56), { roll: to(3, -3), sway: 0.4 }),
      behind(1.05, to(200, 192), to(2.4, 3), to(1, 1.4), to(0.48, 0.55), to(62, 66)),
    ], [
      { at: at(22), shake: 0.12, hold: 1.2 },
      { at: 0.7, caption: 'It has shut its eye. It has not stopped looking.', hold: 2.6 },
      { at: at(104), burst: { kind: 'smoke', on: 'target', count: 22 }, shake: 0.16, hold: 0.8 },
    ]),
  ],

  // The mask is all that does not move as the silk goes off behind it; then the bulk is up, and comes down on its paws.
  high_priest: [
    change('high_priest', 1, [
      about(1.35, to(36, 31), to(1.4, 1), to(0.7, 0.76), to(0.72, 0.76), to(48, 40), { sway: 0.05, ease: 'glide' }),
      about(1, to(-46, -40), to(1.4, 1.3), to(0.2, 0.26), to(0.5, 0.52), to(58, 54), { roll: to(-3, 2) }),
      behind(1.7, to(148, 153), to(2.1, 2.9), to(1, 1.4), to(0.5, 0.58), to(60, 66), { sway: 0.4 }),
    ], [
      { at: at(80), caption: 'The silk slides off. It was not worn by a man.', hold: 2.6 },
      { at: at(141), shake: 0.2, hold: 0.8 },
    ]),
    change('high_priest', 2, [
      about(1.2, to(-44, -36), to(2.1, 1.7), to(0.46, 0.5), to(0.3, 0.34), to(48, 42), { sway: 0.15 }),
      about(1.6, to(32, 28), to(1.8, 1.3), to(0.5, 0.52), to(0.34, 0.36), to(44, 36), { sway: 0.05, ease: 'glide' }),
    ], [
      { at: at(26), caption: 'It has a little clay lamp, and it lights it.', hold: 2.4 },
      { at: at(74), burst: { kind: 'embers', on: 'target', count: 12 } },
    ]),
  ],

  // The breath stops; his eyes are open; and the white goes through his hair while a clock is striking.
  hypnos: [
    change('hypnos', 1, [
      about(1, to(32, 28), to(0.95, 0.72), to(0.84, 0.88), to(0.86, 0.9), to(38, 30), { sway: 0.05, ease: 'glide' }),
      about(1.1, to(-40, -33), to(1.1, 0.95), to(0.86, 0.9), to(0.84, 0.88), to(42, 38), { roll: to(-2, 3), sway: 0.15 }),
      behind(1.4, to(154, 157), to(2.1, 2.8), to(1.7, 1.9), to(0.6, 0.66), to(54, 60), { sway: 0.2 }),
    ], [
      { at: at(60), fade: 'cold', over: 0.15 },
      { at: at(70), fade: 'clear', over: 1.1, burst: { kind: 'eyes', on: 'target', count: 8 } },
      { at: at(110), caption: 'Somewhere, a clock is striking. It is not in this room.', hold: 2.6 },
    ]),
  ],

  // A mask slides; a mitten drops; what comes out of the sleeve goes on coming.
  zkauba: [
    change('zkauba', 1, [
      about(0.95, to(33, 29), to(0.95, 0.78), to(0.84, 0.88), to(0.86, 0.88), to(40, 33), { roll: to(1, -3) }),
      about(1.05, to(-46, -40), to(1.25, 1.1), to(0.44, 0.5), to(0.5, 0.56), to(50, 46), { sway: 0.4 }),
      about(0.75, to(36, 32), to(1.9, 1.7), to(0.7, 0.74), to(0.6, 0.62), to(48, 44), { roll: to(-3, 1) }),
      behind(1.3, to(152, 157), to(2, 2.7), to(1.5, 1.8), to(0.5, 0.58), to(56, 62)),
    ], [
      { at: at(59), caption: 'The face was wax. The mittens were for claws.', hold: 2.6 },
      { at: at(121), burst: { kind: 'runes', on: 'target', count: 12 }, shake: 0.08, hold: 0.6 },
    ]),
  ],

  // Barzai's words: the dance stops, everything on it streams upward, and it goes after them.
  great_ones: [
    change('great_ones', 1, [
      about(1, to(42, 36), to(1.35, 1.15), to(0.3, 0.2), to(0.6, 0.66), to(54, 52), { sway: 0.1 }),
      about(1.1, to(-36, -31), to(1.1, 1.15), to(0.06, 0.08), to(0.5, 0.86), to(64, 66), { roll: to(-6, 6) }),
      behind(1.5, to(150, 155), to(2.5, 3.3), to(0.7, 1), to(0.6, 0.72), to(64, 70), { roll: to(4, -2), sway: 0.3 }),
    ], [
      { at: at(20), burst: { kind: 'ash', on: 'target', count: 26 } },
      { at: at(62), caption: 'It is falling into the sky.', hold: 2.6, shake: 0.2, burst: { kind: 'stars', on: 'target', count: 30 } },
    ]),
  ],

  // The dance stops on a lifted foot. Then the foot comes down, and all the others with it.
  other_gods: [
    change('other_gods', 1, [
      about(1.05, to(-44, -38), to(1.15, 1), to(0.08, 0.1), to(0.16, 0.2), to(56, 50), { sway: 0.05 }),
      about(0.8, to(34, 31), to(1, 0.85), to(0.62, 0.66), to(0.76, 0.78), to(48, 42), { sway: 0.05, ease: 'glide' }),
      behind(1.5, to(158, 166), to(2.6, 3.3), to(0.5, 0.9), to(0.4, 0.6), to(66, 72), { sway: 0.4 }),
    ], [
      { at: at(26), caption: 'The dance has stopped, on one lifted foot.', hold: 2.4 },
      { at: at(112), shake: 0.5, hold: 1.4, sound: 'quaked', gain: 0.7, burst: { kind: 'stars', on: 'target', count: 36 } },
    ]),
  ],

  // Her mouths stop; for a moment there is nothing; then all her young turn over at once under the hide.
  shub_niggurath: [
    change('shub_niggurath', 1, [
      about(1.15, to(46, 38), to(0.8, 0.72), to(0.07, 0.1), to(0.14, 0.2), to(66, 60), { sway: 0.15 }),
      behind(1.3, to(206, 198), to(2.6, 3.4), to(0.6, 0.9), to(0.6, 0.6), to(72, 76), { sway: 0.15 }),
      about(1.05, to(-40, -34), to(1.35, 1.2), to(0.24, 0.3), to(0.46, 0.4), to(60, 54), { roll: to(3, -3), sway: 0.4 }),
    ], [
      { at: 0.9, caption: 'The bleating stops. Then all of her turns over.', hold: 2.6 },
      { at: at(108), shake: 0.4, hold: 1.4, set: 'groan', gain: 0.7, pitch: 0.4 },
      { at: at(137), burst: { kind: 'smoke', on: 'target', count: 30 }, shake: 0.2, hold: 0.6 },
    ]),
  ],

  // The thirteen lights go out, one after another; he is heard to turn over; and they are lit again, and he is nearer.
  azathoth: [
    change('azathoth', 1, [
      behind(1.35, to(204, 196), to(3.6, 3), to(1.4, 1.2), to(0.5, 0.5), to(66, 60), { sway: 0.1 }),
      about(1.2, to(42, 34), to(0.95, 0.78), to(0.2, 0.26), to(0.5, 0.52), to(62, 54), { roll: to(-3, 3), sway: 0.2 }),
      behind(1.05, to(158, 164), to(2.8, 3.6), to(0.7, 0.9), to(0.55, 0.6), to(74, 80), { sway: 0.3 }),
    ], [
      { at: at(60), shake: 0.2, hold: 0.3, caption: 'The drums are not muffled any more.' },
      { at: at(78), shake: 0.3, hold: 0.3 },
      { at: at(96), shake: 0.45, hold: 1.2, burst: { kind: 'smoke', on: 'target', count: 30 } },
    ]),
    // The mouths, all round; then over the rim, and down the whirl.
    change('azathoth', 2, [
      about(1.4, to(-44, -34), to(0.85, 0.65), to(0.3, 0.36), to(0.5, 0.54), to(58, 48), { roll: to(5, -5), sway: 0.3 }),
      about(1.3, to(38, 30), to(0.75, 0.7), to(0.95, 1.1), to(0.8, 0.66), to(62, 56), { roll: to(-8, 8), sway: 0.2 }),
      behind(1.15, to(200, 192), to(2.8, 3.8), to(1, 1.6), to(0.55, 0.6), to(72, 78), { sway: 0.5 }),
    ], [
      { at: at(22), shake: 0.4, hold: 1.2, caption: 'Every mouth of it is open at once.' },
      { at: at(88), burst: { kind: 'stars', on: 'target', count: 50 }, sound: 'swept', gain: 0.7 },
      { at: at(118), shake: 0.25, hold: 1 },
    ]),
    // Nothing moves, the lens least of all; one word, nearly; and then it is all too fast.
    change('azathoth', 3, [
      about(1.5, to(33, 30), to(0.85, 0.7), to(0.4, 0.42), to(0.5, 0.5), to(52, 44), { sway: 0, ease: 'glide' }),
      about(0.55, to(-52, -30), to(0.8, 0.95), to(0.16, 0.3), to(0.5, 0.55), to(66, 72), { roll: to(-10, 10), sway: 1, ease: 'linear' }),
      behind(1.55, to(150, 168), to(2.6, 4), to(0.6, 1.4), to(0.5, 0.6), to(76, 82), { roll: to(5, -3), sway: 1 }),
    ], [
      { at: 0.2, caption: 'The flute has stopped.', hold: 2.4 },
      { at: at(92), fade: 'white', over: 0.05, shake: 0.6, hold: 2, burst: { kind: 'stars', on: 'target', count: 60 } },
      { at: at(96), fade: 'clear', over: 0.6 },
    ]),
  ],

  // The late one stumbles over the first; the two necks wind; and it is one note.
  daemon_pipers: [
    change('daemon_pipers', 1, [
      about(0.85, to(44, 38), to(1.5, 1.3), to(0.34, 0.4), to(0.5, 0.6), to(54, 50), { roll: to(-4, 2), sway: 0.4 }),
      about(1, to(-36, -31), to(1.1, 0.9), to(0.62, 0.7), to(0.74, 0.78), to(46, 40), { roll: to(5, -5), sway: 0.3 }),
      behind(1.45, to(152, 157), to(2.2, 3), to(1.4, 1.8), to(0.55, 0.66), to(58, 64), { sway: 0.2 }),
    ], [
      { at: at(52), caption: 'Two flutes. They have fallen into step.', hold: 2.6 },
      { at: at(110), burst: { kind: 'notes', on: 'target', count: 26 }, shake: 0.08, hold: 0.8 },
    ]),
  ],

  // Into the ring of the globes, where there is another place; and out of its way, as something comes through.
  yog_sothoth: [
    change('yog_sothoth', 1, [
      about(1.45, to(38, 30), to(1.05, 0.72), to(0.34, 0.44), to(0.5, 0.5), to(58, 46), { sway: 0.05, ease: 'glide' }),
      behind(1.05, to(204, 196), to(2.8, 3.4), to(0.6, 0.8), to(0.4, 0.45), to(68, 72), { sway: 0.4 }),
      about(1.3, to(-42, -34), to(0.9, 1.05), to(0.2, 0.3), to(0.5, 0.52), to(62, 60), { roll: to(-3, 3) }),
    ], [
      { at: at(40), burst: { kind: 'stars', on: 'target', count: 40 }, caption: 'Yog-Sothoth is the gate, and the gate is open.', hold: 2.6 },
      { at: at(92), shake: 0.4, hold: 1.2, sound: 'erupted', gain: 0.7 },
      { at: at(138), shake: 0.25, hold: 0.8 },
    ]),
    // A globe is here; is there; is gone. The lens can no more keep to one place than it can.
    change('yog_sothoth', 2, [
      about(0.48, to(40, 38), to(0.95, 0.9), to(0.3, 0.32), to(0.5, 0.5), to(56, 54), { sway: 0 }),
      about(0.45, to(-46, -44), to(0.8, 0.78), to(0.5, 0.52), to(0.56, 0.56), to(54, 52), { roll: to(4, 4), sway: 0 }),
      about(0.44, to(70, 68), to(1, 0.95), to(0.14, 0.16), to(0.5, 0.5), to(62, 60), { roll: to(-6, -6), sway: 0 }),
      behind(1.7, to(156, 166), to(2.8, 3.6), to(0.8, 1.1), to(0.5, 0.52), to(68, 74), { sway: 0.2 }),
    ], [
      { at: at(29), sound: 'teleport', gain: 0.5 },
      { at: at(76), fade: 'black', over: 0.05 },
      { at: at(84), fade: 'clear', over: 0.4, burst: { kind: 'stars', on: 'player', count: 40 }, caption: 'Past, present, future: all are one in it.' },
    ]),
  ],

  // The cloth draws in about the sphere, and carries it up; and when it is lit, there is no floor.
  umr_at_tawil: [
    change('umr_at_tawil', 1, [
      about(1.55, to(36, 31), to(1.35, 1.2), to(0.44, 0.42), to(0.5, 0.74), to(48, 46), { sway: 0.05, ease: 'glide' }),
      about(1.15, to(-42, -36), to(1.25, 1.15), to(0.12, 0.16), to(0.66, 0.84), to(60, 56), { sway: 0.1 }),
      behind(1.8, to(150, 155), to(2.4, 3.2), to(1, 1.5), to(0.6, 0.62), to(62, 70), { sway: 0.2 }),
    ], [
      { at: at(94), set: 'chant', gain: 0.4, pitch: 0.45 },
      { at: at(116), burst: { kind: 'stars', on: 'target', count: 36 }, caption: 'The sphere is awake, and the floor is not there.', hold: 2.8 },
    ]),
    change('umr_at_tawil', 2, [
      about(2.2, to(31, 29), to(1.3, 1.05), to(0.6, 0.64), to(0.64, 0.66), to(46, 40), { sway: 0, ease: 'glide' }),
      beyond(1.7, to(156, 162), to(0.95, 0.85), to(1.02, 1), to(0.7, 0.75), to(56, 50), { sway: 0.05, ease: 'glide' }),
    ], [
      { at: at(90), caption: 'He lets go of the sphere. It does not fall.', hold: 2.6 },
    ]),
  ],

  // It goes to sleep. That is how it begins.
  ancient_ones: [
    change('ancient_ones', 1, [
      about(1.1, to(34, 30), to(1.5, 1.3), to(0.78, 0.8), to(0.72, 0.52), to(46, 42), { sway: 0.05, ease: 'glide' }),
      about(1.1, to(-46, -40), to(1.4, 1.3), to(0.3, 0.34), to(0.62, 0.5), to(54, 50), { sway: 0.05 }),
      behind(1.1, to(154, 159), to(2.4, 3.2), to(1.7, 2.1), to(0.45, 0.4), to(60, 66), { sway: 0.1 }),
    ], [
      { at: at(52), caption: 'It has gone to sleep. So have the rest of them.', hold: 2.6 },
      { at: at(106), shake: 0.12, hold: 0.6, burst: { kind: 'runes', on: 'target', count: 16 } },
    ]),
  ],

  // The lamps go out at a lift of his hand. He draws his robe open, and the lens goes in to what is lit there.
  nyarlathotep: [
    change('nyarlathotep', 1, [
      about(1.5, to(38, 32), to(1.4, 1.15), to(0.72, 0.76), to(0.74, 0.74), to(48, 44), { sway: 0.05, ease: 'glide' }),
      about(2.2, to(28, 26), to(1.25, 0.72), to(0.46, 0.34), to(0.38, 0.27), to(46, 38), { sway: 0.03, ease: 'glide' }),
      about(1.5, to(-32, -29), to(0.9, 0.72), to(0.86, 0.88), to(0.88, 0.9), to(40, 33), { sway: 0.05 }),
    ], [
      { at: at(100), caption: 'He is showing you this hall, and somebody standing in it.', hold: 2.8 },
      { at: at(150), set: 'whisper', gain: 0.4, pitch: 0.6 },
    ]),
    // He takes off his face as one takes off a hat; and something fills the robe, and goes on filling it.
    change('nyarlathotep', 2, [
      about(1.15, to(34, 30), to(0.66, 0.5), to(0.42, 0.4), to(0.38, 0.38), to(42, 34), { sway: 0.05, ease: 'glide' }),
      about(1.2, to(-44, -36), to(1.15, 1.2), to(0.1, 0.16), to(0.36, 0.58), to(60, 58), { roll: to(-3, 3) }),
      behind(2, to(156, 164), to(2.3, 3.2), to(0.8, 1.2), to(0.6, 0.72), to(66, 72), { sway: 0.4 }),
    ], [
      { at: at(64), caption: 'He takes off his face. There is no head behind it.', hold: 2.6 },
      { at: at(150), shake: 0.4, hold: 1.6, burst: { kind: 'ash', on: 'target', count: 30 } },
    ]),
  ],
};
