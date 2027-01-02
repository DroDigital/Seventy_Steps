/**
 * The signs of the afflictions (2026-12-29; data/afflictions.ts, docs/AFFLICTIONS.md §2). In the middle column, where what builds up in the investigator stands (ui/bossHud.ts), a medal for each that has
 * touched him: the sign on dark glass in a brass rim, filling from its foot as it loads; full, it is lit through, swells once, and its rim burns down as the affliction runs its course. Beside a foe's line
 * of life, a horror's name and the companion's instruments, the same signs small and bare: filling, then lit, with a line under each that says how long it holds. A sign comes with the first touch and goes
 * with the last of it. Read-only on the simulation.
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

const POP: Keyframe[] = [{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: 0.22 }, { transform: 'scale(.94)', offset: 0.6 }, { transform: 'scale(1)' }];

export interface AilRow {
  readonly row: HTMLDivElement;
  /** Shows what stands on `id` now (null: no one). True while there is anything to show. */
  show(g: Pick<Game, 'ecs'>, id: Entity | null): boolean;
  /** Shows these, of whoever it is that the row is for. */
  set(states: readonly AilState[]): void;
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
  const write = (states: readonly AilState[], known: boolean): void => {
    setStyle(row, 'display', states.length ? 'flex' : 'none');
    for (const [kind, slot] of slots) {
      const s = states.find((x) => x.kind === kind);
      setStyle(slot.root, 'display', s ? 'block' : 'none');
      if (!s) {
        held.delete(kind);
        continue;
      }
      slot.set(s);
      if (s.left <= 0) held.delete(kind);
      else if (!held.has(kind)) {
        held.add(kind);
        if (known && !reducedMotion()) slot.root.animate?.(POP, { duration: 460, easing: 'ease-out' });
      }
    }
  };
  write([], false);
  return {
    row,
    set: (states) => write(states, true),
    show(g, id) {
      const states = id === null ? [] : ailStates(g, id);
      const known = id === whose; // (what already held as a plate came to stand over another is no news)
      if (!known) held.clear();
      whose = id;
      write(states, known);
      return states.length > 0;
    },
  };
}

const classed = (cls: string, parent: HTMLElement, text = ''): HTMLDivElement => {
  const it = el('', text, parent);
  it.className = cls;
  return it;
};

/** The investigator's own: medals in a row (`.medals` in ui/hudCss.ts). */
export function createAilMedals(parent: HTMLElement): AilRow {
  const row = classed('medals', parent);
  return rowOf(row, (kind) => {
    const colour = AIL_COLOUR[kind];
    const root = classed('medal', row);
    root.style.setProperty('--tone', colour);
    root.style.setProperty('--dull', blend(colour, '#4b473f', 0.78));
    root.style.setProperty('--lit', blend(colour, '#fff4dc', 0.42));
    root.style.setProperty('--deep', blend(colour, '#08070b', 0.72));
    classed('rim', root);
    classed('glass', root);
    classed('sign', root, SIGNS[kind]);
    return { root, set: (s) => take(root, s, 0.12 + 0.76 * s.fill) }; // (the sign stands within its line: its foot at an eighth of it, its head at seven)
  });
}

/** A foe's: small signs, `size` pixels, with the line under each that it burns down by (`.marks`). */
export function createAilMarks(parent: HTMLElement, size: number): AilRow {
  const row = classed('marks', parent);
  row.style.setProperty('--size', `${size}px`);
  return rowOf(row, (kind) => {
    const colour = AIL_COLOUR[kind];
    const root = classed('ail', row);
    root.style.setProperty('--tone', colour);
    root.style.setProperty('--dull', blend(colour, '#57524a', 0.78));
    root.style.setProperty('--lit', blend(colour, '#ffffff', 0.25));
    classed('sign', root, SIGNS[kind]);
    classed('runs', root);
    return { root, set: (s) => take(root, s, s.fill) };
  });
}

/** Writes a state for the style sheet to draw: how far the sign is filled, how far its line or its rim is, and whether it holds. */
function take(root: HTMLElement, s: AilState, filled: number): void {
  const lit = s.left > 0;
  const write = (name: string, value: string): void => {
    if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
  };
  write('--full', `${Math.round(filled * 100)}%`);
  write('--runs', (lit ? s.left : s.fill).toFixed(2));
  if ((root.dataset.lit === '1') !== lit) root.dataset.lit = lit ? '1' : '0';
}
