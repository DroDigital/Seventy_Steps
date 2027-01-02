/**
 * What a blade took off a body that the physics does not have (docs/IMPACT.md §7; where it has it, a limb is a body of its own there: modelFallen.ts): an ear
 * in the fight, a limb of a soft thing or of one that dies its own way. It is the flesh it is (modelSever.ts), its bones as they were at the
 * cut; it falls as one stiff piece until it lies (modelLie.ts), or, with no bone in it, limp, and draws itself back to its body (modelLimp.ts). Render only.
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import { DOLL } from '../../data/dollTuning';
import { CREEPS, GORE_FX, goreOf } from '../../data/gore';
import { fadeAils } from '../ailShown';
import type { Blood } from '../blood';
import { SKIN_HEADER } from '../shaders/skinRow';
import { layGore, type GoreBody } from './goreBody';
import type { CreatureModel } from './modelFormat';
import type { GoreContext } from './modelGore';
import { cutLoose, fall, floorUnder, type Falling } from './modelLie';
import { cordGone, cordOf, layCord, stepCord, type Cord } from './modelLimp';
import type { Cut } from './modelCut';
import { carryTexels, rowLength } from './modelPose';
import type { Remnant } from './modelSever';

export const PIECES = {
  most: 12, // at once: past it the oldest goes
  spin: [5, 9] as const, // a piece's tumble, rad/s
  lift: [1.2, 2.0] as const, // how fast it leaves upward, m/s: 7 to 20 cm off where it was cut (2026-12-02: a limb is heavy; the sprite's pieces keep GORE_FX.lift)
  heavy: 3, // one of more parts than this does not fly as a hand does: half as fast
  drips: 0.07, // seconds from one spray of its cut end to the next
} as const;

interface Piece extends Falling {
  owner: Entity;
  model: CreatureModel;
  skin: string;
  gore: GoreBody;
  row: Float32Array; // as its body's was at the cut
  pivot: [number, number, number]; // where it was cut, from its body's place
  born: number;
  dripped: number;
  fresh: boolean; // cut in this very frame, in which its body is still drawn whole
  cord: Cord | null; // limp, it draws itself back to its body at so many metres a second (data/gore.ts CREEPS); null: it falls stiff, and lies
  creep: number;
}

/** Where a piece's body is, and how far that has gone. */
export type OwnerOf = (owner: Entity) => { x: number; z: number; ghost: number; dissolve: number } | undefined;
export type PutPiece = (model: CreatureModel, skin: string, left: Remnant) => { rows: Float32Array; o: number } | null;

export interface ModelPieces {
  /** `piece` came off the body `c` tells of by `cut`, at `at` in the world, by a blade that goes along `way` over the ground. */
  loosen(c: GoreContext, cut: Cut, piece: GoreBody, at: V3, way: readonly [x: number, z: number]): void;
  /** Steps them and draws each into a row `put` gives (null: none left). A stiff one goes as its body does, or with it once `state` knows of none; a limp one once it is home. */
  draw(time: number, dt: number, put: PutPiece, state: OwnerOf): void;
}

const between = ([a, b]: readonly [number, number]): number => a + Math.random() * (b - a);
const smooth = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

