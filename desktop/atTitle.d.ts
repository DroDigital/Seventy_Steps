/** Types for atTitle.js (the desktop shell runs it as plain JavaScript). */

/** What the page answers: where "New game" is (CSS pixels), if it can be chosen; and what it has of the shell's. */
export interface AtTitle {
  line: { x: number; y: number; width: number; height: number } | null;
  bridge: boolean;
  dlcImport: boolean;
}

export function lookForTitle(): AtTitle;

/** Whether there are words in a picture (four bytes a pixel, the colours first). */
export function wordsIn(bitmap: Uint8Array): boolean;
