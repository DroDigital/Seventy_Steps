/**
 * One step of everything about somebody in the investigator's care, but their feet (2026-12-29; game.ts; docs/IN_YOUR_CARE.md 6.1): the rules
 * (care.ts), their trouble (careTrouble.ts), what is each one's own (`SCENES`: one file a person, and nothing for whoever has none), whoever has come
 * for them (careFoes.ts), and what is said meanwhile (careWords.ts). While there is nobody, and nobody left who had come, nothing of it runs.
 */

import type { CareId } from '../data/careFolk/types';
import { careOf } from '../data/careFolk';
import { distXZ } from '../core/geom';
import { careSystem as rules } from './care';
import { careFoesStep, registerCareFoes } from './careFoes';
import { nightBegins, nightParts, nightStep } from './careNight';
import { careTroubleStep } from './careTrouble';
import { careWordsStep, tellCare } from './careWords';
import type { CareState, Game } from './components';

/** What is their own of somebody's minutes: `begins` once they are in care, or the game goes on from a save; `step` at every step, also when it is over; `parts` after a fall and after a journey. */
export interface CareScene {
  begins?: (g: Game, care: CareState) => void;
  step: (g: Game, care: CareState, dt: number) => void;
  parts?: (g: Game) => void;
}

const SCENES: Partial<Record<CareId, CareScene>> = __DEMO__ ? {} : {
  zadok: { begins: nightBegins, step: nightStep, parts: nightParts },
};

const begun = new WeakSet<CareState>();

export function careSystem(g: Game, dt: number): void {
  rules(g, dt);
  const care = g.care;
  if (care) {
    const scene = SCENES[care.id];
    if (scene && !begun.has(care)) {
      begun.add(care);
      scene.begins?.(g, care);
    }
    careTroubleStep(g, dt);
    if (g.care === care) scene?.step(g, care, dt);
  }
  careFoesStep(g);
  careWordsStep(g);
}

/** Listens for what is said at a change of its own name (a call, a word on coming back), for the blow that turns one of those who came, and for falls and journeys (game.ts). */
export function registerCareScenes(g: Game): void {
  registerCareFoes(g);
  g.events.on('Care', ({ id, change }) => {
    const def = careOf(id);
    if (!def || g.care?.id !== id || (def.mode === 'stays' && change === 'wakes' && !g.care.said.has('greets'))) return; // (he has a word of his own for whoever comes to him for the first time)
    if (change === 'calls' || change === 'wakes' || change === 'fell') tellCare(g, def, change);
    if (change !== 'fell' || !def.says.brings) return;
    const at = g.ecs.c.transform.get(g.care.e)!.pos;
    if (g.ecs.query('drop').some((d) => distXZ(g.ecs.c.transform.get(d)!.pos, at) < 4)) tellCare(g, def, 'brings');
  });
  const parts = (): void => void (g.care && SCENES[g.care.id]?.parts?.(g));
  g.events.on('Respawned', ({ entity }) => void (entity === (g.coop?.host.id ?? g.player.id) && parts()));
  g.events.on('Travelled', parts);
}
