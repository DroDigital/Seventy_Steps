/**
 * The desktop shell (playtest round 11; what ships on Steam): the built game in its own window. A
 * browser holds a page's sound until its first key press or click, so on the web the title waits
 * for one; the shell lets the game sound from the start, so the title's theme plays as the game
 * boots and it opens straight into the main menu (music.ts, main.ts). The game is served from
 * `dist/` on an `app://` scheme (serve.js), as from a web server. `npm run desktop` builds it and
 * opens the shell; `npm run desktop:dev` opens the running dev server (`npm run dev`) in it instead.
 * Round 12: the window keeps its size, place and fullscreen from one run to the next (window.json),
 * wears the Elder Sign drawn in code (icon.js), and the game's saves, settings and records are files
 * in the user's data folder (saves/, where Steam Cloud can find them), not the browser's storage.
 * Round 36: controllers are read natively too (padWorker.js, gamepad-node over SDL2), for Chromium on
 * macOS lists none to the page; the page reads them from the bridge when the browser's list is empty.
 * Round 50 (the release): one instance at a time, the Windows taskbar's own id, no menu bar with developer tools in
 * a release (macOS keeps its app menu, whose Quit and Hide it needs), and `--smoke-test`: the packed game starts,
 * reaches its title, reports what it found (the Steam binding, the controllers' worker) and quits (tools/smoke_packaged.mjs).
 */

