// With and without the mend, turn about, on one machine: how evenly the worker looks at the pads, and what it costs.
import { app, BrowserWindow, utilityProcess } from 'electron';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const SECONDS = Number(process.env.PACE_SECONDS) || 60;
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const old = here('../../desktop/padWorker.before.js');
const src = readFileSync(here('../../desktop/padWorker.js'), 'utf8');
const before = src.replace("process.env.SDL_MAC_BACKGROUND_APP = '1';", '');
if (before === src) throw new Error('the mend is not in padWorker.js');
writeFileSync(old, before);
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
async function trial(name, file, win) {
  const w = utilityProcess.fork(here('./worker.mjs'), [file], { serviceName: 'pace', stdio: 'inherit' });
  const answer = (type) => new Promise((r) => w.on('message', (m) => m?.type === type && r(m)));
  await answer('ready');
  await sleep(3);
  app.focus({ steal: true }); win.focus();
  await sleep(2);
  const of = () => app.getAppMetrics().find((p) => p.name === 'pace')?.cpu;
  const began = of(); w.postMessage({ type: 'from' });
  await sleep(SECONDS);
  const ended = of();
  const told = answer('pace'); w.postMessage({ type: 'tell' });
  const pace = await told;
  const type = process.platform === 'darwin' ? execFileSync('/usr/bin/lsappinfo', ['list'], { encoding: 'utf8', maxBuffer: 1 << 24 }).match(new RegExp(`pid = ${w.pid} type="([^"]*)"`))?.[1] : '-';
  const cpu = began?.cumulativeCPUUsage !== undefined ? 100 * (ended.cumulativeCPUUsage - began.cumulativeCPUUsage) / SECONDS : ended.percentCPUUsage;
  console.log('PACE', JSON.stringify({ name, macKnowsItAs: type, focused: win.isFocused(), cpuPercent: Number(cpu.toFixed(2)), wakesPerSecond: Math.round(ended.idleWakeupsPerSecond), ...pace, type: undefined }));
  w.kill(); await sleep(2);
}
async function run() {
const win = new BrowserWindow({ width: 1280, height: 720, webPreferences: { backgroundThrottling: false } });
await win.loadURL('data:text/html,<body style="background:%23123"><script>let n=0;const f=()=>{document.body.textContent=n++;requestAnimationFrame(f)};f()</script>');
for (const k of (process.env.PACE_ORDER ?? 'ABBA')) await trial(k === 'A' ? 'before' : 'after', k === 'A' ? old : here('../../desktop/padWorker.js'), win);
rmSync(old, { force: true });
app.exit(0);
}
app.whenReady().then(run).catch((e) => { console.error('PACE FAIL', e); app.exit(1); }); // (not awaited at the top: Electron is not ready until this module has been read)
