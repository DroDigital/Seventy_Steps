/** How the places of a grab's hands are stored (data/gripPaths.ts, written by tools/grip_paths.mjs) and read. Data only. */

export const GRIP_STEP = 2; // frames from one stored place to the next, the first on the frame the blow lands (of a chain's next blow, on its own first)

/** By model: its height in metres, and for each of its grabs x, y, z of the middle of what holds him, again and again: to its left, up, and ahead, in its own frame. */
export type GripPaths = Readonly<Record<string, { readonly height: number; readonly moves: Readonly<Record<string, readonly number[]>> }>>;

/** The place at `frame` of a blow whose path begins at frame `from`, written into `out`. */
export function gripAt(path: readonly number[], from: number, frame: number, out: { x: number; y: number; z: number }): { x: number; y: number; z: number } {
  const last = path.length / 3 - 1;
  const at = Math.min(last, Math.max(0, (frame - from) / GRIP_STEP));
  const i = Math.min(last - 1, Math.floor(at));
  const k = last < 1 ? 0 : at - i;
  const read = (axis: number): number => (last < 1 ? path[axis] : path[i * 3 + axis] * (1 - k) + path[i * 3 + 3 + axis] * k);
  [out.x, out.y, out.z] = [read(0), read(1), read(2)];
  return out;
}
