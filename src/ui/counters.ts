/**
 * What the investigator has gathered, at the lower right (docs/HUD.md; 2026-12-29): the Insight and the Echoes, each a figure with the game's own mark, as the menus show a purse. What a run of kills and finds has paid
 * stands beside the count while it lasts; a thin line says how near the next level is, and once one is within reach the count turns green and its mark is the Elder Sign, where it is to be spent.
 * In the quiet walk they go, and come back whenever they change.
 */

import { grouped, t } from '../core/i18n';
import { COUNTERS } from '../data/hudTuning';
import type { Game } from '../systems/components';
import { canLevel, LEVEL_IDS, levelsBought } from '../systems/levels';
import { createRun } from './damageTally';
import { levelShare } from './hudCalls';
import { el, percent, setStyle, setText } from './hudKit';
import { SIGNS } from './signs';

export interface Counters {
  /** The Echoes as they are shown: those still on their way to the investigator are not yet counted. */
  readonly echoes: number;
  /** Whether a level is within reach. */
  readonly ready: boolean;
  update(now: number, quiet: boolean): void;
}

/** `held`: Echoes earned but still on their way to the investigator (render/echoFx.ts): the count rises as they land. */
export function createCounters(g: Game, parent: HTMLElement, held: () => number): Counters {
  const root = el('', '', parent);
  root.className = 'counts';
  const row = (name: string, mark: string) => {
    const it = el('', '', root);
    it.className = `count ${name}`;
    const part = (cls: string, text = ''): HTMLSpanElement => {
      const s = document.createElement('span');
      s.className = cls;
      s.textContent = text;
      it.append(s);
      return s;
    };
    return { it, gain: part('gain'), word: part('word'), n: part('n'), mark: part('mark', mark) };
  };
  const insight = row('insight', SIGNS.insight);
  const echo = row('echoes', SIGNS.echo);
  const near = el('', '', root);
  near.className = 'near';
  const fill = document.createElement('i');
  near.append(fill);
  const gains = createRun(COUNTERS.gain.hold, COUNTERS.gain.fade);
  g.events.on('Echoes', (e) => {
    if (e.change === 'recovered' || e.change === 'earned') gains.add(e.amount, performance.now());
  });
  const flag = (name: string, on: boolean): void => {
    if ((root.dataset[name] === '1') !== on) root.dataset[name] = on ? '1' : '0';
  };
  let echoes = 0;
  let ready = false;
  let told = -1; // the level last said to be within reach, so that each is said once (and not at all of one that was so when the game was loaded)
  let first = true;
  const tellReady = (): void => {
    const total = levelsBought(g);
    if (ready && !first && told !== total) g.events.emit('LevelReady', { total });
    if (ready) told = total;
    first = false;
  };
  return {
    get echoes() {
      return echoes;
    },
    get ready() {
      return ready;
    },
    update(now, quiet) {
      echoes = Math.max(0, g.player.echoes - held());
      ready = LEVEL_IDS.some((id) => canLevel(g, id));
      tellReady();
      setText(insight.word, t('hud.insight'));
      setText(insight.n, String(g.mind.insight));
      setText(echo.word, t('hud.echoes'));
      setText(echo.n, grouped(echoes));
      setText(echo.mark, ready ? SIGNS.elder : SIGNS.echo);
      const [gained, shown] = gains.total(now);
      if (gained > 0) setText(echo.gain, `+${grouped(gained)}`);
      setStyle(echo.gain, 'opacity', shown.toFixed(2));
      const share = levelShare(g, echoes);
      setStyle(near, 'visibility', share === null ? 'hidden' : 'inherit');
      setStyle(fill, 'width', percent(share ?? 0, 1));
      flag('ready', ready);
      flag('quiet', quiet && shown <= 0);
    },
  };
}
