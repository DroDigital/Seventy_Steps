/**
 * What the investigator carries, drawn for the HUD's belt (docs/HUD.md; 2026-12-29): the Reagent's syringe, the round flask of Laudanum, the revolver's cylinder seen from behind and the can of
 * lamp oil, in the silhouettes the menus' marks have (tools/fonts/signs.py), so that a thing is known in both by the same shape, and in the glass and the brass of the instrument over them, under the
 * same light from the upper left (render/instrument/glassShaders.ts). Each shows of itself how much is left. Their parts have classes, by which ui/belt.ts moves them.
 */

let made = 0;

export interface Drawing {
  html: string;
  wide: number; // px, 32 high
}

const svg = (wide: number, defs: string, body: string): Drawing => ({ wide, html: `<svg width="${wide}" height="32" viewBox="0 0 ${wide} 32" fill="none" aria-hidden="true"><defs>${defs}</defs>${body}</svg>` });

const ramp = (id: string, stops: readonly (readonly [number, string])[], upright = true): string =>
  `<linearGradient id="${id}" ${upright ? 'x1="0" y1="0" x2="0" y2="1"' : 'x1="0" y1="0" x2="1" y2="0"'}>${stops.map(([at, colour]) => `<stop offset="${at}" stop-color="${colour}"/>`).join('')}</linearGradient>`;

/** The brass of the instrument, across a round part: dark, lit, dark, and a little light from below. */
const BRASS: readonly (readonly [number, string])[] = [[0, '#4a3820'], [0.2, '#caa468'], [0.34, '#fff0c8'], [0.48, '#b48c50'], [0.8, '#3d2d1a'], [1, '#7d6138']];
const STEEL: readonly (readonly [number, string])[] = [[0, '#4c5058'], [0.26, '#d4dae0'], [0.38, '#ffffff'], [0.55, '#8b919b'], [0.85, '#2e3037'], [1, '#6d727b']];

/** How far the plunger runs, from full to empty. */
export const STROKE = 12.4;

/** Aslant, its needle down: the glass, what is in it, and the plunger that stands where the doses do (`.plunger` is shifted along it, `.liquid` scaled). */
export function syringeArt(): Drawing {
  const id = `belt${++made}`;
  return svg(
    36,
    ramp(`${id}l`, [[0, '#1f5a3a'], [0.24, '#5fbd7e'], [0.5, '#47a069'], [0.72, '#a9f2b4'], [0.86, '#5cc081'], [1, '#174a30']]) +
      ramp(`${id}g`, [[0, 'rgba(226,240,240,.62)'], [0.16, 'rgba(120,140,146,.2)'], [0.6, 'rgba(12,16,20,.5)'], [1, 'rgba(150,170,176,.3)']]) +
      ramp(`${id}b`, BRASS) + ramp(`${id}s`, STEEL),
    `<g transform="translate(16.2 18.2) rotate(-42)">
      <path d="M-20-.35-10.6-.6V.6L-20 .35Z" fill="url(#${id}s)"/>
      <path d="M-12.6-1.1-11.4-1.5V1.5L-12.6 1.1Z" fill="url(#${id}s)"/><path d="M-11.5-1.7-8.6-3.4V3.4L-11.5 1.7Z" fill="url(#${id}b)"/>
      <rect x="-8.6" y="-4.3" width="15.4" height="8.6" rx=".8" fill="#0b0d11" fill-opacity=".78"/>
      <rect class="liquid" x="-7.9" y="-3.55" width="${STROKE}" height="7.1" fill="url(#${id}l)"/>
      <g class="plunger"><rect x="6" y="-.85" width="11.6" height="1.7" fill="url(#${id}s)"/><rect x="${-7.9 + STROKE}" y="-3.55" width="2.1" height="7.1" rx=".5" fill="#17120f"/><path d="M${-7.9 + STROKE + 0.5}-3V3" stroke="#6b5a4c" stroke-width=".5"/><circle cx="19.2" cy="0" r="2.35" stroke="url(#${id}b)" stroke-width="1.35"/></g>
      <rect x="-8.6" y="-4.3" width="15.4" height="8.6" rx=".8" fill="url(#${id}g)" fill-opacity=".34"/>
      <path d="M-5.3-4.1V-1.7M-2.2-4.1V-2.5M.9-4.1V-1.7M4-4.1V-2.5" stroke="#f6faf4" stroke-opacity=".8" stroke-width=".6"/>
      <path d="M-8.2-4.15H6.4" stroke="#eaf4f2" stroke-opacity=".72" stroke-width=".55"/><path d="M-8.2 4.15H6.4" stroke="#c6d6d6" stroke-opacity=".34" stroke-width=".55"/>
      <path d="M-7.4-2.35H5.6" stroke="#fff" stroke-opacity=".62" stroke-width=".7" stroke-linecap="round"/>
      <rect x="6.1" y="-6.3" width="1.9" height="12.6" rx=".9" fill="url(#${id}b)"/><rect x="-9.2" y="-4.7" width="1.3" height="9.4" rx=".5" fill="url(#${id}b)"/>
    </g>`,
  );
}

