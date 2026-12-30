// Where the title's name and menu stand, in percent of the window's height, at every size, with and without a save. usage: name_place.mjs <out.json> [--url u] [--lang l] [--ui n]
import { writeFileSync } from 'node:fs';
const args = process.argv.slice(2);
const flag = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const url = flag('--url', 'http://localhost:5173');
const sizes = flag('--sizes', '640x360,960x540,1024x768,1280x720,1280x800,1366x768,1920x1080,2560x1080,2560x1440').split(',');
const pw = await import(process.env.PLAYWRIGHT_MODULE);
const { chromium } = pw.chromium ? pw : pw.default;
const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const jobs = sizes.flatMap((s) => [[s, false], [s, true]]);
const said = [];
async function one([size, saved]) {
  const [width, height] = size.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
  await page.route((u) => /^\/(audio|music|voice)\//.test(u.pathname), (r) => r.abort());
  await page.addInitScript(() => void (window.desktop = { quit() {}, setFullscreen() {}, isFullscreen: async () => false }));
  const q = new URLSearchParams({ takes: '0.2', ...(saved && { saved: '1' }), ...(flag('--lang') && { lang: flag('--lang') }), ...(flag('--ui') && { ui: flag('--ui') }) });
  await page.goto(`${url}/tools/title_shots.html?${q}`);
  for (let i = 0; !(await page.evaluate(() => !!window.lab || window.labError)); i++) await new Promise((d) => setTimeout(d, 100));
  const r = await page.evaluate(async () => {
    const l = window.lab;
    if (!l) return { error: window.labError };
    await l.until('open', 2.6);
    const menu = document.querySelector('[data-menu]:not([data-ghost])');
    const lines = [...menu.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect());
    const canvas = [...document.querySelectorAll('canvas')].find((c) => c.width === 256 && c.height === 82);
    const c = canvas.getBoundingClientRect();
    // the ink within the name's picture: the letters alone
    const d = canvas.getContext('2d').getImageData(0, 0, 256, 82).data;
    let [top, bottom] = [82, 0];
    for (let y = 0; y < 82; y++) { let n = 0; for (let x = 0; x < 256; x++) if (d[(y * 256 + x) * 4 + 3] > 120) n++; if (n > 3) { top = Math.min(top, y); bottom = y + 1; } }
    const k = c.height / 82;
    return { h: innerHeight, name: [c.top + top * k, c.top + bottom * k], menu: [Math.min(...lines.map((b) => b.top)), Math.max(...lines.map((b) => b.bottom))], wide: c.width / innerWidth };
  });
  await page.close();
  if (r.error) return console.log(size, saved, r.error);
  const p = (v) => +((100 * v) / r.h).toFixed(1);
  said.push({ size, saved, name: r.name.map(p), menu: r.menu.map(p), above: p(r.name[0]), between: p(r.menu[0] - r.name[1]), below: p(r.h - r.menu[1]), middle: p((r.name[0] + r.name[1]) / 2), whole: p((r.name[0] + r.menu[1]) / 2) });
}
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await one(jobs.shift()); }));
await browser.close();
said.sort((a, b) => sizes.indexOf(a.size) - sizes.indexOf(b.size) || a.saved - b.saved);
for (const s of said) console.log(`${s.size.padEnd(10)} ${s.saved ? 'a save ' : 'no save'} name ${s.name.join('-').padEnd(10)} menu ${s.menu.join('-').padEnd(10)} above ${s.above} between ${s.between} below ${s.below} | middle of the two together ${s.whole}`);
writeFileSync(args[0], JSON.stringify(said));
