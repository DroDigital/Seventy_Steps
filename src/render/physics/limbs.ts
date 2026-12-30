/**
 * Whether two bodies of the fallen touch, asked of plain numbers (docs/IMPACT.md, "What a fight costs"): a limb of the slain is capsules, and how near two of
 * those come is a few sums. The physics' own answer makes a shape of its own for each question and carries it over to the WebAssembly and back: for one body
 * coming to rest on a heap that was thousands of them, 10 to 28 ms of one picture (2026-12-30). What is no capsule (a board, a stave) is still asked of the physics.
 */

import { Ball, Capsule, type RigidBody } from '@dimforge/rapier3d';
import { rotate, type Q, type V } from './turns';

/** A body's shapes in its own frame: seven numbers to a capsule (one end, the other, how thick), or null where any of them is something else; and how far any goes from its middle. */
interface Solids { caps: Float64Array | null; reach: number }
/** The same as it lies in the world now. */
interface Placed { body: RigidBody; x: number; y: number; z: number; reach: number; caps: Float64Array | null }

/** One look at how the bodies lie: each is read once, however often it is asked about, until the next look. */
export interface Look {
  /** Whether `a` and `b` come within `gap` metres of one another (0: whether they lie in one another). */
  touch(a: RigidBody, b: RigidBody, gap: number): boolean;
}

export interface Limbs {
  look(): Look;
  /** `body` has not the shapes it had, or is gone. */
  forget(body: RigidBody): void;
}

export function createLimbs(): Limbs {
  const known = new Map<number, Solids>(); // by a body's handle

  function solidsOf(b: RigidBody): Solids {
    let s = known.get(b.handle);
    if (s) return s;
    const n = b.numColliders();
    let caps: Float64Array | null = new Float64Array(n * 7);
    let reach = 0;
    for (let i = 0; i < n; i++) {
      const c = b.collider(i);
      const shape = c.shape;
      const [o, q] = [c.translationWrtParent() ?? { x: 0, y: 0, z: 0 }, c.rotationWrtParent() ?? { x: 0, y: 0, z: 0, w: 1 }];
      const at = Math.hypot(o.x, o.y, o.z);
      if (shape instanceof Capsule || shape instanceof Ball) {
        const half = shape instanceof Capsule ? shape.halfHeight : 0;
        const [dx, dy, dz] = rotate([q.x, q.y, q.z, q.w] as Q, [0, half, 0] as V);
        caps?.set([o.x - dx, o.y - dy, o.z - dz, o.x + dx, o.y + dy, o.z + dz, shape.radius], i * 7);
        reach = Math.max(reach, at + half + shape.radius);
        continue;
      }
      caps = null;
      const { halfExtents: box, vertices } = shape as { halfExtents?: { x: number; y: number; z: number }; vertices?: Float32Array };
      let own = box ? Math.hypot(box.x, box.y, box.z) : 0;
      for (let k = 0; k < (vertices?.length ?? 0); k += 3) own = Math.max(own, Math.hypot(vertices![k], vertices![k + 1], vertices![k + 2]));
      reach = Math.max(reach, at + own);
    }
    known.set(b.handle, (s = { caps, reach }));
    return s;
  }

  function place(b: RigidBody): Placed {
    const { caps, reach } = solidsOf(b);
    const p = b.translation();
    if (!caps) return { body: b, x: p.x, y: p.y, z: p.z, reach, caps };
    const { x, y, z, w } = b.rotation();
    const out = new Float64Array(caps.length);
    for (let i = 0; i < caps.length; i += 7) {
      for (let e = i; e < i + 6; e += 3) {
        const [vx, vy, vz] = [caps[e], caps[e + 1], caps[e + 2]];
        const cx = y * vz - z * vy, cy = z * vx - x * vz, cz = x * vy - y * vx;
        out[e] = p.x + vx + 2 * (w * cx + y * cz - z * cy);
        out[e + 1] = p.y + vy + 2 * (w * cy + z * cx - x * cz);
        out[e + 2] = p.z + vz + 2 * (w * cz + x * cy - y * cx);
      }
      out[i + 6] = caps[i + 6];
    }
    return { body: b, x: p.x, y: p.y, z: p.z, reach, caps: out };
  }

  return {
    forget: (b) => void known.delete(b.handle),
    look() {
      const seen = new Map<RigidBody, Placed>();
      const of = (b: RigidBody): Placed => {
        let p = seen.get(b);
        if (!p) seen.set(b, (p = place(b)));
        return p;
      };
      return {
        touch(a, b, gap) {
          const [p, q] = [of(a), of(b)];
          const far = p.reach + q.reach + gap;
          const [dx, dy, dz] = [p.x - q.x, p.y - q.y, p.z - q.z];
          if (dx * dx + dy * dy + dz * dz > far * far) return false;
          if (!p.caps || !q.caps) return asked(a, b, gap);
          for (let i = 0; i < p.caps.length; i += 7) for (let j = 0; j < q.caps.length; j += 7) {
            const r = p.caps[i + 6] + q.caps[j + 6] + gap;
            if (apart2(p.caps, i, q.caps, j) <= r * r) return true;
          }
          return false;
        },
      };
    },
  };
}

/** What is not all capsules: the physics is asked. */
function asked(a: RigidBody, b: RigidBody, gap: number): boolean {
  for (let i = 0; i < a.numColliders(); i++) for (let j = 0; j < b.numColliders(); j++) {
    const [s, t] = [a.collider(i), b.collider(j)];
    if (gap > 0 ? s.contactCollider(t, gap) : s.intersectsShape(t.shape, t.translation(), t.rotation())) return true;
  }
  return false;
}

/** The square of the least distance between two segments: the six numbers at `i` of `p`, and at `j` of `q`. */
export function apart2(p: ArrayLike<number>, i: number, q: ArrayLike<number>, j: number): number {
  const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2];
  const vx = q[j + 3] - q[j], vy = q[j + 4] - q[j + 1], vz = q[j + 5] - q[j + 2];
  const rx = p[i] - q[j], ry = p[i + 1] - q[j + 1], rz = p[i + 2] - q[j + 2];
  const a = ux * ux + uy * uy + uz * uz, e = vx * vx + vy * vy + vz * vz;
  const f = vx * rx + vy * ry + vz * rz, c = ux * rx + uy * ry + uz * rz, b = ux * vx + uy * vy + uz * vz;
  const den = a * e - b * b;
  let s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
  let t = e > 1e-12 ? (b * s + f) / e : 0;
  if (t < 0 || t > 1 || e <= 1e-12) { // (past an end of the second: the nearest of the first to that end)
    t = Math.min(1, Math.max(0, t));
    s = a > 1e-12 ? Math.min(1, Math.max(0, (b * t - c) / a)) : 0;
  }
  const dx = rx + ux * s - vx * t, dy = ry + uy * s - vy * t, dz = rz + uz * s - vz * t;
  return dx * dx + dy * dy + dz * dz;
}
