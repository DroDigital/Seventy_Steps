/**
 * The signs of the afflictions (2026-12-29; data/afflictions.ts, docs/AFFLICTIONS.md §3). Beside the investigator's own bars a medal for each
 * that has touched him: the sign on dark glass in a brass rim, filling from its foot as it loads; full, it is lit through, swells once, and its rim
 * burns down as the affliction runs its course. Over a foe, and beside a horror's name, the same signs small and bare: filling, then lit, with
 * a line under each that says how long it holds. A sign comes with the first touch and goes with the last of it. Read-only on the simulation.
 */

import type { Entity } from '../core/ecs';
import { AFFLICTION_IDS, AIL_COLOUR, AILING, type AfflictionId } from '../data/afflictions';
import type { Game } from '../systems/components';
import { blend, el, setStyle } from './hudKit';
import { reducedMotion } from './menuFx';
import { SIGNS } from './signs';

/** How one affliction stands on someone. */
export interface AilState {
  readonly kind: AfflictionId;
  readonly fill: number; // 0..1: how far it has loaded (1 while it holds)
  readonly left: number; // 0..1: what is left of it (0: it does not hold)
}

/** The afflictions to show on `id`, in their order: what holds, and what has begun to load. */
export function ailStates(g: Pick<Game, 'ecs'>, id: Entity): AilState[] {
  const a = g.ecs.c.ail.get(id);
  if (!a) return [];
  return AFFLICTION_IDS.flatMap((kind) => {
    const h = a.held[kind];
    if (h) return [{ kind, fill: 1, left: Math.max(0, Math.min(1, h.left / h.total)) }];
    const loaded = a.load[kind] ?? 0;
    return loaded > 0 ? [{ kind, fill: Math.min(1, loaded / AILING.full), left: 0 }] : [];
  });
}

/** A sign filled from its foot to `fill` in its colour, dull above. */
const filled = (kind: AfflictionId, fill: number): string => {
  const at = `${Math.round(fill * 100)}%`;
  return `linear-gradient(0deg,${AIL_COLOUR[kind]} ${at},${blend(AIL_COLOUR[kind], '#4b473f', 0.78)} ${at})`;
};
const INKED = 'color:transparent;-webkit-background-clip:text;background-clip:text;';
const POP: Keyframe[] = [{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: 0.22 }, { transform: 'scale(.94)', offset: 0.6 }, { transform: 'scale(1)' }];

export interface AilRow {
  readonly row: HTMLDivElement;
  /** Shows what stands on `id` now (null: no one). */
  show(g: Pick<Game, 'ecs'>, id: Entity | null): void;
}

/** One place in a row: what it is made of, and how it takes a state. */
interface Slot {
  readonly root: HTMLElement;
  set(s: AilState): void;
}

function rowOf(row: HTMLDivElement, make: (kind: AfflictionId) => Slot): AilRow {
  const slots = new Map(AFFLICTION_IDS.map((kind) => [kind, make(kind)]));
  const held = new Set<AfflictionId>();
  let whose: Entity | null = null;
  return {
    row,
    show(g, id) {
      const states = id === null ? [] : ailStates(g, id);
      if (id !== whose) held.clear();
      const fresh = id === whose; // (what already held as a plate came to stand over another is no news)
      whose = id;
      for (const [kind, slot] of slots) {
        const s = states.find((x) => x.kind === kind);
        setStyle(slot.root, 'display', s ? 'block' : 'none');
        if (!s) {
          held.delete(kind);
          continue;
        }
        slot.set(s);
        if (s.left > 0 && !held.has(kind)) {
          held.add(kind);
          if (fresh && !reducedMotion()) slot.root.animate(POP, { duration: 460, easing: 'ease-out' });
        } else if (s.left <= 0) held.delete(kind);
      }
    },
  };
}

/** The investigator's own: medals in a row. */
export function createAilMedals(parent: HTMLElement, style: string): AilRow {
  const row = el(`display:flex;gap:5px;${style}`, '', parent);
  return rowOf(row, (kind) => {
    const colour = AIL_COLOUR[kind];
    const root = el('position:relative;width:27px;height:27px;border-radius:50%;filter:drop-shadow(0 1px 3px #000d)', '', row);
    const rim = el('position:absolute;inset:0;border-radius:50%', '', root);
    const glass = el('position:absolute;inset:2.5px;border-radius:50%;box-shadow:inset 0 1px 3px #000', '', root);
    const sign = el(`position:absolute;inset:0;font-size:17px;line-height:27px;text-align:center;text-shadow:none;${INKED}`, SIGNS[kind], root);
    return {
      root,
      set(s) {
        const lit = s.left > 0;
        setStyle(sign, 'background', lit ? blend(colour, '#fff4dc', 0.42) : filled(kind, 0.12 + 0.76 * s.fill)); // (the sign stands within its line: its foot at an eighth of it, its head at seven)
        sign.style.webkitBackgroundClip = 'text'; // (set with `background` it is lost)
        sign.style.backgroundClip = 'text';
        const turn = `${Math.round(360 * (lit ? s.left : s.fill))}deg`;
        setStyle(rim, 'background', `conic-gradient(${lit ? colour : blend(colour, '#a8935f', 0.35)} ${turn},#3a3222 ${turn})`);
        setStyle(glass, 'background', lit ? `radial-gradient(circle at 50% 62%,${colour}cc,${blend(colour, '#08070b', 0.72)} 72%)` : 'radial-gradient(circle at 50% 38%,#16131d,#07060b 78%)');
        setStyle(root, 'boxShadow', lit ? `0 0 11px ${colour}aa` : 'none');
      },
    };
  });
}

/** A foe's: small signs, `size` pixels, with the line under each that it burns down by. */
export function createAilMarks(parent: HTMLElement, style: string, size = 14): AilRow {
  const row = el(`display:flex;gap:3px;justify-content:center;${style}`, '', parent);
  return rowOf(row, (kind) => {
    const colour = AIL_COLOUR[kind];
    const root = el(`position:relative;width:${size + 2}px;height:${size + 4}px;filter:drop-shadow(0 0 1px #000) drop-shadow(0 1px 1px #000)`, '', row);
    const sign = el(`position:absolute;left:0;right:0;top:0;font-size:${size}px;line-height:${size}px;letter-spacing:0;text-align:center;text-shadow:none;${INKED}`, SIGNS[kind], root);
    const line = el(`position:absolute;left:1px;right:1px;bottom:0;height:2px;background:#0009`, '', root);
    const left = el(`height:100%;background:${colour}`, '', line);
    return {
      root,
      set(s) {
        const lit = s.left > 0;
        setStyle(sign, 'background', lit ? blend(colour, '#ffffff', 0.25) : filled(kind, s.fill));
        sign.style.webkitBackgroundClip = 'text';
        sign.style.backgroundClip = 'text';
        setStyle(line, 'visibility', lit ? 'inherit' : 'hidden');
        setStyle(left, 'width', `${(s.left * 100).toFixed(0)}%`);
      },
    };
  });
}
