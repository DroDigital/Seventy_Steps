import { showArt, type LeafArt } from '../src/ui/leafArt';
import { setReducedMotion } from '../src/ui/menuFx';
import { createSettingViews } from '../src/ui/settingViews';
import { loadSettings } from '../src/ui/settings';

/** What is to be seen of a picture that stands still, at one moment. */
export interface Still {
  there: number; // the share of it that is painted
  shades: number; // how many colours the whole of that has
}

const PICTURES: Record<string, () => LeafArt> = {
  unmet: () => ({ kind: 'beast', key: 'ghoul', dark: true }), // a creature on its page before it is met
  gore: () => createSettingViews({ ...loadSettings(localStorage), gore: 1 }).art('gore'), // what a killing cut leaves, beside its setting
};

let canvas: HTMLCanvasElement;

/** Shows one of the pictures on a leaf, for someone who would have nothing move. */
export function show(name: string): void {
  setReducedMotion(true);
  const host = document.createElement('div');
  host.style.cssText = 'position:relative;width:160px;height:160px';
  document.body.replaceChildren(host);
  showArt(host, PICTURES[name]!());
  canvas = host.querySelector('canvas')!;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
}

/** How it stands now. */
export function seen(): Still {
  if (!canvas.width || !canvas.height) return { there: 0, shades: 0 };
  const px = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
  const shades = new Set<number>();
  let there = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3]! < 250) continue;
    there++;
    shades.add((px[i]! << 16) | (px[i + 1]! << 8) | px[i + 2]!);
  }
  return { there: there / (px.length / 4), shades: shades.size };
}
