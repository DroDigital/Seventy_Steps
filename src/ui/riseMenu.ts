/**
 * Where to rise (round 45): a fall that a lit candle reaches (systems/candles.ts) does not wake the investigator at once.
 * Under the veil that has fallen over UNMADE, a small menu asks: at the candle before the horror's fog, a few steps
 * from it, or at the Elder Sign last rested at, to level and mend. A menu screen (menuKit.ts: mouse, keys or pad); it
 * is left only by choosing. Without this screen the candle is where they rise (death.ts). 2026-12-23: the two stand side by side, each
 * with its light: the candle's flame, and a view of the sign's own ground.
 */

import { story, t } from '../core/i18n';
import { getEntity } from '../data/registry';
import { signPlace } from '../systems/checkpoints';
import type { Game } from '../systems/components';
import { riseAt } from '../systems/death';
import { deathLine } from '../systems/deathNotes';
import { gatePlan } from '../world/gatePlan';
import { worldLayout } from '../world/placements';
import { createScreen, type Page } from './menuKit';
import { box, button, bySentence, title } from './menuParts';
import { plateOf } from './plates';
import { SIGNS } from './signs';

export interface RiseMenu {
  readonly open: boolean;
}

export function createRiseMenu(g: Game): RiseMenu {
  const screen = createScreen(10, 'transparent', 'left:50%;bottom:1.5%;transform:translateX(-50%);width:min(980px,94%);max-height:41%;overflow:hidden auto;box-sizing:border-box;padding:6px 34px 10px'); // above the veil (8), below UNMADE's word
  g.player.ask = true;
  const choose = (where: 'candle' | 'sign'): void => (screen.close(true), riseAt(g, where));
  g.events.on('RiseChoice', ({ wall, care }) => {
    const bossName = gatePlan(worldLayout()).fogs.find((f) => f.id === wall)?.bosses.map((b) => getEntity(b)?.name).find(Boolean);
    const at = g.overworld ? signPlace(g.overworld.sign) : undefined;
    const [boss, sign] = [bossName && story(bossName), at && story(at.name)];
    const page: Page = {
      build(panel) {
        title(panel, t('rise.title'), { centre: true, small: true, plain: true });
        bySentence(box(panel, 'prose mid call', deathLine(g))); // what the last blow teaches, which the veil does not say where a screen asks (round 5)
        const two = box(panel, 'rises');
        two.dataset.grid = '';
        const way = (name: string, note: string, where: 'candle' | 'sign', light: (host: HTMLElement) => void): void => {
          const b = button(two, '', () => choose(where));
          b.classList.add('rise');
          light(box(b, 'light', '', 'span'));
          const words = box(b, 'words', name, 'span');
          box(words, 'sub', note, 'span');
        };
        if (care) way(t('rise.halt'), t('rise.haltHint'), 'candle', (host) => (host.classList.add('flame'), (host.textContent = SIGNS.light))); // beside whoever is in their care (systems/care.ts)
        else way(t('rise.candle'), boss ? t('rise.candleBoss', { boss }) : t('rise.candleFog'), 'candle', (host) => (host.classList.add('flame'), (host.textContent = SIGNS.light)));
        way(sign ? t('rise.signNamed', { sign }) : t('rise.sign'), t('rise.signHint'), 'sign', (host) => {
          if (at) host.style.backgroundImage = `url("${plateOf(at.id)}")`;
          else host.textContent = SIGNS.elder;
        });
        box(panel, 'fine mid', t('rise.footer'));
      },
    };
    screen.show(page);
  });
  return {
    get open() {
      return screen.open;
    },
  };
}
