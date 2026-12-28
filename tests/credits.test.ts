import { describe, expect, it } from 'vitest';
import { CREDITS } from '../src/data/credits';

describe('the credits', () => {
  it("open with the studio's name, set as a title, and keep its maker's name beneath it", () => {
    expect(CREDITS[0].lines[0]).toBe('Digital Dro Studios');
    expect(CREDITS[0].title).toBe(true);
    expect(CREDITS[1].lines).toContain('Alessandro A. Foddis');
  });

  it("carry the notice under the maker's name, and set one title only", () => {
    const notice = CREDITS[1].lines.join(' ');
    expect(notice).toContain('© 2026 Alessandro A. Foddis (DigitalDro) · All rights reserved'); // the rights holder LICENSE names, not a studio or a Creative Commons licence
    expect(notice).not.toMatch(/Creative Commons|CC[ -]?(0|BY)/);
    expect(CREDITS.filter((b) => b.title)).toHaveLength(1);
  });

  it('say what the generative tools made, as the itch.io and Steam disclosures do', () => {
    const quiet = CREDITS.filter((b) => b.quiet).flatMap((b) => b.lines).join(' ');
    for (const made of ['voices', 'Suno', 'Claude Code', 'text and dialogue', 'pictures of the creatures', 'Tripo Studio', 'pictures they wear']) expect(quiet, made).toContain(made);
    expect(quiet).not.toMatch(/(^| )the textures and effects are made in code/); // (what the creatures and the people wear is the generator's own)
  });
});
