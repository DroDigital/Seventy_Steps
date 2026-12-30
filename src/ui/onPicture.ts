/**
 * Where a point of the world stands on the picture, for whatever the HUD hangs on it (2026-12-29: the reticle, the foes' plates, the marks over people's heads and the companion's tag each
 * worked it out for itself, and asked the page for the canvas's box each frame to do it).
 */

import { Vector3, type Camera } from 'three';
import { pictureBox, uiScale } from './uiScale';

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

/** The HUD's layer (ui/uiScale.ts PICTURE_LAYER) in its own pixels. */
export function layerSize(): { w: number; h: number } {
  const box = pictureBox(innerWidth, innerHeight);
  return { w: box.width / uiScale(), h: box.height / uiScale() };
}
