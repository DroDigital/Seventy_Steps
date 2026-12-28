/** The lantern's row on the HUD (2026-12-28; ui/lanternRow.ts): what it says of the oil that burns, of the next, and when it says nothing. */
import { describe, expect, it } from 'vitest';
import { LANTERN_OILS } from '../src/data/lanternOils';
import { t } from '../src/core/i18n';
import { createWorldGame } from '../src/systems/game';
import { burnsFor, fillLantern, learnLanternOil, workHood } from '../src/systems/lanternOil';
import { lanternSays, lanternWord } from '../src/ui/lanternRow';

describe('what the row says', () => {
  it('nothing while plain oil burns and none is carried', () => {
    const g = createWorldGame();
    expect(lanternSays(g)).toMatchObject({ shown: false, lit: true, share: 1, name: t('lantern.plain') });
  });

  it('what would be poured, by its look, once one is carried', () => {
    const g = createWorldGame();
    Object.assign(g.player.lantern.flasks, { olibanum: 2 });
    g.player.lantern.next = 'olibanum';
    expect(lanternSays(g)).toMatchObject({ shown: true, share: 1, name: 'Rose-coloured oil ×2', ink: LANTERN_OILS.olibanum.dry, after: '' });
  });

  it('what burns, by its name once known, how much is left, and what comes next', () => {
    const g = createWorldGame();
    Object.assign(g.player.lantern.flasks, { petrol: 1 });
    g.player.lantern.next = 'petrol';
    fillLantern(g, 'olibanum', 0.5);
    learnLanternOil(g, 'olibanum');
    const says = lanternSays(g);
    expect(says).toMatchObject({ shown: true, lit: true, share: 0.5, name: 'Oil of olibanum', colour: LANTERN_OILS.olibanum.flame, few: false });
    expect(says.after).toContain('Thin clear oil');
    g.player.lantern.left = 60 * 5;
    expect(lanternSays(g).few).toBe(true);
  });

  it('that it is hooded, and then nothing about failing', () => {
    const g = createWorldGame();
    fillLantern(g, 'river', 0.02);
    workHood(g);
    expect(lanternSays(g)).toMatchObject({ shown: true, lit: false, few: false });
    expect(lanternSays(g).after).toContain(t('lantern.hooded'));
  });

  it('wakes the quiet HUD when any of it changes, and not as the oil runs down', () => {
    const g = createWorldGame();
    fillLantern(g, 'river');
    const was = lanternWord(g);
    g.player.lantern.left = burnsFor('river') * 0.4;
    expect(lanternWord(g)).toBe(was);
    g.player.lantern.flasks.petrol++;
    expect(lanternWord(g)).not.toBe(was);
  });
});
