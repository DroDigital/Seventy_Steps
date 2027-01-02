import { LANTERN_PAGE } from '../src/data/lanternLook';
import { loadFigureModels } from '../src/render/figureModels';
import { loadLanternModel } from '../src/render/lanternModel';
import { paint, type Exhibit } from '../src/render/showcase';
import { lanternAlone, person, showpiece, standing, type Burns } from '../src/render/showpieces';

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

/** What a page shows about his lantern: how bright, how warm (red over blue) and how much there: on his coat beside it, and on the empty page to its other side. */
export interface Lamplight {
  coat: readonly [bright: number, warm: number];
  page: number;
}

/** He on a page with his lantern burning so, and with it hooded: the light his own lantern gives him there. And the lantern by itself: the mean colour of its oil, for each oil in its turn. */
export async function drawLamplight(size: number): Promise<{ lit: Lamplight; hooded: Lamplight; oils: Record<string, readonly [number, number, number]>; shut: readonly [open: number, shut: number] }> {
  await Promise.all([loadFigureModels(['investigator']), loadLanternModel()]);
  const ctx = Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d', { willReadFrequently: true })!;
  const mean = (x: number, y: number, w: number, h: number): readonly [number, number, number, number] => {
    const px = ctx.getImageData(Math.round(x * size), Math.round(y * size), Math.round(w * size), Math.round(h * size)).data;
    const sum = [0, 0, 0, 0];
    for (let i = 0; i < px.length; i++) sum[i % 4] += px[i]! / 255;
    const n = px.length / 4;
    return [sum[0]! / n, sum[1]! / n, sum[2]! / n, sum[3]! / n];
  };
  const him = (burns: Burns): Lamplight => {
    const { x, lit } = standing('investigator', 'cane', 'whole', burns);
    for (let i = 0; i < 40; i++) paint(ctx, x, 8, 8, 0, i / 30, lit); // (it settles as it hangs)
    paint(ctx, x, size, size, 0, 40 / 30, lit);
    const [r, g, b] = mean(0.585, 0.6, 0.02, 0.1), [, , , there] = mean(0.7, 0.56, 0.05, 0.12);
    return { coat: [(r + g + b) / 3, r / Math.max(b, 1e-3)], page: there };
  };
  const lit = him({});
  const hooded = him({ hood: 1 });
  const two = ['petrol', 'dothur'] as const, oils: Record<string, readonly [number, number, number]> = {};
  const alone = lanternAlone('oils', two)!;
  two.forEach((id, k) => {
    for (let i = 0; i < 45; i++) paint(ctx, alone, 8, 8, 0, k * LANTERN_PAGE.oil + i / 30);
    paint(ctx, alone, size, size, 0, k * LANTERN_PAGE.oil + 1.5);
    const [r, g, b] = mean(0.46, 0.8, 0.08, 0.04); // (the glass of its tank)
    oils[id] = [r, g, b];
  });
  const shut = [0, LANTERN_PAGE.hood[0] + LANTERN_PAGE.hood[1] + 0.8].map((t) => {
    const x = lanternAlone('hood')!;
    for (let i = 30; i >= 0; i--) paint(ctx, x, 8, 8, 0, Math.max(0, t - i / 30));
    paint(ctx, x, size, size, 0, t);
    const [r, g, b] = mean(0.44, 0.46, 0.12, 0.16);
    return (r + g + b) / 3;
  }) as unknown as readonly [number, number];
  return { lit, hooded, oils, shut };
}

function share(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): number {
  const px = ctx.getImageData(Math.round(x), Math.round(y), Math.round(w), Math.round(h)).data;
  let there = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i]! > 128) there++;
  return there / (px.length / 4);
}
