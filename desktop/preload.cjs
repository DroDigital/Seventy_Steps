/**
 * The desktop shell's bridge (playtest round 12): what the game may ask of its window, and nothing
 * more, exposed as `window.desktop` (ui/desktop.ts): quitting, fullscreen, the storage of saves as
 * files, and (round 36) the controllers read natively. CommonJS, as a sandboxed preload must be.
 */

const { contextBridge, ipcRenderer } = require('electron');

// The controllers the shell reads natively (padWorker.js): the latest state, stamped as it arrives.
let pads = [];
const take = (list) => void (pads = (Array.isArray(list) ? list : []).map((p) => ({ ...p, timestamp: performance.now() })));
ipcRenderer.on('desktop:pads', (_e, list) => take(list));
void ipcRenderer.invoke('desktop:pads-get').then(take, () => undefined);

contextBridge.exposeInMainWorld('desktop', {
  deck: process.argv.includes('--steam-deck'), // running on a Steam Deck (round 47)
  edition: process.argv.includes('--edition=demo') ? 'demo' : 'full', // the demo's pack (round 56: data/edition.ts)
  pads: () => pads, // as navigator.getGamepads() lists them, for the page to read when the browser lists none (core/pads.ts)
  rumble: (index, strong, weak, ms) => ipcRenderer.send('desktop:rumble', { index: Number(index), strong: Number(strong), weak: Number(weak), ms: Number(ms) }), // the pad's motors (2026-11-03: core/rumble.ts)
  quit: () => ipcRenderer.invoke('desktop:quit'),
  setFullscreen: (on) => ipcRenderer.invoke('desktop:fullscreen', !!on),
  isFullscreen: () => ipcRenderer.invoke('desktop:is-fullscreen'),
  writeLog: (report) => ipcRenderer.invoke('desktop:write-log', String(report)), // a crash report, kept (round 46)
  openLogs: () => ipcRenderer.invoke('desktop:open-logs'),
  graphics: () => ipcRenderer.invoke('desktop:graphics'), // what draws, what could be tried next, and the GPU lines for a report (2026-11-30: graphics.js)
  graphicsLost: () => ipcRenderer.invoke('desktop:graphics-lost'), // the picture was lost: a renderer that never held here is marked, and the next is kept for the next start (2026-12-01)
  tryRenderer: () => ipcRenderer.invoke('desktop:graphics-next'), // wake with the next renderer (the shell starts again)
  graphicsHeld: () => ipcRenderer.invoke('desktop:graphics-held'), // the world has been drawn a while: a renderer on trial is kept
  openPage: () => ipcRenderer.invoke('desktop:open-page'), // the game's page, in the browser (round 56); the shell names it, not the page
  achieve: (id) => ipcRenderer.invoke('desktop:achieve', String(id)), // an achievement earned (round 12)
  ownsAutomobileDlc: () => ipcRenderer.invoke('desktop:automobile-dlc'), // a fresh read; never purchases or accepts an app id from the page
  ownsChariotDlc: () => ipcRenderer.invoke('desktop:chariot-dlc'),
  ...(process.argv.includes('--import-automobile-dlc') && {
    importAutomobileDlc: () => ipcRenderer.invoke('desktop:import-automobile-dlc'),
  }),
  store: { // saves, settings and records as files in the user's data folder (round 12)
    get: (key) => ipcRenderer.sendSync('desktop:store-get', String(key)),
    set: (key, value) => ipcRenderer.sendSync('desktop:store-set', String(key), String(value)),
    remove: (key) => ipcRenderer.sendSync('desktop:store-remove', String(key)),
  },
});
