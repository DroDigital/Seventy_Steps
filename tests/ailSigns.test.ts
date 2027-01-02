/**
 * How a gauge of an affliction comes and goes on the screen (src/ui/ailSigns.ts `passing`; docs/AFFLICTIONS.md §2, "The gauge on the screen"). The author, 2027-01-02: what is seen follows the gauge, low levels nearly
 * imperceptible, and "transitions during reagent-based remediation should also be visually seamless".
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { passing } from '../src/ui/ailSigns';

/** A gauge with nothing under it but what is written on it. */
function bare() {
  const written = new Map<string, string>();
  const style = { display: '', getPropertyValue: (k: string) => written.get(k) ?? '', setProperty: (k: string, v: string) => void written.set(k, v) };
  const root = { style, dataset: {} as Record<string, string> } as unknown as HTMLElement;
  const said: string[] = [];
  const shown = { fill: 0, left: 0 };
  const show = passing({ root, set: (s) => void Object.assign(shown, { fill: s.fill, left: s.left }), takes: () => void said.push('takes'), leaves: () => void said.push('leaves') });
  return { root, show, said, shown, seen: () => Number(written.get('--seen')), dry: () => written.get('--dry') };
}

describe('a gauge on the screen', () => {
  afterEach(() => void vi.useRealTimers());

  it('is not there where there is nothing, and is faint while there is little', () => {
    const g = bare();
    expect(g.root.style.display).toBe('none');
    expect(g.show(undefined)).toBe(false);
    const seen = [0.02, 0.08, 0.2, 0.6].map((fill) => {
      g.show({ fill, left: 0, holds: 1 });
      return g.seen();
    });
    expect(g.root.style.display).toBe('');
    expect(seen[0]).toBeLessThan(0.5);
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(seen.at(-1)).toBe(1);
  });

  it('a dose: it runs empty where it stands, then fades, and only then gives up its place', () => {
    vi.useFakeTimers({ toFake: ['performance'] });
    const g = bare();
    g.show({ fill: 1, left: 0.8, holds: 1 });
    expect(g.show(undefined), 'it is still on the screen').toBe(true);
    expect(g.shown).toEqual({ fill: 0, left: 0 });
    expect(g.root.dataset['goes']).toBe('1');
    expect(parseInt(g.dry()!, 10), 'it has time to run dry before it fades').toBeGreaterThan(400);
    vi.advanceTimersByTime(900);
    expect(g.show(undefined)).toBe(true);
    vi.advanceTimersByTime(900);
    expect(g.show(undefined)).toBe(false);
    expect(g.root.style.display).toBe('none');
    expect(g.said, 'it goes once, and its name with it').toEqual(['takes', 'leaves']);
  });

  it('one that has run down by itself does not wait to be emptied', () => {
    vi.useFakeTimers({ toFake: ['performance'] });
    const g = bare();
    g.show({ fill: 0.01, left: 0, holds: 1 });
    g.show(undefined);
    expect(g.dry()).toBe('0ms');
    vi.advanceTimersByTime(700);
    expect(g.show(undefined)).toBe(false);
  });

  it('struck again while it goes, it stands again at once', () => {
    const g = bare();
    g.show({ fill: 0.6, left: 0, holds: 1 });
    g.show(undefined);
    expect(g.show({ fill: 0.3, left: 0, holds: 1 })).toBe(true);
    expect(g.root.dataset['goes']).toBe('0');
    expect(g.shown.fill).toBe(0.3);
  });

  it('a plate that comes to stand over another body tells no news of it, and what the last one had is gone with that one', () => {
    const g = bare();
    g.show({ fill: 1, left: 0.9, holds: 1 }, false);
    expect(g.said).toEqual([]);
    expect(g.show(undefined, false)).toBe(false);
    expect(g.root.style.display).toBe('none');
  });
});
