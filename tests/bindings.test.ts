import { describe, expect, it } from 'vitest';
import { DEFAULT_KEYS, keyLayout, keyName, parseKeys, rebind, swapOf, type KeyLayout } from '../src/core/bindings';
import { useDevice } from '../src/core/device';
import { setLocale } from '../src/core/i18n';
import { fill, glyph } from '../src/ui/glyphs';
import { scaleFor } from '../src/ui/uiScale';
import { UI } from '../src/data/tuning';

describe('key bindings (playtest round 12)', () => {
  it('a key given to one action is taken from another, which gets the first one\'s old key', () => {
    const k: KeyLayout = { ...DEFAULT_KEYS };
    expect(rebind(k, 'heal', 'KeyE')).toBe(true);
    expect(k.heal).toBe('KeyE');
    expect(k.interact).toBe('KeyR');
    expect(new Set(Object.values(k)).size).toBe(Object.keys(k).length);
  });

  it('says which action a key would be taken from, so the change can be told (2026-12-08)', () => {
    const k: KeyLayout = { ...DEFAULT_KEYS };
    expect(swapOf(k, 'heal', 'KeyE')).toBe('interact'); // E is Interact's
    expect(swapOf(k, 'heal', 'KeyP')).toBeNull(); // free
    expect(swapOf(k, 'heal', 'Escape')).toBeNull(); // the menus' own
    expect(swapOf(k, 'heal', k.heal)).toBeNull(); // its own
  });

  it('the menus\' own keys, and Shift (the heavy blow\'s modifier), cannot be taken', () => {
    const k: KeyLayout = { ...DEFAULT_KEYS };
    for (const code of ['Escape', 'Enter', 'Tab', 'ArrowUp', 'ShiftLeft', 'ShiftRight']) expect(rebind(k, 'dodge', code)).toBe(false);
    expect(k).toEqual(DEFAULT_KEYS);
  });

  it('a stored layout parses; a broken, hostile or doubled one stays playable', () => {
    expect(parseKeys(null)).toEqual(DEFAULT_KEYS);
    expect(parseKeys('{not json')).toEqual(DEFAULT_KEYS);
    expect(parseKeys('{"dodge":"ControlLeft","map":"<b>","heal":7}')).toEqual({ ...DEFAULT_KEYS, dodge: 'ControlLeft' });
    expect(parseKeys('{"back":"ShiftLeft"}')).toEqual(DEFAULT_KEYS); // a layout saved before Shift was kept
    const doubled = parseKeys('{"forward":"KeyE","interact":"KeyE"}');
    expect(new Set(Object.values(doubled)).size).toBe(Object.keys(doubled).length);
    expect(parseKeys('{"interact":"Escape"}').interact).toBe('KeyE');
  });

  it('keys are shown by their names', () => {
    expect(keyName('KeyE')).toBe('E');
    expect(keyName('Digit3')).toBe('3');
    expect(keyName('ShiftLeft')).toBe('Shift');
    expect(keyName('Space')).toBe('Space');
  });

  it('and a key or a mouse button that goes by a word, by the word of the language chosen (2026-12-24)', () => {
    useDevice('keys');
    const said = [0, 1, 2, 3].map((language) => (setLocale(language), [keyName('Space'), glyph('heavy'), glyph('pause')]));
    setLocale(0);
    expect(said).toEqual([['Space', 'Shift+LMB', 'Esc'], ['Leertaste', 'Umschalt+LMT', 'Esc'], ['Espace', 'Maj+Clic G', 'Échap'], ['Espacio', 'Mayús+Clic izq.', 'Esc']]);
  });
});

describe('prompts name the device in hand', () => {
  it('keys as bound, or the pad\'s buttons', () => {
    const was = { ...keyLayout };
    try {
      useDevice('keys');
      expect(fill('{interact} rest · {move} walk · {light} strike')).toBe('E rest · WASD walk · LMB strike');
      rebind(keyLayout, 'interact', 'KeyG');
      expect(glyph('interact')).toBe('G');
      expect(fill('press {interact}', true)).toBe('press G');
      useDevice('pad');
      expect(fill('{interact} rest · {move} walk · {light} strike')).toBe('A rest · the left stick walk · RB strike');
      expect(fill('{unknown} stays')).toBe('{unknown} stays');
    } finally {
      Object.assign(keyLayout, was);
      useDevice('keys');
    }
  });
});

describe('UI scale', () => {
  it('follows the window\'s height, within bounds, times the setting', () => {
    expect(scaleFor(UI.baseHeight, 1)).toBe(1);
    expect(scaleFor(1440, 1)).toBe(2);
    expect(scaleFor(400, 1)).toBe(UI.least);
    expect(scaleFor(99999, 1)).toBe(UI.most);
    expect(scaleFor(1440, 0.75)).toBe(1.5);
  });
});