export function createModelPieces(ground: (x: number, z: number, y?: number) => number, blood: Blood | undefined): ModelPieces {
  const pieces: Piece[] = [];
  const letGo = (i: number): void => {
    pieces[i].gore.left?.drop();
    pieces.splice(i, 1);
  };

  /** Its cut end bleeds as it goes, `at` where it is and (vx, vz) the way it goes. */
  const bleed = (p: Piece, at: V3, vx: number, vz: number, time: number): void => {
    if (time - p.dripped <= PIECES.drips || time - p.born >= GORE_FX.gush) return;
    p.dripped = time;
    blood?.spray(at, { x: -vx, z: -vz }, p.gore.spilt, 2, 1.1, time);
  };

  /** A stiff piece on its way: it turns over as it falls, and on the ground until it lies there (modelLie.ts). */
  const tumble = (p: Piece, time: number, dt: number): void => {
    const [x, y, z] = [p.row[12] + p.pivot[0], p.row[13] + p.pivot[1], p.row[14] + p.pivot[2]];
    fall(p, dt, (ax, az) => ground(x + ax, z + az, y) - y);
    const at = { x: x + p.off[0], y: y + p.off[1], z: z + p.off[2] };
    bleed(p, at, p.vel[0], p.vel[2], time);
    if (p.landed) blood?.pool(at.x, at.z, p.gore.spilt, GORE_FX.poolSize[0] * 0.6, time, undefined, at.y);
  };

  /** A limp one: it falls, lies, and draws itself back to its body, wherever that is by then, or where it last was (modelLimp.ts). */
  const crawl = (p: Piece, cord: Cord, owner: { x: number; z: number } | undefined, time: number, dt: number): void => {
    const [x, y, z] = [p.row[12], p.row[13], p.row[14]];
    if (owner) cord.home = { x: owner.x - x, z: owner.z - z };
    stepCord(cord, dt, (ax, az) => ground(x + ax, z + az, y) - y, p.creep);
    const at = { x: x + cord.at[0], y: y + cord.at[1], z: z + cord.at[2] };
    bleed(p, at, cord.vel[0], cord.vel[2], time);
    if (p.landed || cord.lay === Infinity) return;
    p.landed = true;
    blood?.pool(at.x, at.z, p.gore.spilt, GORE_FX.poolSize[0] * 0.6, time, undefined, at.y);
  };

  return {
    loosen(c, cut, piece, at, [ux, uz]) {
      const { model } = c;
      const place = [c.rows[c.o + 12], c.rows[c.o + 13], c.rows[c.o + 14]];
      const creep = CREEPS[c.key.split('#')[0]] ?? 0;
      const shapes = piece.left!.shapes;
      const heavy = shapes.filter((of) => of.length > 0).length > PIECES.heavy || creep > 0 ? 0.5 : 1; // (half a body, or a great arm, does not fly as a hand does)
      const breaks = goreOf(c.key)[0];
      const tear = breaks === 'split' ? GORE_FX.splitSlide : breaks === 'chip' ? GORE_FX.chipDrop : 1; // a soft body's lump slides, a dry body's limb drops off
      const speed = between(GORE_FX.speed) * heavy * tear;
      const vel: Falling['vel'] = [ux * speed, between(PIECES.lift) * heavy * tear * tear, uz * speed];
      const spin = between(PIECES.spin);
      if (pieces.length >= PIECES.most) letGo(0);
      pieces.push({
        owner: c.id, model, skin: c.skin, gore: piece, row: c.rows.slice(c.o, c.o + rowLength(model)), fresh: true, born: c.time, dripped: c.time,
        pivot: [at.x - place[0], at.y - place[1], at.z - place[2]],
        ...cutLoose(shapes.flat(), c.mats, c.scale, at, [ux, uz], vel, spin, floorUnder(ground, at, place[0], place[2])),
        creep, cord: creep > 0 ? cordOf(model, cut.length.part, c.mats, place, c.scale, { vel, axis: [uz, 0, -ux], rate: spin }, { bone: cut.length.bone, at: cut.at }) : null,
      });
    },
    draw(time, dt, put, state) {
      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        const owner = state(p.owner);
        if (p.cord ? cordGone(p.cord) >= 1 : !owner) {
          letGo(i);
          continue;
        }
        if (p.fresh) {
          p.fresh = false;
          continue;
        }
        const to = put(p.model, p.skin, p.gore.left!);
        if (!to) continue;
        if (p.cord) crawl(p, p.cord, owner, time, dt);
        else if (!p.landed) tumble(p, time, dt);
        const { rows, o } = to; // its bones as they were at the cut, carried as one body about where it was cut, or each by its own joint of the cord
        fadeAils(p.row, dt); // (what burned as it was cut burns out where it lies)
        rows.set(p.row, o);
        const age = time - p.born;
        rows[o] = Math.max(0, p.row[0] - age * 8); // (the flash of the blow)
        rows[o + 1] = owner?.ghost ?? 0;
        rows[o + 2] = p.cord ? cordGone(p.cord) : owner!.dissolve;
        rows[o + 3] = -smooth(age / DOLL.eyes);
        layGore(p.gore, rows, o);
        const first = SKIN_HEADER * 4;
        const step = (p.row.length - first) / p.model.bones.length;
        const texels = p.row.subarray(first);
        if (p.cord) {
          layCord(p.cord, texels, step, rows, o + first);
          continue;
        }
        const s = Math.sin(p.angle / 2);
        const turn = [p.axis[0] * s, p.axis[1] * s, p.axis[2] * s, Math.cos(p.angle / 2)];
        const now = p.pivot.map((v, k) => v + p.off[k]);
        for (let k = 0; k < texels.length; k += step) carryTexels(texels, k, step, rows, o + first + k, turn, p.pivot, now);
      }
    },
  };
}
