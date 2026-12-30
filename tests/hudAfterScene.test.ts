/**
 * What a horror leaves is told once its death scene is over (2026-12-29; kept in the merge of 2026-12-30 with the HUD built anew): the scene has the
 * screen for some seven seconds, and the star-stone, the relic and what was picked up were all told to nobody. The whole HUD is put together here
 * (ui/hud.ts); only the parts that draw something else are left out.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const nothing = vi.hoisted(() => (): Record<string, unknown> => ({ update: () => undefined, show: () => undefined, hide: () => undefined, suppress: () => undefined, refuse: () => undefined, pick: () => null, poke: () => undefined }));
vi.mock('../src/ui/minimap', () => ({ createMinimap: nothing, minimapYaw: () => 0 }));
vi.mock('../src/ui/vitals', () => ({ createVitals: nothing }));
vi.mock('../src/ui/counters', () => ({ createCounters: () => ({ ...nothing(), echoes: 0 }) }));
vi.mock('../src/ui/foeBars', () => ({ createFoeBars: nothing }));
vi.mock('../src/ui/questMarks', () => ({ createQuestMarks: nothing }));
vi.mock('../src/ui/threatMarks', () => ({ createThreatMarks: () => ({ ...nothing(), from: null }) }));
vi.mock('../src/ui/reticle', () => ({ createReticle: () => ({ ...nothing(), at: null }) }));
vi.mock('../src/ui/callouts', () => ({ createCallouts: nothing }));
vi.mock('../src/ui/tipCard', () => ({ createTipCard: nothing }));
vi.mock('../src/ui/bossHud', () => ({ createBossHud: nothing }));
vi.mock('../src/ui/banner', () => ({ createBanner: nothing }));
vi.mock('../src/ui/whispers', () => ({ createWhispers: nothing }));
vi.mock('../src/ui/questTracker', () => ({ createQuestTracker: nothing }));
vi.mock('../src/ui/prompts', () => ({ createPrompts: nothing, createPromptLine: nothing }));
vi.mock('../src/ui/realmCards', () => ({ createRealmCards: nothing }));
vi.mock('../src/ui/partCards', () => ({ createPartCards: nothing }));
vi.mock('../src/ui/hourCards', () => ({ createHourCards: nothing }));
vi.mock('../src/ui/hudCss', () => ({ hudCss: () => undefined }));

import type { Camera } from 'three';
import { giveStones } from '../src/systems/arms';
import { createWorldGame } from '../src/systems/game';
import { createHud } from '../src/ui/hud';
import type { MapPainter } from '../src/ui/mapPainter';
import { noticeHold } from '../src/ui/noticeFade';

/** As much of a page as the notices and the list are written on. */
class Node {
  style: Record<string, unknown> = { cssText: '', setProperty: () => undefined, removeProperty: () => undefined };
  dataset: Record<string, string> = {};
  className = '';
  children: (Node | string)[] = [];
  offsetHeight = 40;
  offsetTop = 0;
  get textContent(): string {
    return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
  }
  set textContent(text: string) {
    this.children = text ? [text] : [];
  }
  append(...kids: (Node | string)[]): void {
    this.children.push(...kids);
  }
  replaceChildren(...kids: (Node | string)[]): void {
    this.children = kids;
  }
  setAttribute(): void {}
  toggleAttribute(): void {}
  hasAttribute(): boolean {
    return false;
  }
  animate(): { cancel: () => void } {
    return { cancel: () => undefined };
  }
  find(cls: string): Node | undefined {
    if (this.className === cls) return this;
    for (const c of this.children) {
      const it = typeof c === 'string' ? undefined : c.find(cls);
      if (it) return it;
    }
    return undefined;
  }
}

let clock = 1000;
let body: Node;

beforeEach(() => {
  clock = 1000;
  body = new Node();
  vi.stubGlobal('document', { createElement: () => new Node(), createElementNS: () => new Node(), body, documentElement: new Node() });
  vi.stubGlobal('innerWidth', 1280);
  vi.stubGlobal('innerHeight', 720);
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('what a horror leaves', () => {
  it('is told after the scene of its death, for as long as anything is, and not under it', () => {
    const g = createWorldGame();
    const hud = createHud(g, {} as MapPainter);
    const root = body.children[0] as Node;
    const notice = (): string => (root.find('slot') && slots().some((s) => s.dataset.on === '1') ? root.find('said')!.textContent : '');
    const slots = (): Node[] => (root.find('middle')!.children as Node[]).filter((s) => s.find('said'));
    const listed = (): string => (root.find('loot')!.children as Node[]).filter((r) => r.style.display === 'flex').map((r) => r.textContent).join('|');
    const pass = (seconds: number, each: () => void = () => undefined): void => {
      for (let i = 0; i < seconds * 60; i++) {
        clock += 1000 / 60;
        hud.update({} as Camera);
        each();
      }
    };
    pass(1);
    hud.hide(true); // the horror falls, and the scene of it has the screen
    giveStones(g, 1);
    g.events.emit('Notice', { text: 'THE PALE LAMP', mark: 'relic' });
    g.events.emit('Looted', { item: 'star_stone', n: 1, worth: 0, by: g.player.id, into: g.player.id, at: { ...g.ecs.c.transform.get(g.player.id)!.pos } });
    pass(7, () => expect(notice()).toBe(''));
    hud.hide(false);
    const seen = new Map<string, number>();
    let up = 0;
    pass(14, () => {
      if (notice()) seen.set(notice(), (seen.get(notice()) ?? 0) + 1 / 60);
      if (listed()) up += 1 / 60;
    });
    expect([...seen.keys()], [...seen.keys()].join(' / ')).toHaveLength(2); // the stone, and then the relic
    for (const [text, seconds] of seen) expect(seconds * 1000, text).toBeGreaterThan(noticeHold(text) - 100);
    expect(up).toBeGreaterThan(3); // and the list of what was picked up
  });

  it('is told at once where no scene is shown', () => {
    const g = createWorldGame();
    const hud = createHud(g, {} as MapPainter);
    const root = body.children[0] as Node;
    hud.update({} as Camera);
    giveStones(g, 1);
    for (let i = 0; i < 60; i++) {
      clock += 1000 / 60;
      hud.update({} as Camera);
    }
    expect(root.find('said')!.textContent).not.toBe('');
  });
});
