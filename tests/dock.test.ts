/** The Mac's Dock holds the game alone (2027-01-01: the controllers' worker stood in it as "Seventy Steps Helper"): what the packed game's own check reads (desktop/dock.js), and what the worker asks of SDL. */
import { EventEmitter } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { appTypes, inDock } from '../desktop/dock.js';

describe('the packed game’s check of the Dock', () => {
  const list = (helper: string): string => ` 1) "Dock" ASN:0x0-0x5005: 
    bundleID="com.apple.dock"
    pid = 321 type="UIElement" flavor=3 Version="1.8" fileType="APPL" creator="dock" Arch=ARM64 
 2) "Seventy Steps" ASN:0x0-0x1b01b: (in front) 
    bundleID="com.digitaldro.seventysteps"
    pid = 4100 type="Foreground" flavor=3 Version="1.5.0" fileType="APPL" creator="????" Arch=ARM64 
 3) "Seventy Steps Helper" ASN:0x0-0x1c01c: 
    bundleID="com.digitaldro.seventysteps.helper"
    pid = 4107 type="${helper}" flavor=3 Version="1.5.0" fileType="APPL" creator="????" Arch=ARM64 
`;

  it('finds a helper that stands in the Dock, and none that does not', () => {
    expect(inDock(appTypes(list('Foreground')), [4103, 4107])).toEqual([4107]);
    expect(inDock(appTypes(list('UIElement')), [4103, 4107])).toEqual([]); // (4103: a process macOS does not know as an app)
  });

  it('knows each app by its process', () => expect([...appTypes(list('UIElement'))]).toEqual([[321, 'UIElement'], [4100, 'Foreground'], [4107, 'UIElement']]));
});

describe('the controllers’ worker', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.doUnmock('gamepad-node');
  });

  it('asks SDL to stay out of the Dock before SDL starts (it reads this as it loads, and never again)', async () => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.stubEnv('SDL_MAC_BACKGROUND_APP', undefined);
    let asSdlLoads: string | undefined;
    vi.doMock('gamepad-node', () => {
      asSdlLoads = process.env.SDL_MAC_BACKGROUND_APP;
      class GamepadManager extends EventEmitter {
        getGamepads(): unknown[] {
          return [];
        }
      }
      return { GamepadManager, getSdl: () => ({ controller: Object.assign(new EventEmitter(), { openDevice: () => ({}) }), joystick: new EventEmitter() }) };
    });
    const port = Object.assign(new EventEmitter(), { postMessage: vi.fn() });
    vi.stubGlobal('process', Object.assign(Object.create(process), { parentPort: port }));
    // @ts-expect-error the worker is a program, not a module: it exports nothing and has no types
    await import('../desktop/padWorker.js');
    expect(port.postMessage).toHaveBeenCalledWith({ type: 'ready' });
    expect(asSdlLoads).toBe('1');
  });
});
