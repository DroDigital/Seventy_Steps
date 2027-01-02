/** A world-aligned shallow fluid for the bottom of the fog volume. Dimensions
 * are metres, velocity is m/s. All buffers are reused across fixed steps. */
import { colliderBounds, colliderGap, type Collider, type CollisionWorld } from '../world/colliders';

export const FLOW_SIZE = 80;
export const FLOW_CELL = 0.3;
export const FLOW_SPAN = FLOW_CELL * FLOW_SIZE;
export const FLOW_DT = 1 / 24;
const N = FLOW_SIZE;
const buffer = () => new Float32Array(N * N);
const limit = (v: number) => Math.max(-4, Math.min(4, v));

export class MistFlow {
  readonly x = buffer();
  readonly z = buffer();
  readonly density = buffer().fill(1);
  readonly solid = new Uint8Array(N * N);
  private readonly nextX = buffer();
  private readonly nextZ = buffer();
  private readonly nextD = buffer();
  private readonly pressure = buffer();
  private readonly divergence = buffer();
  private ix = 0;
  private iz = 0;
  get left(): number { return this.ix * FLOW_CELL; }
  get bottom(): number { return this.iz * FLOW_CELL; }

  /** Move in whole cells so a lingering wake stays on the stones it crossed. */
  centre(x: number, z: number, reset = false): void {
    const ix = Math.round(x / FLOW_CELL) - N / 2;
    const iz = Math.round(z / FLOW_CELL) - N / 2;
    const dx = ix - this.ix, dz = iz - this.iz;
    this.ix = ix;
    this.iz = iz;
    if (reset || Math.max(Math.abs(dx), Math.abs(dz)) >= N / 2) {
      this.x.fill(0);
      this.z.fill(0);
      this.density.fill(1);
    } else if (dx || dz) {
      const first = Math.max(0, -dx), end = Math.min(N, N - dx);
      for (const field of [this.x, this.z, this.density]) {
        this.nextD.fill(field === this.density ? 1 : 0);
        for (let j = Math.max(0, -dz); j < Math.min(N, N - dz); j++) {
          const offset = (j + dz) * N + dx;
          this.nextD.set(field.subarray(offset + first, offset + end), j * N + first);
        }
        field.set(this.nextD);
      }
    }
  }

  obstacles(world: CollisionWorld, y: number): void {
    this.solid.fill(0);
    const nearby = world.near?.(this.left, this.bottom, this.left + FLOW_SPAN, this.bottom + FLOW_SPAN);
    for (const c of world.colliders) this.stamp(c, world, y);
    if (nearby) for (const c of nearby) this.stamp(c, world, y);
  }

