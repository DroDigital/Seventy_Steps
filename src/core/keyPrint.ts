/**
 * What the keyboard in use prints on its keys (2026-12-23: a key was named as a US board prints it, so a French player, whose
 * board has A where that has Q and Z where it has W, was told to walk with WASD and to lock on with Q). The game binds keys by
 * their place (`KeyQ`, core/bindings.ts), which is right: the hand's shape is kept on every board. Their names come from here: asked of
 * the browser where it tells (Chromium and the desktop shell), and learned as keys are pressed where it does not (Firefox, Safari, a
 * page in a frame). A board of another script keeps the Latin letters it prints beside its own, which are the US ones.
 */

/** The keys whose print differs from board to board: a digit is called by its digit everywhere (a French board prints both). */
const VARIES = /^(Key[A-Z]|Backquote|Minus|Equal|BracketLeft|BracketRight|Semicolon|Quote|Comma|Period|Slash|Backslash|IntlBackslash)$/;
const LETTER = /^\p{Script=Latin}$/u;
const SIGN = /^[\p{P}\p{S}]$/u;

const printed = new Map<string, string>();

/** What is printed on the key at `code`, if it is known. */
export const printedOn = (code: string): string | undefined => printed.get(code);

/** The key at `code` gives `char` with nothing held. */
export function notePrinted(code: string, char: string): void {
  if (!VARIES.test(code) || !(LETTER.test(char) || SIGN.test(char))) return;
  printed.set(code, char === '\u00df' ? '\u1e9e' : char.toUpperCase()); // (a capital sharp s: its capitals would be two letters)
}

/** Nothing is known of the board (tests). */
export const forgetPrinted = (): void => printed.clear();

type Pressed = Pick<KeyboardEvent, 'code' | 'key' | 'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey' | 'getModifierState'>;
/** A key pressed says what is printed on it, unless something held changes what it gives (Shift and Caps Lock leave a letter the letter it is). */
export function learnFrom(e: Pressed): void {
  if (e.ctrlKey || e.altKey || e.metaKey || e.getModifierState('AltGraph')) return;
  if ((e.shiftKey || e.getModifierState('CapsLock')) && !LETTER.test(e.key)) return;
  notePrinted(e.code, e.key);
}

interface LayoutMap {
  forEach(each: (char: string, code: string) => void): void;
}
/** Asks the browser what the board prints, now and each time the window is come back to (the layout may have been changed), and listens to the keys. */
export function watchKeyboard(): void {
  const board = (navigator as { keyboard?: { getLayoutMap?: () => Promise<LayoutMap> } }).keyboard;
  const ask = (): void => void board?.getLayoutMap?.().then((map) => map.forEach((char, code) => notePrinted(code, char))).catch(() => undefined); // (refused in a frame: the keys pressed say it)
  ask();
  addEventListener('focus', ask);
  addEventListener('keydown', learnFrom, true); // before any reader of the key: a key being bound is named as it is printed
}
