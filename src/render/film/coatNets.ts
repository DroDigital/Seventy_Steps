/**
 * The nets the coats of the world's people are cut into for the films (2026-12-27; made by tools/film_nets.mjs, public/film/laid/nets.bin): of every one of them where the points rest, with the arms held
 * out as they were modelled (armsOut.ts), the meshes between them, what would carry each if it were skin, how hard each is held by what it is sewn to, and how much of each corner of the body's own
 * skin is of the coat, or of a collar past it. What lets them fall: tools/film/cloth; what wears them: wornCoat.ts. Render only.
 */

/** One coat, sleeves and all. */
export interface CoatNet {
  readonly count: number;
  /** Its points where it rests, in the figure's own frame. */
  readonly rest: Float32Array;
  /** Four points to a mesh, going round it as it is seen from outside. */
  readonly quads: Uint16Array;
  /** The joints that would carry each point if it were skin, by which of the figure's `names`, four to a point, and their shares. */
  readonly ids: Uint16Array;
  readonly weights: Float32Array;
  /** The one of them that does it most: from it, it is told how the point lies. */
  readonly joint: Uint16Array;
  /** How hard each is held where the skin would have it: 1 at the neck. */
  readonly held: Float32Array;
  /** Its pieces, each told by itself: which points are of it. */
  readonly parts: readonly { readonly name: string; readonly points: Uint16Array }[];
  /** How much of each corner of the skin it was made from is of the coat, 0 to 1. */
  readonly share: Float32Array;
  /** ...and how much of what stands about the neck past the net's edge there: a collar, a scarf, a fur. */
  readonly collar: Float32Array;
}
export const PARTS = ['sleeveR', 'sleeveL', 'coat', 'skirts'] as const;

interface Head {
  unit: number; // metres
  nets: { who: string; names: string[]; points: number; meshes: number; corners: number }[];
}

/** After four letters, how long what it says of itself is, and that (JSON); then of each person the blocks tools/film/cloth/nets.py writes. */
export function readNets(data: ArrayBuffer): Map<string, CoatNet & { readonly names: readonly string[] }> {
  const long = new DataView(data).getUint32(4, true);
  const { unit, nets } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, long))) as Head;
  let at = 8 + long;
  const next = (bytes: number): ArrayBuffer => {
    const its = data.slice(at, at + bytes);
    at += bytes + (-bytes & 3);
    return its;
  };
  const share = (bytes: number): Float32Array => Float32Array.from(new Uint8Array(next(bytes)), (x) => x / 255);
  return new Map(nets.map(({ who, names, points, meshes, corners }) => {
    const rest = Float32Array.from(new Int16Array(next(points * 6)), (x) => x * unit);
    const weights = share(points * 4);
    const ids = Uint16Array.from(new Uint8Array(next(points * 4)));
    const held = share(points);
    const part = new Uint8Array(next(points));
    const quads = new Uint16Array(next(meshes * 8));
    const joint = Uint16Array.from({ length: points }, (_, i) => ids[i * 4]); // (they are told the most first)
    const parts = PARTS.map((name, k) => ({ name, points: Uint16Array.from([...part.keys()].filter((i) => part[i] === k)) }));
    return [who, { names, count: points, rest, quads, ids, weights, joint, held, parts, share: share(corners), collar: share(corners) }];
  }));
}

let nets: ReturnType<typeof readNets> = new Map();
export const giveNets = (its: typeof nets): void => void (nets = its);

/** The coat of one of them, bound to a figure's own joints. Nothing: they wear none that falls. */
export function coatNetOf(who: string, names: readonly string[]): CoatNet | null {
  const its = nets.get(who);
  if (!its) return null;
  if (its.names.join() === names.join()) return its;
  const to = its.names.map((n) => names.indexOf(n));
  const [ids, joint] = [its.ids.map((j) => Math.max(0, to[j])), its.joint.map((j) => Math.max(0, to[j]))];
  return { ...its, ids, joint };
}

let come: Promise<void> | undefined;
/** Sends for them, once. Without them a coat goes as skin does: that is all. */
export const bringNets = (): Promise<void> =>
  (come ??= fetch(`${import.meta.env.BASE_URL}film/laid/nets.bin`)
    .then(async (r) => giveNets(readNets(await (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))))
    .catch((e: unknown) => console.warn('the nets of the coats did not come', e)));
