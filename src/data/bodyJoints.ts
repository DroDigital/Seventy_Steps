/**
 * What a person's own body has on it that the people's common skeleton has not (2026-12-29; tools/people/README.md): a coat or a skirt down to the
 * ground, which hangs in the world as cloth does and is no part of the legs in it; a veil, or anything else that is turned by itself. By the body's id (render/npcFigures.ts
 * `bodyOf`). The joints are made with the figure (render/gown.ts), and the body's file is weighed to the very same (tools/people/export_bind.mjs measures them): after
 * a change here the body must be made again. Places are metres in the figure's own frame as it stands at rest, its arms down, before its build. Data only.
 */

type V3 = readonly [x: number, y: number, z: number];

/** Cloth all round the legs, from the belt to the hem: rings of points, each ring an oval, sewn to the body at the first. */
export interface Ring {
  columns: number; // points in a ring, the first a half step to the left of the middle of the front
  rows: readonly (readonly [y: number, side: number, front: number, at: number])[]; // each ring's height, half its width, half its depth, and how far ahead of the hips its middle is
  open?: number; // the front is open from this ring down...
  /** How firmly each ring is drawn to where the cut would have it (1/s²), and how soon it stops swinging (1/s): wool is slow and heavy, muslin quick. */
  drawn: readonly number[];
  settles: readonly number[];
  legs?: Readonly<Partial<Record<'hip' | 'knee' | 'ankle', number>>>; // how thick the legs in it are, where they are not a man's in trousers
}

export interface OwnBody {
  joints?: Readonly<Record<string, { on: string; at: V3 }>>;
  cloth?: Ring;
}

export const BODY_JOINTS: Readonly<Record<string, OwnBody>> = {
  ed: { // a heavy overcoat, far too big: it stands on the ground like a bell
    cloth: {
      columns: 12,
      rows: [[0.93, 0.34, 0.285, 0.02], [0.76, 0.395, 0.3, 0.02], [0.57, 0.47, 0.315, 0.015], [0.37, 0.545, 0.33, 0.005], [0.17, 0.56, 0.34, 0]],
      open: 2,
      drawn: [0, 95, 48, 30, 22],
      settles: [0, 9, 5, 3.8, 3.2],
    },
  },
  alice: { // a wool coat to below the knee over a skirt to the ankle, both closed all round: she sits in them (render/lapCloth.ts), so there is a ring at the lap, at the knees and at each hem
    cloth: {
      columns: 12,
      rows: [[0.93, 0.205, 0.165, 0.005], [0.84, 0.215, 0.17, 0.005], [0.72, 0.228, 0.178, 0.005], [0.6, 0.238, 0.184, 0.004], [0.49, 0.247, 0.19, 0.002], [0.4, 0.253, 0.194, 0], [0.32, 0.256, 0.196, 0], [0.235, 0.252, 0.192, 0], [0.155, 0.25, 0.19, 0]],
      drawn: [0, 260, 230, 200, 170, 120, 85, 60, 46],
      settles: [0, 22, 20, 18, 15, 11, 8, 6.5, 5.5],
      legs: { hip: 0.085, knee: 0.062, ankle: 0.05 },
    },
  },
  majors_man: { // a private's greatcoat, closed down to the shins and heavy with years of wet: it follows a half step late, and comes to rest at once
    cloth: {
      columns: 10,
      rows: [[0.93, 0.27, 0.2, -0.006], [0.77, 0.285, 0.203, -0.01], [0.6, 0.29, 0.21, 0.002], [0.43, 0.292, 0.222, 0.022]],
      drawn: [0, 130, 90, 62],
      settles: [0, 13, 9, 7],
      legs: { hip: 0.12, knee: 0.125, ankle: 0.1 },
    },
  },
};
