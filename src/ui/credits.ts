/**
 * The credits (playtest round 12; data/credits.ts; drawn anew on 2026-12-23): the game's name, then its names, rolling slowly up from the
 * title (over its black), from the pause menu and after an ending. They wait a breath before they roll, go on from wherever the wheel, the
 * keys or the pad's stick have moved them, and end with their last lines still on the page; for one who asked that nothing move by itself they stand
 * still, to be scrolled.
 */

import { story } from '../core/i18n';
import { CREDITS, type CreditBlock } from '../data/credits';
import { GAME_NAME } from '../data/intro';
import { reducedMotion } from './menuFx';
import type { Page } from './menuKit';
import { box, footer, titled } from './menuParts';
import { SIGNS } from './signs';

const SPEED = 30; // px a second
const WAIT = 2.2; // seconds before they begin to roll

/** A line that tells something (what a list is of, a licence, a debt) and is no name: it is written as a sentence goes on, or stands before a list. (Some of the names begin small.) */
const tells = (line: string): boolean => line.startsWith('©') || line.endsWith(':') || (/^\p{Ll}/u.test(line) && line.split(' ').length > 3);

/** A line of a list under what it is of ("licensed CC BY 4.0: this · that"), taken apart: what it says of them, and their names. */
function parts(line: string): readonly [said: string, names: readonly string[]] {
  const [, said, list] = /^(.+?\s?:)\s+(.+ · .+)$/u.exec(line) ?? [];
  if (said && list) return [said, list.split(' · ')];
  return tells(line) ? [line, []] : ['', line.split(' · ')];
}

function block(parent: HTMLElement, b: CreditBlock): void {
  const one = box(parent, b.quiet ? 'roll quiet' : 'roll');
  if (b.heading) box(one, 'kicker', titled(story(b.heading)));
  else one.classList.add('thanks');
  let flow: HTMLElement | null = null; // names that follow one another flow together, under what was said of them
  b.lines.forEach((source, i) => {
    const line = story(source);
    if (b.title && i === 0) return void box(one, 'studio', line);
    if (b.quiet) return void box(one, 'name', line);
    const [said, names] = parts(line);
    if (said) [flow] = [null, box(one, 'tells', said)];
    if (!names.length) return;
    flow ??= box(one, 'names');
    for (const name of names) box(flow, 'name', name, 'span');
  });
}

/** `on`: what the way out is called where it leads on to something (after an ending). */
export function creditsPage(back: () => void, on = ''): Page {
  return {
    back,
    wide: 1000,
    high: 690,
    build(panel) {
      const names = box(panel, 'rolls');
      box(names, 'mark', SIGNS.elder);
      box(names, 'game', titled(GAME_NAME.toUpperCase()));
      for (const b of CREDITS) block(names, b);
      footer(panel, '', back, on);
      const roll = names.parentElement!;
      if (reducedMotion()) return;
      let [at, last] = [0, performance.now()];
      const begun = last;
      const tick = (now: number): void => {
        if (!roll.isConnected) return; // the page is gone: so is the roll
        if (Math.abs(roll.scrollTop - at) > 2) at = roll.scrollTop; // moved by hand: it goes on from there
        if (now - begun > WAIT * 1000) at = Math.min(at + ((now - last) / 1000) * SPEED, roll.scrollHeight - roll.clientHeight);
        last = now;
        roll.scrollTop = at;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
  };
}