import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, protocol, screen, shell, utilityProcess } from 'electron';
import { execFile, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { lookForTitle, wordsIn } from './atTitle.js';
import { appTypes, inDock } from './dock.js';
import { startGraphics } from './graphics.js';
import { iconPng } from './icon.js';
import { importItchAutomobileDlc, importOffered, ITCH_DLC_EXTENSION, ownsItchAutomobileDlc } from './itchDlc.js';
import { rescanWait } from './padRescan.js';
import { serveFrom } from './serve.js';
import { automobileDlcAppId, bundleEdition, channel, edition, startSteam, steamAchieve, steamBinding, steamEarly, steamOwnsAutomobileDlc, steamOwnsChariotDlc } from './steam.js';

const ORIGIN = 'app://seventy-steps';
const DEV = process.argv.includes('--dev');
const SMOKE = process.argv.includes('--smoke-test'); // starts, reaches the title, reports, quits: a packed build's own check
const SMOKE_UNTIL = Number(process.env.SMOKE_UNTIL) || Date.now() + 150_000; // when a smoke test gives up waiting for its title (tools/smoke_packaged.mjs sets it, a little before it would end the game: under Rosetta this line alone is reached after a minute and a half)
const SMOKE_HOLD = Number(process.env.SMOKE_HOLD) || 0; // seconds it stays open before it says how it did (past the first look for controllers, say: padRescan.js)
const URL_TO_OPEN = DEV ? 'http://localhost:5173/' : `${ORIGIN}/${SMOKE ? '?steps' : ''}`; // (a check hears what the page is at: src/ui/ready.ts)
const GAME_PAGE = 'https://digitaldro.itch.io/seventy-steps'; // the one page the game may open (src/data/links.ts says the same; tests/demo.test.ts)
const PADS = 'Seventy Steps controllers'; // the controllers' worker, as the system's list of processes names it
const canImportAutomobileDlc = importOffered({ channel: channel(), edition: edition(), steamDlcId: automobileDlcAppId() }); // itch.io, or a build Steam cannot vouch for the car in

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); // the theme sounds at once
// What the driver made of the world's two hundred programs is kept from one start to the next (2026-12-28, docs/TITLE.md). Chromium keeps 6 MB of it unless told
// otherwise, which so many overrun: the first would be thrown out before the last is made, and every start would wait for all of them again.
app.commandLine.appendSwitch('gpu-disk-cache-size-kb', String(256 * 1024));
app.commandLine.appendSwitch('gpu-program-cache-size-kb', String(128 * 1024)); // ...and in memory, from which the disk's is filled
// Ubuntu 23.10+ AppArmor blocks Chromium's userns sandbox (electron#41066). Steam/itch ship a folder,
// not a .deb with an AppArmor profile, so Linux starts without the sandbox. The packed launcher
// (packaging/linuxLaunch.mjs) also passes --no-sandbox before JS runs; this covers `npm run desktop`.
if (process.platform === 'linux') app.commandLine.appendSwitch('no-sandbox');
if (SMOKE) {
  app.setPath('userData', mkdtempSync(join(tmpdir(), 'seventy-steps-smoke-'))); // a check never touches a player's saves, window or logs
  if (process.env.SMOKE_SOFTWARE_GL) for (const [k, v] of [['use-gl', 'angle'], ['use-angle', 'swiftshader'], ['enable-unsafe-swiftshader', ''], ['ignore-gpu-blocklist', '']]) app.commandLine.appendSwitch(k, v || undefined); // a machine with no GPU (CI on Linux)
}
const leaving = steamEarly(app.isPackaged) || (!SMOKE && !DEV && !app.requestSingleInstanceLock()); // a release build started outside Steam is started again through it (round 47: steam.js); a second start (Steam launching again) only brings the first forward
/** @type {{ settle(): Promise<boolean> } | null} */
let graphics = null;
if (leaving) app.exit(0);
else graphics = startGraphics({ app, ipcMain, file: join(app.getPath('userData'), 'graphics.json'), write: (file, text) => writeWhole(file, text) }); // the renderer chosen after a lost picture, set before the app is ready (2026-11-30: graphics.js); not by a start that leaves, which would spend its trial
if (process.platform === 'win32') app.setAppUserModelId('com.digitaldro.seventysteps'); // the taskbar groups and names the window as the game's own
app.on('second-instance', () => {
  const win = BrowserWindow.getAllWindows()[0];
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

/** Writes `text` to `file` whole or not at all (a crash mid-write leaves the old one). */
function writeWhole(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(`${file}.tmp`, text);
  renameSync(`${file}.tmp`, file);
}

/** Round 46: a crash is kept as a file in the logs folder (the last ten), for the player to send; the shell's own faults too. */
const logsDir = () => join(app.getPath('userData'), 'logs');
function keepLog(text) {
  try {
    const dir = logsDir();
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `crash-${new Date().toISOString().replace(/[:.]/g, '-')}.txt`);
    writeFileSync(file, text);
    for (const old of readdirSync(dir).filter((f) => f.startsWith('crash-')).sort().slice(0, -10)) rmSync(join(dir, old), { force: true });
    return file;
  } catch {
    return null;
  }
}
process.on('uncaughtException', (e) => {
  keepLog(`Seventy Steps shell fault (uncaught): ${e?.stack ?? e}\nelectron ${process.versions.electron} · ${process.platform} ${process.arch}`);
  if (SMOKE) { // a check has no one to click the box away: it says what broke, and ends
    console.error(`SMOKE FAIL: uncaught in the shell: ${e?.stack ?? e}`);
    app.exit(1);
    return;
  }
  if (!quitting) dialog.showErrorBox('The dream broke', `The game's window stopped.\n\n${e?.message ?? e}\n\nA report was kept in:\n${logsDir()}`);
});
ipcMain.handle('desktop:write-log', (_e, report) => keepLog(String(report).slice(0, 60_000)));
ipcMain.handle('desktop:open-logs', async () => {
  mkdirSync(logsDir(), { recursive: true });
  await shell.openPath(logsDir());
});
ipcMain.handle('desktop:open-page', () => shell.openExternal(GAME_PAGE)); // round 56: the game's page, in the player's browser (no address from the page is opened)

const windowFile = () => join(app.getPath('userData'), 'window.json');

/** The window as it was left: its bounds (if they still fall on a screen) and whether it filled it. */
function lastWindow() {
  try {
    const w = JSON.parse(readFileSync(windowFile(), 'utf8'));
    const ok = [w.x, w.y, w.width, w.height].every(Number.isFinite) && screen.getAllDisplays().some(({ workArea: a }) => w.x < a.x + a.width && w.x + w.width > a.x && w.y < a.y + a.height && w.y + w.height > a.y);
    return { bounds: ok ? { x: w.x, y: w.y, width: w.width, height: w.height } : null, fullscreen: !!w.fullscreen, maximized: !!w.maximized };
  } catch {
    return { bounds: null, fullscreen: true, maximized: true }; // the first run fills the screen (round 13)
  }
}

function open() {
  const last = SMOKE ? { bounds: null, fullscreen: false, maximized: false } : lastWindow();
  const iconFile = new URL('../dist/window-icon.png', import.meta.url);
  const icon = app.isPackaged && existsSync(iconFile) ? readFileSync(iconFile) : iconPng(256);
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    ...last.bounds,
    icon: nativeImage.createFromBuffer(/** @type {Buffer} */ (icon)),
    minWidth: 640,
    minHeight: 360,
    title: 'Seventy Steps',
    backgroundColor: '#020309', // the black water's edge (src/data/abyss.ts): the window is the title's from its first moment
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      autoplayPolicy: 'no-user-gesture-required',
      backgroundThrottling: false, // round 31: a window tabbed away from kept loading and running (frames and timers are not slowed or stopped behind another window)
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      devTools: DEV || process.argv.includes('--devtools'), // a release has none to open (Ctrl+Shift+I, the View menu); `--devtools` is for a tester who is asked for one
      preload: fileURLToPath(new URL('./preload.cjs', import.meta.url)), // window.desktop: quit, fullscreen
      additionalArguments: [
        ...(process.env.SteamDeck === '1' ? ['--steam-deck'] : []),
        `--edition=${edition()}`,
        ...(canImportAutomobileDlc ? ['--import-automobile-dlc'] : []),
      ],
    },
  });
  win.once('ready-to-show', () => {
    if (last.maximized) win.maximize();
    win.setFullScreen(last.fullscreen);
    win.show();
    win.focus();
    win.webContents.focus(); // the page must have the focus for Chromium to report a pad at all (round 31)
  });
  win.on('focus', () => win.webContents.focus()); // and again on returning to the window
  win.on('close', () => {
    try {
      writeWhole(windowFile(), JSON.stringify({ ...win.getNormalBounds(), fullscreen: win.isFullScreen(), maximized: win.isMaximized() }));
    } catch {
      // The next run opens at the default size.
    }
  });
  win.webContents.on('before-input-event', (event, input) => {
    const toggle = input.type === 'keyDown' && (input.key === 'F11' || (input.key === 'Enter' && input.alt));
    if (!toggle) return;
    event.preventDefault();
    win.setFullScreen(!win.isFullScreen());
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(DEV ? 'http://localhost:5173/' : ORIGIN)) event.preventDefault(); // it only ever reloads itself
  });
  win.webContents.on('render-process-gone', (_e, d) => { // the page's process died (out of memory, a driver crash): kept, and the window wakes again once
    keepLog(`Seventy Steps: the page's process went (${d.reason}, exit ${d.exitCode})\nelectron ${process.versions.electron} · ${process.platform} ${process.arch}`);
    if (!quitting && d.reason !== 'clean-exit' && reloads++ < 1) win.reload();
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  void win.loadURL(URL_TO_OPEN);
  return win;
}

ipcMain.handle('desktop:quit', () => app.quit());
// An achievement earned: the game keeps it itself, and Steam is told when it is there (round 47: steam.js).
ipcMain.handle('desktop:achieve', (_e, id) => steamAchieve(String(id)));
// A build that offers the import reads its local unlock file; a Steam build with the car's DLC id uses Steam's own check.
ipcMain.handle('desktop:automobile-dlc', () => canImportAutomobileDlc
  ? ownsItchAutomobileDlc(app.getPath('userData')) : steamOwnsAutomobileDlc());
ipcMain.handle('desktop:chariot-dlc', () => steamOwnsChariotDlc());
ipcMain.handle('desktop:import-automobile-dlc', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  if (!canImportAutomobileDlc || !win) return 'error';
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'Brassbound Motor Car DLC', extensions: [ITCH_DLC_EXTENSION] }],
  });
  if (canceled || !filePaths[0]) return 'canceled';
  return importItchAutomobileDlc(app.getPath('userData'), filePaths[0]);
});

