/**
 * The way into the world (main.ts; 2026-12-28: docs/TITLE.md). The page opens on black water (ui/deep.ts). Nothing sounds and nothing is said
 * while the game is made ready (`ready`): the seventy lights come down and catch on what cannot be seen until they show it. Then a breath's
 * hold; the theme begins; and out of the finished sign the menu opens, and what hangs behind it beats with the theme from its first hit on (2026-12-30). A browser that lets nothing sound before a key or a click is the one case
 * in which a word is said, "press any key", under the sign (a press made while the lights were still coming counts); THEME.wait seconds are given to
 * a theme that has neither sounded nor been refused (a slow line: it joins when it can). The desktop menu waits for no sound at all. A choice made,
 * we sink: the water shuts over us and is heard to (data/journeySounds.ts `GOES_DOWN`), the thing goes up past us, and once it is dark the world is made, under the veil (ui/veil.ts): the seventy come again there, up out of the
 * deep, until it lifts.
 */

import { letGo } from '../core/jobs';
import { THEME, type DifficultyId } from '../data/tuning';
import { createDescent } from '../render/audio/journeyAudio';
import { playMenuMusic } from '../render/audio/music';
import { activeSlot, useSlot } from '../systems/save';
import { slotLines } from './titleSlots';
import { theDeep } from './deep';
import { desktop } from './desktop';
import type { Shell } from './shell';
import { callOut } from './titleCall';
import { titlePulse } from './titlePulse';
import { showTitle } from './titleScreen';
import { t } from '../core/i18n';

/** Seconds the finished sign stands before the menu opens. */
export const HOLD = 0.55;
/** ...and before whatever was not ready in time goes on behind it: its lines have come by then (LINES in ui/titleScreen.ts). */
export const COMES = 2.4;
/** How often what beats behind the title is told where its theme stands (ms): between two times it goes on by itself. */
const FOLLOWS = 400;

const after = (seconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

/** Shows the title once all is `ready`; `start` makes the world once a choice is made (fresh: a new game, with its opening). */
export function title(shell: Shell, ready: Promise<unknown>, start: (fresh: boolean, difficulty?: DifficultyId) => void): void {
  const deep = theDeep();
  const goesDown = createDescent(shell.engine);
  let hush = (): void => undefined; // takes back the call, where one was made
  let opened = false;
  let following: ReturnType<typeof setInterval> | undefined;
  const follow = (): void => {
    const { at, pass } = shell.music?.stands() ?? { at: null, pass: 0 };
    for (const beating of [deep, titlePulse]) beating.hear(at, pass);
  };
  const stands = ready.then(() => deep.whole);
  const byItself = stands.then(() => after(HOLD)).then(() => {
    const music = (shell.music = playMenuMusic(shell.engine, shell.settings.volume));
    if (desktop) return; // (with no audio gesture to wait for, and none for a missing track or a device that plays nothing)
    let refused = false;
    void music.refused.then(() => {
      refused = true;
      if (opened) return;
      hush = callOut(t('title.press'));
      letGo(); // (who knows when one will be pressed)
    });
    return new Promise<void>((resolve) => {
      void music.sounding.then(resolve);
      setTimeout(() => refused || resolve(), THEME.wait * 1000);
    });
  });
  showTitle({
    deep,
    slots: () => slotLines(shell.store),
    active: activeSlot(),
    useSlot: (slot) => useSlot(shell.store, slot),
    settings: shell.settings,
    change: shell.change,
    saveKeys: shell.saveKeys,
    stands,
    byItself,
    open() {
      opened = true;
      hush();
      void after(COMES).then(letGo);
      following = setInterval(follow, FOLLOWS);
    },
    start(fresh, close, difficulty) {
      clearInterval(following);
      goesDown();
      sinkInto(shell, () => (close(), start(fresh, difficulty)));
    },
  });
}

/** The dream begun anew from an ending: no menu, only the water, the seventy, and down; and the theme, for the opening that follows is a film played over it (data/filmsIntro.ts), and without it the page would have no sound at all before a key. */
export function anew(shell: Shell, ready: Promise<unknown>, start: () => void): void {
  void ready.then(() => theDeep().whole).then(() => after(HOLD)).then(() => {
    shell.music = playMenuMusic(shell.engine, shell.settings.volume);
    sinkInto(shell, start);
  });
}

/** Once it is dark, the world is made under the veil, which has it from there. */
function sinkInto(shell: Shell, start: () => void): void {
  letGo(); // (the world is made of it)
  void theDeep().sink().then(() => {
    shell.veil.darken();
    start();
  });
}
