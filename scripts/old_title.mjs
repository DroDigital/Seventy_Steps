// The old title as it stood once it had opened: its picture at double scale, and where the name's letters and the menu stand. usage: old_title.mjs <url> <out dir> [--sizes a,b] [--film] [--scale 2]
import { mkdirSync, readFileSync } from 'node:fs';
const args = process.argv.slice(2);
const flag = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const [url, out] = args;
mkdirSync(out, { recursive: true });
const pw = await import(process.env.PLAYWRIGHT_MODULE);
const { chromium } = pw.chromium ? pw : pw.default;
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const save = readFileSync('/tmp/claude-0/s/063095132402/scratchpad/phase/save.json', 'utf8');
const jobs = flag('--sizes', '1280x720,1280x800,1024x768,960x540,640x360').split(',').flatMap((s) => [[s, false], [s, true]]);
const said = [];
async function one([size, saved]) {
  const [width, height] = size.split('x').map(Number);
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(flag('--scale', '1')) })).newPage();
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
  await page.route((u) => /^\/(audio|music|voice)\//.test(u.pathname), (r) => r.abort());
  await page.addInitScript(() => void (window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false }));
  if (saved) await page.addInitScript((s) => { for (const [k, v] of Object.entries(JSON.parse(s))) localStorage.setItem(k, v); }, save);
  await page.goto(url);
  for (let i = 0; i < 300 && !(await page.evaluate(() => { const b = document.querySelector('[data-menu] button[data-title-new-game]'); return !!b && b.getBoundingClientRect().width > 0; })); i++) await new Promise((d) => setTimeout(d, 100));
  await page.waitForTimeout(Number(flag('--wait', '9000')));
  const r = await page.evaluate(() => {
    const menu = document.querySelector('[data-menu]:not([data-ghost])');
    const lines = [...menu.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect());
    const canvas = [...document.querySelectorAll('canvas')].find((c) => c.width === 256 && c.height === 82);
    const c = canvas.getBoundingClientRect();
    const d = canvas.getContext('2d').getImageData(0, 0, 256, 82).data;
    const ink = (y) => { let n = 0; for (let x = 0; x < 256; x++) if (d[(y * 256 + x) * 4 + 3] > 120) n++; return n; };
    let [top, bottom] = [82, 0];
    for (let y = 0; y < 82; y++) if (ink(y) > 24) { top = Math.min(top, y); bottom = y + 1; } // (more than the small sign has: the letters)
    const k = c.height / 82;
    return { h: innerHeight, name: [c.top + top * k, c.top + bottom * k], menu: [Math.min(...lines.map((b) => b.top)), Math.max(...lines.map((b) => b.bottom))], lines: lines.length };
  });
  const p = (v) => +((100 * v) / r.h).toFixed(1);
  said.push([size, saved, `${size.padEnd(9)} ${saved ? 'a save ' : 'no save'} letters ${r.name.map(p).join(' to ')} (${r.name.map(Math.round).join('-')} px) menu ${r.menu.map(p).join(' to ')} | above ${p(r.name[0])} between ${p(r.menu[0] - r.name[1])} below ${p(r.h - r.menu[1])} | ${r.lines} lines`]);
  await page.screenshot({ path: `${out}/${size}_${saved ? 'save' : 'none'}.png` });
  await page.close();
}
await Promise.all([0, 1].map(async () => { while (jobs.length) await one(jobs.shift()); }));
await browser.close();
console.log(said.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : a[1] - b[1])).map((s) => s[2]).join('\n'));
