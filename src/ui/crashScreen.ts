/**
 * When the dream breaks (playtest round 12): the graphics cannot start (no WebGL2), the graphics
 * context is lost (a driver reset, the GPU taken away), or a frame throws. Instead of freezing on
 * black, the game saves what it can and says what happened, with a way back in (and, in the desktop
 * shell, out). Plain DOM, dependent on nothing that may itself have broken.
 */

import { t } from '../core/i18n';
import type { Key } from '../data/lang';
import { crashReport } from './crashLog';
import { desktop } from './desktop';

export type CrashKind = 'webgl' | 'lost' | 'error';

const WORDS: Record<CrashKind, { title: Key; line: Key }> = {
  webgl: { title: 'crash.webgl.title', line: 'crash.webgl.line' },
  lost: { title: 'crash.lost.title', line: 'crash.lost.line' },
  error: { title: 'crash.error.title', line: 'crash.error.line' },
};

let shown = false;

/** Shows the crash screen once; `detail` (an error's message) is printed small beneath. */
export function showCrash(kind: CrashKind, detail?: string): void {
  if (shown) return;
  shown = true;
  try {
    document.exitPointerLock?.();
  } catch {
    // Nothing held.
  }
  const w = WORDS[kind];
  let report = crashReport(kind, detail);
  const root = document.createElement('div');
  root.setAttribute('role', 'alertdialog');
  root.style.cssText =
    'position:fixed;inset:0;z-index:50;background:#050506;color:#d9d0b8;display:flex;align-items:center;justify-content:center;font:16px/1.7 "Iowan Old Style",Palatino,"Book Antiqua",Georgia,serif;text-align:center';
  const panel = document.createElement('div');
  panel.style.cssText = 'max-width:560px;padding:24px';
  const title = document.createElement('div');
  title.textContent = t(w.title);
  title.style.cssText = 'font-size:24px;letter-spacing:8px;margin-bottom:20px';
  const line = document.createElement('div');
  line.textContent = t(w.line);
  line.style.cssText = 'opacity:.8';
  panel.append(title, line);
  if (detail) {
    const d = document.createElement('div');
    d.textContent = detail.slice(0, 300);
    d.style.cssText = 'font:11px monospace;opacity:.35;margin-top:14px;word-break:break-word';
    panel.append(d);
  }
  const row = document.createElement('div');
  row.style.cssText = 'margin-top:28px';
  const add = (label: string, run: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'margin:0 8px;padding:6px 18px;font:inherit;letter-spacing:2px;color:#d9d0b8;background:#141416;border:1px solid #d9d0b855;cursor:pointer';
    b.addEventListener('click', run);
    row.append(b);
    return b;
  };
  const again = add(t('crash.again'), () => void (location.href = location.pathname));
  const copy = add(t('crash.copy'), () => void navigator.clipboard?.writeText(report).then(() => (copy.textContent = t('crash.copied')), () => (copy.textContent = t('crash.copyFail'))));
  if (desktop?.openLogs) add(t('crash.logs'), () => void desktop!.openLogs!());
  if (desktop) add(t('crash.quit'), () => void desktop!.quit());
  panel.append(row);
  root.append(panel);
  document.body.append(root);
  again.focus();
  const asked = desktop?.graphics?.().catch(() => null) ?? Promise.resolve(null);
  void asked.then((g) => {
    if (g) report = crashReport(kind, detail, g.report);
    void desktop?.writeLog?.(report); // kept as a file in the shell's logs folder, whatever the player does next
    if (!g || kind === 'error') return;
    void desktop?.graphicsLost?.().catch(() => undefined); // asked after what draws, so its answer is what this start drew with
    if (g.name && g.next) offerRenderer(line, again, g.name, g.next, !!g.auto);
  });
}

const AUTO_S = 6; // the seconds before a renderer that never held here is left for the next by itself

/**
 * 2026-11-30: a picture lost (or never begun) in the shell on Windows: wake with another of ANGLE's backends (desktop/graphics.js).
 * 2026-12-01: where the renderer never held on this computer, the screen wakes with the next by itself, counting down on its
 * button, so no player is made to crash and click through each; any other choice on the screen stops the count.
 */
function offerRenderer(line: HTMLElement, again: HTMLButtonElement, name: string, next: string, auto: boolean): void {
  const say = document.createElement('div');
  say.textContent = t(auto ? 'crash.renderer.auto' : 'crash.renderer.line', { name, next });
  say.style.cssText = 'opacity:.8;margin-top:12px';
  line.after(say);
  const b = again.cloneNode() as HTMLButtonElement;
  const label = t('crash.renderer.try', { next });
  b.textContent = label;
  let left = auto ? AUTO_S : 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const wake = (): void => {
    clearInterval(timer);
    left = 0;
    b.disabled = true;
    b.textContent = t('crash.renderer.waking');
    void desktop?.tryRenderer?.();
  };
  b.addEventListener('click', wake);
  again.after(b);
  if (!auto) return;
  b.textContent = t('crash.renderer.in', { next, n: left });
  timer = setInterval(() => (--left > 0 ? (b.textContent = t('crash.renderer.in', { next, n: left })) : wake()), 1000);
  b.parentElement?.addEventListener('click', (e) => {
    if (e.target === b || left <= 0) return;
    clearInterval(timer);
    left = 0;
    b.textContent = label;
  });
  b.focus();
}