// The game's storage as files, one a key (sync, as the Web Storage API it stands in for is).
const keyFile = (key) => join(app.getPath('userData'), 'saves', `${String(key).replace(/[^A-Za-z0-9_-]+/g, '_')}.json`);
ipcMain.on('desktop:store-get', (e, key) => {
  try {
    e.returnValue = readFileSync(keyFile(key), 'utf8');
  } catch {
    e.returnValue = null;
  }
});
ipcMain.on('desktop:store-set', (e, key, value) => {
  try {
    writeWhole(keyFile(key), String(value));
    e.returnValue = true;
  } catch {
    e.returnValue = false;
  }
});
ipcMain.on('desktop:store-remove', (e, key) => {
  try {
    rmSync(keyFile(key), { force: true });
    e.returnValue = true;
  } catch {
    e.returnValue = false; // it is still there (locked, or a folder that may not be written): the game is told, and goes on
  }
});
ipcMain.handle('desktop:fullscreen', (e, on) => BrowserWindow.fromWebContents(e.sender)?.setFullScreen(!!on));
ipcMain.handle('desktop:is-fullscreen', (e) => !!BrowserWindow.fromWebContents(e.sender)?.isFullScreen());

// The controllers, as the SDL worker reports them: kept here, and sent to every window as they change.
let pads = [];
let padState = 'starting'; // the SDL worker: 'ready', or why it is not
let padStarts = 0;
let quitting = false;
let reloads = 0;
/** @type {import('electron').UtilityProcess | null} */
let worker = null; // the SDL worker's utility process, now
/** @type {NodeJS.Timeout | null} */
let rescanTimer = null;
let rescanMs; // the last wait before a look (padRescan.js)
app.on('before-quit', () => void (quitting = true));
/** No controller heard: ask the living worker to list SDL again after a wait (round 54, padRescan.js).
 * The worker is not killed: that was a process's start at every look, and on macOS each start took the focus from the game, which paused, until SDL was told not to (2027-01-01: padWorker.js). */
