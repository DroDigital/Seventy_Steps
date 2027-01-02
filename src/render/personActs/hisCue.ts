/**
 * What the tall man is to do now (2027-01-02; docs/THE_TALL_MAN.md): written by render/tallManShown.ts as the lines of his talk come up, and read by his act (tallMan.ts), which writes how much
 * there is of the silence while he is at somebody's ear, for render/claimQuiet.ts. There is one of him. Render only.
 */

import type * as THREE from 'three';
import type { HisAct } from '../../data/tallManActs';

/** What he does by himself, when nobody speaks with him: his wet sleeve, the chain with no watch on it, somebody's window over the way. */
export type HisOwn = 'sleeve' | 'chain' | 'window';

export const HIS = {
  is: null as HisAct | 'struck' | null,
  /** Goes up each time something is asked of him. */
  n: 0,
  /** In the world: what it is about (the page he points to, what fell on him). */
  at: null as THREE.Vector3 | null,
  by: null as HisOwn | null,
  window: null as THREE.Vector3 | null,
  /** 0 to 1: how much of every sound is gone, while he says the name. */
  hush: 0,
};
export type HisCue = typeof HIS;
