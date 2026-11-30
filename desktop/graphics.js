/**
 * The way the shell draws (2026-11-30: on a Radeon RX 9070 XT the picture was lost as the world was first drawn, on ANGLE's
 * Direct3D 11, Chromium's choice on Windows, and "Wake again" only lost it again). On Windows the player may wake with another
 * of ANGLE's backends from the crash screen (ui/crashScreen.ts); the choice is kept in `graphics.json` and set before the app
 * is ready. A choice is on trial until the page says the world has been drawn for a while (`desktop:graphics-held`): a start
 * that never got so far (the GPU process could not start on it and Chromium gave up) goes back to Chromium's own next time,
 * so no choice can leave the game unable to open. A `--use-angle` on the command line (a launch option) always wins.
 * Chromium's blocking of WebGL for a page whose GPU process reset is turned off, so waking again can draw again, and the GPU
 * process's deaths are kept for the crash report with the driver's version.
 */

import { readFileSync } from 'node:fs';

/** ANGLE's backends a player may wake with, by platform; the first is Chromium's own (no switch is set for it). */
const RENDERERS = { win32: ['d3d11', 'd3d11on12', 'vulkan', 'gl'] };
const NAMES = { d3d11: 'Direct3D 11', d3d11on12: 'Direct3D 12', vulkan: 'Vulkan', gl: 'OpenGL' };
const DEATHS = 5; // the GPU process's last deaths, kept for a report

export const renderersOf = (platform) => RENDERERS[platform] ?? [];
export const rendererName = (id) => NAMES[id] ?? String(id);

/** The one after `id` on the platform, round to the first; none where there is no choice. */
export function nextRenderer(id, platform) {
  const list = renderersOf(platform);
  if (!list.length) return null;
  return list[(list.indexOf(id) + 1) % list.length];
}

/**
 * What a start draws with, from the kept file's text: `renderer` (the platform's first where none is kept or it is not one of
 * the platform's), and `keep`, the file to write as it starts (null: leave it): a choice on its first start is marked as being
 * tried; one found still being tried never proved itself, and Chromium's own is taken again.
 */
export function startRenderer(text, platform) {
  const list = renderersOf(platform);
  if (!list.length) return { renderer: null, keep: null };
  let kept = {};
  try {
    kept = JSON.parse(text ?? '') ?? {};
  } catch {
    // None kept, or broken: Chromium's own.
  }
  const renderer = list.includes(kept.renderer) ? kept.renderer : list[0];
  if (kept.trial === 'chosen') return { renderer, keep: { renderer, trial: 'starting' } };
  if (kept.trial === 'starting') return { renderer: list[0], keep: { renderer: list[0], failed: renderer } };
  return { renderer, keep: null };
}

/**
 * Sets the start's renderer (before `app` is ready) and answers the page: `desktop:graphics` (what draws, what could be tried
 * next, and the lines a crash report adds), `desktop:graphics-next` (wake with the next) and `desktop:graphics-held`.
 */
export function startGraphics({ app, ipcMain, file, write, platform = process.platform }) {
  const fromCommandLine = app.commandLine.hasSwitch('use-angle');
  let text = null;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    // The first start.
  }
  const start = fromCommandLine ? { renderer: app.commandLine.getSwitchValue('use-angle'), keep: null } : startRenderer(text, platform);
  const renderer = start.renderer;
  const save = (data) => {
    try {
      write(file, JSON.stringify(data));
    } catch {
      // Not kept: the next start is Chromium's own.
    }
  };
  if (start.keep) save(start.keep);
  if (!fromCommandLine && renderer && renderer !== renderersOf(platform)[0]) app.commandLine.appendSwitch('use-angle', renderer);
  app.disableDomainBlockingFor3DAPIs();
  const deaths = [];
  app.on('child-process-gone', (_e, d) => {
    if (d?.type !== 'GPU') return;
    deaths.push(`${new Date().toISOString()} the GPU process went: ${d.reason} (exit ${d.exitCode})`);
    if (deaths.length > DEATHS) deaths.shift();
  });
  const next = fromCommandLine ? null : nextRenderer(renderer, platform);
  ipcMain.handle('desktop:graphics', async () => ({
    name: renderer ? rendererName(renderer) : null,
    next: next ? rendererName(next) : null,
    report: [
      `renderer: ${renderer ? rendererName(renderer) : 'Chromium\'s own'}${fromCommandLine ? ' (--use-angle)' : ''}${start.keep?.failed ? ` (a trial of ${rendererName(start.keep.failed)} did not hold, and was left)` : ''}`,
      await driverLine(app),
      `webgl2: ${safe(() => app.getGPUFeatureStatus().webgl2)}`,
      ...deaths,
    ].join('\n'),
  }));
  ipcMain.handle('desktop:graphics-next', () => {
    if (!next) return false;
    save({ renderer: next, trial: 'chosen' });
    app.relaunch();
    app.quit();
    return true;
  });
  ipcMain.handle('desktop:graphics-held', () => {
    if (!fromCommandLine && start.keep?.trial === 'starting') save({ renderer }); // proven: kept
  });
}

const safe = (f) => {
  try {
    return f() ?? 'unknown';
  } catch {
    return 'unknown';
  }
};

/** The active GPU's vendor, device and driver, as Chromium found them (a second at most). */
async function driverLine(app) {
  try {
    const info = await Promise.race([app.getGPUInfo('basic'), new Promise((r) => setTimeout(() => r(null), 1000))]);
    const gpu = info?.gpuDevice?.find((g) => g.active) ?? info?.gpuDevice?.[0];
    if (!gpu?.vendorId) return 'driver: unknown';
    const hex = (n) => `0x${Number(n).toString(16).padStart(4, '0')}`;
    return `driver: ${gpu.driverVendor ?? ''} ${gpu.driverVersion ?? 'unknown'} · device ${hex(gpu.vendorId)}:${hex(gpu.deviceId)}`.replace(/\s+/g, ' ');
  } catch {
    return 'driver: unknown';
  }
}
