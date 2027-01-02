/** Where a creature's row of texels holds what (shaders/skin.ts, which says what each is), for the shaders that read it. */

/** Texels of state before the bones in a row (16 until 2026-12-12, 32 until 2026-12-28, 38 until 2026-12-29). */
export const SKIN_HEADER = 40;
/** Where a row's part table and its wounds begin, and how many of each (parts 20 until 2026-12-12; wounds 3 until 2026-12-28). */
export const SKIN_PARTS = { at: 4, most: 64 };
export const SKIN_WOUNDS = { at: 20, most: 6 };
/** The first of the two texels that tell how far each affliction has the body: bleeding, poison, fire, frost; delirium (render/ailShown.ts `layAils`, shaders/ailed.ts). */
export const SKIN_AIL = 38;
