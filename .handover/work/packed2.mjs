import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const out = '/tmp/claude-0/s/094454384426/scratchpad/runtime/packed'; mkdirSync(out, { recursive: true });
const e = spawn('node_modules/electron/dist/electron', ['.', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--remote-debugging-port=9444'], { stdio: 'inherit' });
try {
  let b; for (let i = 0; i < 60 && !b; i++) { await new Promise((r) => setTimeout(r, 1000)); b = await chromium.connectOverCDP('http://127.0.0.1:9444').catch(() => null); }
  const p = b.contexts()[0].pages()[0];
  p.on('console', (m) => ['warning', 'error'].includes(m.type()) && console.log('page:', m.text().slice(0, 200)));
  const asked = new Map(); p.on('response', (r) => r.url().includes('textures/') && asked.set(r.url().split('/').slice(-2).join('/'), `${r.status()} ${r.headers()['content-type']}`));
  await p.evaluate(() => { location.href = 'app://seventy-steps/?spawn=deep_one&fresh&debug'; });
  await p.waitForFunction(() => window.game && window.creatures?.models?.stats, null, { timeout: 400000, polling: 2000 });
  await p.waitForFunction(() => window.creatures.models.stats.making === 0, null, { timeout: 200000, polling: 1000 });
  const at = () => p.evaluate(() => window.game.tick ?? window.game.time ?? 0);
  for (let i = 0; i < 9; i++) { await p.waitForTimeout(20000); await p.screenshot({ path: `${out}/game${i}.png`, timeout: 120000 }); console.log(i, await at()); }
  console.log('pictures', [...asked]);
  console.log(await p.evaluate(() => JSON.stringify(window.creatures.models.stats).slice(0, 300)));
} catch (x) { console.log('FAILED', String(x).slice(0, 400)); } finally { e.kill('SIGKILL'); }
process.exit(0);
