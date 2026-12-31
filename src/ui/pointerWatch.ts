/**
 * Where the pointer is, for what follows it with its eye behind the title (2026-12-31; ui/deep.ts `look`): every move of it is told, and that there is none any more once
 * the keys or a pad are used, or it has left the window.
 */

import { onDeviceChange } from '../core/device';

/** Once the keys are used it must move so far (px) before it counts again: a hand that only rests on the mouse does not take the eye back, nor does a page that changes under it, of which the browser says that it moved. */
const NOTICED = 12;

/** `told` hears where it is (CSS pixels; null: there is none), until what this gives back is called. */
export function watchPointer(told: (at: readonly [number, number] | null) => void): () => void {
  let there = false;
  let last: readonly [number, number] | null = null; // where it was seen last, in this window
  const moved = (e: PointerEvent): void => {
    if (last && Math.hypot(e.clientX - last[0], e.clientY - last[1]) < (there ? 1 : NOTICED)) return;
    there = true;
    told((last = [e.clientX, e.clientY]));
  };
  const lost = (): void => {
    if (!there) return;
    there = false;
    told(null);
  };
  const left = (): void => {
    last = null; // (wherever it comes in again, it is seen at once)
    lost();
  };
  const [page, passive] = [document.documentElement, { passive: true }];
  addEventListener('pointermove', moved, passive);
  addEventListener('pointerdown', moved, passive); // (a finger only comes down)
  addEventListener('keydown', lost, true);
  page.addEventListener('pointerleave', left);
  const padded = onDeviceChange((d) => d === 'pad' && lost());
  return () => {
    removeEventListener('pointermove', moved);
    removeEventListener('pointerdown', moved);
    removeEventListener('keydown', lost, true);
    page.removeEventListener('pointerleave', left);
    padded();
  };
}
