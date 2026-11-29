/**
 * Each keepsake's own symbol (2026-11-29; data/keepsakes.ts), a line mark in the menus' accent like the relics' (ui/relicGlyphs.ts),
 * named by what the keepsake does: a cartridge, a stack of coin, a flask, a lens, a glass, a boot, bands of cloth, a tally, a key.
 * Keyed by keepsake id, so a new keepsake needs one too.
 */

import type { KeepsakeId } from '../data/keepsakes';
import { ACCENT } from './menuParts';

const SVG = 'http://www.w3.org/2000/svg';

const ROUND = '<path d="M9 21V10c0-3 1.5-6 3-7 1.5 1 3 4 3 7v11ZM9 17h6"/>';
const FLASK = '<path d="M10 3h4M10.5 3v5L6 18c-.6 1.6.4 3 2 3h8c1.6 0 2.6-1.4 2-3l-4.5-10V3M8 15h8"/>';

/** Each mark's shapes on a 24-unit square. */
const MARKS: Record<KeepsakeId, string> = {
  sextonBelt: ROUND,
  oldGold: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
  flaskCase: FLASK,
  starryLens: '<circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  fieldGlass: '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5 21 21M7 10h6M10 7v6"/>',
  campBoots: '<path d="M8 3h6v10l5 3c1 .6 1.5 1.5 1.5 3v1H6v-7c0-2 2-3 2-6ZM6 17h14.5"/>',
  crawlWraps: '<path d="M4 8c4-3 12-3 16 0M4 12.5c4-3 12-3 16 0M4 17c4-3 12-3 16 0"/>',
  tsathTally: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8v8M12 8v8M15 8v8M8 14.5l8-5"/>',
  alertPouch: ROUND,
  cylinderSling: FLASK,
  silverChain: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16 16l2.5-2.5M19 19l1.5-1.5"/>',
};

/** A keepsake's symbol as an inline SVG in the accent colour, sized to sit at the start of a button's line. */
export function keepsakeGlyph(id: KeepsakeId, size = 18): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = `width:${size}px;height:${size}px;flex:none;margin-right:9px;vertical-align:-4px;color:${ACCENT};fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round`;
  svg.innerHTML = MARKS[id];
  return svg;
}