function scheduleRescan() {
  clearTimeout(rescanTimer ?? undefined);
  if (quitting || padState.startsWith('unavailable')) return; // (without SDL a start over finds nothing)
  rescanMs = rescanWait(rescanMs);
  rescanTimer = setTimeout(restartPads, rescanMs);
}
function restartPads() {
  rescanTimer = null;
  if (quitting || !worker) return;
  if (pads.length) return void (rescanMs = undefined); // one is heard now: no look, and the next one starts from the first wait
  worker.postMessage({ type: 'rescan' }); // the next empty pads reply waits again; a crash still restarts the process, below
}
function startPads() {
  const w = utilityProcess.fork(fileURLToPath(new URL('./padWorker.js', import.meta.url)), [], { serviceName: PADS, stdio: 'inherit' });
  worker = w;
  const began = Date.now();
  scheduleRescan();
  w.on('message', (m) => {
    if (m?.type === 'ready') padState = 'ready';
    if (m?.type === 'unavailable') {
      padState = `unavailable: ${m.reason}`;
      console.warn(`controllers: SDL is not available (${m.reason}); the browser's own list is used`);
    }
    if (m?.type !== 'pads') return;
    pads = m.pads;
    if (pads.length) {
      clearTimeout(rescanTimer ?? undefined); // a pad heard: no look is needed, and the next one starts from the first wait
      rescanMs = undefined;
    } else scheduleRescan(); // none now (one let go): look again after a wait
    for (const win of BrowserWindow.getAllWindows()) win.webContents.send('desktop:pads', pads);
  });
  w.on('exit', (code) => {
    clearTimeout(rescanTimer ?? undefined);
    pads = [];
    for (const win of BrowserWindow.getAllWindows()) win.webContents.send('desktop:pads', pads);
    if (quitting) return;
    if (Date.now() - began > 60000) padStarts = 0; // it held for a while: this is a new fault, not one that comes back at every start
    if (code !== 0 && padStarts++ < 3) setTimeout(startPads, 1000); // a fault in the native module stops the pads for a moment, not the game. A look for controllers does not exit this process.
  });
}
/** The pad's motors (2026-11-03: core/rumble.ts): handed to the SDL worker, numbers only, clamped. */
ipcMain.on('desktop:rumble', (_e, m) => {
  const n = (v, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(0, v)) : 0);
  worker?.postMessage({ type: 'rumble', index: Math.floor(n(m?.index, 16)), strong: n(m?.strong, 1), weak: n(m?.weak, 1), ms: Math.round(n(m?.ms, 2000)) });
});
ipcMain.handle('desktop:pads-get', () => pads); // a page loaded (or reloaded) after the pads were found asks for them once