  private stamp(c: Collider, world: CollisionWorld, y: number): void {
    if (c.fall || c.edge || world.off.has(c)) return;
    const low = c.kind === 'box' ? c.min.y : c.y0;
    const high = c.kind === 'box' ? c.max.y : c.y1;
    if (low > y + 1.25 || high < y + 0.08) return;
    const b = colliderBounds(c);
    const x0 = Math.max(0, Math.floor((b.x0 - this.left) / FLOW_CELL) - 1);
    const x1 = Math.min(N, Math.ceil((b.x1 - this.left) / FLOW_CELL) + 1);
    const z0 = Math.max(0, Math.floor((b.z0 - this.bottom) / FLOW_CELL) - 1);
    const z1 = Math.min(N, Math.ceil((b.z1 - this.bottom) / FLOW_CELL) + 1);
    for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) {
      if (colliderGap(c, this.left + (i + 0.5) * FLOW_CELL, this.bottom + (j + 0.5) * FLOW_CELL) < FLOW_CELL * 0.52)
        this.solid[j * N + i] = 1;
    }
  }

  /** Push a bow wave to each side and entrain some air in the body's path. */
  stir(x: number, z: number, dx: number, dz: number, radius: number, strength: number): void {
    const len = Math.hypot(dx, dz);
    if (len < 0.001) return;
    dx /= len;
    dz /= len;
    const cx = (x - this.left) / FLOW_CELL - 0.5, cz = (z - this.bottom) / FLOW_CELL - 0.5;
    const r = Math.min(3, radius) * 1.65 / FLOW_CELL;
    for (let j = Math.max(1, Math.ceil(cz - r)); j <= Math.min(N - 2, cz + r); j++)
      for (let i = Math.max(1, Math.ceil(cx - r)); i <= Math.min(N - 2, cx + r); i++) {
        const k = j * N + i;
        const a = (i - cx) / r, b = (j - cz) / r;
        const d = a * a + b * b;
        if (d >= 1 || this.solid[k]) continue;
        const push = strength * (1 - d);
        const side = b * dx - a * dz;
        this.x[k] = limit(this.x[k] + push * (dx - 3.8 * dz * side));
        this.z[k] = limit(this.z[k] + push * (dz + 3.8 * dx * side));
        this.density[k] = Math.max(0.06, Math.min(2.4, this.density[k] + push * (d - 0.24) * 1.7));
      }
  }

  /** Semi-Lagrangian advection with a short backtrace (less than one cell).
   * Blocked taps use the current cell, so no dye is drawn through a wall. */
  step(time: number, windX: number, windZ: number): void {
    const { x, z, density, nextX, nextZ, nextD, solid, pressure, divergence } = this;
    for (let j = 1; j < N - 1; j++) {
      const gust = 0.42 * Math.sin((j + this.iz) * 0.27 + time * 0.58);
      for (let i = 1; i < N - 1; i++) {
        const k = j * N + i;
        if (solid[k]) {
          nextX[k] = nextZ[k] = nextD[k] = 0;
          continue;
        }
        const u = -x[k] * FLOW_DT / FLOW_CELL, v = -z[k] * FLOW_DT / FLOW_CELL;
        const a = k + (u < 0 ? -1 : 1), b = k + (v < 0 ? -N : N), c = a + b - k;
        const fx = Math.abs(u), fz = Math.abs(v);
        const wa = solid[a] ? 0 : fx * (1 - fz);
        const wb = solid[b] ? 0 : fz * (1 - fx);
        const wc = solid[a] || solid[b] || solid[c] ? 0 : fx * fz;
        const w = 1 - wa - wb - wc;
        const sway = 0.42 * Math.cos((i + this.ix) * 0.31 - time * 0.47);
        nextX[k] = 0.955 * (x[k] * w + x[a] * wa + x[b] * wb + x[c] * wc) + 0.045 * (windX + gust);
        nextZ[k] = 0.955 * (z[k] * w + z[a] * wa + z[b] * wb + z[c] * wc) + 0.045 * (windZ + sway);
        const dye = density[k] * w + density[a] * wa + density[b] * wb + density[c] * wc;
        nextD[k] = dye + 0.025 * (1 + 1.9 * gust * sway - dye);
      }
    }

    // Project velocity onto a nearly divergence-free field. Solid neighbours
    // have zero normal flow and take the pressure of the current cell.
    pressure.fill(0);
    for (let j = 1; j < N - 1; j++) for (let k = j * N + 1; k < (j + 1) * N - 1; k++) {
      divergence[k] = 0.5 * (nextX[k + 1] - nextX[k - 1] + nextZ[k + N] - nextZ[k - N]);
    }
    for (let pass = 0; pass < 8; pass++) {
      for (let j = 1; j < N - 1; j++) for (let k = j * N + 1; k < (j + 1) * N - 1; k++) {
        if (solid[k]) continue;
        const count = 4 - solid[k - 1] - solid[k + 1] - solid[k - N] - solid[k + N];
        pressure[k] = (pressure[k - 1] + pressure[k + 1] + pressure[k - N] + pressure[k + N] - divergence[k]) / Math.max(1, count);
      }
    }
    for (let j = 1; j < N - 1; j++) for (let k = j * N + 1; k < (j + 1) * N - 1; k++) {
      x[k] = solid[k] || solid[k - 1] || solid[k + 1] ? 0 : limit(nextX[k] - 0.5 * (pressure[k + 1] - pressure[k - 1]));
      z[k] = solid[k] || solid[k - N] || solid[k + N] ? 0 : limit(nextZ[k] - 0.5 * (pressure[k + N] - pressure[k - N]));
      density[k] = nextD[k];
    }
  }
}
