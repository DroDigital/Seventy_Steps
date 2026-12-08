/**
 * The way the shell draws (2026-11-30: on a Radeon RX 9070 XT the picture was lost as the world was first drawn, on ANGLE's
 * Direct3D 11, Chromium's choice on Windows, and "Wake again" only lost it again). On Windows the player may wake with another
 * of ANGLE's backends from the crash screen (ui/crashScreen.ts); the choice is kept in `graphics.json` and set before the app
 * is ready. A choice is on trial until the page says the world has been drawn for a while (`desktop:graphics-held`): a start
 * on trial that ended in no clean quit (the GPU process could not start on it, the app died) goes back to Chromium's own next
 * time, so no choice can leave the game unable to open. A `--use-angle` on the command line (a launch option) always wins.
 * Chromium's blocking of WebGL for a page whose GPU process reset is turned off, so waking again can draw again, and the GPU
 * process's deaths are kept for the crash report with the driver's version.
 *
 * 2026-12-01 (the same player: Direct3D 12 lost it too, and only Vulkan held, after a crash and a click each): a card known
 * to lose the picture on Chromium's own starts on the renderer that holds on it from its first start (`CARDS`: the shell
 * looks at the GPU once the app is ready and, for one of them, starts again on it before a window opens; `settle`). Vulkan
 * is tried second, as it shares nothing of Direct3D 11's path, where Direct3D 12 (D3D11on12) still runs ANGLE's D3D11
 * renderer. A renderer that loses the picture before it has ever held here is marked (`lost`), is passed over, and the crash
 * screen wakes with the next by itself (`auto`), which a quit from the crash screen does too.
 */

import { readFileSync } from 'node:fs';

/** ANGLE's backends a player may wake with, by platform; the first is Chromium's own (no switch is set for it). */
const RENDERERS = { win32: ['d3d11', 'vulkan', 'd3d11on12', 'gl'] };
const NAMES = { d3d11: 'Direct3D 11', d3d11on12: 'Direct3D 12', vulkan: 'Vulkan', gl: 'OpenGL' };
/** Cards that lose the picture on Chromium's own and hold on another, by PCI ids: AMD's Navi 48 (RX 9070, 9070 XT, 9070 GRE, AI PRO R9700) and Navi 44 (RX 9060 XT). */
const CARDS = [{ vendor: 0x1002, devices: [0x7550, 0x7551, 0x7590], renderer: 'vulkan', why: 'AMD Radeon RX 9000 (RDNA 4)' }];
const LOOK_MS = 1500; // the most a first start waits to learn its GPU
const DEATHS = 5; // the GPU process's last deaths, kept for a report

export const renderersOf = (platform) => RENDERERS[platform] ?? [];
export const rendererName = (id) => NAMES[id] ?? String(id);

/** The one after `id` on the platform that has not lost the picture here, round to the first; any after it if all have; none where there is no choice. */
export function nextRenderer(id, platform, lost = []) {
  const list = renderersOf(platform);
  const at = list.indexOf(id);
  const after = list.map((_, i) => list[(at + 1 + i) % list.length]).filter((r) => r !== id);
  return after.find((r) => !lost.includes(r)) ?? after[0] ?? null;
}

/** The renderer a card starts on, and why; null for any other card. */
export function cardRenderer(gpu, platform) {
  const card = gpu && CARDS.find((c) => c.vendor === gpu.vendorId && c.devices.includes(gpu.deviceId));
  return card && renderersOf(platform).includes(card.renderer) ? { renderer: card.renderer, why: card.why } : null;
}

