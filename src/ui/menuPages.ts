/**
 * The settings, which the title screen and the pause menu share (Phase 6; drawn anew on 2026-12-23): five tabs of lines, each applied at once
 * and kept, and on the leaf beside them what the chosen one does, said and shown as it is moved (ui/settingViews.ts). The keys and buttons
 * have a tab of their own (ui/controlsTab.ts). Round 12 brought brightness, UI scale, screen shake, invert look, the sound's levels and
 * fullscreen.
 */

import { grouped, percentSign, t } from '../core/i18n';
import { CAMERA_MODE_IDS } from '../data/cameraModes';
import { LANGS, type Key } from '../data/lang';
import { SETTINGS } from '../data/tuning';
import { createControls } from './controlsTab';
import { desktop } from './desktop';
import type { Page } from './menuKit';
import { actionButton, choice, columns, footer, slider, stepper, tabs, title } from './menuParts';
import { createResolutionSetting } from './resolutionSetting';
import type { SettingId, Settings } from './settings';
import { createSettingViews, type ViewId } from './settingViews';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';

const pct = (v: number): string => `${Math.round(v * 100)}${percentSign()}`;
const times = (places: number) => (v: number): string => `×${grouped(v, places)}`;
type Line = Exclude<SettingId, 'devRevealed' | 'padSwap'>;
/** How a value that is slid along reads; the resolution has lines of its own (ui/resolutionSetting.ts). */
const SHOW: Partial<Record<Line, (v: number) => string>> = {
  fxCap: pct, brightness: pct, shake: pct, rumble: pct, flashes: pct, volume: pct, music: pct, sfx: pct, ambience: pct, speech: pct,
  sensitivity: times(2), uiScale: times(2), captions: times(1),
};
/** The values that have names, in their order: two stand side by side, more are turned between. */
const NAMES: Partial<Record<Line, () => readonly string[]>> = {
  language: () => LANGS.map((l) => l.name),
  minimap: () => [t('val.minimap.turn'), t('val.minimap.north')],
  runLatch: () => [t('val.run.hold'), t('val.run.latch')],
  camera: () => CAMERA_MODE_IDS.map((id) => t(`val.camera.${id}` as Key)),
  heSpeaks: () => [t('val.heSpeaks.written'), t('val.heSpeaks.seldom'), t('val.heSpeaks.must')],
  misleads: () => [t('val.misleads.come'), t('val.misleads.marked'), t('val.misleads.never')],
  font: () => ['Vollkorn', 'IM Fell English', 'EB Garamond'],
};
const NAME = (id: SettingId): string => t(`set.${id}` as Key);
/** The settings' tabs, each a few lines that fit the panel. */
const TABS: readonly (readonly [Key, readonly Line[]])[] = [
  ['set.tab.display', ['language', 'resolution', 'brightness', 'uiScale', 'relief']],
  ['set.tab.sound', ['volume', 'music', 'sfx', 'ambience', 'speech']],
  ['set.tab.play', ['sensitivity', 'invertY', 'camera', 'minimap', 'controlTips', 'runLatch']],
  ['set.tab.access', ['font', 'captions', 'captionBack', 'flashes', 'gore', 'shake', 'rumble', 'fxCap', 'reducedMotion', 'heSpeaks', 'misleads']],
];
/** A tab's lines; the developer console's only once Ctrl+Alt+Shift+D has revealed it (ui/devReveal.ts). */
const linesOf = (tab: number, s: Settings): readonly Line[] => TABS[tab]![0] === 'set.tab.play' && s.devRevealed > 0.5 ? [...TABS[tab]![1], 'devConsole'] : TABS[tab]![1];
/** What a line does, said on the leaf. */
const NOTE = (id: Line): string => {
  const k = `set.hint.${id}` as Key;
  const note = k in LANGS[0]!.table ? t(k) : '';
  return id === 'brightness' ? `${note}\n${t('set.view.signs')}` : note;
};

/** Fullscreen on or off: the desktop shell's window, or the browser's. */
async function fullscreen(on: boolean): Promise<void> {
  if (desktop) return desktop.setFullscreen(on);
  if (on) await document.documentElement.requestFullscreen?.().catch(() => undefined);
  else if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
}
const isFullscreen = async (): Promise<boolean> => (desktop ? desktop.isFullscreen() : !!document.fullscreenElement);

/** Every change goes to `change` (which applies and keeps it); `back` leaves. `at`: the tab it opens on. The controls are the last tab. */
export function settingsPage(s: Settings, change: (id: SettingId, v: number) => void, back: () => void, saveKeys: () => void = () => undefined, at = 0): Page {
  const resolution = createResolutionSetting();
  const views = createSettingViews(s);
  const controls = createControls(saveKeys, () => s.padSwap > 0.5, (on) => change('padSwap', on ? 1 : 0));
  let open = at;
  const page: Page = {
    wide: 1120,
    high: 690,
    back: () => (controls.cancel() ? page.redraw?.() : back()), // Esc while a key is awaited cancels the wait; the next goes back
    keys: (e) => controls.keys(e, page),
    build(panel) {
      title(panel, t('set.title'));
      tabs(panel, [...TABS.map(([n]) => t(n)), t('set.tab.controls')], open, (i) => ((open = i), controls.leave(), page.redraw?.()), page);
      if (open === TABS.length) return controls.build(panel, page);
      const { split, list } = columns(panel);
      split.classList.add('shown');
      const kicker = t(TABS[open]![0]);
      let first: InspectSpec | undefined;
      const leaf = (row: HTMLElement, id: ViewId, name: string, note: string, own?: number): void => {
        const spec: InspectSpec = { kicker, title: name, art: views.art(id, own), note };
        first ??= spec;
        tagInspect(row, spec);
      };
      const set = (id: SettingId, v: number): void => (change(id, v), views.changed());
      for (const id of linesOf(open, s)) {
        const name = NAME(id);
        if (id === 'resolution') {
          resolution(list, s, set, () => page.redraw?.(), (row, note, scale) => leaf(row, id, name, note, scale));
          continue;
        }
        const names = NAMES[id]?.() ?? (SHOW[id] ? null : [t('val.off'), t('val.on')]);
        const to = (v: number): void => (set(id, v), id === 'language' && page.redraw?.(), undefined); // the page is drawn anew in the language chosen
        const row = names ? (names.length > 2 ? stepper : choice)(list, name, names, Math.round(s[id]), to) : slider(list, name, SETTINGS[id], s[id], to, SHOW[id]!).closest('label')!;
        leaf(row, id, name, NOTE(id));
      }
      if (open === 0) {
        const row = actionButton(list, t('set.fullscreen'), '…', () => void isFullscreen().then((on) => fullscreen(!on)).then(() => setTimeout(label, 300)));
        const right = row.querySelector<HTMLElement>('.act-right')!;
        const label = (): void => void isFullscreen().then((on) => ((right.textContent = `${t(on ? 'val.on' : 'val.off')}  ›`), views.changed()));
        label();
        leaf(row, 'fullscreen', t('set.fullscreen'), t('set.fullscreenHint'));
      }
      createInspector(split, list, first!);
      footer(panel, t('set.footer'), page.back);
    },
  };
  return page;
}
