/** One button of the pad for two acts (2026-12-28; core/tapHold.ts, core/input.ts `PAD_HELD`): let go soon it is a tap, kept down it is the other, never both. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PAD, PAD_HELD } from '../src/core/input';
import { createTapHold } from '../src/core/tapHold';
import { INPUT } from '../src/data/tuning';

const LONG = INPUT.padHoldFrames;
const runs = (downs: boolean[]): (string | null)[] => {
  const b = createTapHold(LONG);
  return downs.map((d) => b.step(d));
};
const down = (n: number): boolean[] => Array.from({ length: n }, () => true);

describe('a tap or a hold', () => {
  it('a tap is told once, as the button rises', () => {
    expect(runs([...down(5), false, false])).toEqual([...down(5).map(() => null), 'tap', null]);
  });

  it('a hold is told from its count on, and its rise says nothing', () => {
    const said = runs([...down(LONG + 3), false, false]);
    expect(said.slice(0, LONG - 1).every((s) => s === null)).toBe(true);
    expect(said.slice(LONG - 1)).toEqual(['held', 'held', 'held', 'held', null, null]);
  });

  it('a press under way is forgotten when asked to', () => {
    const b = createTapHold(LONG);
    b.step(true);
    b.reset();
    expect(b.step(false)).toBeNull();
  });
});

describe('on the pad', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** The real input, with a pad made up. */
  async function pad(): Promise<{ poll(n?: number): { pressed: string[]; held: string[] }; down: number[] }> {
    vi.resetModules();
    const none = (): void => undefined;
    const state: number[] = [];
    vi.stubGlobal('addEventListener', none);
    vi.stubGlobal('document', { pointerLockElement: null, addEventListener: none, visibilityState: 'visible' });
    vi.stubGlobal('navigator', {
      getGamepads: () => [{ index: 0, id: 'Test Pad', connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: state.includes(i), value: state.includes(i) ? 1 : 0 })) }],
    });
    const { createInput } = await import('../src/core/input');
    const input = createInput({ style: {}, addEventListener: none, requestPointerLock: none } as unknown as HTMLCanvasElement);
    const on = (r: Readonly<Record<string, boolean>>): string[] => Object.keys(r).filter((k) => r[k]);
    return {
      down: state,
      poll(n = 1) {
        const all = { pressed: [] as string[], held: [] as string[] };
        for (let i = 0; i < n; i++) {
          const f = input.poll();
          all.pressed.push(...on(f.pressed));
          all.held = on(f.held);
        }
        return all;
      },
    };
  }

  it.each(PAD_HELD.map(([held, tap]) => ({ held, tap })))('$tap is the tap and $held the hold of one button, and a press is one of them', async ({ held, tap }) => {
    expect(PAD[held]).toBe(PAD[tap]);
    const p = await pad();
    p.poll(2);
    p.down.push(PAD[tap]);
    expect(p.poll(4).pressed).toEqual([]);
    p.down.length = 0;
    expect(p.poll(4).pressed).toEqual([tap]);
    p.down.push(PAD[held]);
    expect(p.poll(LONG + 20).pressed).toEqual([held]);
    p.down.length = 0;
    expect(p.poll(6).pressed).toEqual([]);
  });

  it('every other button acts as it goes down', async () => {
    const p = await pad();
    p.poll(2);
    p.down.push(PAD.heal);
    expect(p.poll(1).pressed).toEqual(['heal']);
  });
});