const FLASK = 'M8.7 7.2V11.4C8.7 13.6 2.4 15.4 2.4 22.2 2.4 27.8 5.6 30.6 8.6 30.6H14.4C17.4 30.6 20.6 27.8 20.6 22.2 20.6 15.4 14.3 13.6 14.3 11.4V7.2Z';
/** Where the tincture stands in it, full and gone. */
export const TINCTURE = { full: 15.6, gone: 30.8 };

/** Stoppered, the tincture's red-brown in it (`.level` is shifted down as it is drunk): a round glass, which gathers the light at its foot and mirrors the window. */
export function flaskArt(): Drawing {
  const id = `belt${++made}`;
  return svg(
    23,
    `<radialGradient id="${id}l" cx=".6" cy=".72" r=".78"><stop offset="0" stop-color="#f2a154"/><stop offset=".3" stop-color="#b9622b"/><stop offset=".68" stop-color="#6e2c14"/><stop offset="1" stop-color="#30100a"/></radialGradient>
    <radialGradient id="${id}r" cx=".5" cy=".56" r=".56"><stop offset=".72" stop-color="#fff" stop-opacity="0"/><stop offset=".9" stop-color="#ffe6c4" stop-opacity=".2"/><stop offset="1" stop-color="#fff2dc" stop-opacity=".62"/></radialGradient>` +
      ramp(`${id}c`, [[0, '#5b3d22'], [0.3, '#d3a870'], [0.6, '#96693c'], [1, '#4a301b']], false) + ramp(`${id}n`, [[0, 'rgba(255,244,226,.5)'], [0.22, 'rgba(255,255,255,.08)'], [0.8, 'rgba(0,0,0,.1)'], [1, 'rgba(255,236,206,.34)']], false) + `<clipPath id="${id}k"><path d="${FLASK}"/></clipPath>`,
    `<path d="${FLASK}" fill="#0f0b0c" fill-opacity=".78"/>
    <g clip-path="url(#${id}k)"><g class="level"><rect x="0" y="${TINCTURE.full}" width="23" height="18" fill="url(#${id}l)"/><ellipse cx="11.5" cy="${TINCTURE.full + 0.5}" rx="9.6" ry="1.05" fill="#d98a48"/><path d="M1 ${TINCTURE.full + 0.9}Q11.5 ${TINCTURE.full + 2.5} 22 ${TINCTURE.full + 0.9}" stroke="#ffdcae" stroke-opacity=".8" stroke-width=".55"/></g>
      <rect x="0" y="13" width="23" height="18.5" fill="url(#${id}r)"/><rect x="8.2" y="7" width="6.6" height="7" fill="url(#${id}n)"/></g>
    <path d="${FLASK}" stroke="#fbead0" stroke-opacity=".42" stroke-width=".6"/>
    <g fill="#fffaf0" fill-opacity=".86"><path d="M5.5 19.3 7 18.7 7.1 20.5 5.5 20.9ZM7.5 18.5 9 18 9.1 20.1 7.6 20.4ZM5.5 21.4 7.1 21 7.3 23 5.7 23.2ZM7.7 20.9 9.2 20.6 9.3 22.8 7.8 23Z"/></g>
    <path d="M9.1 1.2H13.9L13.5 5.6H9.5Z" fill="url(#${id}c)"/><path d="M9.4 1.5H13.6" stroke="#efcf9c" stroke-opacity=".7" stroke-width=".6"/><rect x="7.6" y="5.4" width="7.8" height="2" rx="1" fill="#e9dcc4"/><path d="M8.2 6.9H14.8" stroke="#6e5c48" stroke-opacity=".7" stroke-width=".6"/>`,
  );
}

