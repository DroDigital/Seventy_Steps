/**
 * Shared UI micro-interaction & atmospheric motion helpers for the Obsidian Veil interface:
 * row ignition flares on upgrade/attunement, smooth numeric count roll-ups, staggered ink reveals,
 * and the procedural Elder Sign astrolabe SVG. All motion degrades cleanly under reduced motion.
 */

export const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Triggers a luminous violet-silver (or warm gold) ignition pulse on a menu row after purchase or equip. */
export function igniteRow(el: HTMLElement | null | undefined, tone: 'violet' | 'gold' = 'violet'): void {
  if (!el || reducedMotion() || typeof el.animate !== 'function') return;
  const glow = tone === 'gold' ? 'rgba(208,182,122,.72)' : 'rgba(176,150,224,.78)';
  const wash = tone === 'gold' ? 'rgba(208,182,122,.28)' : 'rgba(154,126,208,.30)';
  el.animate(
    [
      { boxShadow: `inset 0 0 0 1px ${glow}, 0 0 24px ${glow}`, background: wash },
      { boxShadow: 'inset 0 0 0 0 transparent, 0 0 0 transparent', background: 'transparent' },
    ],
    { duration: 640, easing: 'cubic-bezier(.16,.84,.3,1)' },
  );
}

/** Smoothly rolls an integer display from `from` to `to` over `ms` using cubic ease-out. */
export function animateCount(el: HTMLElement, from: number, to: number, ms = 360): void {
  if (from === to || reducedMotion() || typeof requestAnimationFrame !== 'function') {
    el.textContent = String(to);
    return;
  }
  const t0 = performance.now();
  const step = (now: number): void => {
    if (!el.isConnected) return;
    const p = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = String(Math.round(from + (to - from) * e));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Staggers elements in out of a gentle blur and vertical lift. */
export function staggerReveal(nodes: readonly HTMLElement[], startDelay = 50, stepMs = 34, duration = 380): void {
  if (reducedMotion()) return;
  nodes.forEach((node, i) => {
    if (typeof node.animate !== 'function') return;
    node.animate(
      [
        { opacity: 0, filter: 'blur(7px)', transform: 'translateY(6px)' },
        { opacity: 1, filter: 'blur(0)', transform: 'none' },
      ],
      { duration, delay: startDelay + Math.min(i, 9) * stepMs, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' },
    );
  });
}

/** Procedural SVG of a 1928 Arkham celestial astrolabe (rotating graduated rete, eccentric ecliptic & lunar arc) framing Lovecraft's canonical upright branch-like Elder Sign. */
export function elderAstrolabeSvg(size = 160, stroke = '#a991d4'): string {
  const ticks = [30, 60, 120, 150, 210, 240, 300, 330].map((deg) => {
    const rad = (deg * Math.PI) / 180;
    const [sx, sy] = [Math.sin(rad), -Math.cos(rad)];
    return `<line x1="${(sx * 46.2).toFixed(1)}" y1="${(sy * 46.2).toFixed(1)}" x2="${(sx * 50).toFixed(1)}" y2="${(sy * 50).toFixed(1)}"/>`;
  }).join('');
  return `<svg width="${size}" height="${size}" viewBox="-56 -56 112 112" fill="none" aria-hidden="true">
    <g class="astro-spin">
      <circle cx="0" cy="0" r="50" stroke="${stroke}" stroke-width="0.95" opacity="0.52"/>
      <circle cx="0" cy="0" r="46" stroke="${stroke}" stroke-width="0.55" opacity="0.34"/>
      <g stroke="${stroke}" stroke-width="0.7" opacity="0.48">${ticks}</g>
      <path d="M0,-52 L2,-50 L0,-48 L-2,-50 Z M52,0 L50,2 L48,0 L50,-2 Z M0,52 L2,50 L0,48 L-2,50 Z M-52,0 L-50,2 L-48,0 L-50,-2 Z" fill="${stroke}" opacity="0.62"/>
      <path d="M0,-46 L0,-42 M46,0 L42,0 M0,46 L0,42 M-46,0 L-42,0" stroke="${stroke}" stroke-width="0.75" opacity="0.5"/>
      <circle cx="0" cy="-6" r="35.5" stroke="${stroke}" stroke-width="0.72" opacity="0.44"/>
      <path d="M26.5,-34.2 A4.8,4.8 0 1,1 21.8,-27.4 A3.7,3.7 0 1,0 26.5,-34.2 Z" fill="${stroke}" opacity="0.76"/>
      <path d="M-21.5,19.2 L-20.3,22 L-17.5,23.2 L-20.3,24.4 L-21.5,27.2 L-22.7,24.4 L-25.5,23.2 L-22.7,22 Z" fill="${stroke}" opacity="0.72"/>
    </g>
    <g class="astro-spin-rev">
      <circle cx="0" cy="0" r="35" stroke="${stroke}" stroke-width="0.7" stroke-dasharray="2.2 4.8" opacity="0.45"/>
      <path d="M-20.5,-20.5 A29,29 0 0,1 20.5,-20.5 M20.5,20.5 A29,29 0 0,1 -20.5,20.5" stroke="${stroke}" stroke-width="0.6" opacity="0.36"/>
      <circle cx="22.5" cy="-26.8" r="1.3" fill="${stroke}" opacity="0.7"/>
      <circle cx="12" cy="32.9" r="1.15" fill="${stroke}" opacity="0.65"/>
      <circle cx="-34.5" cy="-6.1" r="1.25" fill="${stroke}" opacity="0.68"/>
    </g>
    <g class="astro-sign">
      <circle cx="0" cy="0" r="22.5" stroke="${stroke}" stroke-width="0.65" opacity="0.34"/>
      <path d="M0,17 L0,-18 M0,-5.5 L8.6,-16 M0,-5.5 L-8.6,-16 M0,5.2 L9.2,-3.2 M0,5.2 L-9.2,-3.2" stroke="${stroke}" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" opacity="0.86"/>
      <circle cx="0" cy="-18" r="1.45" fill="${stroke}" opacity="0.9"/>
      <circle cx="8.6" cy="-16" r="1.2" fill="${stroke}" opacity="0.82"/>
      <circle cx="-8.6" cy="-16" r="1.2" fill="${stroke}" opacity="0.82"/>
      <circle cx="9.2" cy="-3.2" r="1.15" fill="${stroke}" opacity="0.78"/>
      <circle cx="-9.2" cy="-3.2" r="1.15" fill="${stroke}" opacity="0.78"/>
      <circle cx="0" cy="17" r="1.2" fill="${stroke}" opacity="0.78"/>
    </g>
  </svg>`;
}
