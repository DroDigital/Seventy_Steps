/**
 * Pages the title screen and the pause menu share (Phase 6): the settings, each applied at once and
 * kept, and the controls. Round 12: the settings gained brightness, UI scale, screen shake, invert
 * look, music, effects and ambience volumes, and fullscreen; the keyboard's keys can be rebound on
 * the Controls page (core/bindings.ts), and the buttons each prompt names follow the device in hand.
 */

import { ACTIONS, DEFAULT_KEYS, keyLayout, keyName, rebind, swapOf, type Action, type KeyLayout } from '../core/bindings';
import { calibratePadTriggers, padReport } from '../core/pads';
import { t } from '../core/i18n';
import { cameraModeOf } from '../data/cameraModes';
import { LANGS, type Key } from '../data/lang';
import { RENDER, SETTINGS } from '../data/tuning';
import { desktop } from './desktop';
import { elderAstrolabeSvg } from './menuFx';
import { actionButton, button, el, footer, slider, tabs, title, toggle, type Page } from './menuKit';
import { createResolutionSetting } from './resolutionSetting';
import type { SettingId, Settings } from './settings';

const pct = (v: number): string => `${Math.round(v * 100)}%`;
const onOff = (v: number): string => t(v > 0.5 ? 'val.on' : 'val.off');
/** Each setting's name (a key `set.<id>`), and how its value reads. */
type Slid = Exclude<SettingId, 'language' | 'devRevealed'>;
const BINARY = new Set<Slid>(['invertY', 'controlTips', 'captionBack', 'gore', 'devConsole', 'reducedMotion']);
const PAIR_LABELS: Partial<Record<Slid, () => readonly [string, string]>> = {
  minimap: () => [t('val.minimap.turn'), t('val.minimap.north')],
  font: () => ['IM Fell', 'Garamond'],
  runLatch: () => [t('val.run.hold'), t('val.run.latch')],
};
const SHOW: Record<Slid, (v: number) => string> = {
  fxCap: pct,
  sensitivity: (v) => `×${v.toFixed(2)}`,
  invertY: onOff,
  resolution: (v) => `${Math.round(RENDER.width * v)}×${Math.round(RENDER.height * v)}`,
  brightness: pct,
  font: (v) => v > 0.5 ? 'EB Garamond' : 'IM Fell English',
  uiScale: (v) => `×${v.toFixed(2)}`,
  shake: pct,
  rumble: pct,
  minimap: (v) => t(v > 0.5 ? 'val.minimap.north' : 'val.minimap.turn'),
  camera: (v) => t(`val.camera.${cameraModeOf(v)}` as Key),
  controlTips: onOff,
  devConsole: onOff,
  captions: (v) => `×${v.toFixed(1)}`,
  captionBack: onOff,
  flashes: pct,
  gore: onOff,
  padSwap: onOff,
  reducedMotion: onOff,
  runLatch: (v) => t(v > 0.5 ? 'val.run.latch' : 'val.run.hold'),
  volume: pct,
  music: pct,
  sfx: pct,
  ambience: pct,
  speech: pct,
};
const NAME = (id: SettingId): string => t(`set.${id}` as Key);
/** The settings' tabs, each a few lines that fit the panel, and what each line does (said under the list as it is chosen). */
const TABS: readonly (readonly [Key, readonly Slid[]])[] = [
  ['set.tab.display', ['resolution', 'brightness', 'uiScale']],
  ['set.tab.sound', ['volume', 'music', 'sfx', 'ambience', 'speech']],
  ['set.tab.play', ['sensitivity', 'invertY', 'camera', 'minimap', 'controlTips', 'runLatch']],
  ['set.tab.access', ['font', 'captions', 'captionBack', 'flashes', 'gore', 'shake', 'rumble', 'fxCap', 'reducedMotion']],
];
/** A tab's lines; the developer console's only once Ctrl+Alt+Shift+D has revealed it (ui/devReveal.ts). */
const linesOf = (tab: number, s: Settings): readonly Slid[] => TABS[tab][0] === 'set.tab.play' && s.devRevealed > 0.5 ? [...TABS[tab][1], 'devConsole'] : TABS[tab][1];
const HINT = (id: SettingId): string | undefined => {
  const k = `set.hint.${id}` as Key;
  return k in LANGS[0].table ? t(k) : undefined;
};

/** Fullscreen on or off: the desktop shell's window, or the browser's. */
async function fullscreen(on: boolean): Promise<void> {
  if (desktop) return desktop.setFullscreen(on);
  if (on) await document.documentElement.requestFullscreen?.().catch(() => undefined);
  else if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
}
const isFullscreen = async (): Promise<boolean> => (desktop ? desktop.isFullscreen() : !!document.fullscreenElement);

