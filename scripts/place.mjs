// Where the logo and the menu's lines stand on the title, at several window sizes, with and without a save. usage: node place.mjs <url base> <out dir>
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const [base, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const sizes = ['1280x720', '1920x1080', '1280x800', '2560x1080', '1024x768', '960x540', '640x360'];
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const rows = await Promise.all([0, 1].map(async (saved) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  await page.goto(`${base}/tools/menu_shots.html${saved ? '' : '?state=new'}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.labReady || window.labError, null, { timeout: 120000 });
  const made = [];
  await page.evaluate(() => window.lab.title(5600));
  for (const s of sizes) {
    const [width, height] = s.split('x').map(Number);
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(900);
    made.push(await page.evaluate(([saved, s]) => {
      const c = document.querySelector('canvas[aria-label="Seventy Steps"]').getBoundingClientRect();
      const lines = [...document.querySelectorAll('.title-lines > button')].map((b) => b.getBoundingClientRect());
      const H = innerHeight;
      const pct = (v) => +(100 * v / H).toFixed(1);
      return { saved, s, logoTop: pct(c.top + c.height * 7 / 82), logoBottom: pct(c.top + c.height * 74 / 82), logoWide: Math.round(c.width), menuTop: pct(lines[0].top), menuBottom: pct(lines.at(-1).bottom), lines: lines.length };
    }, [saved, s]));
    await page.screenshot({ path: `${out}/${saved ? 'save' : 'new'}_${s}.png` });
  }
  await ctx.close();
  return made;
}));
for (const r of rows.flat()) console.log(JSON.stringify(r));
await browser.close();
