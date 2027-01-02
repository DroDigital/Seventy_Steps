/**
 * The opening's film in the demo's own build of the sources (`vitest --mode demo`: __DEMO__ true, the rest of the game pruned out): it
 * sends for nobody the demo has not, and so names nobody either (tests/demoLeak.test.ts reads the whole build for that, and takes longer).
 */

import { expect, it } from 'vitest';
import { KEEP, OPENING_CAST } from '../../src/data/demoContent.ts';
import { TONED } from '../../src/render/film/tones.ts';

it('paints the people of the demo and of its opening, and nobody else', () => {
  expect([...TONED].sort()).toEqual(['investigator', ...KEEP.npcs, ...OPENING_CAST].sort());
});