/** Every change goes to `change` (which applies and keeps it); `back` leaves. `at`: the tab it opens on. Controls is the last tab (the keys' table: controlsTab). */
export function settingsPage(s: Settings, change: (id: SettingId, v: number) => void, back: () => void, saveKeys: () => void = () => undefined, at = 0): Page {
  const resolution = createResolutionSetting();
  let open = at;
  let waiting: Action | null = null;
  let refused = false; // the last key pressed was one that cannot be taken
  let previous: KeyLayout | null = null; // the keys as they were before the last change, for Undo (2026-12-08)
  let took: string | null = null; // what the last change did to another action, said in the footer
  const remember = (): void => void ((previous = { ...keyLayout }), (took = null));
  const undo = (): void => {
    if (!previous) return;
    Object.assign(keyLayout, previous);
    previous = null;
    took = null;
    saveKeys();
  };
  let triggerCalibration: boolean | null = null;
  const page: Page = {
    wide: 760,
    back: () => {
      if (waiting) return void ((waiting = null), page.redraw?.()); // Esc while a key is awaited cancels the wait; the next goes back
      refused = false;
      back();
    },
    keys(e) {
      if (!waiting || e.repeat || e.code === 'Escape') return;
      e.preventDefault();
      const other = swapOf(keyLayout, waiting, e.code);
      const before = { ...keyLayout };
      refused = !rebind(keyLayout, waiting, e.code);
      if (!refused) {
        previous = before;
        took = other ? t('ctl.took', { action: KEYED(other), key: keyName(keyLayout[other]) }) : null; // a key another action held went to it, unasked
        saveKeys();
      }
      waiting = null;
      page.redraw?.();
    },
    build(panel) {
      const astro = el(panel, 'div');
      astro.className = 'sanctuary-astrolabe';
      astro.dataset.pin = '';
      astro.innerHTML = elderAstrolabeSvg(120);
      title(panel, t('set.title'));
      tabs(panel, [...TABS.map(([n]) => t(n)), t('set.tab.controls')], open, (i) => ((open = i), (waiting = null), (refused = false), (took = null), page.redraw?.()), page);
      if (open === TABS.length) return controlsTab(panel, page, () => waiting, (a) => (waiting = a), () => refused, saveKeys, s.padSwap > 0.5, (on) => change('padSwap', on ? 1 : 0), triggerCalibration, () => (triggerCalibration = calibratePadTriggers()), remember, undo, () => previous !== null, () => took);
      const body = el(panel, 'div', '', 'min-height:248px');
      if (open === 0) actionButton(body, t('set.language'), `${LANGS[s.language].name}  ›`, () => (change('language', (s.language + 1) % LANGS.length), page.redraw?.()), t('set.hint.language')); // a button, not a slider: the page is drawn anew in the language chosen
      for (const id of linesOf(open, s)) {
        if (id === 'resolution') resolution(body, s, change, () => page.redraw?.());
        else if (BINARY.has(id)) toggle(body, NAME(id), s[id] > 0.5, (v) => change(id, v), t('val.off'), t('val.on'), HINT(id));
        else if (PAIR_LABELS[id]) {
          const [a, b] = PAIR_LABELS[id]!();
          toggle(body, NAME(id), s[id] > 0.5, (v) => change(id, v), a, b, HINT(id));
        } else slider(body, NAME(id), SETTINGS[id], s[id], (v) => change(id, v), SHOW[id], HINT(id));
      }
      if (open === 0) {
        const b = actionButton(body, t('set.fullscreen'), '…', () => void isFullscreen().then((on) => fullscreen(!on)).then(() => setTimeout(label, 300)), t('set.fullscreenHint'));
        const right = b.querySelector('.act-right') as HTMLElement;
        const label = (): void => void isFullscreen().then((on) => (right.textContent = `${t(on ? 'val.on' : 'val.off')}  ›`));
        label();
      }
      footer(panel, '', page.back);
    },
  };
  return page;
}

