/**
 * A stage for the talks without a browser (tests/replies.test.ts, dialogueAsks.test.ts): elements that keep what was put into them, screens that
 * show a page as the menus do (drawn anew each time, the topmost heard), a clock that goes frame by frame, and the window's listeners in the
 * order a browser asks them.
 */

import { vi } from 'vitest';
import { PAD_BUTTON } from '../src/core/padMap';
import type { PadReading } from '../src/core/pads';
import type { Page } from '../src/ui/menuKit';

export class Fake {
  className = '';
  tabIndex = 0;
  textContent: string;
  children: Fake[] = [];
  attributes: Record<string, string> = {};
  dataset: Record<string, string> = {};
  heard: Record<string, ((e: never) => void)[]> = {};
  style: Record<string, unknown> & { setProperty(k: string, v: string): void; getPropertyValue(k: string): string };
  classList: { toggle(c: string, on?: boolean): void; add(c: string): void; remove(c: string): void; contains(c: string): boolean };
  constructor(
    public tag: string,
    text = '',
    public css = '',
  ) {
    this.textContent = text;
    const props: Record<string, string> = {};
    this.style = { setProperty: (k: string, v: string) => void (props[k] = v), getPropertyValue: (k: string) => props[k] ?? '' };
    const has = (): Set<string> => new Set(this.className.split(' ').filter(Boolean));
    const put = (s: Set<string>): void => void (this.className = [...s].join(' '));
    this.classList = {
      contains: (c) => has().has(c),
      add: (c) => put(has().add(c)),
      remove: (c) => put(new Set([...has()].filter((x) => x !== c))),
      toggle: (c, on = !has().has(c)) => (on ? this.classList.add(c) : this.classList.remove(c)),
    };
  }
  append(...more: (Fake | string)[]): void {
    for (const m of more) if (m instanceof Fake) this.children.push(m);
  }
  setAttribute(k: string, v: string): void {
    this.attributes[k] = v;
  }
  addEventListener(kind: string, f: (e: never) => void): void {
    (this.heard[kind] ??= []).push(f);
  }
  contains(x: unknown): boolean {
    return x === this || this.children.some((c) => c.contains(x));
  }
  focus(): void {
    stage.focused = this;
  }
  /** Everything in it of this look, in the order it stands. */
  all(look: string): Fake[] {
    return this.children.flatMap((c) => [...(c.classList.contains(look) ? [c] : []), ...c.all(look)]);
  }
  /** Its words, and those of all that is in it. */
  get words(): string {
    return [this.textContent, ...this.children.map((c) => c.words)].filter(Boolean).join(' ');
  }
}

export interface FakeScreen {
  open: boolean;
  page?: Page;
  panel: Fake;
  acts: (() => void)[]; // its buttons
  show(page: Page): void;
  close(): void;
}

export const stage = {
  screens: [] as FakeScreen[],
  up: [] as FakeScreen[], // open, the topmost last
  focused: null as Fake | null,
  caught: false, // the mouse is the game's
  pad: null as PadReading | null,
  listeners: [] as { kind: string; f: (e: unknown) => void }[],
};

const acts = new WeakMap<Fake, (() => void)[]>();
/** What stands in for ui/menuKit.ts. */
export const kit = {
  createScreen(): FakeScreen {
    const screen: FakeScreen = {
      open: false,
      panel: new Fake('div'),
      acts: [],
      show(page) {
        if (!this.open) stage.up.push(this);
        this.open = true;
        this.page = page;
        this.panel = new Fake('div');
        this.acts = [];
        acts.set(this.panel, this.acts);
        page.build(this.panel as unknown as HTMLElement);
      },
      close() {
        this.open = false;
        stage.up = stage.up.filter((s) => s !== this);
      },
    };
    stage.screens.push(screen);
    return screen;
  },
  el(parent: Fake, tag: string, text: string, css = ''): Fake {
    const e = new Fake(tag, text, css);
    parent.append(e);
    return e;
  },
  button(parent: Fake, text: string, run: () => void): Fake {
    const b = new Fake('button', text);
    parent.append(b);
    const screen = stage.up.at(-1);
    screen?.acts.push(run);
    return b;
  },
  frame: () => '',
};

/** Before each test: an empty stage, and a clock of its own. */
export function setStage(): void {
  Object.assign(stage, { screens: [], up: [], focused: null, caught: false, pad: null, listeners: [] });
  vi.useFakeTimers();
  vi.stubGlobal('window', { setTimeout: (f: () => void, ms: number) => setTimeout(f, ms) });
  vi.stubGlobal('requestAnimationFrame', (f: (t: number) => void) => setTimeout(() => f(performance.now()), 16));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
  vi.stubGlobal('addEventListener', (kind: string, f: (e: unknown) => void) => void stage.listeners.push({ kind, f }));
  vi.stubGlobal('removeEventListener', (kind: string, f: (e: unknown) => void) => void (stage.listeners = stage.listeners.filter((l) => l.kind !== kind || l.f !== f)));
  vi.stubGlobal('document', {
    get pointerLockElement() {
      return stage.caught ? {} : null;
    },
    visibilityState: 'visible',
    addEventListener() {},
    removeEventListener() {},
    documentElement: { dataset: {} },
  });
}
export function clearStage(): void {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
}

export interface Told {
  defaultPrevented: boolean;
  stopped: boolean; // the game does not hear it
}
/** Sends something to the window's listeners, as a browser does. */
export function send(kind: string, more: object = {}): Told {
  const e = { ...more, defaultPrevented: false, stopped: false, target: null, ...('target' in more ? { target: more.target } : {}), preventDefault: () => void (e.defaultPrevented = true), stopImmediatePropagation: () => void (e.stopped = true) } as Told & Record<string, unknown>;
  for (const l of [...stage.listeners]) if (l.kind === kind && !e.stopped) l.f(e);
  return e;
}
/** A key goes down on the topmost page (and `up` lets it go). */
export function down(code: string, repeat = false): Told {
  const e = { code, repeat, shiftKey: false, defaultPrevented: false, stopped: false, preventDefault: () => void (e.defaultPrevented = true) } as unknown as Told & KeyboardEvent;
  stage.up.at(-1)?.page?.keys?.(e);
  return e;
}
export const up = (code: string): Told => send('keyup', { code });

/** Time goes on, frame by frame, the topmost page told of each. */
export function run(ms: number): void {
  for (let left = ms; left > 0; left -= 16) {
    vi.advanceTimersByTime(Math.min(16, left));
    stage.up.at(-1)?.page?.frame?.(performance.now(), stage.pad);
  }
}
/** A press as a hand makes it. */
export function tap(code: string, ms = 80): void {
  down(code);
  run(ms);
  up(code);
}
/** A pad with these buttons held. */
export const padWith = (...held: (keyof typeof PAD_BUTTON)[]): PadReading => {
  const on = new Set(held.map((b) => PAD_BUTTON[b]));
  return { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, k) => ({ pressed: on.has(k as never), value: on.has(k as never) ? 1 : 0 })) } as unknown as PadReading;
};
