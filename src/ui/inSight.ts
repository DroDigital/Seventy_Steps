/**
 * Small pictures painted as they come into sight (2026-12-24): a long list has a face for every creature beheld, and each is a model to be
 * read and drawn. Those in view are painted one after another, one to a frame at the most, and none that is not looked at.
 */

import { reducedMotion } from './menuFx';

type Paint = () => boolean; // false: not ready yet, asked again a frame later
const SPENT = 2; // ms: one that took longer and was not ready was drawn all the same, and waits for its pictures (render/beastStage.ts): it has had this frame

const unseen = new WeakMap<Element, Paint>();
const inView = new Map<Element, Paint>();
let watcher: IntersectionObserver | null = null;
let going = false;

/** Paints into a canvas once it is in view; it comes in softly. */
export function whenInSight(canvas: HTMLCanvasElement, paint: Paint): void {
  watcher ??= new IntersectionObserver((changes) => {
    for (const { target, isIntersecting } of changes) {
      const how = unseen.get(target);
      if (how && isIntersecting) inView.set(target, how);
      else inView.delete(target);
    }
    if (going || !inView.size) return;
    going = true;
    requestAnimationFrame(next);
  });
  unseen.set(canvas, paint);
  watcher.observe(canvas);
}

/** Whether anything in view is still to be painted (tools/menu_shots.mjs waits for it). */
export const waitingInSight = (): boolean => inView.size > 0;

function next(): void {
  for (const [canvas, paint] of inView) {
    const began = performance.now();
    if (canvas.isConnected && !paint()) {
      if (performance.now() - began > SPENT) break;
      continue;
    }
    inView.delete(canvas);
    unseen.delete(canvas);
    watcher!.unobserve(canvas);
    if (!canvas.isConnected) continue;
    if (!reducedMotion()) canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    break;
  }
  going = inView.size > 0;
  if (going) requestAnimationFrame(next);
}
