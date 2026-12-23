/**
 * A key is named as the player's own keyboard prints it (2026-12-23, core/keyPrint.ts): the game binds keys by place, and a French
 * board prints other letters in those places than a US one.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_KEYS, keyLayout, keyName, rebind } from '../src/core/bindings';
import { forgetPrinted, learnFrom, notePrinted, watchKeyboard } from '../src/core/keyPrint';
import { fill, glyph } from '../src/ui/glyphs';
import { hintsFor } from '../src/ui/mapChrome';

const AZERTY: Readonly<Record<string, string>> = { KeyQ: 'a', KeyA: 'q', KeyW: 'z', KeyZ: 'w', KeyM: ',', Semicolon: 'm', Digit4: "'", KeyE: 'e', KeyS: 's', KeyD: 'd' };
const press = (code: string, key: string, held: Partial<Record<'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey', boolean>> = {}, state: string[] = []): void =>
  learnFrom({ code, key, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, ...held, getModifierState: (s: string) => state.includes(s) });

afterEach(() => {
  forgetPrinted();
  Object.assign(keyLayout, DEFAULT_KEYS);
  vi.unstubAllGlobals();
});

describe('what the board prints', () => {
  it('names a French board its own way, in the prompts, the rows and the map', () => {
    for (const [code, char] of Object.entries(AZERTY)) notePrinted(code, char);
    expect(fill('{move} walk · {lock} lock on · {map} map')).toBe('ZQSD walk · A lock on · , map');
    expect([glyph('heal'), glyph('reload'), glyph('item')]).toEqual(['R', 'V', 'T']); // the same places on both boards
    const keys = hintsFor(false, keyName(keyLayout.map), true).flatMap(([k]) => k);
    expect(keys).toEqual(expect.arrayContaining(['ZQSD', 'A', 'E', ',']));
    expect(keys).not.toContain('WASD');
    rebind(keyLayout, 'heal', 'Semicolon');
    expect(glyph('heal')).toBe('M');
    expect(keyName('Digit4')).toBe('4'); // a digit is called by its digit
  });

  it('is the US one until something says otherwise, and for a board of another script', () => {
    expect(fill('{move}')).toBe('WASD');
    press('KeyQ', 'й');
    press('KeyW', 'Dead');
    expect([keyName('KeyQ'), keyName('KeyW')]).toEqual(['Q', 'W']);
  });

  it('is learned from a key pressed, but not from what a held key makes of it', () => {
    press('KeyQ', 'a');
    expect(keyName('KeyQ')).toBe('A');
    press('KeyW', 'Z', { shiftKey: true }); // a letter is the same letter
    expect(keyName('KeyW')).toBe('Z');
    press('KeyM', '?', { shiftKey: true });
    press('Comma', '.', {}, ['CapsLock']);
    press('KeyE', '€', {}, ['AltGraph']);
    press('KeyS', 'ß', { altKey: true });
    expect([keyName('KeyM'), keyName('Comma'), keyName('KeyE'), keyName('KeyS')]).toEqual(['M', ',', 'E', 'S']);
    notePrinted('Minus', 'ß'); // a German board
    expect(keyName('Minus').toUpperCase()).toBe('ẞ'); // one letter still
  });

  it('is asked of the browser where it tells, and a refusal is no fault', async () => {
    const heard: string[] = [];
    vi.stubGlobal('addEventListener', (name: string) => void heard.push(name));
    vi.stubGlobal('navigator', { keyboard: { getLayoutMap: () => Promise.resolve(new Map(Object.entries(AZERTY))) } });
    watchKeyboard();
    await Promise.resolve();
    await Promise.resolve();
    expect(fill('{move}')).toBe('ZQSD');
    expect(heard).toEqual(['focus', 'keydown']);
    forgetPrinted();
    vi.stubGlobal('navigator', { keyboard: { getLayoutMap: () => Promise.reject(new Error('not in a frame')) } });
    watchKeyboard();
    vi.stubGlobal('navigator', {});
    watchKeyboard();
    await Promise.resolve();
    expect(fill('{move}')).toBe('WASD');
  });
});
