// swim.mjs <url base> <out.png> --do "<js with l (the lab)>" --then "<js>" [--steps 12] [--ms 33] [--clip x,y,w,h] [--cols 4] [--scale 1] [--query q] [--wait ms]
// The page brought to a state, its clock held, `--then` run, and a picture taken after each step of the clock.
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const pw = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const a = process.argv.slice(2);
const flag = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const [base, out] = a;
const [steps, ms, cols, scale] = [Number(flag('--steps', 12)), Number(flag('--ms', 33)), Number(flag('--cols', 4)), Number(flag('--scale', 1))];
const clip = flag('--clip', '0,0,1280,720').split(',').map(Number);
const browser = await pw.chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: scale });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
await page.route((u) => /^\/(audio|music|voice)\//.test(u.pathname), (r) => r.abort());
await page.route('**/__world.png', (r) => (flag('--world', '') ? r.fulfill({ path: flag('--world', '') }) : r.fulfill({ status: 204, body: '' })));
await page.goto(`${base}/tools/menu_shots.html?${flag('--query', '')}`);
await page.waitForFunction(() => window.labReady || window.labError, null, { timeout: 60000 });
await page.evaluate(`(async (l) => { ${flag('--do', 'await l.paused();')} })(window.lab)`);
await page.waitForTimeout(Number(flag('--wait', 1200)));
const cdp = await page.context().newCDPSession(page);
const tick = (budget) => new Promise((done) => { cdp.once('Emulation.virtualTimeBudgetExpired', done); void cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget }); });
await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pause' });
await page.evaluate(`((l) => { ${flag('--then', "l.press('ArrowDown');")} })(window.lab)`);
const dir = out.replace(/\.png$/, '') + '_frames';
mkdirSync(dir, { recursive: true });
const files = [];
for (let i = 0; i < steps; i++) {
  if (i) await tick(ms);
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3], scale: 1 } });
  const f = `${dir}/${String(i).padStart(3, '0')}.png`;
  writeFileSync(f, Buffer.from(shot.data, 'base64'));
  files.push(f);
}
await browser.close();
execFileSync('montage', [...files, '-tile', `${cols}x`, '-geometry', '+4+4', '-background', '#444', out]);
console.log(out, files.length, 'frames,', ms, 'ms apart');
