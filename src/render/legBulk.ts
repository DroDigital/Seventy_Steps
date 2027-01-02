/**
 * The bulk of the investigator's legs and hips, for what hangs about them (2026-12-22 for his coat; 2026-12-31 a module of its own, when his lantern came to lean on them too): five round
 * bones, each with a radius at either end, and a way out of them that is always the same way. So a stride, a tumble or a step across himself finds what hangs there outside his legs, never
 * between them. Pure: no Three.js. (Written flat, without small arrays: it runs some thousand times a frame.)
 */

/** Numbers a bone takes: an end and its radius, twice, then which way its own left and its front face. His right leg's two bones, then his left's, then his hips from side to side. */
export const LEG = 14;
export const BONES = 5;

/**
 * How far a point that belongs on the side (hx, hz) of him, by his left and his front, must go that way to have both legs and his hips behind it, or no more than `within` metres before it
 * (less than nothing: so far clear of them): into `push`. Returns the furthest any one of their bones puts it, metres.
 */
export function outOfLegs(legs: Float32Array, x: number, y: number, z: number, hx: number, hz: number, within: number, push: Float32Array): number {
  let most = 0;
  push[0] = push[1] = push[2] = 0;
  for (let l = 0; l < BONES * LEG; l += LEG) {
    const bx = legs[l + 4] - legs[l], by = legs[l + 5] - legs[l + 1], bz = legs[l + 6] - legs[l + 2];
    const px = x + push[0] - legs[l], py = y + push[1] - legs[l + 1], pz = z + push[2] - legs[l + 2];
    let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9);
    if (t < 0 && l % (2 * LEG) === 0 && l < 4 * LEG) continue; // (behind and above a thigh it is his hips that hold it off: a thigh come up would put what hangs there under itself)
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const r = legs[l + 3] + (legs[l + 7] - legs[l + 3]) * t - within;
    const nx = hx * legs[l + 8] + hz * legs[l + 11], ny = hx * legs[l + 9] + hz * legs[l + 12], nz = hx * legs[l + 10] + hz * legs[l + 13];
    const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t;
    const along = dx * nx + dy * ny + dz * nz;
    if (along >= r) continue;
    const beside = r * r - (dx * dx + dy * dy + dz * dz - along * along);
    if (beside <= 0) continue;
    const k = Math.sqrt(beside) - along;
    if (k <= 0) continue;
    push[0] += nx * k;
    push[1] += ny * k;
    push[2] += nz * k;
    if (k > most) most = k;
  }
  return most;
}
