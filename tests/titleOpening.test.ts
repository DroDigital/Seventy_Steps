import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('what wakes the title', () => {
  const listeners = new Map<string, ((e: unknown) => void)[]>();
  beforeEach(() => {
    listeners.clear();
    vi.stubGlobal('addEventListener', (type: string, fn: (e: unknown) => void) => listeners.set(type, [...(listeners.get(type) ?? []), fn]));
    vi.stubGlobal('removeEventListener', (type: string, fn: (e: unknown) => void) => listeners.set(type, (listeners.get(type) ?? []).filter((f) => f !== fn)));
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    vi.stubGlobal('navigator', { getGamepads: () => [] });
  });
  afterEach(() => vi.unstubAllGlobals());
  const send = (type: string, e: object = {}): void => listeners.get(type)?.forEach((fn) => fn(e));

  it('wakes once, on a key, and then stops listening', async () => {
    const { listenForWake } = await import('../src/ui/titleWake');
    const wake = vi.fn();
    listenForWake(wake);
    send('keydown', { key: 'Shift', repeat: false });
    expect(wake).not.toHaveBeenCalled(); // a modifier alone is not a press
    send('keydown', { key: 'Enter', repeat: false });
    send('keydown', { key: 'a', repeat: false });
    expect(wake).toHaveBeenCalledTimes(1);
    expect(listeners.get('keydown')).toEqual([]);
  });

  it('keeps the click that woke it from the menu that comes in under it', async () => {
    const { listenForWake } = await import('../src/ui/titleWake');
    const wake = vi.fn();
    listenForWake(wake);
    send('pointerdown');
    expect(wake).toHaveBeenCalledTimes(1);
    const click = { stopPropagation: vi.fn(), preventDefault: vi.fn() };
    send('click', click);
    expect(click.preventDefault).toHaveBeenCalled();
  });
});
