/** Every film there is, by its id (2026-12-25; data/film.ts): the opening, and what comes after each ending (not in the demo). Data only. */

import type { Film } from './film';
import { endingFilms } from './filmsEnding';
import { INTRO_FILM } from './filmsIntro';

export const FILMS: Readonly<Record<string, Film>> = { intro: INTRO_FILM, ...(__DEMO__ ? {} : endingFilms()) };
