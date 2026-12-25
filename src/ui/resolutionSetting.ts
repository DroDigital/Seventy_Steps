/** Standard retro resolutions, with sharper pictures kept behind an explicit, warned choice. */

import { t } from '../core/i18n';
import { HIGH_RESOLUTIONS, RENDER, SETTINGS } from '../data/tuning';
import { actionButton, box, button, slider } from './menuParts';
import type { SettingId, Settings } from './settings';

const picture = (scale: number): string => `${Math.round(RENDER.width * scale)}×${Math.round(RENDER.height * scale)}`;
let nextId = 0;

/** What the page does with each line of it: `note` said on the leaf, beside the picture at `scale` (none: the one in use). */
export type ResolutionLine = (row: HTMLElement, note: string, scale?: number) => void;

/** One disclosure per settings page; rebuilding it keeps whether the player opened the optional choices. */
export function createResolutionSetting(): (parent: HTMLElement, settings: Settings, change: (id: SettingId, value: number) => void, redraw: () => void, line: ResolutionLine) => void {
  let expanded = false;
  const id = `higher-resolutions-${++nextId}`;
  return (parent, settings, change, redraw, line) => {
    const standard = SETTINGS.resolution[1];
    const higher = settings.resolution > standard;
    const choose = (scale: number): void => {
      change('resolution', scale);
      redraw();
    };
    if (higher) line(button(parent, t('set.resolutionActive', { resolution: picture(settings.resolution) }), () => choose(SETTINGS.resolution[3]), true, '', t('set.resolutionRestore')), t('set.hint.resolution'));
    else line(slider(parent, t('set.resolution'), SETTINGS.resolution, settings.resolution, (value) => change('resolution', value), picture).closest('label')!, t('set.hint.resolution'));
    const more = actionButton(parent, t('set.resolutionHigher'), expanded ? '▾' : '›', () => { expanded = !expanded; redraw(); });
    more.setAttribute('aria-expanded', String(expanded));
    more.setAttribute('aria-controls', id);
    line(more, t('set.resolutionWarning'));
    const choices = box(parent, '');
    choices.id = id;
    choices.hidden = !expanded;
    const warning = (within: HTMLElement): void => {
      const text = box(within, 'fine caution', t('set.resolutionWarning'), 'p');
      text.setAttribute('role', 'alert');
    };
    if (expanded) {
      warning(choices);
      for (const scale of HIGH_RESOLUTIONS) {
        const option = button(choices, t('set.resolutionUse', { resolution: picture(scale) }), () => choose(scale));
        option.setAttribute('aria-pressed', String(settings.resolution === scale));
        line(option, t('set.resolutionWarning'), scale);
      }
    } else if (higher) warning(parent); // the active override remains explained even with its choices collapsed
  };
}
