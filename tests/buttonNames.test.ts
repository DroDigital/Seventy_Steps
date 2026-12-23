/**
 * The button a prompt names is the button the game reads (2026-12-23, asked: "did you make sure the key indicators show the correct key for
 * each input?"): what is printed on each maker's pad, written here by the button's place from the pads themselves, against the table the
 * input reads (core/input.ts `PAD`) and the names the prompts and the HUD's rows give (ui/glyphs.ts); and the keyboard's, bound anew.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_KEYS, keyLayout, rebind } from '../src/core/bindings';
import { useDevice } from '../src/core/device';
import { BUTTONS, PAD } from '../src/core/input';
import type { PadFamily } from '../src/core/padFamily';
import { glyph, padName } from '../src/ui/glyphs';

const DPAD = { 12: 'D-pad ↑', 13: 'D-pad ↓', 14: 'D-pad ←', 15: 'D-pad →' };
/** What is printed on each button, by its number in the Gamepad API's standard layout. */
const PRINTED: Readonly<Record<PadFamily, Readonly<Record<number, string>>>> = {
  xbox: { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 10: 'L3', 11: 'R3', ...DPAD },
  playstation: { 0: '✕', 1: '○', 2: '□', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 10: 'L3', 11: 'R3', ...DPAD },
  nintendo: { 0: 'B', 1: 'A', 2: 'Y', 3: 'X', 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR', 10: 'L3', 11: 'R3', ...DPAD },
};

describe('the button named is the button read', () => {
  afterEach(() => {
    Object.assign(keyLayout, DEFAULT_KEYS);
    useDevice('keys');
  });

  it.each(Object.keys(PRINTED) as PadFamily[])('on a pad of the %s kind, for every act', (family) => {
    const named = Object.fromEntries(BUTTONS.map((b) => [b, padName(b, family)]));
    expect(named).toEqual(Object.fromEntries(BUTTONS.map((b) => [b, PRINTED[family][PAD[b]]])));
  });

  it('on the keyboard, as it is bound, and on the pad once it is in hand', () => {
    const calls = (): string[] => [glyph('heal'), glyph('reload'), glyph('item')]; // what the HUD's rows call for
    expect(calls()).toEqual(['R', 'V', 'T']);
    rebind(keyLayout, 'heal', 'KeyH');
    rebind(keyLayout, 'item', 'KeyV'); // the reload's: it takes the one given up
    expect(calls()).toEqual(['H', 'T', 'V']);
    useDevice('pad');
    expect(calls()).toEqual(['Y', 'D-pad ←', 'D-pad ↓']);
    useDevice('keys');
    expect(calls()).toEqual(['H', 'T', 'V']);
  });
});