/** The kept file's text, read into what it says (any of it broken or not the platform's is left out). */
export function readKept(text, platform) {
  const list = renderersOf(platform);
  /** @type {any} */
  let kept = null;
  try {
    kept = JSON.parse(text ?? '');
  } catch {
    // None kept, or broken.
  }
  if (!kept || typeof kept !== 'object') kept = {};
  const renderer = list.includes(kept.renderer) ? kept.renderer : null;
  const lost = [...new Set([...(Array.isArray(kept.lost) ? kept.lost : []), kept.failed].filter((r) => list.includes(r)))]; // (`failed`: a trial left, as 2026-11-30 kept it)
  const trial = kept.trial === 'chosen' || kept.trial === 'starting' ? kept.trial : null;
  const held = !!renderer && !trial && (kept.held === true || renderer !== list[0]); // another than Chromium's own, kept with no trial, was kept by holding
  return { renderer, held, trial, lost, why: typeof kept.why === 'string' ? kept.why : null };
}

/** The file's form: only what is so. */
const shape = (data) => {
  const { renderer, held, trial, lost, why } = data;
  return { renderer, ...(held && { held: true }), ...(trial && { trial }), ...(lost?.length && { lost }), ...(why && { why }) };
};

/**
 * What a start draws with, from the kept file's text: `renderer` (the platform's first where none is kept), `kept` (what the
 * file says once started), `keep` (the file to write as it starts; null: leave it), `reverted` (a trial left) and `fresh`
 * (nothing was kept). A choice on its first start is marked as being tried; one found still being tried never held and never
 * quit cleanly, and is marked lost as Chromium's own is taken again.
 */
export function startRenderer(text, platform) {
  const list = renderersOf(platform);
  if (!list.length) return { renderer: null, kept: null, keep: null, reverted: null, fresh: false };
  const k = readKept(text, platform);
  const renderer = k.renderer ?? list[0];
  const fresh = !k.renderer;
  if (k.trial === 'chosen') {
    const keep = shape({ ...k, renderer, trial: 'starting' });
    return { renderer, kept: keep, keep, reverted: null, fresh };
  }
  if (k.trial === 'starting') {
    const keep = shape({ renderer: list[0], lost: [...new Set([...k.lost, renderer])] });
    return { renderer: list[0], kept: keep, keep, reverted: renderer, fresh };
  }
  return { renderer, kept: shape({ ...k, renderer }), keep: null, reverted: null, fresh };
}

/**
 * Sets the start's renderer (before `app` is ready) and answers the page: `desktop:graphics` (what draws, what could be tried
 * next, whether the crash screen wakes with it by itself, and the lines a crash report adds), `desktop:graphics-lost`,
 * `desktop:graphics-next` (wake with the next) and `desktop:graphics-held`. Returns `settle`, to await once the app is ready
 * and before a window opens: true when the shell is starting again on the renderer its card needs.
 */