const CAN = 'M3.4 14.2 5.8 11.2H18.2L20.6 14.2V29.6Q20.6 30.6 19.6 30.6H4.4Q3.4 30.6 3.4 29.6Z';

/** A can with a spout, and on its side a drop in the colour of what is to go in the next flask thrown (`--oil`). */
export function oilArt(): Drawing {
  const id = `belt${++made}`;
  return svg(
    28,
    ramp(`${id}t`, [[0, '#26262a'], [0.16, '#6d6f74'], [0.27, '#c6c9cc'], [0.38, '#7f8186'], [0.72, '#34353a'], [0.92, '#202126'], [1, '#54565c']], false) + ramp(`${id}b`, BRASS, false) + ramp(`${id}s`, STEEL) +
      `<radialGradient id="${id}o" cx=".38" cy=".42" r=".72"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>`,
    `<path d="M12 8.6C12 5.2 15.6 5.8 18.8 4L25.4.9" stroke="#0b090c" stroke-width="3.4" stroke-linecap="round"/><path d="M12 8.6C12 5.2 15.6 5.8 18.8 4L25.4.9" stroke="#8d9096" stroke-width="1.8" stroke-linecap="round"/><path d="M11.7 8C11.9 5 15.4 5.3 18.6 3.6L25.2.6" stroke="#eef1f3" stroke-opacity=".8" stroke-width=".5" stroke-linecap="round"/>
    <path d="${CAN}" fill="url(#${id}t)" stroke="#0b090c" stroke-width=".7"/><path d="M3.8 14.3H20.2M3.8 28.6H20.2" stroke="#0b090c" stroke-opacity=".5" stroke-width=".6"/><path d="M3.8 15H20.2M3.8 29.2H20.2" stroke="#fff" stroke-opacity=".28" stroke-width=".5"/><path d="M5.9 11.6H18.1" stroke="#fff" stroke-opacity=".42" stroke-width=".6"/>
    <rect x="7.4" y="8" width="9.2" height="3.4" rx=".8" fill="url(#${id}b)"/>
    <path d="M12 15.4C12 15.4 8.1 19.9 8.1 23A3.9 3.9 0 0 0 15.9 23C15.9 19.9 12 15.4 12 15.4Z" fill="var(--oil,#e0b355)" stroke="#0b090c" stroke-opacity=".85" stroke-width=".9"/><path d="M12 15.4C12 15.4 8.1 19.9 8.1 23A3.9 3.9 0 0 0 15.9 23C15.9 19.9 12 15.4 12 15.4Z" fill="url(#${id}o)"/>`,
  );
}

export const CHAMBERS = 6;

