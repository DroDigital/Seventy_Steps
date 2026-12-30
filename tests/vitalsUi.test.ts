/**
 * The vitals' drawings and their style sheet (docs/HUD.md). Until the merge of 2026-12-30 this held the old vitals to the same four things (`ui/vitalsArt.ts`,
 * `vitalsCss.ts`, `vitalsTextures.ts`); it holds the new ones now: two of a drawing on one page do not take each other's colours, the parts that are moved are
 * there, every state has its look, and with *Reduced motion* nothing slides. The instrument itself and the eye: tests/hudInstrument.test.ts.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHAMBERS, cylinderArt, flaskArt, oilArt, syringeArt } from '../src/ui/beltArt';
import { hudCss } from '../src/ui/hudCss';

const DRAWINGS = { syringeArt, flaskArt, cylinderArt, oilArt };
const idsOf = (html: string): string[] => [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]!);
const asksFor = (html: string): string[] => [...html.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]!);

describe('what the belt carries', () => {
  it.each(Object.entries(DRAWINGS))('%s: two of them on a page (the companion has one too) share no colour by its name, and each has all it asks for', (_, draw) => {
    const [mine, theirs] = [draw().html, draw().html];
    expect(idsOf(mine).length).toBeGreaterThan(0);
    expect(idsOf(mine).filter((id) => idsOf(theirs).includes(id))).toEqual([]);
    for (const html of [mine, theirs]) {
      expect(asksFor(html).filter((id) => !idsOf(html).includes(id))).toEqual([]);
    }
  });

  it('has the parts that show how much is left (ui/belt.ts moves them by their names)', () => {
    const parts = (html: string, name: string): number => html.split(`class="${name}"`).length - 1;
    expect(parts(syringeArt().html, 'liquid')).toBe(1);
    expect(parts(syringeArt().html, 'plunger')).toBe(1);
    expect(parts(flaskArt().html, 'level')).toBe(1);
    expect(parts(cylinderArt().html, 'rotor')).toBe(1);
    expect(parts(cylinderArt().html, 'chamber')).toBe(CHAMBERS);
    expect(parts(cylinderArt().html, 'round')).toBe(CHAMBERS);
    expect(oilArt().html).toContain('var(--oil,'); // (the drop takes the colour of the salt chosen)
  });
});

describe('the HUD’s style sheet', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** The sheet as it is put on the page, asked for `times` times. */
  const sheets = (times: number): string[] => {
    const head: { id: string; textContent: string }[] = [];
    vi.stubGlobal('document', {
      getElementById: (id: string) => head.find((s) => s.id === id) ?? null,
      createElement: () => ({ id: '', textContent: '' }),
      head: { append: (s: { id: string; textContent: string }) => void head.push(s) },
    });
    for (let i = 0; i < times; i++) hudCss();
    return head.map((s) => s.textContent);
  };

  it('is on the page once, however many ask for it', () => {
    expect(sheets(3)).toHaveLength(1);
  });

  it('has a look for every state that is told of what is carried, of the mind and of the counts', () => {
    const css = sheets(1)[0]!;
    for (const rule of [
      ".thing[data-none='1']", // none left
      ".thing[data-dry='1']", // an empty cylinder
      ".thing[data-call='1']", // its key is called for
      ".thing[data-silver='1']", // silver in the cylinder
      ".thing .chamber[data-on='0'] .round", // a chamber fired
      ".thing .under[data-on='1']", // what is said of it
      ".vitals[data-quiet='1'] .thing:not([data-wants='1'])", // the quiet walk leaves what wants looking after
      ".mind .mends[data-on='1']",
      ".counts[data-ready='1']",
      ".counts[data-quiet='1']",
    ]) {
      expect(css).toContain(rule);
    }
  });

  it('lets nothing slide with Reduced motion, by the game’s own switch and by the system’s', () => {
    const css = sheets(1)[0]!;
    for (const how of [":root[data-motion='still'] [data-hud]", ":root:not([data-motion='full']) [data-hud]"]) {
      expect(css).toContain(`${how} .vitals[data-quiet] .thing{transform:none`);
      expect(css).toContain(`${how} .card,`);
      expect(css).toContain(`${how} .asks svg{animation:none}`);
    }
    expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  });
});
