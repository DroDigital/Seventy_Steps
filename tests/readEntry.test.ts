import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CLAIM_ENTRY } from '../src/data/claimPage';
import { introLines, speechLines } from '../src/data/speechLines';
import { createGame } from '../src/systems/game';
import type { Telling } from '../src/ui/intro';
import { createReadFirst, ENTRY_UNDER } from '../src/ui/readEntry';
import { createSignMenu } from '../src/ui/signMenu';

/** The page he writes at the first rest after the night of the thing in the sky (docs/OUTSIDENESS.md 4.6): it is read aloud before the stone's menu opens, and only that once. */

const told = vi.hoisted(() => [] as unknown[]);
const shown = vi.hoisted(() => [] as unknown[]);
vi.mock('../src/ui/intro', () => ({ tell: (t: unknown) => void told.push(t) }));
// The screens are stood in for: what is under test is when the menu opens, not how it is drawn.
vi.mock('../src/ui/menuKit', () => ({
  createScreen() {
    return { open: false, show(page: unknown) { shown.push(page); this.open = true; }, close() { this.open = false; } };
  },
  el: () => ({}),
  button: () => ({}),
  frame: () => '',
}));
vi.mock('../src/ui/mounts', () => ({ mountsTab: () => {}, refreshMountEntitlement: () => Promise.resolve() }));

beforeEach(() => void [told, shown].forEach((l) => l.splice(0)));

/** Somebody at a stone, with the menu that opens there and what is read first. */
function atTheStone() {
  const g = createGame({ bare: true, luck: false, seed: 5 } as Parameters<typeof createGame>[0]);
  const first = createReadFirst(g);
  const menu = createSignMenu(g, () => {}, first);
  const rests = (): void => g.events.emit('Rested', { sign: 'x' } as never);
  return { g, menu, rests };
}

describe('the page that is read aloud at a rest', () => {
  it('is none as a rule: the stone’s menu opens at once', () => {
    const { menu, rests } = atTheStone();
    rests();
    expect(told).toHaveLength(0);
    expect(shown).toHaveLength(1);
    expect(menu.open).toBe(true);
  });

  it('is read before the menu opens, when he has written it; he is as safe as under the menu meanwhile, and the world goes on half heard', () => {
    const { g, menu, rests } = atTheStone();
    g.events.emit('WroteOfIt', {});
    rests();
    expect(shown).toHaveLength(0);
    expect(menu.open).toBe(true);
    expect(g.sheltered).toBe(true);
    const page = told[0] as Telling;
    expect(page.cards).toEqual([CLAIM_ENTRY]);
    expect(page.under).toBe(ENTRY_UNDER);
    expect(ENTRY_UNDER).toBeGreaterThan(0);
    expect(ENTRY_UNDER).toBeLessThan(1);
    page.done();
    expect(shown).toHaveLength(1);
    expect(menu.open).toBe(true);
  });

  it('only that once', () => {
    const { g, rests } = atTheStone();
    g.events.emit('WroteOfIt', {});
    rests();
    (told[0] as Telling).done();
    rests();
    expect(told).toHaveLength(1);
    expect(shown).toHaveLength(2);
  });

  it('has its voice: the opening’s own', () => {
    const line = introLines().find((l) => l.text.includes('Eleven'))!;
    expect(line).toBeDefined();
    expect(new Set(introLines().map((l) => l.speaker)).size).toBe(1);
    expect(speechLines().some((l) => l.text === line.text && l.speaker === line.speaker)).toBe(true);
  });
});
