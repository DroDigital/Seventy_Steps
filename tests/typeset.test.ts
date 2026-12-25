import { afterEach, describe, expect, it } from 'vitest';
import { setLocale } from '../src/core/i18n';
import { DOCUMENTS } from '../src/data/documents';
import { LANGS } from '../src/data/lang';
import { typeset } from '../src/ui/typeset';

const speak = (id: string): void => setLocale(LANGS.findIndex((l) => l.id === id));

afterEach(() => speak('en'));

describe('a text as it is printed (2026-12-24)', () => {
  it('turns a straight quote the way it faces, and raises an apostrophe', () => {
    expect(typeset('He said: "Y. is the gate." I\'ll not.')).toBe('He said: “Y. is the gate.” I’ll not.');
    expect(typeset('"Go," they said ("now").')).toBe('“Go,” they said (“now”).');
    expect(typeset("'Umr at-Tawil, in '82")).toBe('’Umr at-Tawil, in ’82');
  });

  it('prints them as the language does, and leaves what is set already', () => {
    speak('de');
    expect(typeset('Das "Tor" steht „offen“.')).toBe('Das „Tor“ steht „offen“.');
    speak('fr');
    expect(typeset('la "porte"')).toBe('la «\u00a0porte\u00a0»');
    expect(typeset('— 3 / 4 —')).toBe('— 3 / 4 —');
  });

  it('keeps a change of a figure on one line', () => {
    expect(typeset('Move one level  ·  +2 → +3')).toBe('Move one level  ·  +2\u00a0→\u00a0+3');
  });

  it('opens and closes every saying of every document', () => {
    for (const [name, doc] of Object.entries(DOCUMENTS)) {
      const set = doc.text.map(typeset).join('\n');
      expect(set, name).not.toMatch(/["']/);
      expect(set.split('“').length, name).toBe(set.split('”').length);
    }
  });
});
