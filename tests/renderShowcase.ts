import { loadFigureModels } from '../src/render/figureModels';
import { paint, type Exhibit } from '../src/render/showcase';
import { person, showpiece, standing } from '../src/render/showpieces';

/** The share of a picture that is drawn on: all of it, and its middle alone (where a body stands, and what it holds does not). */
export interface Shown {
  whole: number;
  middle: number;
}

/** Draws what the menus show in the round as they draw it; null where they could not. */
export async function drawShowcase(size: number): Promise<Record<string, Shown | null>> {
  await loadFigureModels(['investigator', 'zadok', 'peaslee']);
  const things: Record<string, Exhibit> = {
    investigator: standing('investigator', 'axe').x, companion: standing('companion', 'cane').x, 'the investigator from the waist': standing('investigator', 'cane', 'bust').x,
    zadok: person('zadok'), 'his face': person('zadok', 'face'), peaslee: person('peaslee'),
    axe: showpiece('axe'), vial: showpiece('vial'), oil: showpiece('oil'),
  };
  const shown: Record<string, Shown | null> = {};
  for (const [name, x] of Object.entries(things)) {
    const ctx = Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d', { willReadFrequently: true })!;
    shown[name] = paint(ctx, x, size, size, 0, 1) ? { whole: share(ctx, 0, 0, size, size), middle: share(ctx, size * 0.44, size * 0.34, size * 0.12, size * 0.16) } : null;
  }
  return shown;
}

function share(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): number {
  const px = ctx.getImageData(Math.round(x), Math.round(y), Math.round(w), Math.round(h)).data;
  let there = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i]! > 128) there++;
  return there / (px.length / 4);
}
