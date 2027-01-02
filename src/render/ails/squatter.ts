/**
 * What sits on the head of one who is out of their mind (2027-01-02, docs/AFFLICTION_LOOKS.md §4; *Nyarlathotep*: "shadows more grotesque than I can tell came out and squatted on the heads of those who moved"): a hunched dark thing, its knees up and its long fingers
 * about the brow, as the one in Fuseli's picture sits on the sleeper. It is drawn by shaders/squatter.ts, turned to whoever looks. One draw for all of them, and none while nobody is mad. Render only.
 */

import type * as THREE from 'three';
import { SQUATTER_FRAG, SQUATTER_VERT } from '../shaders/squatter';
import { createCards, type Cards } from './cards';

export const createSquatters = (parent: THREE.Object3D): Cards => createCards(parent, 'ail:squatter', SQUATTER_VERT, SQUATTER_FRAG);
