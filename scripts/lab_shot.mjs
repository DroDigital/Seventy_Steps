// Pictures of a concept's loop. usage: node lab_shot.mjs <loop> <out dir> <t,t,t> [--overlay file.png] [--lean x,y,k] [--sheet cols] [--raw]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { join, extname } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const a = process.argv.slice(2);
const flag = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const [loop, out, times] = a;
mkdirSync(out, { recursive: true });
const root = new URL('../concepts/lab/', import.meta.url).pathname;
const server = createServer((q, r) => { const f = join(root, new URL(q.url, 'http://x').pathname); if (!existsSync(f) || f.endsWith('/')) return void r.writeHead(404).end(); r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)); });
await new Promise((d) => server.listen(0, '127.0.0.1', d));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => /error/i.test(m.type()) && console.log(m.text()));
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/lab.html?${flag('--query', '')}`);
const ok = await page.evaluate((n) => window.show(n), loop);
if (ok !== 'ok') { console.log(ok); await browser.close(); process.exit(1); }
const lean = flag('--lean', '0.5,0.46,99').split(',').map(Number);
const files = [];
const t0 = Date.now();
for (const t of times.split(',').map(Number)) {
  await page.evaluate(([t, l]) => window.at(t, l), [t, lean]);
  const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
  const f = `${out}/${loop}_${String(t).padStart(5, '0')}.png`;
  writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
  files.push(f);
}
console.log(`${((Date.now() - t0) / files.length / 1000).toFixed(2)} s a frame`);
await browser.close(); server.close();
const over = flag('--overlay', new URL('../concepts/overlay_save.png', import.meta.url).pathname);
if (!a.includes('--raw')) for (const f of files) execFileSync('convert', [f, '-filter', 'point', '-resize', '1280x720', over, '-composite', f]);
const cols = Number(flag('--sheet', '0'));
if (cols) execFileSync('montage', [...files, '-tile', `${cols}x`, '-geometry', '800x450+4+4', '-background', '#333', `${out}/${loop}_sheet.png`]);
