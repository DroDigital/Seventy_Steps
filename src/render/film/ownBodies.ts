/**
 * The bodies of the films' people (2027-01-02): copies of those the world had when their cloth was cut and laid (bodies.ts, public/film/laid), which hang on them corner by corner, and when the pictures
 * they wear near a lens were laid on their pages (tools/film/originals.py). The world's go on being worked on; whoever stands in a film is made of these. Render only.
 */

import { loadFigureModels, wearing } from '../figureModels';
import type { CreatureModel } from '../models/modelFormat';
import { TONED } from './tones';

const bodies = new Map<string, CreatureModel>();
let come: Promise<void> | undefined;
/** Sends for them, once. Whoever's did not come is made of the world's. */
export const bringBodies = (): Promise<void> => (come ??= loadFigureModels(TONED, 'film/people', bodies));

/** Makes somebody of them. */
export const asFilmed = <T>(make: () => T): T => wearing(bodies, make);
