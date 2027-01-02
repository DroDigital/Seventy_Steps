/**
 * The smoke that stands on one who died of fire (2027-01-02, docs/AFFLICTION_LOOKS.md §4): a thread, as a snuffed candle's, that goes up straight from the coals, begins to sway, winds about itself and comes apart. Puffs of it, which it was before, were as
 * bright as the ground at night and could not be seen. Drawn by shaders/reek.ts. Render only.
 */

import type * as THREE from 'three';
import { REEK_FRAG, REEK_VERT } from '../shaders/reek';
import { createCards, type Cards } from './cards';

export const createReek = (parent: THREE.Object3D): Cards => createCards(parent, 'ail:reek', REEK_VERT, REEK_FRAG, { depthWrite: false });
