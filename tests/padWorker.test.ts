import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The shell's rumble, from the page's message to the motors (2026-12-25): desktop/padWorker.js run over the gamepad-node that is
 * installed, with a made-up SDL under it of one pad, which writes down what its motors are given. The real SDL is never loaded: GitHub
 * installs without its native part, and it would open the machine's own pads.
 */

const motors: { low: number; high: number; ms: number }[] = [];

const instance = {
  hasRumble: true,
  closed: false,
  axes: { leftStickX: 0, leftStickY: 0, rightStickX: 0, rightStickY: 0, leftTrigger: 0, rightTrigger: 0 },
  buttons: {},
  close: () => undefined,
  rumble: (low: number, high: number, ms: number) => void motors.push({ low, high, ms }),
};
const bus = (devices: object[]): EventEmitter => Object.assign(new EventEmitter(), { devices, addMappings: () => undefined, openDevice: () => instance });
const madeUpSdl = { controller: bus([{ id: 1, name: 'Made-up pad', guid: '0'.repeat(32) }]), joystick: bus([]) };

// gamepad-node asks for its SDL as it loads, from its own folder: the made-up one is put in Node's cache in its place first.
const library = createRequire(createRequire(import.meta.url).resolve('gamepad-node'));
const sdlEntry = library.resolve('@kmamal/sdl');

const said: unknown[] = []; // what the worker tells the shell
const port = Object.assign(new EventEmitter(), { postMessage: (m: unknown) => void said.push(m) });

beforeAll(async () => {
  library.cache[sdlEntry] = Object.assign(Object.create(null), { id: sdlEntry, filename: sdlEntry, path: dirname(sdlEntry), loaded: true, children: [], paths: [], exports: madeUpSdl });
  vi.useFakeTimers({ toFake: ['setInterval'] }); // the worker reads the pads on a clock that never stops
  Object.assign(process, { parentPort: port });
  // @ts-expect-error the worker is a program, not a module: it exports nothing and has no types
  await import('../desktop/padWorker.js');
});
afterAll(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(process, 'parentPort');
  delete library.cache[sdlEntry];
});
beforeEach(() => void (motors.length = 0));

describe("the shell's rumble reaches the motors it was meant for (2026-12-25: they were exchanged)", () => {
  it('the worker runs over the made-up pad', () => {
    expect(said).toEqual([{ type: 'ready' }]); // or why it could not: { type: 'unavailable', reason }
  });

  it('the strong magnitude drives the low-frequency motor and the weak one the high', () => {
    port.emit('message', { data: { type: 'rumble', index: 0, strong: 1, weak: 0.5, ms: 120 } });
    expect(motors).toEqual([{ low: 1, high: 0.5, ms: 120 }]);
  });

  it('the installed gamepad-node still hands SDL the weak magnitude first, which is why the worker exchanges them', async () => {
    // @ts-expect-error it brings no types
    const { GamepadManager } = await import('gamepad-node');
    await new GamepadManager().getGamepads()[0].vibrationActuator.playEffect('dual-rumble', { duration: 120, strongMagnitude: 1, weakMagnitude: 0.5 });
    expect(motors, 'gamepad-node has mended its order: take the exchange out of desktop/padWorker.js, and this test with it').toEqual([{ low: 0.5, high: 1, ms: 120 }]);
  });

  it('the installed SDL binding takes the low-frequency motor first, as the made-up one does', () => {
    const types = readFileSync(join(dirname(sdlEntry), '../types/index.d.ts'), 'utf8');
    const orders = [...types.matchAll(/\brumble \((\w+): number, (\w+): number, duration: number\)/g)].map((m) => [m[1], m[2]]);
    expect(orders).toEqual([['lowFreqRumble', 'highFreqRumble'], ['lowFreqRumble', 'highFreqRumble']]); // a joystick's and a controller's
  });
});
