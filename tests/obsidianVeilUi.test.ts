import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEVELS } from '../src/data/tuning';
import { createWorldGame } from '../src/systems/game';
import { bannerHold } from '../src/ui/banner';
import { elderAstrolabeSvg } from '../src/ui/menuFx';
import { attachSkin, type Skin } from '../src/ui/menuSkin';
import { NOTICE, noticeMotion } from '../src/ui/noticeFade';
import { readPauseLedger } from '../src/ui/pauseLedger';
import { bodyInspect, gunInspect, mindInspect, weaponInspect } from '../src/ui/signInspector';
import { mist } from '../src/ui/skins/mist';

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
    vi.advanceTimersByTime(800);
    expect(pulses.at(-1)).toBe(0);
    api.fade(() => undefined);
    vi.advanceTimersByTime(700);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('mist skin renders across the full viewport without rectangular canvas edges', () => {
    expect(mist.fullViewport).toBe(true);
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

  it('elderAstrolabeSvg generates the procedural Elder Sign astrolabe markup', () => {
    const svg = elderAstrolabeSvg(140);
    expect(svg).toContain('<svg');
    expect(svg).toContain('width="140"');
    expect(svg).toContain('<path');
  });
});
