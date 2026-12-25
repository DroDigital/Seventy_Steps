/**
 * The changes of phase of the waking world's horrors, each with a scene of its own (2026-12-25, asked: "Each boss phase transition should
 * feature a dedicated cutscene"). What changes is the horror's own act (docs/PHASE_CHANGES.md tells each, beat by beat); a scene is where
 * it is looked at from, and when. By roster id, a scene for each phase after the first, in order. Data only (data/cutscenesPhaseKit.ts).
 */

import { to, type Scene } from './cutscenes';
import { behind } from './cutscenesBoss';
import { about, at, beyond, change } from './cutscenesPhaseKit';

export const EARTH_CHANGES: Readonly<Record<string, readonly Scene[]>> = {
  // It gathers into itself, pipes, and the eyes come up all over it in two waves; the mouths after them.
  shoggoth: [
    change('shoggoth', 1, [
      about(0.65, to(50, 42), to(1.5, 1.4), to(0.2, 0.25), to(0.35, 0.4), to(58, 54)),
      about(1.55, to(-38, -30), to(1.45, 1.05), to(0.5, 0.6), to(0.6, 0.72), to(54, 44), { roll: to(-3, 2) }),
      behind(1.4, to(160, 168), to(2.6, 3.4), to(1.2, 1.7), to(0.45, 0.6), to(62, 68), { sway: 0.5 }),
    ], [
      { at: at(40), shake: 0.22, hold: 1 },
      { at: at(48), burst: { kind: 'eyes', on: 'target', count: 10 }, caption: 'It is making new eyes. They all find you.', hold: 2.6 },
      { at: at(66), burst: { kind: 'eyes', on: 'target', count: 8 }, shake: 0.12, hold: 0.8 },
    ]),
  ],

  // The air is drawn in; the lower throats tear open one after the other; then it whistles with all of them.
  flying_polyp: [
    change('flying_polyp', 1, [
      about(0.95, to(42, 34), to(1.5, 1.2), to(0.12, 0.2), to(0.4, 0.42), to(56, 48), { roll: to(3, -2), sway: 0.4 }),
      about(1.2, to(-40, -32), to(1.9, 1.6), to(0.3, 0.45), to(0.55, 0.65), to(58, 52), { roll: to(-2, 3), sway: 0.6 }),
      behind(1.2, to(158, 166), to(2.8, 3.4), to(1.8, 2.2), to(0.5, 0.7), to(62, 66), { sway: 0.7 }),
    ], [
      { at: 0.1, burst: { kind: 'ash', on: 'target', count: 24 } },
      { at: at(38), shake: 0.15, hold: 0.8 },
      { at: at(57), burst: { kind: 'ash', on: 'player', count: 20 }, shake: 0.2, hold: 1.2, caption: 'The whistling comes from both sides of you now.' },
    ]),
  ],

  // "The column of unknown colour flared suddenly stronger and began to weave itself into fantastic suggestions of shape."
  colour_out_of_space: [
    change('colour_out_of_space', 1, [
      about(1.7, to(46, 34), to(2, 1.4), to(0.08, 0.2), to(0.45, 0.7), to(64, 56), { roll: to(-4, 3), sway: 0.3 }),
      behind(1.7, to(152, 157), to(2.4, 3.2), to(1.4, 1.8), to(0.55, 0.65), to(56, 62), { roll: to(3, -2) }),
    ], [
      { at: 0.1, sound: 'worse', gain: 0.6, caption: 'It flares stronger, and weaves itself into shapes.', hold: 2.6 },
      { at: 0.5, fade: 'violet', over: 0.2, burst: { kind: 'motes', on: 'target', count: 26 } },
      { at: 0.75, fade: 'clear', over: 0.9 },
      { at: 1.7, burst: { kind: 'motes', on: 'player', count: 12 } },
    ]),
  ],

  // The buttons go, and what he kept under them comes out; it opens its eyes, and he stands up on legs that were never a man's.
  wilbur_whateley: [
    change('wilbur_whateley', 1, [
      about(0.58, to(38, 34), to(1.3, 1.1), to(0.62, 0.66), to(0.66, 0.66), to(50, 44)),
      about(1.1, to(-42, -34), to(1.35, 1.05), to(0.25, 0.32), to(0.42, 0.4), to(56, 48), { roll: to(2, -2) }),
      behind(1.7, to(148, 153), to(2.1, 2.8), to(1.1, 1.3), to(0.5, 0.75), to(60, 64)),
    ], [
      { at: at(36), shake: 0.18, hold: 0.8 },
      { at: at(50), caption: 'The coat was holding something in.', hold: 2.6 },
    ]),
  ],

  // Nothing is there to be seen: the ground, the air it moves, and the investigator as it must see them.
  dunwich_horror: [
    change('dunwich_horror', 1, [
      behind(1.3, to(150, 158), to(2.6, 3.2), to(0.7, 0.9), to(0.2, 0.42), to(66, 70), { sway: 0.4 }),
      beyond(1.2, to(8, 4), to(0.95, 0.75), to(0.36, 0.46), to(0.5, 0.5), to(56, 48), { sway: 0.6 }),
      behind(1.2, to(204, 196), to(3, 3.8), to(1.6, 2.4), to(0.16, 0.2), to(62, 66), { sway: 0.5 }),
    ], [
      { at: 0.1, set: 'rumble', gain: 0.6, pitch: 0.45, shake: 0.18, hold: 1.4, burst: { kind: 'ash', on: 'target', count: 30 } },
      { at: at(28), caption: 'There is nothing there. It is as big as a barn.', hold: 2.6, shake: 0.25 },
      { at: 2.5, burst: { kind: 'smoke', on: 'target', count: 18 } },
    ]),
    // "Eh-ya-ya-ya-yahaah... HELP! ... ff-ff-ff-FATHER!": from the hill, under the lightning.
    change('dunwich_horror', 2, [
      beyond(1.2, to(-14, -8), to(1, 0.7), to(0.7, 0.5), to(0.5, 0.5), to(58, 48), { roll: to(-4, 4), sway: 0.7 }),
      behind(1.3, to(212, 200), to(2.4, 3), to(0.6, 0.9), to(0.25, 0.5), to(70, 74), { roll: to(3, -3), sway: 0.4 }),
      behind(1.2, to(152, 160), to(3.4, 4.2), to(2, 2.8), to(0.14, 0.2), to(64, 68)),
    ], [
      { at: at(28), set: 'thunder', gain: 0.8, pitch: 0.75, shake: 0.35, hold: 1.4, caption: 'It is calling out. It is calling for its father.' },
      { at: 0.5, fade: 'white', over: 0.06 },
      { at: 0.58, fade: 'clear', over: 0.7, burst: { kind: 'smoke', on: 'target', count: 26 } },
      { at: 2.4, burst: { kind: 'ash', on: 'target', count: 26 } },
    ]),
  ],

  // The rite begun: the bowl in the left hand, the knife in the right, and the room out of true about them.
  keziah_mason: [
    change('keziah_mason', 1, [
      about(1.1, to(-40, -34), to(1.7, 1.25), to(0.7, 0.8), to(0.74, 0.8), to(50, 40), { roll: to(7, -5) }),
      about(1, to(36, 30), to(1.1, 0.95), to(0.86, 0.9), to(0.88, 0.9), to(40, 34), { roll: to(-6, 4), sway: 0.4 }),
      behind(1.2, to(208, 205), to(2, 2.7), to(1.7, 1.9), to(0.7, 0.75), to(54, 60), { roll: to(8, -2) }),
    ], [
      { at: 0.1, sound: 'darkness', gain: 0.4 },
      { at: at(28), caption: 'A crooked knife, and a pale bowl to go under it.', hold: 2.4 },
      { at: 1.1, burst: { kind: 'motes', on: 'target', count: 12 } },
    ]),
  ],

  // Down on the boards with it: it sits up like a little man, and titters. (In metres: it is as tall as a boot.)
  brown_jenkin: [
    change('brown_jenkin', 1, [
      about(1.5, to(-44, -34), to(1.5, 1.05), to(0.5, 0.42), to(0.6, 0.8), to(44, 32), { body: false }),
      beyond(1.6, to(170, 160), to(1.1, 1.5), to(0.35, 0.5), to(0.5, 0.6), to(62, 66), { body: false, roll: to(-3, 3) }),
    ], [
      { at: at(20), caption: 'A loathsome titter, and not in any beast\'s voice.', hold: 2.4 },
    ]),
  ],

  // "The black man... merely pointed to a book of prodigious size": he points, and the lens goes along his arm to who it is for.
  black_man: [
    change('black_man', 1, [
      about(1.15, to(40, 32), to(1.9, 1.5), to(0.6, 0.72), to(0.74, 0.8), to(48, 42), { sway: 0.1, ease: 'glide' }),
      beyond(1.05, to(158, 164), to(0.85, 0.75), to(0.95, 0.92), to(0.8, 0.85), to(50, 44), { sway: 0.15 }),
      about(1.1, to(-34, -30), to(0.95, 0.75), to(0.9, 0.92), to(0.92, 0.93), to(38, 32), { sway: 0.1, ease: 'glide' }),
    ], [
      { at: 0.2, set: 'page', gain: 0.6, pitch: 0.7 },
      { at: at(30), caption: 'He only points. There is a line left in the book.', hold: 2.6 },
    ]),
  ],

  // Both forefingers up before his breast, and the voice; and, the second time, the dust already coming from his cuffs.
  joseph_curwen: [
    change('joseph_curwen', 1, [
      about(0.95, to(38, 32), to(1.4, 1.1), to(0.7, 0.74), to(0.74, 0.78), to(48, 42)),
      about(1.15, to(-34, -29), to(0.95, 0.78), to(0.88, 0.9), to(0.9, 0.92), to(38, 32), { roll: to(1.5, -1.5) }),
      behind(1.2, to(204, 203), to(2, 2.7), to(1.8, 2), to(0.6, 0.7), to(54, 60)),
    ], [
      { at: 0.1, set: 'chant', gain: 0.4, pitch: 0.55 },
      { at: at(56), caption: 'Do not call up any that you cannot put down.', hold: 2.6, burst: { kind: 'runes', on: 'target', count: 10 } },
    ]),
    change('joseph_curwen', 2, [
      about(1, to(-46, -38), to(3.4, 1.6), to(0.22, 0.4), to(0.6, 0.72), to(56, 48), { roll: to(-5, 4) }),
      about(1.2, to(34, 29), to(0.85, 0.7), to(0.86, 0.9), to(0.88, 0.92), to(40, 32), { roll: to(3, -4), sway: 0.4 }),
      behind(1.1, to(152, 155), to(2.2, 2.8), to(1.2, 1.5), to(0.55, 0.7), to(60, 66), { roll: to(-3, 2) }),
    ], [
      { at: 0.2, burst: { kind: 'ash', on: 'target', count: 26 }, set: 'gust', gain: 0.4, pitch: 0.7 },
      { at: at(56), sound: 'worse', gain: 0.5, caption: 'A fine dust falls from his cuffs. It is blue-grey.', hold: 2.6, burst: { kind: 'ash', on: 'target', count: 30 } },
    ]),
  ],

  // The hand goes to the satchel and comes up full, and he looks at you over what it holds.
  simon_orne: [
    change('simon_orne', 1, [
      about(1, to(-48, -40), to(1.15, 0.9), to(0.6, 0.66), to(0.52, 0.62), to(46, 40)),
      about(1.1, to(32, 28), to(0.95, 0.8), to(0.86, 0.9), to(0.84, 0.88), to(40, 34), { roll: to(-1.5, 1.5) }),
      behind(1.2, to(156, 157), to(2.1, 2.7), to(1.8, 2), to(0.6, 0.7), to(54, 60)),
    ], [
      { at: at(36), burst: { kind: 'ash', on: 'target', count: 12 } },
      { at: at(58), caption: 'A handful of salts. It was somebody, once.', hold: 2.6 },
    ]),
  ],

  // The light he keeps between his palms goes to another colour as his fingers close on it.
  edward_hutchinson: [
    change('edward_hutchinson', 1, [
      about(0.95, to(36, 32), to(1.3, 1), to(0.5, 0.6), to(0.68, 0.72), to(50, 42), { sway: 0.2 }),
      about(1.1, to(-40, -33), to(1.1, 0.85), to(0.55, 0.68), to(0.8, 0.86), to(46, 38), { roll: to(3, -2) }),
      behind(1.2, to(206, 203), to(2.2, 2.9), to(1.3, 1.6), to(0.6, 0.72), to(58, 64)),
    ], [
      { at: at(52), fade: 'white', over: 0.06, set: 'thunder', gain: 0.6, pitch: 1, shake: 0.15 },
      { at: at(56), fade: 'clear', over: 0.7, burst: { kind: 'embers', on: 'target', count: 18 } },
      { at: 1.1, caption: 'The light between his hands is another colour now.', hold: 2.6 },
    ]),
  ],

  // Her face, struck; her hands flung from her head; and an old man settling into her, bone by bone.
  ephraim_waite: [
    change('ephraim_waite', 1, [
      about(0.72, to(34, 30), to(0.95, 0.8), to(0.88, 0.9), to(0.88, 0.9), to(42, 34), { roll: to(-2, 2) }),
      about(1.15, to(-44, -36), to(1.6, 1.35), to(0.5, 0.56), to(0.62, 0.64), to(52, 46)),
      about(1.5, to(30, 28), to(0.9, 0.7), to(0.78, 0.82), to(0.82, 0.84), to(40, 31), { roll: to(1, -3), sway: 0.15, ease: 'glide' }),
    ], [
      { at: at(42), fade: 'violet', over: 0.08, shake: 0.1, hold: 0.7 },
      { at: at(50), fade: 'clear', over: 0.5 },
      { at: 1.5, caption: 'An old man is looking out of her eyes.', hold: 2.6 },
    ]),
  ],

  // It has never yet opened them full: the wings go up past the top of the picture, and the eye is what is left of the light.
  haunter_of_the_dark: [
    change('haunter_of_the_dark', 1, [
      about(0.55, to(44, 38), to(1.5, 1.35), to(0.15, 0.2), to(0.34, 0.38), to(56, 54)),
      behind(1.35, to(148, 153), to(2, 2.9), to(0.7, 1), to(0.55, 0.65), to(66, 74), { sway: 0.5 }),
      about(1.3, to(-34, -29), to(1.7, 1.3), to(0.3, 0.36), to(0.32, 0.34), to(50, 42), { roll: to(-2, 2) }),
    ], [
      { at: at(34), set: 'wings', gain: 0.8, pitch: 0.5, shake: 0.18, hold: 1 },
      { at: at(40), burst: { kind: 'smoke', on: 'target', count: 24 } },
      { at: 1, caption: 'Titan blur; black wings; the three-lobed burning eye.', hold: 2.6 },
    ]),
  ],

  // The gown heaves in the chair and splits, and the thing that sat in it stands up on the wing.
  whisperer: [
    change('whisperer', 1, [
      about(0.95, to(40, 34), to(1.3, 1.05), to(0.56, 0.6), to(0.4, 0.48), to(50, 44)),
      about(1.05, to(-46, -38), to(1.6, 1.4), to(0.3, 0.4), to(0.55, 0.6), to(56, 50), { roll: to(3, -2) }),
      behind(1.05, to(150, 153), to(2.3, 3), to(0.9, 1.2), to(0.55, 0.65), to(62, 68)),
      about(1.2, to(38, 32), to(1.5, 1.2), to(0.4, 0.55), to(0.66, 0.72), to(52, 44), { sway: 0.5 }),
    ], [
      { at: at(34), shake: 0.12, hold: 0.8 },
      { at: at(66), caption: 'It was not Akeley in the chair.', hold: 2.6 },
      { at: at(121), shake: 0.18, hold: 1, burst: { kind: 'spores', on: 'target', count: 16 } },
    ]),
  ],

  // The first bay heard this near, and the beat of wings with it.
  the_hound: [
    change('the_hound', 1, [
      about(1.05, to(-44, -36), to(2.4, 1.9), to(0.4, 0.5), to(0.86, 1), to(50, 44), { roll: to(-2, 3) }),
      behind(1.05, to(152, 155), to(2.2, 2.9), to(0.8, 1.1), to(0.55, 0.65), to(60, 66), { sway: 0.6 }),
      about(1.1, to(36, 31), to(1.8, 1.5), to(0.75, 0.85), to(0.8, 0.84), to(44, 40)),
    ], [
      { at: at(18), set: 'farHowl', gain: 0.7, pitch: 0.6, shake: 0.12, hold: 1 },
      { at: at(24), burst: { kind: 'smoke', on: 'target', count: 14 }, caption: 'A deep, sardonic bay, and a beating of wings.', hold: 2.6 },
    ]),
  ],

  // "There were eyes - and a blemish. It was the pit - the maelstrom."
  the_unnamable: [
    change('the_unnamable', 1, [
      about(0.8, to(36, 32), to(1.8, 1.4), to(0.4, 0.5), to(0.5, 0.55), to(52, 46), { roll: to(-6, 5), sway: 0.6 }),
      about(0.8, to(-44, -34), to(1.5, 1.3), to(0.2, 0.3), to(0.45, 0.5), to(56, 52), { roll: to(5, -6), sway: 0.7 }),
      behind(1.5, to(204, 201), to(2.3, 2.8), to(1.7, 2), to(0.5, 0.6), to(58, 64), { sway: 0.6 }),
    ], [
      { at: 0.1, set: 'creak', gain: 0.7, pitch: 0.5 },
      { at: 0.4, burst: { kind: 'eyes', on: 'target', count: 6 }, caption: 'There are eyes in it, and a blemish.', hold: 2.6 },
      { at: 1.3, burst: { kind: 'smoke', on: 'target', count: 16 } },
    ]),
  ],

  // From the cellar floor: every eye in the vapour opens, and what it all belongs to shifts under the earth.
  shunned_house_entity: [
    change('shunned_house_entity', 1, [
      about(1.15, to(46, 38), to(1.6, 1.3), to(0.16, 0.2), to(0.2, 0.35), to(60, 54), { roll: to(-2, 2) }),
      about(1.05, to(-36, -30), to(1.2, 0.95), to(0.7, 0.78), to(0.76, 0.84), to(46, 38), { sway: 0.4 }),
      behind(1.1, to(154, 157), to(2.1, 2.7), to(1.5, 1.8), to(0.4, 0.55), to(58, 64)),
    ], [
      { at: at(16), burst: { kind: 'spores', on: 'target', count: 22 }, set: 'gurgle', gain: 0.6, pitch: 0.5 },
      { at: at(36), set: 'rumble', gain: 0.6, pitch: 0.5, shake: 0.22, hold: 1.2, caption: 'Something under the floor has moved its elbow.' },
    ]),
  ],

  // Shut in her own wings; then they are let out, and she stands up into the height of them.
  lilith: [
    change('lilith', 1, [
      about(0.8, to(36, 32), to(1.4, 1.2), to(0.6, 0.64), to(0.7, 0.72), to(48, 44)),
      behind(1.25, to(148, 153), to(2, 2.9), to(0.6, 0.9), to(0.6, 0.72), to(62, 70)),
      about(1.4, to(-42, -34), to(1.35, 1.1), to(0.25, 0.4), to(0.78, 0.86), to(52, 44), { roll: to(3, -2) }),
    ], [
      { at: at(48), burst: { kind: 'motes', on: 'target', count: 14 } },
      { at: at(86), shake: 0.14, hold: 0.8 },
      { at: 1.1, caption: 'She titters, and is taller, and is all wings.', hold: 2.6 },
    ]),
  ],

  // Far down in the dark a pale thing nods in time; it is a long while coming, and then the chair is set down on the sill.
  zann_window_thing: [
    change('zann_window_thing', 1, [
      about(2.05, to(30, 28), to(1.5, 0.95), to(0.5, 0.52), to(0.46, 0.46), to(52, 38), { sway: 0.1, ease: 'glide' }),
      about(1.15, to(-36, -30), to(1.2, 1), to(0.35, 0.42), to(0.36, 0.4), to(50, 44), { roll: to(-2, 1) }),
      about(1.3, to(29, 28), to(0.85, 0.68), to(0.46, 0.48), to(0.44, 0.45), to(40, 30), { sway: 0.1, ease: 'glide' }),
    ], [
      { at: at(18), caption: 'Far down in the dark, someone is keeping time.', hold: 2.2 },
      { at: at(124), shake: 0.1, hold: 0.6 },
      { at: at(174), caption: 'It is Erich Zann. His eyes are open.', hold: 2.4, burst: { kind: 'notes', on: 'target', count: 8 } },
    ]),
  ],

  // The hum of the engine that kept the room cold is gone, and he knows it before you do.
  dr_munoz: [
    change('dr_munoz', 1, [
      about(0.95, to(40, 34), to(1.45, 1.2), to(0.66, 0.7), to(0.66, 0.7), to(48, 42)),
      about(1.15, to(-32, -28), to(0.9, 0.74), to(0.86, 0.88), to(0.86, 0.88), to(40, 32), { roll: to(1.5, -2) }),
      behind(1.35, to(206, 203), to(2, 2.7), to(1.7, 1.9), to(0.6, 0.65), to(54, 60)),
    ], [
      { at: 0.1, burst: { kind: 'frost', on: 'target', count: 20 }, caption: 'The pump has stopped.', hold: 2.6 },
      { at: at(58), shake: 0.1, hold: 0.7 },
    ]),
  ],

  // He looks at his own hands withering; then the phial, and his back goes straight like a stick breaking.
  charles_le_sorcier: [
    change('charles_le_sorcier', 1, [
      about(1.05, to(38, 32), to(1.25, 1), to(0.5, 0.56), to(0.58, 0.6), to(48, 42)),
      about(1.2, to(-46, -38), to(1.5, 1.3), to(0.28, 0.36), to(0.64, 0.76), to(56, 50), { roll: to(-4, 2) }),
      about(1.1, to(31, 28), to(0.85, 0.7), to(0.86, 0.9), to(0.88, 0.92), to(40, 32)),
    ], [
      { at: 0.3, caption: 'Six hundred years, and the elixir is failing him.', hold: 2.6 },
      { at: at(67), shake: 0.12, hold: 0.7, burst: { kind: 'smoke', on: 'target', count: 16 } },
      { at: at(76), burst: { kind: 'embers', on: 'target', count: 14 } },
    ]),
  ],

  // Her head goes back, and her hair stands up about it a tress at a time.
  medusa_gorgon: [
    change('medusa_gorgon', 1, [
      about(0.95, to(44, 36), to(1.35, 1.1), to(0.75, 0.82), to(0.84, 0.88), to(46, 38), { sway: 0.15 }),
      about(1.1, to(-36, -30), to(1, 0.85), to(0.7, 0.84), to(0.94, 0.96), to(44, 36), { roll: to(-3, 3), sway: 0.15, ease: 'glide' }),
      behind(1.25, to(154, 157), to(2.1, 2.8), to(1.3, 1.6), to(0.6, 0.72), to(56, 62)),
    ], [
      { at: at(24), set: 'hiss', gain: 0.5, pitch: 0.7 },
      { at: 0.6, caption: 'Her hair is moving. There is no wind.', hold: 2.6 },
    ]),
  ],

  // It lifts its hand before its face; the lens turns, and it is you in the same frame; and it comes on, as you would have.
  the_outsider: [
    change('the_outsider', 1, [
      about(1.05, to(34, 32), to(1.05, 0.95), to(0.84, 0.86), to(0.84, 0.84), to(42, 38), { sway: 0.1 }),
      about(0.85, to(-34, -32), to(1.05, 0.95), to(0.84, 0.86), to(0.84, 0.84), to(42, 38), { on: 'player', sway: 0.1 }),
      about(1.3, to(38, 31), to(1.5, 1.05), to(0.55, 0.7), to(0.7, 0.78), to(50, 42), { roll: to(2, -2) }),
    ], [
      { at: 0.35, caption: 'It lifts its hand when you would lift yours.', hold: 2.6 },
      { at: 1.9, sound: 'sight', gain: 0.5, shake: 0.08, hold: 0.8 },
    ]),
  ],

  // The stoop cracks and lets go a bone at a time; the cane is set down; he laughs, from higher up than he had been.
  terrible_old_man: [
    change('terrible_old_man', 1, [
      about(1.1, to(52, 44), to(1.5, 1.35), to(0.55, 0.6), to(0.62, 0.7), to(50, 46)),
      about(0.6, to(-40, -36), to(1.1, 1), to(0.25, 0.3), to(0.3, 0.42), to(48, 44)),
      about(1.4, to(31, 28), to(1, 0.78), to(0.8, 0.86), to(0.86, 0.9), to(42, 33), { sway: 0.1, ease: 'glide' }),
    ], [
      { at: at(42), shake: 0.06, hold: 0.4 },
      { at: at(88), shake: 0.12, hold: 0.5 },
      { at: 0.7, caption: 'He was a sea-captain once. He remembers how to stand.', hold: 2.6 },
    ]),
  ],

  // The moon goes, the thunder begins, and the line that went out to sea is pulled the other way.
  martins_beach_horror: [
    change('martins_beach_horror', 1, [
      about(0.85, to(44, 38), to(1.3, 1.15), to(0.12, 0.2), to(0.4, 0.6), to(60, 54)),
      about(1.1, to(-34, -29), to(1.2, 0.95), to(0.55, 0.62), to(0.72, 0.78), to(52, 44), { roll: to(-3, 2) }),
      behind(1.3, to(158, 166), to(2.6, 3.4), to(0.9, 1.3), to(0.5, 0.65), to(64, 70), { sway: 0.5 }),
    ], [
      { at: 0.1, caption: 'The moon goes under. The hawser goes taut.', hold: 2.6 },
      { at: at(24), set: 'thunder', gain: 0.7, pitch: 0.8, shake: 0.2, hold: 1 },
      { at: at(52), sound: 'splash', gain: 0.8, shake: 0.2, hold: 1, burst: { kind: 'brine', on: 'target', count: 30 } },
    ]),
  ],

  // The hooks take hold of the floor one after another; the head comes up off the sand; the jaws open.
  colossus_pyramids: [
    change('colossus_pyramids', 1, [
      about(0.72, to(46, 40), to(0.85, 0.75), to(0.08, 0.1), to(0.12, 0.2), to(62, 58)),
      behind(1.25, to(150, 160), to(2.4, 3.2), to(0.6, 0.9), to(0.45, 0.7), to(68, 74), { sway: 0.2 }),
      about(1.25, to(-32, -28), to(1.35, 1.1), to(0.5, 0.6), to(0.88, 0.92), to(56, 48), { roll: to(-1.5, 1) }),
    ], [
      { at: at(24), shake: 0.12, hold: 0.5 },
      { at: at(42), shake: 0.4, hold: 1.4, caption: 'What came out for the offerings was only its paw.' },
      { at: at(53), burst: { kind: 'ash', on: 'target', count: 40 } },
      { at: at(68), shake: 0.3, hold: 1 },
    ]),
  ],
};
