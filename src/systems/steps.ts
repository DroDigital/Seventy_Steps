/**
 * The three steps of the Tall Man's path (2026-12-28; docs/OUTSIDENESS.md 3.1 and 9.4): which of them is due, and how much is still wanting
 * for it. A step is due when the page is full (data/outside.ts `OUTSIDE.asks`), when horrors have fallen in lands enough, and when the one
 * before it is taken; it is asked by the tall man, who sees to it that it is never at the first meeting, and never two at one. Taking and
 * undoing one is in outsideness.ts. And the shorter way at the foot of the throne, for whoever has not gone the long one: the names are read.
 * Pure: no Three.js.
 */

import { DEEDS, NAMES } from '../data/deeds';
import { OUTSIDE, WEIGHT } from '../data/outside';
import { worldLayout } from '../world/placements';
import type { Game } from './components';
import { courtOpen, ended } from './endings';
import { claimed, outsideness, outsideStage, signed, takeNames, type Step } from './outsideness';

/** The land each horror stands in, by its spawn's id. */
let homes: ReadonlyMap<string, string> | null = null;
const homeOf = (spawn: string): string | undefined => (homes ??= new Map(worldLayout().spawns.filter((s) => s.id.startsWith('boss:')).map((s) => [s.id, s.region]))).get(spawn);

/** The lands in which a horror has fallen, the university among them, in the order they first did. */
export const landsFallen = (g: Pick<Game, 'overworld'>): string[] => [...new Set([...(g.overworld?.slain ?? [])].flatMap((id) => homeOf(id) ?? []))];

/** The free demo has the first of them, and the three stages up to it (docs/OUTSIDENESS.md 12). */
export const DEMO_STEPS = 1;
const last = (g: Game): Step => (__DEMO__ || g.demo ? DEMO_STEPS : 3);

/** The step that comes next: none once all of them are taken, or an ending has been told. */
export function nextStep(g: Game): Step | null {
  if (!g.overworld || ended(g)) return null;
  const n = ([1, 2, 3] as const).find((k) => !signed(g, k));
  return n && n <= last(g) ? n : null;
}

/** What is wanting for the next step. */
export interface Wanting {
  step: Step;
  weight: number; // of deeds, until the page is full (0: it is)
  lines: number; // so many more of the lightest kind fill it for certain: 'Room for four lines more.' Fewer do, if they are heavier
  lands: number; // and in so many more lands a horror has to fall
}

const LIGHTEST = Math.min(...Object.values(WEIGHT));

/** How much is still wanting for the next step; null where there is none to come. */
export function wanting(g: Game): Wanting | null {
  const step = nextStep(g);
  if (!step) return null;
  const weight = Math.max(0, OUTSIDE.asks[step - 1]! - outsideness(g));
  return { step, weight, lines: Math.ceil(weight / LIGHTEST), lands: Math.max(0, OUTSIDE.lands[step - 1]! - landsFallen(g).length) };
}

/** The step that can be asked for now, or null. */
export function stepDue(g: Game): Step | null {
  const w = claimed(g) ? wanting(g) : null;
  return w && !w.weight && !w.lands ? w.step : null;
}

/** Whether the names can be read: at the foot of the throne, below the last stage, and when the page is not full (if it is, he asks for the step that is due). */
export const namesOpen = (g: Game): boolean => Object.hasOwn(DEEDS, NAMES) && courtOpen(g) && !ended(g) && outsideStage(g) < 5 && stepDue(g) === null;

/** The names are read aloud, once: all three steps, and whatever is lacking to the herald's threshold. It is not undone. False where they cannot be. */
export const readNames = (g: Game): boolean => namesOpen(g) && takeNames(g);
