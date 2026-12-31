import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GUN, LEVELS } from '../src/data/tuning';
import { createWorldGame } from '../src/systems/game';
import { grantOf } from '../src/systems/trade';
import { bannerHold } from '../src/ui/banner';
import { elderAstrolabeSvg } from '../src/ui/menuFx';
import { CSS, footer, option } from '../src/ui/menuParts';
import { attachSkin, type Skin } from '../src/ui/menuSkin';
import { NOTICE, noticeMotion } from '../src/ui/noticeFade';
import { readPauseLedger } from '../src/ui/pauseLedger';
import { bodyInspect, gunInspect, mindInspect, weaponInspect } from '../src/ui/signInspector';
import { introMist, mist } from '../src/ui/skins/mist';

const ctx = new Proxy({}, { get: (_t, k) => (k === 'canvas' ? {} : () => ({ data: [] })), set: () => true });
const style = (): Record<string, string> => ({ cssText: '', clipPath: '', opacity: '', transform: '', filter: '' });

describe('Obsidian Veil UI enhancements', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('menuSkin pulse() sends a decaying shimmer wave into SkinArt.draw and stops cleanly after fade', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.stubGlobal('document', { createElement: () => ({ style: style(), getContext: () => ctx }) });
    vi.stubGlobal('ResizeObserver', class { observe(): void {} });
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('location', { search: '' });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const pulses: number[] = [];
    const skin: Skin = { id: 't', name: 't', bleed: 0, pad: '0', openMs: 300, build: () => ({ draw: (_g, _ms, _open, _stir, p = 0) => void pulses.push(p), words: () => undefined }) };
    const layer = { insertBefore: () => undefined, offsetWidth: 600, offsetHeight: 800, offsetParent: {}, getBoundingClientRect: () => ({ width: 600 }) } as unknown as HTMLElement;
    const panel = { offsetWidth: 594, offsetHeight: 300, isConnected: true, style: style(), dataset: {} } as unknown as HTMLElement;
    const api = attachSkin(layer, panel, skin);
    api.open();
    api.pulse();
    vi.advanceTimersByTime(100);
    expect(Math.max(...pulses)).toBeGreaterThan(0.5);
    vi.advanceTimersByTime(1700); // the offering lasts 1.65 s (menuSkin PULSE_MS)
    expect(pulses.at(-1)).toBe(0);
    api.fade(() => undefined);
    vi.advanceTimersByTime(700);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('mist and introMist skins render across the full viewport without rectangular canvas edges', () => {
    expect(mist.fullViewport).toBe(true);
    expect(introMist.fullViewport).toBe(true);
    expect(introMist.id).toBe('intro-mist');
  });

  it('readPauseLedger snapshots investigator survival condition, progression, sanity band, and equipped arms', () => {
    const g = createWorldGame();
    g.player.echoes = 9999;
    g.mind.insight = 7;
    const snap = readPauseLedger(g);
    expect(snap.level).toBe(1);
    expect(snap.echoes).toBe(9999);
    expect(snap.canLevel).toBe(true);
    expect(snap.insight).toBe(7);
    expect(snap.band).toBe('lucid');
    expect(snap.hp).toBeGreaterThan(0);
    expect(snap.hpMax).toBeGreaterThanOrEqual(snap.hp);
    expect(snap.reagentMax).toBeGreaterThan(0);
    expect(snap.weapon.length).toBeGreaterThan(0);
    expect(snap.revolver.length).toBeGreaterThan(0);
  });

  it('the pause page shows whatever it reads of the investigator', () => { // (2026-12-25: the Star-Stones were read, and no longer shown)
    const source = readFileSync('src/ui/pauseLedger.ts', 'utf8');
    const fields = [...source.match(/export interface PauseLedger \{([^}]*)\}/)![1].matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]);
    expect(fields).toContain('stones');
    expect(fields.filter((f) => !new RegExp(`\\bd\\.${f}\\b`).test(source))).toEqual([]);
  });

  it('bannerHold scales duration to text length and stays bounded', () => {
    const shortPart = bannerHold('part', 'THE SLEEPERS', 'PART I', 'Short.');
    const longPart = bannerHold('part', 'THE SLEEPERS', 'PART I', 'Miskatonic University and the road west. Rest at the Elder Signs, spend your first Echoes there, and find Walter Gilman in Arkham.');
    expect(longPart).toBeGreaterThan(shortPart);
    expect(longPart).toBeLessThanOrEqual(7.8);
    expect(bannerHold('death', 'UNMADE')).toBe(Infinity);
  });

  it('noticeMotion blurs and rises in, holds crisp at zero blur, then dissolves out', () => {
    const hold = 1500;
    const enter = noticeMotion(NOTICE.fadeIn * 0.4, hold);
    expect(enter.opacity).toBeGreaterThan(0);
    expect(enter.opacity).toBeLessThan(1);
    expect(enter.blur).toBeGreaterThan(0);
    expect(enter.y).toBeGreaterThan(0);

    const steady = noticeMotion(hold * 0.5, hold);
    expect(steady).toEqual({ opacity: 1, blur: 0, y: 0 });

    const exit = noticeMotion(hold + NOTICE.fadeOut * 0.5, hold);
    expect(exit.opacity).toBeGreaterThan(0);
    expect(exit.opacity).toBeLessThan(1);
    expect(exit.blur).toBeGreaterThan(0);
    expect(exit.y).toBeLessThan(0);

    const gone = noticeMotion(hold + NOTICE.fadeOut + 10, hold);
    expect(gone.opacity).toBe(0);
  });

  it('signInspector computes before → after delta bars for Body, Mind, Revolver, and Melee Arms', () => {
    const g = createWorldGame();
    g.mind.insight = 10;
    const vig = bodyInspect(g, 'vigour', 0, false);
    expect(vig.bars![0].after).toBeGreaterThan(vig.bars![0].before);
    expect(vig.bars![1].after).toBe(vig.bars![1].before);

    const maxed = bodyInspect(g, 'vigour', LEVELS.vigour.max, true);
    expect(maxed.bars![0].after).toBe(maxed.bars![0].before);

    const res = mindInspect(g, 'resolve', 0, false, true, 'sanity losses −10%', 'Shuts 1 passage');
    expect(res.bars![0].after).toBeGreaterThan(res.bars![0].before);
    expect(res.bars![1].after).toBeLessThan(res.bars![1].before);
    expect(res.warning).toBe('Shuts 1 passage');

    const gun = gunInspect(g, 0, true);
    expect(gun.bars![0].after).toBeGreaterThan(gun.bars![0].before);
    expect(gun.bars![1].after).toBeGreaterThan(gun.bars![1].before);

    const cane = weaponInspect(g, 'cane', 0, true);
    expect(cane.bars![0].after).toBeGreaterThan(cane.bars![0].before);
    expect(cane.bars![1].after).toBeGreaterThan(cane.bars![1].before);
  });

  it('elderAstrolabeSvg renders the 1928 celestial astrolabe framing Lovecraft\'s branch-like Elder Sign (no pentagram)', () => {
    const svg = elderAstrolabeSvg(140);
    expect(svg).toContain('<svg');
    expect(svg).toContain('width="140"');
    expect(svg).toContain('class="astro-spin"');
    expect(svg).toContain('class="astro-spin-rev"');
    expect(svg).toContain('class="astro-sign"');
    expect(svg).not.toContain('L23.5,32.4'); // no five-pointed pentagram
  });

  it('keeps .sanctuary-inspector stacked and visible at narrow viewports instead of hiding it', () => {
    const narrow = CSS.match(/^@container menu \(max-width:740px\)\{.*$/m)?.[0] ?? ''; // (by the room the panel has: a large UI scale is a narrow window)
    expect(narrow).toContain('.sanctuary-inspector');
    expect(narrow).not.toMatch(/\.sanctuary-inspector\{[^}]*display:\s*none/);
  });

  it('centers .sanctuary-astrolabe via flex and counter-rotates its inner rings so transitions never displace it', () => {
    const astroRule = CSS.match(/^\[data-menu\] \.sanctuary-astrolabe\{.*$/m)?.[0] ?? '';
    const spinRule = CSS.match(/^\[data-menu\] \.sanctuary-astrolabe \.astro-spin\{.*$/m)?.[0] ?? '';
    const revRule = CSS.match(/^\[data-menu\] \.sanctuary-astrolabe \.astro-spin-rev\{.*$/m)?.[0] ?? '';
    expect(astroRule).toContain('display:flex');
    expect(astroRule).toContain('justify-content:center');
    expect(astroRule).not.toContain('translateX');
    expect(spinRule).toContain('animation:menu-astro-spin');
    expect(revRule).toContain('reverse');
  });

  it('retains a .hint output for refused option() choices even when no row sets data-hint', () => {
    type StubEl = {
      tag: string;
      textContent: string;
      className: string;
      style: Record<string, string>;
      dataset: Record<string, string>;
      children: StubEl[];
      parent: StubEl | null;
      disabled?: boolean;
      onclick?: (() => void) | null;
      listeners: Record<string, (() => void)[]>;
      append(...nodes: StubEl[]): void;
      hasAttribute(name: string): boolean;
      addEventListener(type: string, fn: () => void): void;
      querySelector(sel: string): StubEl | null;
      closest(sel: string): StubEl | null;
      replaceChildren(text: string): void;
    };
    const make = (tag: string): StubEl => {
      const node: StubEl = {
        tag,
        textContent: '',
        className: '',
        style: style(),
        dataset: {},
        children: [],
        parent: null,
        listeners: {},
        append(...nodes) {
          for (const n of nodes) {
            if (n.parent) n.parent.children = n.parent.children.filter((c) => c !== n);
            n.parent = node;
            node.children.push(n);
          }
        },
        hasAttribute: (name) => name === 'data-pin' && 'pin' in node.dataset,
        addEventListener(type, fn) {
          (node.listeners[type] ??= []).push(fn);
        },
        querySelector(sel) {
          for (const c of node.children) {
            if (sel === '.hint' && c.className.split(' ').includes('hint')) return c;
            if (sel === '[data-hint]' && 'hint' in c.dataset) return c;
            if (sel === '[data-why]' && 'why' in c.dataset) return c;
            const nested = c.querySelector(sel);
            if (nested) return nested;
          }
          return null;
        },
        closest: (sel) => (sel === '[data-menu]' ? ('menu' in node.dataset ? node : node.parent?.closest(sel) ?? null) : null),
        replaceChildren(text) {
          node.textContent = text;
        },
      };
      return node;
    };
    vi.stubGlobal('document', { createElement: make });
    vi.stubGlobal('ResizeObserver', class { observe(): void {} });
    const panel = make('div');
    panel.dataset.menu = '';
    const btn = option(panel as unknown as HTMLElement, 'Box of cartridges', () => undefined, false, 'Not enough Echoes.');
    footer(panel as unknown as HTMLElement, '', () => undefined);
    const hint = panel.querySelector('.hint');
    expect(hint).not.toBeNull();
    (btn as unknown as StubEl).listeners.click?.[0]?.();
    expect(hint?.textContent).toBe('Not enough Echoes.');
  });

  it('grantOf returns GUN.box for cartridges and 1 for single-unit wares', () => {
    const g = createWorldGame();
    g.player.ammo = 0;
    expect(grantOf(g, 'rounds')).toBe(GUN.box);
    expect(grantOf(g, 'oil')).toBe(1);
    expect(grantOf(g, 'vial')).toBe(1);
    expect(grantOf(g, 'star_stone')).toBe(1);
  });
});