/** The cylinder from behind, the chamber under the hammer uppermost: brass or silver heads where there is a round, and the bore where there is none (`.rotor` turns; `.chamber[data-on]`). */
export function cylinderArt(): Drawing {
  const id = `belt${++made}`;
  const at = (i: number, r: number): [number, number] => [16 + Math.sin((i * Math.PI) / 3) * r, 16 - Math.cos((i * Math.PI) / 3) * r];
  const chambers = Array.from({ length: CHAMBERS }, (_, i) => {
    const [x, y] = at(i, 8.9).map((n) => n.toFixed(2));
    return `<g class="chamber" data-on="0"><circle cx="${x}" cy="${y}" r="4.1" fill="url(#${id}h)" stroke="#c3c9d2" stroke-opacity=".36" stroke-width=".55"/><g class="round"><circle cx="${x}" cy="${y}" r="3.8" fill="url(#${id}b)" stroke="#20160a" stroke-width=".5"/><circle cx="${x}" cy="${y}" r="2.95" stroke="#2c1d0a" stroke-opacity=".32" stroke-width=".4"/><circle cx="${x}" cy="${y}" r="1.4" fill="url(#${id}p)" stroke="rgba(30,18,6,.7)" stroke-width=".5"/></g></g>`;
  }).join('');
  const flutes = Array.from({ length: CHAMBERS }, (_, i) => {
    const [x, y] = at(i + 0.5, 14.5).map((n) => n.toFixed(2));
    return `<circle cx="${x}" cy="${y}" r="1.9" fill="#060508"/>`;
  }).join('');
  return svg(
    32,
    `<linearGradient id="${id}s" x1=".12" y1=".08" x2=".86" y2=".94"><stop offset="0" stop-color="#b9c0ca"/><stop offset=".2" stop-color="#6d737e"/><stop offset=".46" stop-color="#33353d"/><stop offset=".7" stop-color="#1b1b21"/><stop offset="1" stop-color="#4b4e58"/></linearGradient>
    <radialGradient id="${id}b" cx=".34" cy=".28" r=".82"><stop offset="0" stop-color="var(--head-hi,#fff0c6)"/><stop offset=".42" stop-color="var(--head,#c99f55)"/><stop offset="1" stop-color="var(--head-lo,#553817)"/></radialGradient>
    <radialGradient id="${id}p" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#e6b98a"/><stop offset="1" stop-color="#5c3218"/></radialGradient>
    <radialGradient id="${id}h" cx=".6" cy=".66" r=".62"><stop offset="0" stop-color="#1d1d25"/><stop offset=".7" stop-color="#07060a"/><stop offset="1" stop-color="#020203"/></radialGradient>`,
    `<circle cx="16" cy="16" r="14.4" fill="url(#${id}s)" stroke="#060508" stroke-width="1.1"/><circle cx="16" cy="16" r="13.5" stroke="#dfe5ee" stroke-opacity=".2" stroke-width=".45"/>
    <g class="rotor">${flutes}${chambers}<circle cx="16" cy="16" r="3.5" fill="#23242b" stroke="#08070a" stroke-width=".4"/><path d="M16 12.9 17.1 15 19.4 15.1 17.8 16.8 18.6 19 16 17.8 13.4 19 14.2 16.8 12.6 15.1 14.9 15Z" fill="#ced4dc" stroke="#17161b" stroke-width=".4"/><circle cx="16" cy="16.1" r=".8" fill="#17161b"/></g>
    <path d="M4.3 11.4A12.9 12.9 0 0 1 11.6 3.8" stroke="#fff" stroke-opacity=".5" stroke-width=".7" stroke-linecap="round"/><path d="M27.9 20.2A12.9 12.9 0 0 1 22.5 27.2" stroke="#b9a2ff" stroke-opacity=".22" stroke-width=".7" stroke-linecap="round"/>`,
  );
}

/** A round on its own, beside the count of the kind that is not in the cylinder: lead has a blunt nose, silver a sharp one. */
export const bulletArt = (silver: boolean): string =>
  silver
    ? '<svg width="7" height="16" viewBox="0 0 7 16" fill="none" aria-hidden="true"><path d="M3.5.6C5.2 2.6 6 4.8 6 7.2H1C1 4.8 1.8 2.6 3.5.6Z" fill="#eef5fd" stroke="#0b0a0e" stroke-width=".6"/><path d="M1 7.8H6V14.4H1Z" fill="#aebfd2" stroke="#0b0a0e" stroke-width=".6"/><path d="M.6 14.2H6.4V15.6H.6Z" fill="#dbe6f2"/></svg>'
    : '<svg width="7" height="16" viewBox="0 0 7 16" fill="none" aria-hidden="true"><path d="M1 7.2V4.6C1 2.4 2 1.6 3.5 1.6S6 2.4 6 4.6V7.2Z" fill="#8f8a86" stroke="#0b0a0e" stroke-width=".6"/><path d="M1 7.8H6V14.4H1Z" fill="#c99f55" stroke="#0b0a0e" stroke-width=".6"/><path d="M.6 14.2H6.4V15.6H.6Z" fill="#ecd08c"/></svg>';
