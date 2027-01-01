/**
 * The grounds of the realms about one, given to the graphics card before any of them is seen (2027-01-01; docs/GROUNDS.md). A photographed ground is four
 * megabytes and a pair of them eight, and a realm wears four or five such pictures: left to the first sight of its land, they all went in the one frame. So a realm
 * that the land about one is soon to be built of has its own sent one at a time, a frame apart, a pair's two pictures laid together in a frame of their own.
 * What is not near is not sent, and takes none of the card's memory. Render only.
 */
import type * as THREE from 'three';
import { WORLD } from '../data/tuning';
import { regionAt } from '../world/worldMap';
import { isScan } from '../data/groundScans';
import { groundsOf, pairOf, patchFaceOf } from './groundFaces';
import { createTexture, pairTexture } from './worldMaterial';

const AHEAD = 1.5; // chunks past the farthest that is built, at which a realm is looked for
const WAYS = 8;
const EVERY = 20; // frames between one look about and the next

/** The pictures `region` is drawn with, each made when it is asked for. */
function picturesOf(region: NonNullable<ReturnType<typeof regionAt>>): [key: string, make: () => THREE.Texture][] {
  const patch = patchFaceOf(region);
  const [first, second] = pairOf(patch);
  const out = groundsOf(region.id)
    .filter((kind) => isScan(kind) && !(second && (kind === first || kind === second)))
    .map((kind): [string, () => THREE.Texture] => [kind, () => createTexture(kind, 1)]);
  if (first && second) out.push([patch!, () => pairTexture(first, second, 1)]);
  return out;
}

export interface GroundsSent {
  /** One picture at most, for an investigator at (x, z); `all`: every one that is wanted (under a veil). */
  update(x: number, z: number, all: boolean): void;
}

export function createGroundsSent(renderer: Pick<THREE.WebGLRenderer, 'initTexture'>): GroundsSent {
  const known = new Set<string>(); // realms and pictures already asked for
  const waiting: (() => THREE.Texture)[] = [];
  let made: THREE.Texture | undefined;
  let frame = 0;
  const lookAbout = (x: number, z: number): void => {
    const reach = (WORLD.load + AHEAD) * WORLD.chunk;
    for (let i = -1; i < WAYS * 2; i++) {
      const far = i < 0 ? 0 : i < WAYS ? reach * 0.5 : reach;
      const region = regionAt(x + Math.sin((i / WAYS) * 2 * Math.PI) * far, z + Math.cos((i / WAYS) * 2 * Math.PI) * far);
      if (!region || known.has(`realm ${region.id}`)) continue;
      known.add(`realm ${region.id}`);
      for (const [key, make] of picturesOf(region)) {
        if (known.has(key)) continue;
        known.add(key);
        waiting.push(make);
      }
    }
  };
  return {
    update(x, z, all) {
      if (frame++ % EVERY === 0 || all) lookAbout(x, z);
      do {
        if (made) {
          renderer.initTexture(made);
          made = undefined;
        } else made = waiting.shift()?.();
      } while (all && (made || waiting.length > 0));
    },
  };
}
