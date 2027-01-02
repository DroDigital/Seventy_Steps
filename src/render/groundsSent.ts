/**
 * The grounds of the realms about one, given to the graphics card before any of them is seen (2027-01-01; docs/GROUNDS.md). A photographed ground is four
 * megabytes and a pair of them eight, and a realm wears four or five such pictures: left to the first sight of its land, they all went in the one frame. So a realm
 * that the land about one is soon to be built of has its own sent one at a time, a frame apart, a pair's two pictures laid together in a frame of their own.
 * What is not near is not sent; and what one has been gone from for a while is taken from the card again (2027-01-02: it was kept for good, and a game that
 * went through every realm held a quarter of a gigabyte of grounds). Render only.
 */
import type * as THREE from 'three';
import { REGIONS } from '../data/regions';
import { WORLD } from '../data/tuning';
import { realmAt } from '../world/worldMap';
import { isScan } from '../data/groundScans';
import { groundsOf, pairOf, patchFaceOf } from './groundFaces';
import type { TextureKind } from './textures';
import { createTexture, pairTexture } from './worldMaterial';

const AHEAD = 1.5; // chunks past the farthest that is built, at which a realm is looked for
const WAYS = 8;
const EVERY = 20; // frames between one look about and the next
const GONE = 90; // looks (half a minute) after which a realm that is no longer near has its pictures let go

/** The pictures `region` is drawn with, each made when it is asked for. */
function picturesOf(region: NonNullable<ReturnType<typeof realmAt>>): [key: string, make: () => THREE.Texture][] {
  const patch = patchFaceOf(region);
  const [first, second] = pairOf(patch);
  const out = groundsOf(region.id)
    .filter((kind) => isScan(kind) && !(second && (kind === first || kind === second)))
    .map((kind): [string, () => THREE.Texture] => [kind, () => createTexture(kind, 1)]);
  if (first && second) out.push([patch!, () => pairTexture(first, second, 1)]);
  return out;
}

/** The realms that the land about (x, z) is built of, or soon will be. */
export function realmsAbout(x: number, z: number): NonNullable<ReturnType<typeof realmAt>>[] {
  const reach = (WORLD.load + AHEAD) * WORLD.chunk;
  const out = new Set<NonNullable<ReturnType<typeof realmAt>>>();
  for (let i = -1; i < WAYS * 2; i++) {
    const far = i < 0 ? 0 : i < WAYS ? reach * 0.5 : reach;
    const region = realmAt(x + Math.sin((i / WAYS) * 2 * Math.PI) * far, z + Math.cos((i / WAYS) * 2 * Math.PI) * far);
    if (region) out.add(region);
  }
  return [...out];
}

/** The grounds of the land that the world is first built of: about `at`, where the last game was left, and at home, by whose grounds the programs made ahead are made and where a new game begins. */
export function groundsAbout(at?: { readonly x: number; readonly z: number }): TextureKind[] {
  const home = REGIONS[0]!;
  const tile = WORLD.regionChunks * WORLD.chunk;
  const [x, z] = [(home.area[0] + home.area[2] / 2) * tile, (home.area[1] + home.area[3] / 2) * tile];
  return [home, ...realmsAbout(x, z), ...(at ? realmsAbout(at.x, at.z) : [])].flatMap((r) => groundsOf(r.id));
}

export interface GroundsSent {
  /** One picture at most, for an investigator at (x, z); `all`: every one that is wanted (under a veil). */
  update(x: number, z: number, all: boolean): void;
}

export function createGroundsSent(renderer: Pick<THREE.WebGLRenderer, 'initTexture'>): GroundsSent {
  const known = new Map<string, { away: number; keys: readonly string[] }>(); // the realms whose pictures were asked for, how many looks they have not been near, and what they wear
  const worn = new Map<string, THREE.Texture | null>(); // the pictures asked for; null: not yet sent
  const waiting: { key: string; make: () => THREE.Texture }[] = [];
  let made: THREE.Texture | undefined;
  let frame = 0;
  const lookAbout = (x: number, z: number): void => {
    for (const r of known.values()) r.away++;
    for (const region of realmsAbout(x, z)) {
      const was = known.get(region.id);
      if (was) {
        was.away = 0;
        continue;
      }
      const pictures = picturesOf(region);
      known.set(region.id, { away: 0, keys: pictures.map(([key]) => key) });
      for (const [key, make] of pictures) {
        if (worn.has(key)) continue;
        worn.set(key, null);
        waiting.push({ key, make });
      }
    }
    for (const [id, { away, keys }] of known) if (away > GONE) {
      known.delete(id);
      for (const key of keys) {
        if ([...known.values()].some((r) => r.keys.includes(key))) continue;
        worn.get(key)?.dispose(); // (the card's copy: it is sent again if it is drawn again)
        worn.delete(key);
        const k = waiting.findIndex((w) => w.key === key);
        if (k >= 0) waiting.splice(k, 1);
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
        } else {
          const next = waiting.shift();
          if (next) worn.set(next.key, (made = next.make()));
        }
      } while (all && (made || waiting.length > 0));
    },
  };
}
