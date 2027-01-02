/**
 * What was sculpted for the Stairs of Slumber, from the file to the picture and out of it again (2027-01-02; docs/SLUMBER.md). Whoever comes there is kept in the dark until it has been read (`standsThere`): one stood
 * between effigies that held a body and were not to be seen. All of it goes to the graphics card with the picture that is drawn in the dark before the veil lifts (render/pipeline.ts `warm`), and what comes after that
 * one thing a picture (`createSending`): the roots' program, their points and their picture all went half way down the stair, in the frame they were first seen in, and it stood still for them. Render only.
 */

import type * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { GULF } from '../../data/gulf';
import { descentAt } from '../../world/descent';
import { GULF_SCULPTS, loadSculpts } from '../wonders/sculpts';

let rock: Promise<void> = Promise.resolve();
/** The rock about the stairs is being laid up, a step a frame: whoever comes waits for that too. What it gives back is called when it stands. */
export function laying(): () => void {
  let stands = (): void => undefined;
  rock = new Promise((done) => (stands = done));
  return stands;
}

/** Done once all of it has been read that can be and the rock stands, or `most` seconds have gone; at once for who comes to any other place. */
export async function standsThere(at: V3, most: number = GULF.brought.waits): Promise<void> {
  if (descentAt(at.x, at.y, at.z) === null) return;
  let late: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([Promise.all([loadSculpts(GULF_SCULPTS), rock]), new Promise<void>((done) => (late = setTimeout(done, most * 1000)))]);
  clearTimeout(late);
}

export interface Sending {
  /** Another picture is to be drawn; `come`: the first since one came to the stairs. */
  next(come: boolean): void;
  /** Whether `mesh` is to be drawn in it though nothing of it is to be seen: the card has not had it, and it is its turn. Asked of each at every picture, seen or not. */
  wants(mesh: THREE.Object3D): boolean;
  /** The card has nothing of it any more. */
  forget(): void;
}

/** Has each thing drawn once before it is to be seen, so that the card has it: all there is in the first picture after one has come (nobody sees that one), then one in each. */
export function createSending(): Sending {
  const known = new Map<THREE.Object3D, { had: boolean }>();
  let [first, turns] = [true, Infinity];
  return {
    next(come) {
      first ||= come;
      turns = first ? Infinity : 1;
    },
    wants(mesh) {
      let one = known.get(mesh);
      if (!one) {
        const of = { had: false };
        known.set(mesh, (one = of));
        mesh.onAfterRender = () => {
          of.had = true;
          first = false;
        };
      }
      if (one.had || turns <= 0) return false;
      turns--;
      return true;
    },
    forget() {
      for (const one of known.values()) one.had = false;
    },
  };
}
