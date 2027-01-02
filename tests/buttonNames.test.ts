/**
 * The button a prompt names is the button the game reads (2026-12-23, asked: "did you make sure the key indicators show the correct key for
 * each input?"): what is printed on each maker's pad, written here by the button's place from the pads themselves, against the table the
 * input reads (core/input.ts `PAD`) and the names the prompts and the HUD's rows give (ui/glyphs.ts); and the keyboard's, bound anew.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_KEYS, keyLayout, rebind } from '../src/core/bindings';
import { useDevice } from '../src/core/device';
import { BUTTONS, PAD, PAD_HELD, PAD_WITH } from '../src/core/input';
import type { PadFamily } from '../src/core/padFamily';
import { LANGS } from '../src/data/lang';
import { fillPad, glyph, padName } from '../src/ui/glyphs';
import { hintsFor } from '../src/ui/mapChrome';

const DPAD = { 12: 'D-pad ↑', 13: 'D-pad ↓', 14: 'D-pad ←', 15: 'D-pad →' };
/** What is printed on each button, by its number in the Gamepad API's standard layout. */
const SONY = { 0: '✕', 1: '○', 2: '□', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 9: 'Options', 10: 'L3', 11: 'R3', ...DPAD };
const PRINTED: Readonly<Record<PadFamily, Readonly<Record<number, string>>>> = {
  xbox: { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu', 10: 'L3', 11: 'R3', ...DPAD },
  playstation: { ...SONY, 8: 'Create' },
  ps4: { ...SONY, 8: 'Share' },
  nintendo: { 0: 'B', 1: 'A', 2: 'Y', 3: 'X', 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR', 8: '−', 9: '+', 10: 'L3', 11: 'R3', ...DPAD },
};

describe('the button named is the button read', () => {
  afterEach(() => {
    Object.assign(keyLayout, DEFAULT_KEYS);
    useDevice('keys');
  });

  it.each(Object.keys(PRINTED) as PadFamily[])('on a pad of the %s kind, for every act', (family) => {
    const named = Object.fromEntries(BUTTONS.map((b) => [b, padName(b, family)]));
    const held = PAD_HELD.map(([act]) => act); // (2026-12-28: two acts of the lantern are another's button kept down, and the name says so)
    const chord = new Map(PAD_WITH.map(([act, by]) => [act, `${PRINTED[family][PAD[by]]} + `])); // (2027-01-02: the other hand is a stick pressed while the guard is held)
    expect(named).toEqual(Object.fromEntries(BUTTONS.map((b) => [b, (chord.get(b) ?? '') + PRINTED[family][PAD[b]] + (held.includes(b) ? ' (hold)' : '')])));
    expect([padName('map', family), padName('pause', family), padName('back', family)]).toEqual([8, 9, 1].map((i) => PRINTED[family][i]));
  });

  it("in the companion's line of controls, in every language, on whichever pad is theirs", () => {
    for (const { id, table } of LANGS) {
      const line = fillPad(table['coop.controlsLine']!, 'playstation');
      for (const name of ['R1', 'R2', 'L1', 'L2', '○', '□', '△', 'R3', 'Options']) expect(line, id).toContain(`${name} `);
      expect(fillPad(table['coop.waiting']!, 'nintendo'), id).toMatch(/\bB\b.*\+/); // the button that claims it is the bottom one
      expect(line, id).not.toMatch(/[{}]|\b(LB|RB|LT|RT)\b/);
    }
  });

  it('under the map', () => {
    const keys = hintsFor(true, 'M', true).flatMap(([k]) => k);
    expect(keys).toEqual(expect.arrayContaining(['LT', 'RT', 'A', 'LB', 'RB', 'Y', 'X', 'B', 'L3', 'R3']));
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
