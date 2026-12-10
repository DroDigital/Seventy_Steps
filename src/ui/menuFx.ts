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

/** Procedural SVG of the five-pointed Elder Sign enclosed in twin astrolabe rings. */
export function elderAstrolabeSvg(size = 160, stroke = '#a991d4'): string {
  return `<svg width="${size}" height="${size}" viewBox="-56 -56 112 112" fill="none" aria-hidden="true">
    <circle cx="0" cy="0" r="50" stroke="${stroke}" stroke-width="0.9" opacity="0.48"/>
    <circle cx="0" cy="0" r="44" stroke="${stroke}" stroke-width="0.7" stroke-dasharray="2.5 4.5" opacity="0.42"/>
    <circle cx="0" cy="0" r="35" stroke="${stroke}" stroke-width="0.5" opacity="0.28"/>
    <path d="M0,-40 L23.5,32.4 L-38,-12.4 L38,-12.4 L-23.5,32.4 Z" stroke="${stroke}" stroke-width="1.25" stroke-linejoin="round" opacity="0.72"/>
    <path d="M-13,0 Q0,-9.5 13,0 Q0,9.5 -13,0 Z" stroke="${stroke}" stroke-width="1.1" fill="rgba(154,126,208,0.12)" opacity="0.8"/>
    <path d="M0,4.2 Q-3.6,0 0,-6.2 Q3.6,0 0,4.2 Z" fill="${stroke}" opacity="0.82"/>
  </svg>`;
}
