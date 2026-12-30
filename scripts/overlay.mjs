// The title's name and menu alone, on nothing: a transparent PNG to lay over a loop. usage: node overlay.mjs <url base> <out.png> [--size 1280x720] [--scale 1] [--new] [--ms 5600]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const a = process.argv.slice(2);
const flag = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const [base, out] = a;
const [width, height] = flag('--size', '1280x720').split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(flag('--scale', '1')) });
await page.goto(`${base}/tools/menu_shots.html${a.includes('--new') ? '?state=new' : ''}`, { waitUntil: 'load' });
await page.waitForFunction(() => window.labReady || window.labError, null, { timeout: 120000 });
await page.evaluate((ms) => window.lab.title(ms), Number(flag('--ms', '5600')));
if (a.includes('--lower')) await page.evaluate(() => { const c = document.querySelector('canvas[aria-label="Seventy Steps"]'); let b = c; while (b && !b.style.top) b = b.parentElement; const top = document.querySelector('.title-lines > button').getBoundingClientRect().top; b.style.transition = 'none'; b.style.top = `${top * 0.62}px`; });
await page.addStyleTag({ content: 'html,body{background:transparent!important}canvas[data-veil]{visibility:hidden!important}' });
await page.evaluate(() => { for (const d of document.body.children) if (d.style?.zIndex === '4') d.style.visibility = 'hidden'; });
await page.screenshot({ path: out, omitBackground: true });
await browser.close();
