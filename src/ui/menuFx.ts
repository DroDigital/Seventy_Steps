/**
 * Shared UI micro-interaction & atmospheric motion helpers for the Obsidian Veil interface:
 * the candle-light sweep over a row bought or attuned, smooth numeric count roll-ups, staggered ink reveals,
 * and the procedural Elder Sign astrolabe SVG. All motion degrades cleanly under reduced motion.
 */

let still: boolean | null = null; // what Settings › Accessibility › Reduced motion says; until it is read, the system's own wish

/** Whether what moves for its own sake is to be left out: the one switch (Settings › Accessibility), which begins as the system's own. */
export const reducedMotion = (): boolean =>
  still ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

const listeners = new Set<() => void>();

/** The switch as it is set: for the code that asks `reducedMotion`, for the style sheets (`data-motion` on the page), and for what is moving already. */
export function setReducedMotion(on: boolean): void {
  still = on;
  document.documentElement.dataset.motion = on ? 'still' : 'full';
  for (const fn of listeners) fn();
}

/** Calls `fn` whenever the switch is set: for what was made to move, or not to, before it was. */
export const onReducedMotion = (fn: () => void): void => void listeners.add(fn);

/**
 * A row's offering taken (a level bought, a stone set, a relic worn): a band of candle-light passes along it from its mark, and the
 * light it lies in (ui/menuLight.ts) swells from there and is spent. Laid over the row, with no edge to it, and taken away after; the
 * row itself is not touched, so its hover and focus are as they were.
 */
export function igniteRow(el: HTMLElement | null | undefined, tone: 'violet' | 'gold' = 'violet'): void {
  if (!el || reducedMotion() || typeof el.animate !== 'function') return;
  const [core, edge] = tone === 'gold' ? ['226,202,146', '208,182,122'] : ['214,198,246', '176,150,224'];
  const veil = document.createElement('span');
  veil.setAttribute('aria-hidden', 'true');
  veil.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;mask:linear-gradient(transparent,#000 38%,#000 62%,transparent)';
  const band = document.createElement('span');
  band.style.cssText = `position:absolute;top:0;bottom:0;left:0;width:46%;background:linear-gradient(90deg,transparent,rgba(${edge},.12) 38%,rgba(${core},.30) 52%,rgba(${edge},.10) 64%,transparent);filter:blur(2px)`;
  const bloom = document.createElement('span'); // the light it lies in swells, from where its picture stands
  bloom.style.cssText = `position:absolute;left:4px;top:50%;width:96px;height:96px;margin-top:-48px;background:radial-gradient(closest-side,rgba(${core},.42),rgba(${edge},.16) 45%,transparent)`;
  veil.append(bloom, band);
  el.append(veil);
  const ease = 'cubic-bezier(.22,.7,.25,1)';
  const held = { easing: ease, fill: 'forwards' } as const; // each holds its last frame (spent) until the veil is taken away with the longest
  const parts = [
    band.animate([{ transform: 'translateX(-60%)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'translateX(230%)', opacity: 0 }], { duration: 900, ...held }),
    bloom.animate([{ transform: 'scale(.35)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.2 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 1200, ...held }),
  ];
  void Promise.all(parts.map((a) => a.finished)).then(() => veil.remove(), () => veil.remove());
}

/** Smoothly rolls an integer display from `from` to `to` over `ms` using cubic ease-out, each step written by `show`. */
export function animateCount(el: HTMLElement, from: number, to: number, ms = 360, show: (n: number) => string = String): void {
  if (from === to || reducedMotion() || typeof requestAnimationFrame !== 'function') {
    el.textContent = show(to);
    return;
  }
  const t0 = performance.now();
  const step = (now: number): void => {
    if (!el.isConnected) return;
    const p = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = show(Math.round(from + (to - from) * e));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Staggers elements in, each fading up as it lifts into place. (2026-12-25: with no blur: twenty of them blurred at once was what the pause menu's opening waited for.) */
export function staggerReveal(nodes: readonly HTMLElement[], startDelay = 50, stepMs = 34, duration = 380): void {
  if (reducedMotion()) return;
  nodes.forEach((node, i) => {
    if (typeof node.animate !== 'function') return;
    node.animate(
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'none' },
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
