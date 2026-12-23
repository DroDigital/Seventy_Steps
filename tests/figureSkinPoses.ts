/**
 * Every pose a skinned figure is put in (tests/figureSkin*.test.ts): the investigator's clips frame by frame with each weapon, his strides,
 * guards, kneeling, falls and seats; a person's strides, acts and reactions. Each is laid on the figure, then `each` is called.
 */
import { ACTS } from '../src/data/npcActs';
import { PLAYER_MOVES, type MoveDef } from '../src/data/moves';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import type { Figure } from '../src/render/figures';
import { pose, type PoseInput } from '../src/render/poses';

export const STILL: PoseInput = { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, flinch: 0, rollYaw: 0, time: 0 };

/** The investigator in every frame of every move with every weapon (every `step`-th frame), and what he does between moves. */
export function playerPoses(f: Figure, each: (what: string) => void, step = 1): void {
  for (const weapon of WEAPON_IDS) {
    const moves = armedMoves(weapon) as Record<string, MoveDef>;
    for (const [move, def] of Object.entries(moves)) {
      if (weapon !== WEAPON_IDS[0] && /^(drink|inject|reload|chant|helm)$/.test(move)) continue; // (what he does the same way whatever he carries)
      for (let frame = 0; frame < def.frames; frame += step) {
        for (const rollYaw of def.motion?.dir === 'input' ? [0, 2] : [0]) {
          pose(f, { ...STILL, move, def, frame, rollYaw, weapon });
          each(`${weapon} ${move} @${frame}`);
        }
      }
    }
    for (const speed of [0, 1.4, 4.2, 7]) {
      for (const guard of [false, true]) {
        for (let k = 0; k < 16; k += step) {
          pose(f, { ...STILL, speed, stride: (k / 16) * 2 * Math.PI, guard, time: k * 0.21, weapon });
          each(`${weapon} stride ${speed} ${guard ? 'guard ' : ''}@${k}`);
        }
      }
    }
    for (const kneel of [0.3, 0.7, 1]) {
      pose(f, { ...STILL, kneel, time: 1, weapon });
      each(`${weapon} kneel ${kneel}`);
    }
    for (const [out, closed] of [[0.5, 0], [1, 0], [1, 1]] as const) { // his free hand held out for the silver key
      pose(f, { ...STILL, offered: { out, closed }, time: 1, weapon });
      each(`${weapon} offered ${out} ${closed}`);
    }
  }
  for (let t = 0; t < 3; t += 0.1 * step) {
    for (const spin of [-1, 1]) {
      pose(f, { ...STILL, drop: { t, spin } });
      each(`fall ${t.toFixed(1)} ${spin}`);
    }
    pose(f, { ...STILL, drop: { t, spin: 1, sea: { since: t, held: t / 2 } } });
    each(`sea ${t.toFixed(1)}`);
  }
}

const REACT: Record<string, MoveDef> = { death: PLAYER_MOVES.death, stagger: PLAYER_MOVES.stagger, guardBreak: PLAYER_MOVES.guardBreak, parried: PLAYER_MOVES.parried } as Record<string, MoveDef>;

/** A person (or any figure posed by hand): its strides, its act at every share of it, its reactions. */
export function personPoses(f: Figure, id: string, each: (what: string) => void, step = 1): void {
  for (const speed of [0, 1.2, 3.5]) {
    for (let k = 0; k < 16; k += step) {
      pose(f, { ...STILL, speed, stride: (k / 16) * 2 * Math.PI, time: k * 0.37 });
      each(`${id} stride ${speed} @${k}`);
    }
  }
  const act = ACTS[id];
  if (act) {
    for (let t = 0; t < 40; t += 0.37 * step) {
      for (const k of [0.3, 1]) {
        pose(f, { ...STILL, time: t, act: { kind: act.kind, k } });
        each(`${id} ${act.kind} ${k} t=${t.toFixed(2)}`);
      }
    }
  }
  for (const [move, def] of Object.entries(REACT)) {
    if (!def) continue;
    for (let frame = 0; frame < def.frames; frame += 2 * step) {
      pose(f, { ...STILL, move, def, frame });
      each(`${id} ${move} @${frame}`);
    }
  }
  pose(f, STILL);
}
