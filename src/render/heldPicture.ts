/**
 * The picture held while the world stands still behind a menu (2026-12-25: the pause menu lagged). Under the pause menu, the map and a
 * find's card nothing in the world moves, but every one of its systems was run and the whole picture drawn again each frame, as dear as
 * playing. Now a few frames are drawn as it stops, so all that eases into place has, and the last of them is left on the canvas until
 * something it hangs on changes: a setting, the window, what is still being made of the land. The menus have the computer to themselves.
 * Pure: main.ts says what the picture hangs on, as a string.
 */

export const HELD = {
  frames: 4, // drawn once the world stops, before the picture is held
  settleMs: 900, // and how long it is drawn on after a change, which may ease in
} as const;

export interface HeldPicture {
  /** Whether this frame may leave the world undrawn. `still`: a menu holds the world; `sign`: all the picture hangs on besides the world. */
  holds(still: boolean, sign: string, now: number): boolean;
}

export function createHeldPicture(): HeldPicture {
  let drawn = 0;
  let last = '';
  let until = 0;
  return {
    holds(still, sign, now) {
      if (!still) {
        drawn = 0;
        last = sign;
        until = 0;
        return false;
      }
      if (sign !== last) {
        last = sign;
        until = now + HELD.settleMs;
      }
      if (drawn >= HELD.frames && now >= until) return true;
      drawn++;
      return false;
    },
  };
}
