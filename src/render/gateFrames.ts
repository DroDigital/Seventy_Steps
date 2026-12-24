/**
 * A gate's frame by where it leads (round 104; data/gateFrames.ts names each gate's, gateFramesEarth.ts and gateFramesDream.ts
 * build them): its pieces by texture, built once a frame and shared by every gate that wears it.
 */

import type { GateFrame } from '../data/gateFrames';
import { Frame, type FramePiece } from './gateFrameKit';
import { antarctic, cyclopean, dolmen, farmstead, fungoid, miskatonic, pnakotic, reef, serpent } from './gateFramesEarth';
import { chaos, crystalFrame, goat, ivory, onyx, pipes, spheres, storm, voidFrame, wood } from './gateFramesDream';

const BUILD: Readonly<Record<GateFrame, (f: Frame) => void>> = {
  miskatonic, antarctic, pnakotic, serpent, dolmen, fungoid, farmstead, cyclopean, reef,
  wood, ivory, onyx, void: voidFrame, storm, goat, crystal: crystalFrame, pipes, spheres, chaos,
};

const BUILDERS: ReadonlyMap<string, (f: Frame) => void> = new Map(Object.entries(BUILD)); // (asked by name, also from the worker's message: a map answers for no name but these)
const built = new Map<GateFrame, FramePiece[]>();

/** The frame's pieces (each a geometry of one texture and glow; shared, so not to be disposed by one gate). */
export function gateFrame(theme: GateFrame): FramePiece[] {
  let pieces = built.get(theme);
  if (!pieces) {
    const build = BUILDERS.get(theme);
    if (typeof build !== 'function') throw new Error(`no gate frame '${String(theme)}'`);
    const f = new Frame();
    build(f);
    built.set(theme, (pieces = f.pieces()));
  }
  return pieces;
}

export const isBuilt = (theme: GateFrame): boolean => built.has(theme);
/** Takes in a frame built elsewhere (render/gateFrameAhead.ts), unless it has been built here since. */
export const keepFrame = (theme: GateFrame, pieces: FramePiece[]): void => void (built.has(theme) || built.set(theme, pieces));
