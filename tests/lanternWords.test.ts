/** What is said of the lantern as it is worked (2026-12-28; ui/lanternWords.ts, ui/hudNews.ts): once, among the notices, and nothing of it stands on the HUD (2026-12-30). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { t } from '../src/core/i18n';
import { LANTERN_OIL_IDS, LANTERN_OILS } from '../src/data/lanternOils';
import { createWorldGame } from '../src/systems/game';
import { fillLantern, learnLanternOil, nextLanternOil, pourLantern, workHood } from '../src/systems/lanternOil';
import { asInk } from '../src/ui/hudKit';
import { createHudNews } from '../src/ui/hudNews';
import type { Look } from '../src/ui/notices';

/** A game with these flasks carried, and all that is said on the screen as the lantern is worked. */
function worked(flasks: Partial<Record<keyof typeof LANTERN_OILS, number>>) {
  const g = createWorldGame();
  Object.assign(g.player.lantern.flasks, flasks);
  const said: { text: string; look?: Look }[] = [];
  createHudNews(g, (text, look) => void said.push({ text, look }), { show: () => undefined }, () => false);
  return { g, l: g.player.lantern, said, texts: () => said.splice(0).map((s) => s.text) };
}

describe('what is said of the lantern as it is worked', () => {
  it('each oil as it is chosen, by its look until it has burnt and then by its name, with how many flasks there are; and after the last the hood, which the hand works then', () => {
    const { g, said, texts } = worked({ olibanum: 2, dothur: 1 });
    nextLanternOil(g);
    expect(said[0]).toEqual({ text: 'Rose-coloured oil ×2', look: { mark: 'lantern', colour: asInk(LANTERN_OILS.olibanum.dry), stead: 'lantern' } });
    nextLanternOil(g);
    nextLanternOil(g);
    learnLanternOil(g, 'olibanum');
    nextLanternOil(g);
    expect(texts()).toEqual(['Rose-coloured oil ×2', expect.stringMatching(/ ×1$/), t('lantern.hood'), t('lantern.olibanum.found'), 'Oil of olibanum ×2']);
  });

  it('that another oil comes next once the last flask of one is poured, and nothing where there is more of it, or no other', () => {
    const { l, g, texts } = worked({ petrol: 2, river: 1 });
    const pour = (): void => {
      l.pouring = l.next;
      pourLantern(g);
    };
    l.next = 'petrol';
    pour();
    expect(texts()).toEqual([]);
    pour();
    expect(l.next).toBe('river');
    expect(texts()).toEqual([t('lantern.next', { name: 'Black-green oil', n: 1 })]);
    pour();
    expect([l.next, texts()]).toEqual([null, []]);
  });

  it('why a press did nothing: there is no oil, or it burns already', () => {
    const none = worked({});
    nextLanternOil(none.g);
    expect(none.texts()).toEqual([t('lantern.none')]);
    const { g, said } = worked({ petrol: 1 });
    fillLantern(g, 'petrol');
    g.events.emit('Refused', { entity: g.player.id, want: 'lantern' });
    expect(said).toEqual([{ text: t('lantern.burning'), look: { mark: 'lantern', colour: LANTERN_OILS.petrol.flame, stead: 'lantern' } }]);
  });

  it('not a word of what is seen in the lantern itself: that it is hooded, or burns down', () => {
    const { g, texts } = worked({ river: 1 });
    fillLantern(g, 'river', 0.02);
    texts();
    workHood(g);
    workHood(g);
    expect(texts()).toEqual([]);
  });

  it('with a mark in the oil\'s colour that can be read over the world, though two are nearly black in the flask', () => {
    const light = (c: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    for (const id of LANTERN_OIL_IDS) {
      const { dry, flame } = LANTERN_OILS[id];
      for (const colour of [dry, flame]) expect((light(asInk(colour)) + 0.05) / 0.07, `${id} ${colour}`).toBeGreaterThan(4.5);
      expect(asInk(flame), id).toBe(flame);
    }
    expect(asInk(LANTERN_OILS.dothur.dry)).not.toBe(LANTERN_OILS.dothur.dry);
  });

  it('and nothing of it stands on the belt, which clutters its clean look', () => {
    for (const file of ['belt', 'beltArt', 'hudCss']) expect(readFileSync(`src/ui/${file}.ts`, 'utf8'), file).not.toMatch(/lantern/i);
  });
});
