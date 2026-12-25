/**
 * The desktop shell's controller reader when a pad is lost or SDL fails (2026-12-25): run for real (desktop/padWorker.js), over a
 * made-up gamepad-node. What the library does was seen with the real one and a virtual pad: an error thrown while it polls leaves it
 * polling no more, and its own timer to stop a rumble throws when the pad has gone.
 */
import { EventEmitter } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';

async function worker(): Promise<{ port: EventEmitter; fail: (e: Error | null) => void; open: () => { stopRumble(): void }; played: ReturnType<typeof vi.fn> }> {
  vi.resetModules();
  vi.useFakeTimers();
  let error: Error | null = null;
  const played = vi.fn(async () => 'complete');
  const controller = Object.assign(new EventEmitter(), { openDevice: () => ({ stopRumble: () => { throw new Error('device disconnected'); } }) });
  class GamepadManager extends EventEmitter {
    getGamepads(): unknown[] {
      if (error) throw error;
      return [{ id: 'pad', connected: true, mapping: 'standard', axes: [0, -1, 0, 0], buttons: [], vibrationActuator: { playEffect: played } }];
    }
    destroy(): void {}
  }
  vi.doMock('gamepad-node', () => ({ GamepadManager, getSdl: () => ({ controller, joystick: new EventEmitter() }) }));
  const port = Object.assign(new EventEmitter(), { postMessage: vi.fn() });
  vi.stubGlobal('process', Object.assign(Object.create(process), { parentPort: port }));
  // @ts-expect-error the worker is a program, not a module: it exports nothing and has no types
  await import('../desktop/padWorker.js');
  expect(port.postMessage).toHaveBeenCalledWith({ type: 'ready' });
  return { port, fail: (e) => void (error = e), open: () => controller.openDevice(), played };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.doUnmock('gamepad-node');
});

describe('the shell’s controller reader', () => {
  const rumble = { data: { type: 'rumble', index: 0, strong: 1, weak: 1, ms: 120 } };

  it('does not hide an error met while the pads are read for a rumble (every pad would stay as it stood, a pushed stick pushed for good)', async () => {
    const w = await worker();
    w.port.emit('message', rumble);
    expect(w.played).toHaveBeenCalledOnce();
    w.fail(new Error('SDL'));
    expect(() => w.port.emit('message', rumble)).toThrow('SDL'); // it ends the process, and main.js starts another
  });

  it('is not ended by the library stopping the rumble of a pad that has gone', async () => {
    const w = await worker();
    expect(() => w.open().stopRumble()).not.toThrow();
  });
});
