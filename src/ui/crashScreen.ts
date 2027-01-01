/**
 * When the dream breaks (playtest round 12): the graphics cannot start (no WebGL2), the graphics
 * context is lost (a driver reset, the GPU taken away), or a frame throws. Instead of freezing on
 * black, the game saves what it can and says what happened, with a way back in (and, in the desktop
 * shell, out). Plain DOM, dependent on nothing that may itself have broken: the menus' look (2026-12-24) is said again here, with
 * their faces by name and the system's behind them.
 */

import { t } from '../core/i18n';
import type { Key } from '../data/lang';
import { crashReport } from './crashLog';
import { ABYSS_GROUND } from '../data/abyss';
import { desktop } from './desktop';
import { DISPLAY, SERIF } from './hudKit';
import { LIT_WORDS, pool, runningThread, threadMoves } from './lightLook';

export type CrashKind = 'webgl' | 'lost' | 'error';

const WORDS: Record<CrashKind, { title: Key; line: Key }> = {
  webgl: { title: 'crash.webgl.title', line: 'crash.webgl.line' },
  lost: { title: 'crash.lost.title', line: 'crash.lost.line' },
  error: { title: 'crash.error.title', line: 'crash.error.line' },
};

const LOOK = `${threadMoves('crash-thread')}
.crash{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:${ABYSS_GROUND};color:#d2ccc0;font:18px/1.6 ${SERIF};text-align:center}
.crash>div{isolation:isolate;zoom:var(--ui,1);width:min(640px,calc(88vw/var(--ui,1)))}
.crash h1{margin:0;font:400 38px/1.15 ${DISPLAY};letter-spacing:1.4px;color:#f3eee2;text-shadow:0 0 34px #9a83cc55}
.crash .rule{height:1px;margin:20px 0 22px;background:linear-gradient(90deg,transparent,#9a83cc99 50%,transparent)}
.crash .says{margin-bottom:12px;text-wrap:balance}
.crash .detail{margin-top:16px;font:13px/1.5 ui-monospace,Consolas,Menlo,monospace;color:#8f887c;word-break:break-word}
.crash .ways{display:flex;flex-direction:column;align-items:center;margin-top:30px}
.crash button{position:relative;width:330px;padding:9px 20px;border:0;font:inherit;font-size:19px;letter-spacing:.3px;color:#d2ccc0;background:none;outline:none;cursor:pointer;transition:color .42s ease}
.crash button:hover,.crash button:focus{color:#f3eee2;text-shadow:${LIT_WORDS};transition-duration:.14s}
.crash button::before{content:'';position:absolute;inset:0;z-index:-1;background:${pool()};opacity:0;transition:opacity .3s ease}
.crash button::after{content:'';position:absolute;left:50%;bottom:3px;width:190px;margin-left:-95px;opacity:0;transition:opacity .3s ease;${runningThread('crash-thread')}}
.crash button:focus::before,.crash button:focus::after{opacity:1}
.crash button:disabled{color:#8f887c}`;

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
  document.getElementById('startup')?.remove(); // (nothing is being made ready any more: ui/ready.ts)
  const w = WORDS[kind];
  let report = crashReport(kind, detail);
  const root = document.createElement('div');
  root.setAttribute('role', 'alertdialog');
  root.className = 'crash';
  const look = document.createElement('style');
  look.textContent = LOOK;
  const panel = document.createElement('div');
  const put = (tag: string, kind: string, text = ''): HTMLElement => {
    const n = document.createElement(tag);
    [n.className, n.textContent] = [kind, text];
    panel.append(n);
    return n;
  };
  put('h1', '', t(w.title));
  put('div', 'rule');
  const line = put('div', 'says', t(w.line));
  if (detail) put('div', 'detail', detail.slice(0, 300));
  const row = put('div', 'ways');
  const add = (label: string, run: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', run);
    b.addEventListener('mouseenter', () => b.focus());
    row.append(b);
    return b;
  };
  root.addEventListener('keydown', (e) => { // the arrows go up and down its choices, as in a menu
    const by = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0;
    const all = [...row.querySelectorAll('button')];
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (by && at >= 0) all[(at + by + all.length) % all.length].focus();
  });
  const again = add(t('crash.again'), () => void (location.href = location.pathname));
  const copy = add(t('crash.copy'), () => void navigator.clipboard?.writeText(report).then(() => (copy.textContent = t('crash.copied')), () => (copy.textContent = t('crash.copyFail'))));
  if (desktop?.openLogs) add(t('crash.logs'), () => void desktop!.openLogs!());
  if (desktop) add(t('crash.quit'), () => void desktop!.quit());
  root.append(look, panel);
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
  say.className = 'says';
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