export function startGraphics({ app, ipcMain, file, write, platform = process.platform }) {
  const list = renderersOf(platform);
  const fromCommandLine = app.commandLine.hasSwitch('use-angle');
  const start = fromCommandLine
    ? { renderer: app.commandLine.getSwitchValue('use-angle'), kept: null, keep: null, reverted: null, fresh: false }
    : startRenderer(readText(file), platform);
  const renderer = start.renderer;
  const kept = readKept(JSON.stringify(start.kept ?? {}), platform);
  let held = kept.held;
  let lost = kept.lost;
  const save = (data) => {
    try {
      write(file, JSON.stringify(shape(data)));
    } catch {
      // Not kept: the next start is Chromium's own.
    }
  };
  if (start.keep) save(start.keep);
  if (!fromCommandLine && renderer && renderer !== list[0]) app.commandLine.appendSwitch('use-angle', renderer);
  app.disableDomainBlockingFor3DAPIs();
  let settled = kept.trial !== 'starting'; // a start on trial, until it holds, loses its picture or moves on
  let troubled = false; // the page's process died: a quit after it is no clean one
  const deaths = [];
  app.on('child-process-gone', (_e, d) => {
    if (d?.type !== 'GPU') return;
    deaths.push(`${new Date().toISOString()} the GPU process went: ${d.reason} (exit ${d.exitCode})`);
    if (deaths.length > DEATHS) deaths.shift();
  });
  app.on('render-process-gone', (_e, _page, d) => void (d?.reason !== 'clean-exit' && (troubled = true)));
  app.on('will-quit', () => {
    if (!settled && !troubled) save({ ...kept, lost, trial: 'chosen' }); // neither held nor lost: it is tried again next time
  });
  const next = () => (fromCommandLine ? null : nextRenderer(renderer, platform, lost));
  const moveOn = (to) => {
    settled = true;
    save({ renderer: to, trial: 'chosen', lost });
  };
  ipcMain.handle('desktop:graphics', async () => {
    const n = next();
    return {
      name: renderer ? rendererName(renderer) : null,
      next: n ? rendererName(n) : null,
      auto: !!n && !held && !lost.includes(n),
      report: [
        `renderer: ${renderer ? rendererName(renderer) : 'Chromium\'s own'}${fromCommandLine ? ' (--use-angle)' : kept.why ? ` (chosen for ${kept.why})` : ''}${list.length && !fromCommandLine ? (held ? ', held here' : ', not yet held here') : ''}${start.reverted ? ` (a trial of ${rendererName(start.reverted)} never held, and was left)` : ''}`,
        lost.length ? `lost the picture here before: ${lost.map(rendererName).join(', ')}` : '',
        await driverLine(app),
        `webgl2: ${safe(() => app.getGPUFeatureStatus().webgl2)}`,
        ...deaths,
      ].filter(Boolean).join('\n'),
    };
  });
  ipcMain.handle('desktop:graphics-lost', () => {
    if (fromCommandLine || held || !list.length) return; // one that has held here may lose it once and keep its place
    lost = [...new Set([...lost, renderer])];
    const n = next();
    if (n) moveOn(n); // a quit from the crash screen wakes with the next too
  });
  ipcMain.handle('desktop:graphics-next', () => {
    const n = next();
    if (!n) return false;
    moveOn(n);
    app.relaunch();
    app.quit();
    return true;
  });
  ipcMain.handle('desktop:graphics-held', () => {
    if (fromCommandLine || held || !list.length) return;
    held = settled = true;
    lost = lost.filter((r) => r !== renderer);
    save({ renderer, held, lost, why: kept.why }); // proven: kept, and never moved from by itself
  });
  const settle = async () => {
    if (fromCommandLine || !start.fresh) return false;
    const card = cardRenderer(await activeGpu(app), platform);
    if (!card || card.renderer === renderer) return false;
    save({ renderer: card.renderer, trial: 'chosen', lost, why: card.why });
    if (readKept(readText(file), platform).renderer !== card.renderer) return false; // not written (a development run): starting again would only loop
    settled = true;
    app.relaunch();
    app.quit();
    return true;
  };
  return { settle };
}

function readText(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null; // the first start
  }
}

const safe = (f) => {
  try {
    return f() ?? 'unknown';
  } catch {
    return 'unknown';
  }
};

/** The active GPU, as Chromium found it (`LOOK_MS` at most); null when it could not say. */
async function activeGpu(app) {
  let timer;
  try {
    const info = await Promise.race([app.getGPUInfo('basic'), new Promise((r) => (timer = setTimeout(() => r(null), LOOK_MS)))]);
    return info?.gpuDevice?.find((g) => g.active) ?? info?.gpuDevice?.[0] ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The active GPU's vendor, device and driver, for a report. */
async function driverLine(app) {
  const gpu = await activeGpu(app);
  if (!gpu?.vendorId) return 'driver: unknown';
  const hex = (n) => `0x${Number(n).toString(16).padStart(4, '0')}`;
  return `driver: ${gpu.driverVendor ?? ''} ${gpu.driverVersion ?? 'unknown'} · device ${hex(gpu.vendorId)}:${hex(gpu.deviceId)}`.replace(/\s+/g, ' ');
}