const KEYED = (a: Action): string => t(`ctl.${a}` as Key);
const PAD_OF = (a: Action): string => ({ forward: t('ctl.stick'), back: t('ctl.stick'), left: t('ctl.stick'), right: t('ctl.stick'),
  dodge: 'B', shoot: 'X', reload: 'D-pad ←', lock: 'R3', heal: 'Y', item: 'D-pad ↓', throw: 'D-pad ↑', interact: 'A', map: 'View', journal: 'Menu', mount: 'L3',
} as Record<Action, string>)[a];
/** What cannot be rebound: the mouse's buttons, looking, and the menus' own keys. */
export const fixedControls = (): readonly (readonly [string, string, string])[] => [
  [t('ctl.fixed.attack'), 'LMB / Shift+LMB', 'RB / RT'],
  [t('ctl.fixed.block'), 'RMB / Shift+RMB', 'LB / LT'],
  [t('ctl.fixed.look'), t('ctl.fixed.look.keys'), t('ctl.fixed.look.pad')],
  [t('ctl.fixed.switch'), t('ctl.fixed.switch.keys'), t('ctl.fixed.switch.pad')],
  [t('ctl.fixed.pause'), 'Esc', 'Menu'],
];

/** The controls tab: the actions with their keys (choose one, then press its new key) beside the pad's, and what is fixed. */
function controlsTab(panel: HTMLElement, page: Page, waiting: () => Action | null, wait: (a: Action) => void, refused: () => boolean, save: () => void, swapped: boolean, swap: (on: boolean) => void, calibration: boolean | null, calibrate: () => void, remember: () => void, undo: () => void, canUndo: () => boolean, note: () => string | null): void {
  const grid = el(panel, 'div', '', 'display:grid;grid-template-columns:minmax(0,1fr) auto auto minmax(0,1fr) auto auto;gap:3px 14px;align-items:center;padding:0 8px');
  for (const cell of ['', t('ctl.key'), t('ctl.pad'), '', t('ctl.key'), t('ctl.pad')]) el(grid, 'div', cell, 'color:#9078bd;letter-spacing:2.4px;font-size:10.5px;text-transform:uppercase;padding-bottom:4px');
  const half = Math.ceil(ACTIONS.length / 2);
  const cells = (a: Action | undefined): void => {
    if (!a) return void [0, 1, 2].forEach(() => el(grid, 'div'));
    el(grid, 'div', KEYED(a), 'font-size:13px;line-height:1.3;color:#e0dad0');
    const b = button(grid, waiting() === a ? '…' : keyName(keyLayout[a]), () => (wait(a), page.redraw?.()));
    b.classList.add('tag');
    b.style.cssText = 'margin:1px 0;padding:2px 8px;min-width:6.5ch;font-size:12px';
    el(grid, 'div', PAD_OF(a), 'opacity:.72;font-size:11.5px;white-space:nowrap');
  };
  for (let i = 0; i < half; i++) [ACTIONS[i], ACTIONS[i + half]].forEach(cells);
  el(panel, 'div', '', 'height:1px;margin:12px 8px 8px;background:linear-gradient(90deg,transparent,#9078bd38 18%,#9078bd38 82%,transparent)');
  el(panel, 'div', fixedControls().map(([what, keys]) => `${what}: ${keys}`).join('   ·   '), 'opacity:.72;font-size:11.5px;line-height:1.55;margin:0 8px');
  const row = el(panel, 'div', '', 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:0 8px;margin-top:10px');
  button(row, t('ctl.reset'), () => (remember(), Object.assign(keyLayout, DEFAULT_KEYS), save(), page.redraw?.())).classList.add('tag');
  button(row, t('ctl.undo'), () => (undo(), page.redraw?.()), canUndo(), t('ctl.undoHint')).classList.add('tag'); // (2026-12-08: the only way back from one wrong key was to reset all fifteen)
  button(row, t('ctl.swap', { state: t(swapped ? 'val.onLc' : 'val.offLc') }), () => (swap(!swapped), page.redraw?.()), true, t('ctl.swapHint')).classList.add('tag');
  el(row, 'div', t('ctl.padReport', { report: padReport() || t('ctl.padNone') }), 'opacity:.68;font-size:11.5px;margin-left:auto');
  const triggers = el(panel, 'div', '', 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:0 8px;margin-top:8px');
  button(triggers, t('ctl.calibrateTriggers'), () => (calibrate(), page.redraw?.())).classList.add('tag');
  el(triggers, 'div', t('ctl.calibrateTriggersHint'), 'opacity:.74;font-size:11.5px;line-height:1.45');
  if (calibration !== null) el(panel, 'div', t(calibration ? 'ctl.calibrateTriggersDone' : 'ctl.calibrateTriggersNone'), 'opacity:.8;font-size:11.5px;line-height:1.45;padding:4px 8px 0');
  const on = waiting();
  footer(panel, refused() ? t('ctl.refused') : on ? t('ctl.waiting', { action: KEYED(on) }) : note() ?? t('ctl.choose'), page.back);
}
