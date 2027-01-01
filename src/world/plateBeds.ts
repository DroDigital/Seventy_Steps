/**
 * What a trap that is stepped on lies in (2026-12-31, asked: the plates "nearly invisible, thereby requiring players to exercise greater caution"): the
 * floor's own stuff, wherever it is laid. In flags and in parquet it is one of the floor's own pieces, cut along the joints that are there already (`cut`);
 * in earth, setts, boards and under a rug it is something beneath, and the floor gives over it (`soft`); in dressed stone that holds, a spiked tile is
 * nothing but the holes its points come through (`still`). Where a bed can lie is settled here, so that the plate is laid true to the floor that is drawn
 * (render/floorInlay.ts, render/siteMaterials.ts; tests/trapPlates.test.ts holds the two together). Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import type { KitTexture } from '../data/kits';
import type { TrapKind } from '../data/dungeonTraps';
import { TRAP } from '../data/tuning';

export interface PlateBed {
  how: 'cut' | 'soft' | 'still';
  half: number; // metres: half its side
  turn: number; // radians: how its square lies to the world's
  floor: KitTexture | 'rug'; // what is seen over it
}

/** The floors that give under a foot: earth, setts, boards, what the sea has left, and what grows. */
const GIVES: ReadonlySet<string> = new Set(['mud', 'rot', 'flesh', 'cobble', 'wrack', 'wood', 'fungus', 'mycel', 'sand', 'dirt', 'grass']);
const FLAG = 1; // metres: the flags' joints run on every whole metre (render/textureBuilt.ts)
const BLOCK = 0.125; // metres: a parquet block's breadth; the herringbone is laid on the diagonal (render/floorInlay.ts `parquetUv`)
const DIAGONAL = Math.PI / 4;

export const isTrodden = (kind: TrapKind): boolean => kind === 'spikes' || kind === 'darts' || kind === 'boulder';

/** Where a dungeon's floors are laid from: its origin on the texture's grid, so that the flags of two rooms keep their places. */
export const floorOrigin = (o: XZ): XZ => ({ x: Math.round(o.x / 2) * 2, z: Math.round(o.z / 2) * 2 });

/** What a trap of this kind lies in, on this floor, under a rug or not. */
export function bedOf(kind: TrapKind, floor: KitTexture, rug: boolean): PlateBed {
  const half = kind === 'spikes' ? TRAP.spikes.half : TRAP.plate;
  if (rug) return { how: 'soft', half, turn: 0, floor: 'rug' };
  if (GIVES.has(floor)) return { how: 'soft', half, turn: 0, floor };
  if (kind === 'spikes') return { how: 'still', half, turn: 0, floor };
  return { how: 'cut', half: FLAG / 2, turn: floor === 'parquet' ? DIAGONAL : 0, floor };
}

/** The places near (x, z) a bed may lie in, the nearest first: the middles of the flags about it, or where four of the parquet's blocks meet; anywhere, in a floor with no lay of its own. */
export function seatsNear(bed: PlateBed, x: number, z: number, origin: XZ): XZ[] {
  if (bed.how !== 'cut') return [{ x, z }];
  if (bed.floor === 'parquet') {
    const [c, s] = [Math.cos(DIAGONAL), Math.sin(DIAGONAL)];
    const [dx, dz] = [x - origin.x, z - origin.z];
    const on = (v: number): number => Math.round(v / BLOCK) * BLOCK;
    const [a, b] = [on(dx * c - dz * s), on(dx * s + dz * c)];
    return [{ x: origin.x + a * c + b * s, z: origin.z - a * s + b * c }];
  }
  const mid = (v: number, o: number): number[] => {
    const k = Math.floor((v - o) / FLAG) + 0.5;
    return [k, k - 1].map((q) => o + q * FLAG);
  };
  return mid(x, origin.x).flatMap((px) => mid(z, origin.z).map((pz) => ({ x: px, z: pz }))).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z));
}

/** Whether a body's middle at (dx, dz) from a bed's is on it: as near as its foot comes. */
export function onBed(bed: PlateBed, dx: number, dz: number, body: number): boolean {
  const reach = Math.max(0, body - 0.4) * 0.5;
  if (bed.how !== 'cut') return Math.hypot(dx, dz) <= bed.half + reach;
  const [c, s] = [Math.cos(bed.turn), Math.sin(bed.turn)];
  return Math.max(Math.abs(dx * c - dz * s), Math.abs(dx * s + dz * c)) <= bed.half + TRAP.toe + reach;
}
