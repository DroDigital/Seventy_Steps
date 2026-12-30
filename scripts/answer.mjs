// One loop answering a choice: the same moment, the seconds since the choice running. usage: node answer.mjs <loop> <out.png> <t> <x,y> <k,k,k>
import { createRequire } from 'node:module';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { join, extname, dirname } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const [loop, out, t, xy, ks] = process.argv.slice(2);
mkdirSync(dirname(out), { recursive: true });
const root = new URL('../concepts/lab/', import.meta.url).pathname;
const server = createServer((q, r) => { const f = join(root, new URL(q.url, 'http://x').pathname); if (!existsSync(f) || f.endsWith('/')) return void r.writeHead(404).end(); r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)); });
await new Promise((d) => server.listen(0, '127.0.0.1', d));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(`http://127.0.0.1:${server.address().port}/lab.html`);
await page.evaluate((n) => window.show(n), loop);
const files = [];
for (const k of ks.split(',').map(Number)) {
  await page.evaluate(([t, l]) => window.at(t, l), [Number(t) + k, [...xy.split(',').map(Number), k]]);
  const f = `${out}.${k}.png`;
  writeFileSync(f, Buffer.from((await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'))).split(',')[1], 'base64'));
  execFileSync('convert', [f, '-filter', 'point', '-resize', '1280x720', new URL('../concepts/overlay_low.png', import.meta.url).pathname, '-composite', f]);
  files.push(f);
}
await browser.close(); server.close();
execFileSync('montage', [...files, '-tile', '3x', '-geometry', '848x477+4+4', '-background', '#333', out]);
