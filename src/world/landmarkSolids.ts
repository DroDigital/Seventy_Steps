/**
 * What of a landmark is solid beyond its one collider (2026-12-12): the audit of every picture against what is solid found the
 * Mountains' cone standing on five star-point fins that reach nearly twice its collider's radius, and the nameless city's block with a
 * fallen slab two metres high beside it, all walked through. Their places are said here once, from the prop alone, and read by the
 * picture (render/landmarkShapes.ts) and by the world (world/props.ts), so what is drawn is what is solid. Pure.
 */
import type { Collider } from './colliders';
import type { Prop } from './props';

/** A turn drawn from a prop's seed alone, in [0, 1). */
const turnOf = (p: Prop, salt: number): number => (((p.seed * 2654435761 + salt * 40503) >>> 0) % 4096) / 4096;

/** The cone's five-sided drum, fins and collars are turned this far from its prop's own yaw. */
export const conePhase = (p: Prop): number => turnOf(p, 1) * 0.08;

/** How high the cone's basal drum and fins stand. */
export const coneFoot = (p: Prop): number => Math.max(0.6, p.h * 0.18);

/** A fin of the cone's star foot, in shares of its breadth: its middle's distance out, its half-breadth and half-depth at the ground. */
export const CONE_FIN = { out: 1.15, wide: 0.36, deep: 0.65 } as const;

/** The block's fallen companion slab, in its prop's own frame: where it lies, its half-sizes at the ground, its height and its turn. */
export function blockSlab(p: Prop): { x: number; z: number; hx: number; hz: number; h: number; turn: number } {
  return { x: p.w * 1.65, z: p.d * 0.8, hx: p.w * 0.54, hz: p.d * 0.52, h: Math.max(0.4, p.h * 0.38), turn: turnOf(p, 2) * 0.9 };
}

/** A box in a prop's own frame (x to its right, z ahead, turned by `turn`), as the world's collider. */
function boxIn(p: Prop, x: number, z: number, hx: number, hz: number, turn: number, h: number): Collider {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return { kind: 'obox', x: p.x + x * c + z * s, z: p.z - x * s + z * c, hx, hz, yaw: p.yaw + turn, y0: p.y - 0.5, y1: p.y + h };
}

/** The solids a landmark has beside its own collider: none for most. */
export function landmarkSolids(p: Prop): Collider[] {
  if (p.kind === 'cone') {
    const [phase, foot] = [conePhase(p), coneFoot(p)];
    return Array.from({ length: 5 }, (_, k) => {
      const a = (k / 5) * Math.PI * 2 + phase;
      // The fin tapers as it rises; its collider is its breadth halfway up.
      return boxIn(p, Math.sin(a) * p.w * CONE_FIN.out, Math.cos(a) * p.w * CONE_FIN.out, p.w * CONE_FIN.wide * 0.8, p.w * CONE_FIN.deep * 0.85, a, foot);
    });
  }
  if (p.kind === 'block') {
    const s = blockSlab(p);
    return [boxIn(p, s.x, s.z, s.hx * 0.9, s.hz * 0.9, s.turn, s.h)];
  }
  return [];
}
