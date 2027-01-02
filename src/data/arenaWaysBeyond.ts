/**
 * The ways to the realms' open arenas (data/arenaWays.ts): R'lyeh's causeway, the road to Carcosa, the Threshold's road, the Court's, the
 * terraces of Yaddith, the pipers' and the Gate's. Distances are metres from the fog back toward the road. Data only.
 */

import { mark, piece, type Way } from './arenaWays';

export const BEYOND_WAYS: Readonly<Record<string, Way>> = {
  // The causeway of the drowned city: slabs leaning at wrong angles, green light in the stone.
  cthulhu: {
    marks: [
      mark(piece('slab', { size: 0.7, glow: 'green' }), 24, 170, 22, 11, { mirror: true, face: 'free' }),
      mark(piece('prop:spire', { size: 0.5 }), 30, 170, 44, 17, { mirror: true }),
    ],
    omens: [
      { at: 130, words: 'The angles are wrong. The stone is wet, and feels for your footsteps.', sound: 'whale', pitch: 0.6 },
      { at: 90, words: 'Green light, in the stone. The stone is looking.', sound: 'wail', shake: 0.05, pitch: 0.5 },
      { at: 54, words: 'The door is shut, and it is not stone that holds it shut.', sound: 'bellow', shake: 0.07, pitch: 0.45 },
    ],
  },
  // The road to Carcosa: tattered banners and towers no one built; the Yellow Sign is laid in the paving.
  hastur: {
    marks: [
      mark(piece('banner', { size: 1.05 }), 12, 140, 14, 4.2, { mirror: true }),
      mark(piece('prop:tower', { size: 0.35 }), 20, 150, 36, 18, { mirror: true }),
    ],
    omens: [
      { at: 120, words: 'The sun is black, and the lake does not reflect it.', sound: 'choral', pitch: 0.55 },
      { at: 84, words: 'The banners are tattered, and all their signs are one sign.', sound: 'whisper', pitch: 0.6 },
      { at: 58, words: 'The sign is cut in the paving, again and again, and not one stone of it is worn.', sound: 'chant', pitch: 0.55 },
      { at: 34, words: 'Have you seen the Yellow Sign?', sound: 'whisper', shake: 0.04, pitch: 0.5 },
    ],
  },
  // The road to the Threshold: hexagonal pedestals along it, spheres hanging in the sky and none falling, a road with no shadow.
  yog_sothoth: {
    marks: [
      mark(piece('hexped', { size: 0.8, glow: 'purple' }), 14, 200, 18, 4.2, { mirror: true }),
      mark(piece('prop:globe', { size: 1 }), 16, 200, 44, 9, { mirror: true }),
      mark(piece('trilith', { size: 0.8 }), 40, 200, 48, 9, { mirror: true, face: 'in' }),
    ],
    omens: [
      { at: 200, words: 'The spheres in the sky are not falling.', sound: 'choral', pitch: 0.5 },
      { at: 150, words: 'The road has no shadow.', sound: 'whisper', pitch: 0.6 },
      { at: 100, words: 'The key and the gate are one thing.', sound: 'choral', shake: 0.05, pitch: 0.45 },
      { at: 56, words: 'The stars are coming down to look.', sound: 'thunder', shake: 0.06, pitch: 0.5 },
    ],
  },
  // The road to the Court: pipes set along it, cones of the void, and the tune that has been sung since that night (docs/OUTSIDENESS.md 4.6).
  azathoth: {
    marks: [
      mark(piece('pipes', { size: 0.85 }), 12, 160, 17, 6, { mirror: true }),
      mark(piece('prop:cone', { size: 0.9 }), 18, 160, 34, 13, { mirror: true }),
    ],
    omens: [
      { at: 130, wide: true, words: 'A thin piping. You know the tune.' }, // (no sound of its own: it begins as this is read, render/courtPiping.ts)
      { at: 90, words: 'The road ends where the floor does.', sound: 'whisper', pitch: 0.55 },
      { at: 50, words: 'The dancers do not turn to look. They have nothing to look with.', sound: 'wail', shake: 0.06, pitch: 0.45 },
    ],
  },
  // The terraces of Yaddith: pylons of metal-stone, pedestals glowing green; the paving is a mirror in pieces.
  zkauba: {
    marks: [
      mark(piece('pylon', { size: 0.3 }), 24, 150, 40, 9.5, { mirror: true }),
      mark(piece('hexped', { size: 0.8, glow: 'green' }), 12, 130, 21, 5, { mirror: true }),
    ],
    omens: [
      { at: 110, words: 'The metal-stone is warm. No sun has warmed it.', sound: 'whisper', pitch: 0.65 },
      { at: 76, words: 'The paving is a mirror in pieces, and every piece shows a different sky.', sound: 'chant', pitch: 0.55 },
      { at: 40, words: 'A man stands at the end of the road. His face flickers, as a flame does.', sound: 'wail', pitch: 0.6 },
    ],
  },
  // The pipers' road: pipes set along it.
  daemon_pipers: {
    marks: [
      mark(piece('pipes', { size: 0.75 }), 10, 150, 19, 4.6, { mirror: true }),
    ],
    omens: [
      { at: 110, words: 'The piping is thin, and monotonous, and very close.', sound: 'choral', pitch: 0.55 },
      { at: 76, words: 'The notes hang in the air, where you can see them.', sound: 'whisper', pitch: 0.6 },
      { at: 42, words: 'They play for the one at the centre, who does not know it.', sound: 'wail', shake: 0.04, pitch: 0.5 },
    ],
  },
  // The pale hexagons: pedestals of light along a way that is itself a hexagon of light; the Gate at its far side.
  ancient_ones: {
    marks: [
      mark(piece('hexped', { size: 0.9, glow: 'purple' }), 12, 150, 24, 5, { mirror: true }),
      mark(piece('trilith', { size: 0.7 }), 36, 150, 44, 9, { mirror: true, face: 'in' }),
    ],
    omens: [
      { at: 100, words: 'The floor is pale, and it is lit from below.', sound: 'choral', pitch: 0.55 },
      { at: 70, words: 'The floor remembers every foot that has crossed it, and keeps none of them.', sound: 'chant', pitch: 0.55 },
      { at: 36, words: 'Nothing comes through the gate. Nothing needs to.', sound: 'whisper', shake: 0.05, pitch: 0.45 },
    ],
  },
};
