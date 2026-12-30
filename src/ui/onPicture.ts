/**
 * Where a point of the world stands on the picture, for whatever the HUD hangs on it (2026-12-29: the reticle, the foes' plates, the marks over people's heads and the companion's tag each
 * worked it out for itself, and asked the page for the canvas's box each frame to do it).
 */

import { Vector3, type Camera } from 'three';
import { CORNERS } from '../data/hudTuning';
import { hudScale, pictureBox } from './uiScale';

/** 0..1 from the picture's left and top; `ahead`, whether it is before the camera at all. */
export interface Spot {
  x: number;
  y: number;
  ahead: boolean;
}

const v = new Vector3();

export function onPicture(p: { x: number; y: number; z: number }, camera: Camera): Spot {
  v.set(p.x, p.y, p.z).project(camera);
  return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, ahead: v.z < 1 };
}

/** How high the top of a thing may stand on a layer `w` across, its middle at `x` and `half` to either side, to be out of the corners the vitals and the compass have. */
export function underCorners(x: number, half: number, top: number, w: number): number {
  const { vitals, compass } = CORNERS;
  let least = top;
  if (x - half < vitals.across) least = Math.max(least, vitals.down);
  if (x + half > w - compass.across) least = Math.max(least, compass.down);
  return least;
}

/** The HUD's layer (ui/uiScale.ts PICTURE_LAYER) in its own pixels. */
export function layerSize(): { w: number; h: number } {
  const box = pictureBox(innerWidth, innerHeight);
  return { w: box.width / hudScale(), h: box.height / hudScale() };
}
