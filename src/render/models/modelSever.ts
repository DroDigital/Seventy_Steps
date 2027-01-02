/**
 * What is left of a body that a blade has parted, and what came off it, which is the same kind of thing (docs/IMPACT.md §7): its flesh (flesh.ts), the
 * bones it has lost, what remains of the shapes a blow is met by, and how far the blood has come up in each raw face. From its first cut on it
 * is drawn with a mesh of its own (modelBatch.ts `carve`), made when it is next drawn. Render only.
 */

import type { Matter } from '../../data/impact';
import { cutCapsule } from '../physics/dollPlan';
import { shapesOf } from './bodyCapsules';
import { fleshOf, type Flesh } from './flesh';
import { redden, stageAt } from './fleshPage';
import type { Carved } from './modelBatch';
import { insideOf, severed, type Cut } from './modelCut';
import type { CreatureModel } from './modelFormat';

/** Has a mesh made for a body of this flesh; none where nothing is drawn. */
export type Carve = (flesh: Flesh) => Carved;
/** One of the shapes a blow is met by, as a model has it: its bone, its two ends, its radius. */
export type Shape = readonly number[];

export interface Remnant {
  readonly flesh: Flesh;
  readonly lost: Uint8Array; // by bone: 1 for one it has not any more, or that was cut through
  readonly gone: Uint8Array; // by bone: 1 for one it has nothing of any more
  readonly shapes: readonly (readonly Shape[])[]; // by part
  /** To be drawn this frame at `time`: its row in the batch, or -1 where there is no room, or no picture. */
  put(time: number): number;
  /** A blade goes through it: this is what stays from now on, and the return what came off. */
  sever(cut: Cut, how: { matter: Matter; ragged: number }, time: number): Remnant;
  /** Its mesh is let go (it is made again, should it be drawn again). */
  drop(): void;
}

interface Left {
  flesh: Flesh;
  lost: Uint8Array;
  gone: Uint8Array;
  shapes: readonly (readonly Shape[])[];
  born: readonly number[]; // when each of its raw faces was made
}

/** A whole body, before the first cut. */
export function remnantOf(model: CreatureModel, carve?: Carve): Remnant {
  const n = model.bones.length;
  return remnant(model, carve, { flesh: fleshOf(model), lost: new Uint8Array(n), gone: new Uint8Array(n), shapes: shapesOf(model), born: [] });
}

function remnant(model: CreatureModel, carve: Carve | undefined, its: Left): Remnant {
  let mesh: Carved | null = null;
  let old: Carved | null = null; // what it was drawn with when a blade met it: in that frame it is seen as it was, and it goes when the new one is there
  const drop = (): void => {
    mesh?.drop();
    old?.drop();
    mesh = old = null;
  };
  return {
    get flesh() { return its.flesh; },
    get lost() { return its.lost; },
    get gone() { return its.gone; },
    get shapes() { return its.shapes; },
    put(time) {
      if (!carve) return -1;
      let redder = false;
      its.born.forEach((at, k) => { if (redden(its.flesh, k + 1, stageAt(time - at))) redder = true; });
      if (!mesh) {
        old?.drop();
        old = null;
        mesh = carve(its.flesh);
      } else if (redder) mesh.reddened();
      return mesh.put();
    },
    sever(cut, { matter, ragged }, time) {
      const { bone } = cut.length;
      const [stays, away] = severed(its.flesh, cut, { matter, inside: insideOf(model, cut.length, matter), ragged, r: cut.across / 2, seed: Math.random() * 100 });
      const [near, far] = shared(its.shapes, cut);
      const born = [...its.born, time];
      const piece: Left = {
        flesh: away, shapes: far, born,
        lost: its.lost.map((l, b) => (l || !cut.off[b] ? 1 : 0)),
        gone: its.gone.map((l, b) => (l || (!cut.off[b] && b !== bone) ? 1 : 0)),
      };
      its = {
        flesh: stays, shapes: near, born,
        lost: its.lost.map((l, b) => (l || cut.off[b] || b === bone ? 1 : 0)),
        gone: its.gone.map((l, b) => (l || cut.off[b] ? 1 : 0)),
      };
      if (mesh) {
        old?.drop();
        [old, mesh] = [mesh, null];
      }
      return remnant(model, carve, piece);
    },
    drop,
  };
}

/** The shapes of a body on either side of a cut. */
function shared(shapes: Left['shapes'], cut: Cut): [near: Shape[][], far: Shape[][]] {
  const [near, far]: [Shape[][], Shape[][]] = [[], []];
  shapes.forEach((of, part) => {
    [near[part], far[part]] = [[], []];
    for (const c of of) {
      if (c[0] !== cut.length.bone) {
        (cut.off[c[0]] ? far : near)[part].push(c);
        continue;
      }
      const halves = cutCapsule({ a: [c[1], c[2], c[3]], b: [c[4], c[5], c[6]], r: c[7] }, cut.at, cut.out);
      halves.forEach((h, k) => { if (h) [near, far][k][part].push([c[0], ...h.a, ...h.b, h.r]); });
    }
  });
  return [near, far];
}