/**
 * What `--smoke-test` checks: the page reached its title (atTitle.js) and found the shell's bridge, and (as SMOKE_REQUIRE names them) the Steam binding loaded and the controllers' worker started. Prints one line and quits with 0 or 1.
 * On a Mac, also that the game alone stands in the Dock (dock.js), asked from when the worker has started to the end: an icon seen once is a no. `helper` says what the worker costs: how often it wakes in a second (it reads the pads every 8 ms:
 * padWorker.js) and its share of the whole machine, in the last second.
 * The page is asked, and a picture of the window taken, each on its own and never twice at once: with no graphics card a picture may be a minute in coming. The answer is given by SMOKE_UNTIL whatever either is waiting for, and says when each last
 * came; if it is a no, the last picture is kept at SMOKE_PICTURE. What the page was at is told as well, when it is a no or Chromium's own log was asked for; and on a Mac, if it is a no, what the page's thread was doing then (`sample`): a page that
 * is held by one long step answers nothing (2027-01-02: the menu stood there, and was asked for in vain for eight minutes).
 */
function smoke(win) {
  const needs = (process.env.SMOKE_REQUIRE ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const began = Date.now();
  const seconds = () => Math.round((Date.now() - began) / 1000);
  /** @type {import('./atTitle.js').AtTitle | null} */
  let page = null;
  /** @type {Electron.NativeImage | null} */
  let picture = null;
  let title = false; // whether the line's letters were in the last picture
  let drawnBy = ''; // the graphics card, or what stands in for one
  /** @type {string[]} */
  const steps = []; // the second, and what the page said then
  win.webContents.on('console-message', ({ message }) => void (message.startsWith('step: ') && steps.push(`${seconds()} ${message.slice(6)}`)));
  const at = { page: 0, menu: 0, picture: 0, pictures: 0 }; // the seconds at which the page last answered, "New game" first stood and the last picture came, and how many have come
  /** @type {{ game: string, helper: string, strays: number[] } | null} */
  let dock = null; // macOS: how the game and the controllers' worker are known to it, and whatever else of the game's has stood in the Dock
  /** @type {Electron.ProcessMetric[]} */
  let processes = [];
  const helper = () => processes.find((p) => p.name === PADS);
  const askCard = () => void app.getGPUInfo('complete').then((/** @type {any} */ gpu) => (drawnBy = String(gpu.auxAttributes?.glRenderer ?? '')), () => undefined); // (known once something has been drawn)
  const again = (/** @type {() => Promise<void>} */ look) => void look().catch(() => undefined).then(() => setTimeout(again, 1000, look)); // (the page may still be loading)
  again(async () => {
    page = await win.webContents.executeJavaScript(`(${lookForTitle})()`);
    at.page = seconds();
    if (page?.line) at.menu ||= at.page;
  });
  again(async () => {
    const line = page?.line; // (as it stood when the picture was asked for)
    const came = await win.webContents.capturePage();
    if (came.isEmpty()) return;
    picture = came;
    at.picture = seconds();
    at.pictures++;
    if (!drawnBy) askCard();
    title = !!line && wordsIn(came.crop(line).toBitmap());
  });
  if (process.platform === 'darwin') again(async () => {
    const started = helper() ? padState !== 'starting' : padState.startsWith('unavailable'); // (as it stood when macOS was asked: the worker makes itself known to it as SDL starts)
    const { stdout } = await promisify(execFile)('/usr/bin/lsappinfo', ['list'], { maxBuffer: 1 << 24 });
    if (!started) return;
    const types = appTypes(stdout);
    const strays = inDock(types, processes.map((p) => p.pid).filter((pid) => pid !== process.pid));
    dock = { game: types.get(process.pid) ?? 'unknown', helper: types.get(helper()?.pid ?? -1) ?? 'unknown', strays: [...new Set([...(dock?.strays ?? []), ...strays])] };
  });
  const timer = setInterval(() => {
    processes = app.getAppMetrics();
    const cpu = helper()?.cpu;
    const report = { platform: process.platform, arch: process.arch, electron: process.versions.electron, packaged: app.isPackaged, channel: channel(), edition: edition(), bundleEdition: bundleEdition(), seconds: seconds(), title: !!page?.line && title, bridge: !!page?.bridge, dlcImport: !!page?.dlcImport, steamBinding: steamBinding(), controllers: padState, helper: cpu && { wakes: Math.round(cpu.idleWakeupsPerSecond), cpu: Math.round(cpu.percentCPUUsage * 10) / 10 }, dock, at, drawnBy };
    const settled = report.title && report.bridge && (padState === 'ready' || padState.startsWith('unavailable') || report.seconds > 45) && (process.platform !== 'darwin' || !!dock);
    const late = Date.now() > SMOKE_UNTIL;
    if ((!settled || report.seconds < SMOKE_HOLD) && !late) return;
    clearInterval(timer);
    const missing = [
      !report.title && (!page?.line ? 'the title never appeared' : at.picture < at.menu ? 'the title is on the page, but no picture of the window has come since' : 'the title is on the page, but nothing is seen of it in the picture'),
      !report.bridge && "the shell's bridge is missing",
      report.dlcImport !== canImportAutomobileDlc && 'the DLC import bridge does not match the release channel and edition',
      report.packaged && report.bundleEdition !== report.edition && `the bundle is "${report.bundleEdition}", not "${report.edition}"`,
      needs.includes('steam') && !report.steamBinding && 'the Steam binding did not load',
      process.platform === 'darwin' && dock?.game !== 'Foreground' && `macOS does not say that the game stands in the Dock (${dock ? dock.game : 'no answer'})`,
      !!dock?.strays.length && `something of the game's stands in the Dock beside it (the controllers' worker is ${dock.helper})`,
      needs.includes('pads') && padState !== 'ready' && `the controllers' worker is ${padState}`,
    ].filter(Boolean);
    if (missing.length && picture && process.env.SMOKE_PICTURE) writeFileSync(process.env.SMOKE_PICTURE, picture.resize({ width: 480 }).toJPEG(60));
    console.log(`${missing.length ? 'SMOKE FAIL' : 'SMOKE OK'} ${JSON.stringify(report)}${missing.length ? ` :: ${missing.join('; ')}` : ''}`);
    if (missing.length || process.env.ELECTRON_ENABLE_LOGGING) console.log(`what the page was at, by the second: ${steps.join(' · ')}`);
    if (missing.length && process.platform === 'darwin') console.log(pageThread(win.webContents.getOSProcessId()));
    app.exit(missing.length ? 1 : 0);
  }, 1000);
}

/** macOS: what the page's own thread was doing for the next two seconds, as `sample` tells it. */
function pageThread(pid) {
  const { stdout } = spawnSync('/usr/bin/sample', [String(pid), '2'], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 60_000 });
  const lines = (stdout ?? '').split('\n');
  const at = lines.findIndex((l) => l.includes('CrRendererMain'));
  return at < 0 ? 'what its thread was doing could not be read' : lines.slice(at, at + 70).join('\n');
}

/** The menu bar: none in a release on Windows and Linux (it held developer tools); on macOS the app menu a Mac needs (About, Hide, Quit) and full screen. */
function setMenu() {
  if (DEV) return;
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { label: 'View', submenu: [{ role: 'togglefullscreen' }] }, { role: 'windowMenu' }]) : null);
}

void app.whenReady().then(async () => {
  if (await graphics?.settle()) return; // a card that loses the picture on Chromium's own: started again on the renderer that holds on it, before a window opens (2026-12-01: graphics.js)
  setMenu();
  startSteam();
  startPads();
  protocol.handle('app', serveFrom(fileURLToPath(new URL('../dist/', import.meta.url))));
  const win = open();
  if (SMOKE) smoke(win);
});
app.on('window-all-closed', () => app.quit());
