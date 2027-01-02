/**
 * The controls, on the last tab of the settings (split from menuPages.ts on 2026-12-23): every act with its key and the pad's button, in three
 * groups. A line that can be given another key is chosen, and the next key pressed is its own; what is fixed (the mouse's buttons, the look,
 * the menus' own key) stands among them, dimmer, and cannot be chosen. Under them the keys put back, the last change undone, A and B
 * exchanged and the triggers calibrated.
 */

import { DEFAULT_KEYS, keyLayout, keyName, rebind, swapOf, type Action, type KeyLayout } from '../core/bindings';
import { t } from '../core/i18n';
import { calibratePadTriggers, padReport } from '../core/pads';
import type { Key } from '../data/lang';
import { keyGlyph, padCap, type Act } from './glyphs';
import type { Page } from './menuKit';
import { box, button, el, fades, footer, toggle } from './menuParts';

const NAMED = (a: Action): string => t(`ctl.${a}` as Key);
type Fixed = readonly [name: Key, key: Act | Key, pad: Act | Key];
/** What cannot be rebound: the mouse's buttons, looking, and the menus' own key. */
const LIGHT: Fixed = ['arms.light', 'light', 'light'];
const HEAVY: Fixed = ['arms.heavy', 'heavy', 'heavy'];
const BLOCK: Fixed = ['ctl.block', 'block', 'block'];
const PARRY: Fixed = ['ctl.parry', 'parry', 'parry'];
const LOOK: Fixed = ['ctl.fixed.look', 'ctl.fixed.look.keys', 'ctl.fixed.look.pad'];
const SWITCH: Fixed = ['ctl.fixed.switch', 'ctl.fixed.switch.keys', 'ctl.fixed.switch.pad'];
const PAUSE: Fixed = ['ctl.fixed.pause', 'pause', 'pause'];
/** The acts in their three groups. */
const GROUPS: readonly (readonly [Key, readonly (Action | Fixed)[]])[] = [
  ['tip.head.walk', ['forward', 'back', 'left', 'right', 'dodge', 'mount', LOOK]],
  ['tip.head.strike', [LIGHT, HEAVY, BLOCK, PARRY, 'lock', SWITCH, 'shoot', 'reload']],
  ['ctl.group.self', ['throw', 'salt', 'coat', 'nextCoat', 'pour', 'oil', 'heal', 'item', 'interact', 'map', 'journal', PAUSE]],
];

export interface Controls {
  build(panel: HTMLElement, page: Page): void;
  /** A key pressed while one is awaited is the act's. */
  keys(e: KeyboardEvent, page: Page): void;
  /** Stops waiting for a key; whether it was. */
  cancel(): boolean;
  /** The tab was left: what the last change did is no longer said. */
  leave(): void;
}

/** `save` keeps the keys; `swapped` and `swap`: A and B read the other way round. */
export function createControls(save: () => void, swapped: () => boolean, swap: (on: boolean) => void): Controls {
  let waiting: Action | null = null;
  let refused = false; // the last key pressed was one that cannot be taken
  let previous: KeyLayout | null = null; // the keys as they were before the last change, for Undo (2026-12-08)
  let said: string | null = null; // what the last change did to another action, or how the triggers' calibration went, said in the foot
  const put = (layout: Readonly<KeyLayout>, was: KeyLayout | null): void => {
    Object.assign(keyLayout, layout);
    [previous, said] = [was, null];
    save();
  };
  const cap = (row: HTMLElement, what: Act | Key, pad: boolean): void => {
    if (what.includes('.')) return void box(row, 'way', t(what as Key), 'span'); // a way of moving something, not a button
    if (!pad) return void box(row, '', keyGlyph(what as Act), 'kbd');
    const [button, how] = padCap(what as Act);
    const k = box(row, 'pad', button, 'kbd');
    if (how) el(k, 'i', how);
  };
  return {
    cancel: () => {
      const was = waiting !== null;
      [waiting, refused] = [null, false];
      return was;
    },
    leave: () => void ([waiting, refused, said] = [null, false, null]),
    keys(e, page) {
      if (!waiting || e.repeat || e.code === 'Escape') return;
      e.preventDefault();
      const other = swapOf(keyLayout, waiting, e.code);
      const before = { ...keyLayout };
      refused = !rebind(keyLayout, waiting, e.code);
      if (!refused) {
        previous = before;
        said = other ? t('ctl.took', { action: NAMED(other), key: keyName(keyLayout[other]) }) : null; // a key another action held went to it, unasked
        save();
      }
      waiting = null;
      page.redraw?.();
    },
    build(panel, page) {
      const body = box(panel, 'scroll');
      fades(body);
      const grid = box(body, 'binds');
      grid.dataset.grid = '';
      for (const [name, acts] of GROUPS) {
        const group = box(grid, 'bind-group');
        box(group, 'bind-head kicker', t(name));
        for (const act of acts) {
          if (typeof act !== 'string') {
            const row = box(group, 'bind fixed');
            el(row, 'span', t(act[0]));
            cap(row, act[1], false);
            cap(row, act[2], true);
            continue;
          }
          const row = button(group, '', () => ([waiting, refused, said] = [act, false, null], page.redraw?.()));
          row.classList.add('bind');
          el(row, 'span', NAMED(act));
          const moves = act === 'forward' || act === 'back' || act === 'left' || act === 'right';
          if (waiting === act) {
            row.classList.add('waits');
            box(row, '', '…', 'kbd');
          } else box(row, '', keyName(keyLayout[act]), 'kbd');
          cap(row, moves ? 'ctl.stick' : act, true);
        }
      }
      const tools = box(body, 'bind-tools');
      tools.dataset.grid = '';
      const tag = (text: string, run: () => void, ok = true, hint = ''): void => button(tools, text, () => (run(), page.redraw?.()), ok, hint).classList.add('tag');
      tag(t('ctl.reset'), () => put(DEFAULT_KEYS, { ...keyLayout }));
      tag(t('ctl.undo'), () => previous && put(previous, null), previous !== null, t('ctl.undoHint')); // (2026-12-08: the only way back from one wrong key was to reset all fifteen)
      tag(t('ctl.calibrateTriggers'), () => (said = t(calibratePadTriggers() ? 'ctl.calibrateTriggersDone' : 'ctl.calibrateTriggersNone')), true, t('ctl.calibrateTriggersHint'));
      toggle(tools, t('set.padSwap'), swapped(), (v) => swap(v > 0.5), t('val.off'), t('val.on'), t('ctl.swapHint'));
      box(tools, 'fine', t('ctl.padReport', { report: padReport() || t('ctl.padNone') }));
      footer(panel, refused ? t('ctl.refused') : waiting ? t('ctl.waiting', { action: NAMED(waiting) }) : said ?? t('ctl.choose'), page.back);
    },
  };
}
