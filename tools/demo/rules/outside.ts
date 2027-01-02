/**
 * The demo's pruning of the Tall Man's path and of those who wait at the places of interest (2026-12-28; docs/OUTSIDENESS.md,
 * docs/THOSE_WHO_WAIT.md, docs/DEMO_BUILD.md): see rules/index.ts.
 *
 * Whoever waits at a place has everything of theirs in one file: with them go their quest, their things, their deeds, what they say to
 * themselves and what whoever sends one there says of them. What a kept person says of somebody or somewhere the demo has not is written
 * under `__DEMO__` in their own file, and in their translations.
 */

import { KEEP } from '../../../src/data/demoContent.ts';
import type { PruneRule } from '../prune.ts';
import { kept } from './keep.ts';

const [npcs, shutIns, waiting] = [kept('npcs'), kept('shutIns'), kept('placePeople')];
/** Whoever can be spoken with in the demo: at their signs, behind their doors, at the places; and the tall man, whom it has too. */
const speaks = (id: string): boolean => npcs(id) || shutIns(id) || waiting(id) || (KEEP.strangers as readonly string[]).includes(id);

/** The three ways out of the dream (data/roads.ts): the demo has none, so what is said of them is not in it, nor whom it names; nor is the Court, its key, or the night before it. */
const ofRoads = (key: string): boolean => (/^(road|ways|court)\.|^sign\.court|^(end|title|n)\.night/.test(key) || ['lead.voices', 'lead.turnings', 'lead.doctor', 'hud.track.noWay', 'act.keyTry'].includes(key)) && !['ways.own', 'ways.head', 'ways.hint', 'ways.here'].includes(key); // (...but for what heads every leaf of his own notebook, and how a name on one is followed)

export const rules: readonly PruneRule[] = [
  ...(['en', 'de', 'fr', 'es'] as const).map((l): PruneRule => ({ file: `src/data/lang/outside/${l}.ts`, decl: `${l.toUpperCase()}_OUTSIDE`, shape: 'properties', keep: (key) => !ofRoads(key) })),
  // (each of these three removes nothing while whoever stands in it is the demo's own: what is added for the other lands is cut from the day it is there)
  { file: 'src/data/placePeople/index.ts', decl: 'PLACE_PEOPLE', shape: 'elements', by: 'name', keep: waiting, mustRemove: false },
  { file: 'src/data/asks/index.ts', decl: 'ASKS', shape: 'properties', keep: speaks, mustRemove: false },
  { file: 'src/data/lang/story/talks/index.ts', decl: 'TALKS', shape: 'properties', keep: (who) => who === 'ways_back' || speaks(who), mustRemove: false },
  { file: 'src/data/lang/story/care/index.ts', decl: 'CARE_LINES', shape: 'properties', keep: waiting }, // whoever is in the investigator's care in its two lands is one who waits at a place
  { file: 'src/ui/hands.ts', decl: 'OF', shape: 'properties', keep: speaks }, // in whose hand a sheet or a page is written
  { file: 'src/data/fxTuning.ts', decl: 'SPEAKS_WITH', shape: 'properties', keep: speaks }, // how strongly each of them shows that they speak
  // what they do while they wait: how they come round to somebody, and the act itself with all it is made of
  { file: 'src/data/ownActs.ts', decl: 'OWN_ACTS', shape: 'properties', keep: waiting },
  { file: 'src/data/personThings.ts', decl: 'PERSON_THINGS', shape: 'properties', keep: waiting, mustRemove: false },
  { file: 'src/render/personActs/index.ts', decl: 'OWN', shape: 'properties', keep: waiting },
  // somebody in the investigator's care (docs/IN_YOUR_CARE.md): what they do in its scene, and the shadow of whoever was lost
  { file: 'src/render/careActs/index.ts', decl: 'CARE_ACTS', shape: 'properties', keep: waiting },
  { file: 'src/data/careShadows.ts', decl: 'CARE_SHAPES', shape: 'properties', keep: waiting },
  // the deeds that can be done in its two lands, and their lines in the other languages (those of the rest stand together: story/outside/deedsFar.ts)
  { file: 'src/data/deeds.ts', decl: 'DEEDS', shape: 'properties', keep: kept('deeds') },
  // what is written of each of those he stood by, on the page of them: whoever can be spoken with there (and in the other languages as the deeds: story/outside/stoodFar.ts)
  { file: 'src/data/stoodWords.ts', decl: 'STOOD_WORDS', shape: 'properties', keep: speaks },
  { file: 'src/data/lang/story/outside/index.ts', decl: 'OUTSIDE_LINES', shape: 'properties', keep: (part) => !part.endsWith('_far') },
];

export const rest: readonly string[] = [];
