/** What the eye behind the title is told of the pointer (ui/pointerWatch.ts), over a page of a few plain objects: there is no browser here. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { steered, useDevice } from '../src/core/device';
import { createScreen } from '../src/ui/menuKit';
import { watchPointer } from '../src/ui/pointerWatch';

vi.mock('../src/ui/cursor', () => ({ installCursor: () => undefined }));

type Heard = (e: unknown) => void;
const listens = () => {
  const by = new Map<string, Heard>();
  return { by, add: (kind: string, fn: Heard) => void by.set(kind, fn), remove: (kind: string, fn: Heard) => void (by.get(kind) === fn && by.delete(kind)) };
};

describe('what follows the pointer', () => {
  let [win, page, told] = [listens(), listens(), vi.fn()];
  let stop = (): void => undefined;
  const move = (clientX: number, clientY: number): void => win.by.get('pointermove')!({ clientX, clientY });
  beforeEach(() => {
    [win, page, told] = [listens(), listens(), vi.fn()];
    vi.stubGlobal('addEventListener', win.add);
    vi.stubGlobal('removeEventListener', win.remove);
    vi.stubGlobal('document', { documentElement: { addEventListener: page.add, removeEventListener: page.remove } });
    useDevice('keys');
    stop = watchPointer(told);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('is told of every move of it, however small', () => {
    move(100, 100);
    for (let x = 102; x <= 120; x += 2) move(x, 100);
    expect(told).toHaveBeenCalledTimes(11); // (it had been told every 28 pixels, and stood still in between)
    expect(told).toHaveBeenLastCalledWith([120, 100]);
  });

  it('is told that there is none once the keys are used; and of it again when it is taken up, not when it is only touched', () => {
    move(100, 100);
    steered();
    expect(told).toHaveBeenLastCalledWith(null);
    const calls = told.mock.calls.length;
    steered();
    move(100, 100);
    move(104, 103);
    expect(told).toHaveBeenCalledTimes(calls);
    move(130, 100);
    expect(told).toHaveBeenLastCalledWith([130, 100]);
    move(131, 100);
    expect(told).toHaveBeenLastCalledWith([131, 100]);
  });

  it('is told that there is none when a pad is taken up, or it leaves the window, and of it wherever it comes in again', () => {
    move(100, 100);
    useDevice('pad');
    steered();
    expect(told).toHaveBeenLastCalledWith(null);
    move(200, 100);
    steered(); // (the pad again, which never stopped being the device in hand)
    expect(told).toHaveBeenLastCalledWith(null);
    move(300, 100);
    page.by.get('pointerleave')!({});
    expect(told).toHaveBeenLastCalledWith(null);
    move(201, 100);
    expect(told).toHaveBeenLastCalledWith([201, 100]);
  });

  it('is told by the menu itself of the keys and the pad, for that lets no key press by', () => {
    let frame = (_: number): void => undefined;
    vi.stubGlobal('requestAnimationFrame', (fn: typeof frame) => ((frame = fn), 1));
    const pad = { id: 'pad', index: 0, timestamp: 1, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    vi.stubGlobal('navigator', { getGamepads: () => [pad] });
    const part = (): unknown => new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : part()), set: () => true, apply: () => part() });
    vi.stubGlobal('document', { createElement: part, head: part(), body: part(), documentElement: part(), addEventListener: () => undefined });
    try {
      createScreen(5);
    } catch {
      // (only what it listens to is wanted: there is no page here to lay it out on)
    }
    move(100, 100);
    win.by.get('keydown')!({ code: 'ArrowDown' });
    expect(told).toHaveBeenLastCalledWith(null);
    frame(0); // (as it lies there: what is held down as it is first seen is no press)
    useDevice('pad');
    move(200, 100);
    pad.buttons[13]!.pressed = true;
    frame(16);
    expect(told).toHaveBeenLastCalledWith(null);
  });

  it('is told of a finger that only comes down, and of nothing once the title is gone', () => {
    win.by.get('pointerdown')!({ clientX: 40, clientY: 50 });
    expect(told).toHaveBeenLastCalledWith([40, 50]);
    stop();
    expect([...win.by.keys(), ...page.by.keys()]).toEqual([]);
    const calls = told.mock.calls.length;
    steered();
    expect(told).toHaveBeenCalledTimes(calls);
  });
});
