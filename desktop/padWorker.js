/**
 * The shell's controllers (round 36): navigator.getGamepads() lists nothing in Chromium on macOS
 * (Safari's does), so the pads are read here instead, natively: gamepad-node, the browser's Gamepad
 * API over SDL2, with its standard mapping for every controller and its hot-plugging. This runs in
 * a utility process of its own (main.js starts it), so SDL has a plain Node to run in, and a fault in
 * the native module can stop only the pads, never the game. Its state goes to the main process, which
 * hands it to the page (preload.cjs → core/pads.ts), where the browser's own list, when it has any,
 * is still read first.
 */

import { sameSnapshot, snapshot } from './padSnapshot.js';

// SDL names a pad's face buttons by the labels printed on them where it can (a Nintendo-style pad's A is the one on the right), and the Gamepad API's standard mapping, which the game reads, names them by place: 0 is the bottom one, as on the Xbox pad the game was made for. Without this, such a pad's A and B come out swapped: A backs out of a menu and B chooses. It must be set before SDL starts.
process.env.SDL_GAMECONTROLLER_USE_BUTTON_LABELS = '0';
// On a Mac, SDL makes the process it starts in an app of its own, with an icon in the Dock and in Cmd+Tab ("Seventy Steps Helper"), and takes the focus from the game for it. This one has no window and wants neither (2027-01-01). It reads the pads as before: SDL hears them in the background, where this process always was. This too must be set before SDL starts.
process.env.SDL_MAC_BACKGROUND_APP = '1';

const port = process.parentPort;
const EVERY_MS = 8; // twice a frame: a press is never older than half of one

try {
  const { GamepadManager, getSdl } = await import('gamepad-node');
  // SDL stops a pad's motors itself when their time is up. The library's own timer does it over again, and throws when the pad has gone meanwhile: a controller lost while it rumbled ended this process (2026-12-25).
  const { controller } = getSdl();
  const openDevice = controller.openDevice.bind(controller);
  controller.openDevice = (device) => Object.assign(openDevice(device), { stopRumble: () => undefined });
  let manager = new GamepadManager();
  let last = [];
  const send = (force = false) => {
    const now = snapshot(manager.getGamepads());
    if (!force && sameSnapshot(now, last)) return;
    last = now;
    port.postMessage({ type: 'pads', pads: now });
  };
  const listen = (m) => {
    m.on('gamepadconnected', () => send(true));
    m.on('gamepaddisconnected', () => send(true));
  };
  listen(manager);
  // A fresh manager reads SDL's current list. The process stays up: a look costs less than a start.
  const rescan = () => {
    const sdl = getSdl();
    for (const bus of [sdl.controller, sdl.joystick]) {
      bus.removeAllListeners('deviceAdd');
      bus.removeAllListeners('deviceRemove');
    }
    manager.destroy();
    manager = new GamepadManager();
    listen(manager);
    send(true);
  };
  port.on('message', (event) => {
    const data = event?.data ?? event;
    if (data?.type === 'rumble') return void rumble(data);
    if (data?.type !== 'rescan') return;
    try { rescan(); } catch { /* a failed look leaves the pads as they are; the process stays */ }
  });
  // The pad's motors (2026-11-03: core/rumble.ts): the page numbers the pads as the snapshot lists them, the connected ones in order, so the same list is read here.
  // The two strengths are handed over exchanged (2026-12-25): gamepad-node 1.5.0 passes SDL's rumble(low, high) the weak one first, where the strong is the low-frequency motor's. tests/padWorker.test.ts fails on a release that mends it: pass them straight then.
  const rumble = ({ index, strong, weak, ms }) => {
    // Read outside the try: an error met while SDL is polled leaves the library polling no more, every pad as it stood, a pushed stick pushed for good. It must end this process, which main.js starts again (2026-12-25).
    const pad = Array.from(manager.getGamepads() ?? []).filter((p) => p && p.connected !== false)[index];
    try {
      void pad?.vibrationActuator?.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: weak, weakMagnitude: strong })?.catch?.(() => undefined);
    } catch { /* a pad that cannot rumble is still a pad */ }
  };
  setInterval(send, EVERY_MS);
  port.postMessage({ type: 'ready' });
} catch (e) {
  port.postMessage({ type: 'unavailable', reason: e instanceof Error ? e.message : String(e) }); // the browser's own pads are all there are
}
