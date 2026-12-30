// Films the title from the moment the page opens: a still every --every ms for --secs s, at real time. Usage: node film_title.mjs <out> <url> [--size WxH] [--secs n] [--every ms] [--from ms] [--save 1|0] [--scale n] [--key ms]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const a = process.argv.slice(2);
const flag = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const [out, url] = a;
mkdirSync(out, { recursive: true });
const [w, h] = flag('--size', '1280x720').split('x').map(Number);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(flag('--scale', '1')) });
const said = [];
page.on('console', (m) => said.push(`${m.type()}: ${m.text()}`));
page.on('pageerror', (e) => said.push(`PAGEERROR ${e.message}`));
const t0 = Date.now();
await page.goto(url, { waitUntil: 'commit' });
const [secs, every, from] = [Number(flag('--secs', '14')), Number(flag('--every', '500')), Number(flag('--from', '0'))];
const times = [];
for (let k = 0; from + k * every <= secs * 1000; k++) {
  const at = from + k * every;
  const wait = at - (Date.now() - t0);
  if (wait > 0) await page.waitForTimeout(wait);
  const t = Date.now() - t0;
  await page.screenshot({ path: `${out}/${String(t).padStart(6, '0')}.png` });
  times.push(t);
}
writeFileSync(`${out}/log.txt`, `${times.join(' ')}\n${said.join('\n')}\n`);
await browser.close();
console.log(times.length, 'stills', times.slice(0, 6).join(' '), '...', times.at(-1), said.filter((s) => /error/i.test(s)).slice(0, 5));
