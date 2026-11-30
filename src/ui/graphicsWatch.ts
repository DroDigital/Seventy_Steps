/**
 * What the graphics were doing (2026-11-30: a player's picture was lost on an AMD card before the world showed, and the report
 * could not say when). The stages of the picture's start are noted in the crash record as they change, and a lost picture says
 * how long after the graphics began, and whether the world had been drawn, under the crash screen. Once the world has been
 * drawn for `HELD_MS`, the desktop shell is told, so a renderer chosen there after a lost picture is kept (desktop/graphics.js).
 */

import { note } from './crashLog';
import { desktop } from './desktop';

export const HELD_MS = 20_000; // the world drawn this long, and the renderer holds

let began = 0;
let stage = 'starting';
let first = 0;
let held = false;
let lost = false;

/** A stage of the picture's start, noted once as it changes. */
export function graphicsStage(what: string): void {
  if (what === stage) return;
  stage = what;
  note('stage', what);
}

/** The renderer was made. */
export function graphicsBegan(now = performance.now()): void {
  began = now;
  graphicsStage('the graphics began');
}

/** The picture was lost: the frames that go on behind the crash screen draw nothing, and never prove a renderer. */
export function graphicsLost(): void {
  lost = true;
}

/** A frame of the world was drawn where it shows. */
export function worldDrawn(now = performance.now()): void {
  if (lost) return;
  if (!first) {
    first = now;
    graphicsStage('the world drawn');
  }
  if (held || now - first < HELD_MS) return;
  held = true;
  void desktop?.graphicsHeld?.().catch(() => undefined);
}

/** When the picture went, for the crash screen. */
export function lostWhen(now = performance.now()): string {
  const s = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
  const since = began ? `${s(now - began)} after the graphics began` : 'before the graphics began';
  return `lost ${since}, ${first ? `${s(now - first)} after the world was first drawn` : `before the world was drawn (${stage})`}`;
}
