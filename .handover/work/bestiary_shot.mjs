// node bestiary_shot.mjs <port> <out.png> : the developers' page of every creature, as it opens and after a scroll
const [port, out] = process.argv.slice(2);
const pw = await import('/opt/node-tools/node_modules/playwright/index.js');
const chromium = pw.chromium ?? pw.default.chromium;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && console.log('error', m.text().slice(0, 200)));
await page.goto(`http://localhost:${port}/?bestiary`);
await page.waitForTimeout(60000);
await page.screenshot({ path: out });
await page.mouse.move(640, 400); await page.mouse.wheel(0, 900); await page.waitForTimeout(30000);
await page.screenshot({ path: out.replace('.png', '_2.png') });
await browser.close();
