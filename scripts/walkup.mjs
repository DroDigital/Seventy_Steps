// walkup.mjs <url base> <out.png> <gate id> ... : each gate as one walks up to it and in (a row a gate), as the game's camera has it
import { writeFileSync } from 'node:fs';
const [base, out, ...gates] = process.argv.slice(2);
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 600)));
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|404/.test(m.text()) && console.log(m.type(), m.text().slice(0, 900)));
await page.goto(`${base}/tools/gates/studio.html`);
await page.waitForFunction(() => window.studioReady, null, { timeout: 120_000 });
const ease = (u) => u * u * (3 - 2 * u);
const at = (a) => ({ view: [a + 4.4, 0.55, 2.35, a - 3, 0, 1.75], me: [a, 0] });
const moments = [
  { name: '12 m', ...at(12) }, { name: '5 m', ...at(5) }, { name: '2 m', ...at(2) }, { name: 'step in', ...at(0.6) },
  ...[0.3, 0.6, 0.9, 1.15].map((t) => ({ name: `in ${t} s`, ...at(0.6 - 1.9 * ease(t / 1.2)), flare: `in:${t}` })),
];
const shots = [];
for (const gate of gates) for (const m of moments) shots.push({ name: `${gate} ${m.name}`, url: await page.evaluate((s) => window.studio.shoot(s), { gate, view: m.view, me: m.me, flare: m.flare, warm: 3, scale: 1 }) });
const [cols, w] = [4, 640];
const url = await page.evaluate(async ({ shots, cols, w }) => {
  const h = Math.round((w * 9) / 16);
  const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(shots.length / cols) * h });
  const ctx = sheet.getContext('2d');
  for (const [i, s] of shots.entries()) {
    const img = new Image(); img.src = s.url; await img.decode();
    const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h];
    ctx.drawImage(img, x, y, w, h);
    ctx.font = '13px monospace'; ctx.fillStyle = '#ff0'; ctx.fillText(s.name, x + 6, y + 15);
  }
  return sheet.toDataURL('image/png');
}, { shots, cols, w });
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
console.log(out);
await browser.close();
