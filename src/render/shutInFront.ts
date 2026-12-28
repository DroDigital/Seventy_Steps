/**
 * The front of a house somebody has shut themselves up in (2026-12-27; world/shutInHouse.ts plans it, docs/SIDE_QUESTS.md): what tells it from
 * the houses either side, whose windows are lit too. A lantern sways on an iron arm beside the door; the Elder Sign is chalked on the wood; light
 * shows under the door and through its keyhole; and of all its windows one is lit, the one by the door, with the curtains drawn (shutPane.ts).
 * Those of its ground floor are planked over. Of whoever is within there is nothing here. In the house's own frame. Render only.
 */

import type * as THREE from 'three';
import { SHUT_INS } from '../data/shutIns';
import type { Prop } from '../world/props';
import { shutFront, type ShutFront } from '../world/shutInHouse';
import { chalkSign } from './chalkSign';
import { lampPieces } from './hangLamp';
import { DOOR_DEEPER, recessOf, type HouseStyle } from './houseDetail';
import { candleLantern } from './lampForms';
import { box } from './meshKit';
import { BASE, scaleRgb, type Rgb } from './palette';
import type { SolidPiece } from './propShapes';
import { dimShape, shutInNumber, shutSeed } from './shutPane';

const IRON: Rgb = scaleRgb(BASE.charcoal, 1.7);
const LAMPLIGHT: Rgb = [1, 0.72, 0.38];
const LANTERN = 1.25; // times a room's
const LIGHT = { power: 1.3, halo: 1.05, haloGain: 0.7 } as const; // as much as a lamp of the street's (its halo a little less: in the darkest realms a broad one is a disc of bands), for it is what one sees from across a square (and it mends the mind of whoever stands in it, as theirs do: worldLights.ts)
const SIGN = { tall: 0.92, foot: 1.12, wide: 0.036 }; // metres: the chalked sign on the door
const ON_WOOD: Rgb = [1.45, 2, 2.35]; // and what brings its white back out of the trim's brown wood, whose grain is all that ought to show through it

/** What a shut-in's house is drawn by: its front's plan, and the seed and the shape their window carries. */
export interface Shut { front: ShutFront; seed: number; dim: Rgb }

/** That of `p`, or undefined for any other house. */
export function shutOf(p: Prop): Shut | undefined {
  const n = p.shutIn === undefined ? -1 : shutInNumber(p.shutIn);
  const front = n < 0 ? null : shutFront(p);
  return front ? { front, seed: shutSeed(n, front.side), dim: dimShape(SHUT_INS[n]!.dim) } : undefined;
}

/** Where the lantern's ring hangs, from the middle of the front wall's face at the ground: its flame is where the plan has it. */
export const ringOf = ({ lamp }: ShutFront): [number, number, number] => [lamp.x, lamp.y - candleLantern(LANTERN).wicks[0]![1], lamp.z];

/** What is drawn on the door and nailed beside it: `trim`, pieces of the house's own trim; and `pieces`, the lantern, its light and the light within that gets out. `wd`: the front wall's z. */
export function shutInFront(s: Shut, wd: number, style: HouseStyle): { trim: THREE.BufferGeometry[]; pieces: SolidPiece[] } {
  const leaf = wd - recessOf(style) - DOOR_DEEPER + 0.1; // the face of the door's leaf (houseDetail.ts)
  const rough = style === 'hovel';
  // The chalk lies on the panel, the rail or the ledge that is under it.
  const under = (x: number, y: number): number => {
    if (rough) return Math.abs(y - 1.9) < 0.06 || Math.abs(y - 0.9) < 0.06 ? 0.05 : 0.025;
    return Math.abs(Math.abs(x) - 0.25) < 0.19 && (Math.abs(y - 1.92) < 0.43 || Math.abs(y - 0.98) < 0.35) ? 0.025 : 0;
  };
  const trim = [chalkSign(SIGN.tall, SIGN.wide, (x, y) => [x, SIGN.foot + y, leaf + under(x, SIGN.foot + y) + 0.005], [0, 0, 1], ON_WOOD)];

  // The arm: a plate on the wall, the bar out to the lantern's ring, and a stay under it.
  const lantern = candleLantern(LANTERN);
  const [x, ring, out] = ringOf(s.front);
  const stay = Math.hypot(out - 0.03, 0.2);
  trim.push(
    box(0.07, 0.36, 0.03, x, ring - 0.06, wd + 0.015, IRON),
    box(0.03, 0.03, out + 0.05, x, ring + 0.035, wd + out / 2 + 0.02, IRON),
    box(0.022, 0.022, stay, 0, 0, 0, IRON).rotateX(-Math.atan2(0.2, out - 0.03)).translate(x, ring - 0.075, wd + out / 2),
    box(0.012, 0.035, 0.012, x, ring + 0.012, wd + out, IRON),
  );
  const hung = lampPieces(lantern, [x, ring, wd + out], { pivot: [x, ring, wd + out], axis: [0.35, 0, 1], swing: 0.045, rate: 1.1, phase: s.seed * 1.7 }, LIGHT);
  const light = hung.find((q) => !q.geo);
  const pieces = hung.flatMap((q): SolidPiece[] => (q.geo ? [{ ...(q.mat === 'wax' && light), ...q, geo: q.geo }] : [])); // (the candle's stub is what gives the light)

  const foot = leaf + (rough ? 0.025 : 0); // (a hovel's door is planks nailed over its leaf)
  pieces.push(
    { mat: 'glow', geo: box(0.98, 0.013, 0.01, 0, 0.468, foot + 0.004, LAMPLIGHT) }, // under the door
    { mat: 'glow', geo: box(1.0, 0.003, 0.075, 0, 0.4625, foot + 0.042, scaleRgb(LAMPLIGHT, 0.2)) }, // and lying on the stone before it
    ...(rough ? [] : [{ mat: 'glow' as const, geo: box(0.011, 0.028, 0.01, 0.42, 1.31, leaf + 0.002, LAMPLIGHT) }]), // and the keyhole's
  );
  return { trim, pieces };
}
