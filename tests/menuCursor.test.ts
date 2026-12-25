/**
 * The menus' cursor and Settings › Accessibility › Reduced motion: the switch is heard while a menu is open, both ways, as it is on
 * the page the switch itself is on. Over a page of a few plain objects (there is no browser here).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface Fake {
  id: string;
  innerHTML: string;
  textContent: string;
  style: Record<string, string>;
  dataset: Record<string, string>;
  children: Fake[];
  classList: { toggle(name: string, on?: boolean): void; add(name: string): void; remove(name: string): void };
  append(...nodes: Fake[]): void;
}

const node = (): Fake => {
  const children: Fake[] = [];
  return { id: '', innerHTML: '', textContent: '', style: {}, dataset: {}, children, classList: { toggle: () => undefined, add: () => undefined, remove: () => undefined }, append: (...nodes) => void children.push(...nodes) };
};

describe("the menus' cursor under reduced motion", () => {
  let frames: Map<number, (now: number) => void>;
  let hears: Map<string, (e: unknown) => void>;
  let body: Fake;

  beforeEach(() => {
    vi.resetModules();
    [frames, hears, body] = [new Map(), new Map(), node()];
    let next = 0;
    vi.stubGlobal('document', { createElement: node, head: node(), body, documentElement: node(), pointerLockElement: null, addEventListener: () => undefined });
    vi.stubGlobal('HTMLElement', class {});
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('addEventListener', (kind: string, fn: (e: unknown) => void) => void hears.set(kind, fn));
    vi.stubGlobal('requestAnimationFrame', (fn: (now: number) => void) => (frames.set(++next, fn), next));
    vi.stubGlobal('cancelAnimationFrame', (id: number) => void frames.delete(id));
  });
  afterEach(() => vi.unstubAllGlobals());

  /** The cursor with a menu open and the hand moved, the switch as it was `begun`. */
  async function opened(begun: boolean) {
    const { setReducedMotion } = await import('../src/ui/menuFx');
    const { installCursor, menuCursor } = await import('../src/ui/cursor');
    setReducedMotion(begun);
    installCursor();
    menuCursor(true);
    hears.get('pointermove')!({ clientX: 300, clientY: 200, movementX: 4, movementY: 0, target: null });
    const [wisp, mark] = ['menu-trail', 'menu-cursor'].map((id) => body.children.find((c) => c.id === id)!);
    return { setReducedMotion, menuCursor, wisp: wisp!, mark: mark! };
  }
  const orbits = (mark: Fake): boolean => mark.innerHTML.includes('<animate');

  it('is stilled the moment the switch is turned on: no orbit, no trail, and the cursor itself still there', async () => {
    const { setReducedMotion, wisp, mark } = await opened(false);
    expect([orbits(mark), wisp.style.display, mark.style.display, frames.size]).toEqual([true, 'block', 'block', 1]);
    setReducedMotion(true);
    expect([orbits(mark), wisp.style.display, mark.style.display, frames.size]).toEqual([false, 'none', 'block', 0]);
  });

  it('moves again the moment it is turned off, and shows no trail lying at the corner before that', async () => {
    const { setReducedMotion, wisp, mark } = await opened(true);
    expect([orbits(mark), wisp.style.display, mark.style.display, frames.size]).toEqual([false, 'none', 'block', 0]);
    setReducedMotion(false);
    expect([orbits(mark), wisp.style.display, mark.style.display, frames.size]).toEqual([true, 'block', 'block', 1]);
  });

  it('starts nothing when the switch is set with no menu open, and stops with the last menu', async () => {
    const { setReducedMotion, menuCursor, wisp, mark } = await opened(false);
    menuCursor(false);
    expect([wisp.style.display, mark.style.display, frames.size]).toEqual(['none', 'none', 0]);
    setReducedMotion(true);
    setReducedMotion(false);
    expect([wisp.style.display, mark.style.display, frames.size]).toEqual(['none', 'none', 0]);
  });
});
