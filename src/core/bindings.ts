/**
 * The keyboard's layout (playtest round 12): every key the investigator acts with can be rebound
 * from the Controls page and is kept apart from the save. The mouse keeps its buttons (strikes,
 * guard, lock-on); Esc, the arrows and Enter stay fixed so the menus can always be reached, and Shift
 * stays the modifier of the heavy blow and the parry. A key
 * given to one action is taken from any other that had it, which gets the first one's old key.
 */

import type { Key } from '../data/lang/en';
import { t } from './i18n';
import { printedOn } from './keyPrint';

export const ACTIONS = ['forward', 'back', 'left', 'right', 'dodge', 'shoot', 'reload', 'lock', 'heal', 'item', 'throw', 'salt', 'coat', 'nextCoat', 'pour', 'oil', 'interact', 'map', 'journal', 'mount'] as const;
export type Action = (typeof ACTIONS)[number];
export type KeyLayout = Record<Action, string>;

export const DEFAULT_KEYS: Readonly<KeyLayout> = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  dodge: 'Space',
  shoot: 'KeyF',
  reload: 'KeyV', // the revolver's cylinder filled from the spare rounds (round 22)
  lock: 'KeyQ',
  heal: 'KeyR',
  item: 'KeyT',
  throw: 'KeyG', // a flask of lamp oil (round 12)
  salt: 'KeyC', // the salt that goes in the next one (2026-12-23)
  coat: 'KeyN', // the weapon oil to hand rubbed along the blade (2026-12-29)
  nextCoat: 'KeyH', // the oil that is next to hand
  pour: 'KeyX', // the oil chosen goes into the lantern, or its hood over the flame (2026-12-28)
  oil: 'KeyZ', // the oil that is to go into it
  interact: 'KeyE',
  map: 'KeyM',
  journal: 'KeyJ', // the journal at a key, not only in the pause menu (round 39)
  mount: 'KeyB',
};

/** Keys no action may take: the menus' own, and Shift (the heavy blow's and the parry's modifier: "move back" on Shift made every step back a heavy blow; round 24). */
export const FIXED_KEYS: ReadonlySet<string> = new Set(['Escape', 'Enter', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);

export const KEYS_KEY = 'lovecraft-souls-like/keys';

/** The layout in use (the input reads it at every key press). */
export const keyLayout: KeyLayout = { ...DEFAULT_KEYS };

/** Binds `code` to `action`; an action holding it already takes the key `action` had. False for a fixed key. */
export function rebind(layout: KeyLayout, action: Action, code: string): boolean {
  if (FIXED_KEYS.has(code)) return false;
  const other = ACTIONS.find((a) => a !== action && layout[a] === code);
  if (other) layout[other] = layout[action];
  layout[action] = code;
  return true;
}

/** The action that holds `code` now, and would take `action`'s old key when it is given away; null when the key is free or fixed. */
export function swapOf(layout: KeyLayout, action: Action, code: string): Action | null {
  if (FIXED_KEYS.has(code)) return null;
  return ACTIONS.find((a) => a !== action && layout[a] === code) ?? null;
}

/** A stored layout: every action its stored key if it is one a key could be, else its default. */
export function parseKeys(json: string | null): KeyLayout {
  const out: KeyLayout = { ...DEFAULT_KEYS };
  let raw: unknown = null;
  try {
    raw = json ? JSON.parse(json) : null;
  } catch {
    // A broken entry: the defaults.
  }
  if (typeof raw !== 'object' || raw === null) return out;
  for (const a of ACTIONS) {
    const code = (raw as Record<string, unknown>)[a];
    if (typeof code === 'string' && /^[A-Za-z0-9]+$/.test(code)) rebind(out, a, code);
  }
  return out;
}

/** The keys that go by a word: it is the language's own (Space, Leertaste, Espace, Espacio). */
const WORDS: Readonly<Record<string, Key>> = { Space: 'keyname.space', ShiftLeft: 'keyname.shift', ShiftRight: 'keyname.shift', ControlLeft: 'keyname.ctrl', ControlRight: 'keyname.rctrl', AltLeft: 'keyname.alt', AltRight: 'keyname.ralt', CapsLock: 'keyname.caps', Backspace: 'keyname.backspace', Delete: 'keyname.del', Enter: 'keyname.enter', Escape: 'keyname.esc' };
const MARKS: Readonly<Record<string, string>> = { Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\' };

/** The name a key is shown by: what the board in use prints on it (keyPrint.ts), else `KeyE` → E, `Digit1` → 1, `ShiftLeft` → Shift. */
export function keyName(code: string): string {
  const print = printedOn(code);
  if (print) return print;
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  return WORDS[code] ? t(WORDS[code]) : (MARKS[code] ?? code);
}
