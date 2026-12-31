/**
 * Photographs the title at exact moments (2026-12-28; docs/TITLE.md): the dark before the menu, the opening, the loop behind the menu, its pages, the
 * sinking, and the dark under it where the world is made. The real title runs (src/ui/titleFlow.ts), over work that takes as long as you say, and every
 * clock of the page is let go a frame at a time, so the same moment is the same picture however slowly it is drawn. Needs `npm run dev`.
 *
 *   node tools/title_shots.mjs <out dir> [--url u] [--size 1280x720] [--scale 1] [--takes 4] [--world 3] [--saved] [--web] [--reduced] [--lang de] [--ui 1.5] <moment ...>
 *
 * A moment is a stage and seconds into it, in the order they come:
 *   dark:1.5     so long after the page has opened (`--takes`: how long the work before the menu lasts)
 *   sign:0.2     after the last of the seventy has landed
 *   call:2       (--web, where a browser lets nothing sound) after the finished sign asks for a key
 *   open:1.2     after the menu has opened (--web: a key is pressed)
 *   page:1.0     the menu's second line is chosen (`page2` the third, and so on), so long ago
 *   sink:0.6     the dream is begun, so long ago
 *   down:1.5     so long after we have sunk past it, while the world is made (`--world`: how long that lasts)
 *   line2:0.5    the third line is lit, so long ago (nothing is chosen)
 * With `@x,y` after it (open:12@0.9,0.3) the pointer is moved there, in shares of the window from its top left, before the time to that moment is let go: the eye follows it.
 * The desktop game's title (with its way out) unless `--web`; `--saved`: two journeys kept. Prints when each stage began.
 */

import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: title_shots.mjs <out dir> [--size WxH] [--scale n] [--takes s] [--world s] [--saved] [--web] [--reduced] [--lang l] [--ui n] [--url u] <moment ...>');
const VALUED = ['--url', '--size', '--scale', '--takes', '--world', '--lang', '--ui'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const taken = new Set(VALUED.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const moments = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));
const [width, height] = flag('--size', '1280x720').split('x').map(Number);
const web = args.includes('--web');
const query = new URLSearchParams({ takes: flag('--takes', '4'), world: flag('--world', '3'), ...(args.includes('--saved') && { saved: '1' }), ...(args.includes('--reduced') && { still: '1' }), ...(flag('--lang') && { lang: flag('--lang') }), ...(flag('--ui') && { ui: flag('--ui') }) });

mkdirSync(out, { recursive: true });
const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const { chromium } = pw.chromium ? pw : pw.default;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(flag('--scale', '1')) });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 400)));
page.on('console', (m) => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && console.log('console', m.text().slice(0, 400)));
await page.route((url) => /^\/(audio|music|voice)\//.test(url.pathname), (r) => r.abort()); // (nothing is heard)
if (!web) await page.addInitScript(() => void (window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false }));
await page.goto(`${flag('--url', 'http://localhost:5173')}/tools/title_shots.html?${query}`);
for (let i = 0; ; i++) { // (asked from here: the page's own clocks stand)
  const { ready, failed } = await page.evaluate(() => ({ ready: !!window.lab, failed: window.labError }));
  if (ready) break;
  if (failed || i > 400) throw new Error(failed ?? 'the title never stood ready: is the dev server running?');
  await new Promise((done) => setTimeout(done, 100));
}
for (const [n, moment] of moments.entries()) {
  const [, stage, line, seconds, x, y] = /^([a-z]+?)(\d*):([\d.]+)(?:@([\d.]+),([\d.]+))?$/.exec(moment) ?? [];
  if (!stage) throw new Error(`no such moment: ${moment}`);
  if (x) await page.mouse.move(Number(x) * width, Number(y) * height);
  await page.evaluate(async ([stage, line, seconds, web]) => {
    const l = window.lab;
    if (stage === 'call') {
      await l.until('sign', 0);
      while (!document.querySelector('[data-title-call]')) await l.pass(1 / 30);
      return l.pass(seconds);
    }
    if (!['dark', 'sign'].includes(stage) && l.said.opened === null) {
      if (web) (await l.until('sign', 0.8), l.key());
      if (stage !== 'open') await l.until('open', 2); // (its lines can be chosen by then: a press before that only hurries them)
    }
    if ((stage === 'sink' || stage === 'down') && l.said.chosen === null) {
      if (l.choices().length < 6) (l.click(0), await l.pass(1), l.click(0), await l.pass(1), l.click(0)); // (no journey kept: a new one, in the first slot, at the first depth)
      else l.click(0);
    }
    if (stage === 'page' || stage === 'line') {
      l[stage === 'page' ? 'click' : 'focus'](line === '' ? 1 : Number(line));
      return l.pass(seconds);
    }
    return l.until(stage, seconds);
  }, [stage, line, Number(seconds), web]);
  await page.evaluate(() => window.lab.seen());
  await page.screenshot({ path: `${out}/${String(n).padStart(2, '0')}_${stage}${line}_${seconds}.png` });
}
console.log(JSON.stringify(await page.evaluate(() => window.lab.said)));
await browser.close();
