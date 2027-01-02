/**
 * What stands in company on the land of a planted realm (2027-01-02, the author's "why do all the regions look so empty ?"; docs/FLORA_OUTER.md, "They are empty: fill them"): a crescent of pedestals, an arch
 * with its fallen stones about its feet, globes in a spiral each larger than the last. Stones strewn evenly say nothing; these are composed, set down whole by world/groves.ts where there is the room for
 * them, by the roads first, and drawn in forms of their own (render/outerForms.ts). Metres, radians; a piece's x is to the right of who looks out of the work's front, z before him. Data only.
 */

import type { PropKind } from './regions';

/** The forms only a work, or the look of its own realm, draws (render/outerForms.ts). */
export const WORK_FORMS = ['pedestal', 'seated', 'stele', 'arch', 'archfoot', 'fallen', 'glass', 'spawn', 'tally'] as const;
export type WorkForm = (typeof WORK_FORMS)[number];
export const isWorkForm = (form: string | undefined): form is WorkForm => form !== undefined && (WORK_FORMS as readonly string[]).includes(form);

export interface WorkPiece {
  readonly kind: PropKind;
  readonly form: WorkForm;
  readonly at: readonly [x: number, z: number];
  /** The bearing of its own front, over the work's (0: the same way). */
  readonly turn?: number;
  /** Half its breadth (a round thing's radius), half its depth (0: round), its height. */
  readonly size: readonly [w: number, d: number, h: number];
  /** One that must have its room, or the whole work is not there. */
  readonly must?: true;
}

export interface Work {
  readonly id: string;
  readonly pieces: readonly WorkPiece[];
  /** How many to a square kilometre, out on the land. */
  readonly per: number;
  /** Along the roads, before that: to each side one every so many metres, its middle so far from the edge, and its front turned to whoever passes. */
  readonly along?: { readonly every: number; readonly off: readonly [number, number] };
  /** How large it may be, over what its pieces say. */
  readonly scale?: readonly [number, number];
  /** How many of its pieces must have room (a share of them, 0.7). */
  readonly least?: number;
  /** Metres from its middle to another work's. */
  readonly apart: number;
  /** It may be laid the other way about. */
  readonly mirrored?: false;
}

/** An arch's piers stand this share of its height to each side of its middle. */
export const ARCH_HALF = 0.36;

/** A great arch of `h` metres, both piers of it, about the work's (x, z) and turned by `turn`: one prop draws the whole of it, the other is the foot one walks round. */
export function archAt(h: number, x = 0, z = 0, turn = 0, must?: true): WorkPiece[] {
  const [half, w, d] = [ARCH_HALF * h, 0.085 * h, 0.075 * h];
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [
    { kind: 'monolith', form: 'arch', at: [x - half * c, z + half * s], turn, size: [w, d, h], ...(must && { must }) },
    { kind: 'monolith', form: 'archfoot', at: [x + half * c, z - half * s], turn, size: [w, d, h], ...(must && { must }) },
  ];
}
