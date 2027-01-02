/** Where a creature's row of texels holds what (shaders/skin.ts, which says what each is), for the shaders that read it. */

/** Texels of state before the bones in a row (16 until 2026-12-12, 32 until 2026-12-28, 38 until 2026-12-29, 40 until 2027-01-02). */
export const SKIN_HEADER = 42;
/** Where a row's part table and its wounds begin, and how many of each (parts 20 until 2026-12-12; wounds 3 until 2026-12-28). */
export const SKIN_PARTS = { at: 4, most: 64 };
export const SKIN_WOUNDS = { at: 20, most: 6 };
/**
 * The first of the four texels that tell how far each affliction has the body (render/ailShown.ts `layAils`, shaders/ailed.ts, render/ails/): bleeding, poison, fire, frost; delirium, how far it is charred and how far frozen
 * through (of one that died of it), and how full its boils are; which way what hangs or burns on it is left behind (x, z), how much farther its fire leaps, and the beat of its heart; which way the cold came from (x, z), how
 * far a twitch has it, and one that nothing has yet.
 */
export const SKIN_AIL = 38;
