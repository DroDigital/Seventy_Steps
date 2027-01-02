/**
 * A far body as it ships (docs/HORIZON.md): the `S7FB` container tools/far/s7f.py writes: a meta in JSON, then one deflated blob of planes of
 * differences (places across its box and how open each lies; its normal and how far it is covered; its matter, tint, windows and seed; a jointed
 * one's two bones and their weights; a painted one's places on its own picture, a `.webp` beside it; its triangles). Pure: no Three.js, so the tests read one in Node.
 */

import { roughFaces } from './farRough.ts'; // (with its ending: tools/demo reads this file as the build begins)

export const FAR_VERSION = 1;

export interface FarJoint { name: string; parent: number; at: readonly [number, number, number] }
/** A place on it the game lights or watches from: a lamp, an eye, the head it looks with. */
export interface FarMark { name: string; bone: number; at: readonly [number, number, number]; size?: number }

export interface FarModel {
  id: string;
  verts: number;
  tris: number;
  box: readonly [number, number, number, number, number, number]; // metres: its least corner and its greatest
  place: Uint16Array; // four to a vertex: across the box each way, and how open it lies (all ÷ 65535)
  normal: Int8Array; // four: ÷ 127; the last how far it is covered (snow, weed)
  matter: Uint8Array; // four: what it is made of (data/farLooks.ts MATTER), its tint, how many of its windows are lit, its seed
  joints: Uint8Array | null; // four: two bones, their two weights
  page: Uint16Array | null; // two: its place on the picture it wears, from the left and from the top (÷ 65535)
  index: Uint32Array;
  drawn: Uint32Array; // the same, and after them its faces told in few, for a mirror's water (farRough.ts; nothing after them where it has few): one piece of memory with `index`
  wears: string | null; // whose picture that is (public/far/<wears>.webp): its own, or that of the body it was cut from
  bones: readonly FarJoint[];
  marks: readonly FarMark[];
}

interface Head { id: string; verts: number; tris: number; box: number[]; jointed: boolean; painted?: boolean; wears?: string; raw: number; bones?: FarJoint[]; marks?: FarMark[] }

function headOf(buffer: ArrayBuffer): { head: Head; blob: Uint8Array } {
  const view = new DataView(buffer, 0, 12);
  if (view.getUint32(0, false) !== 0x53374642) throw new Error('not a far body');
  const version = view.getUint32(4, true);
  if (version !== FAR_VERSION) throw new Error(`far body version ${version}, not ${FAR_VERSION}`);
  const length = view.getUint32(8, true);
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 12, length))) as Head, blob: new Uint8Array(buffer, 12 + length) };
}

const wornBy = (head: Head): string | null => (head.painted ? (head.wears ?? head.id) : null);

/** Whose picture the body in a file wears, if it wears one. */
export const farWears = (buffer: ArrayBuffer): string | null => wornBy(headOf(buffer).head);

/** Undoes the planes: `n` rows of `k` columns, each column's bytes low to high, each a difference from the row before. */
function planes(raw: Uint8Array, at: number, n: number, k: number, bytes: number, out: Uint16Array | Uint8Array | Int8Array): number {
  for (let c = 0; c < k; c++) {
    let was = 0;
    const [low, high] = [at, at + n];
    for (let i = 0; i < n; i++) {
      was = (was + raw[low + i]! + (bytes > 1 ? raw[high + i]! << 8 : 0)) & (bytes > 1 ? 0xffff : 0xff);
      out[i * k + c] = was; // (an Int8Array wraps it to its sign)
    }
    at += n * bytes;
  }
  return at;
}

/** Reads a far body from its file's bytes. */
export async function readFarModel(buffer: ArrayBuffer): Promise<FarModel> {
  const { head, blob } = headOf(buffer);
  const stream = new Blob([blob as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const raw = new Uint8Array(await new Response(stream).arrayBuffer());
  if (raw.length !== head.raw) throw new Error(`far body ${head.id}: ${raw.length} bytes, not ${head.raw}`);
  const n = head.verts;
  const place = new Uint16Array(n * 4);
  const normal = new Int8Array(n * 4);
  const matter = new Uint8Array(n * 4);
  const joints = head.jointed ? new Uint8Array(n * 4) : null;
  let at = planes(raw, 0, n, 4, 2, place);
  at = planes(raw, at, n, 4, 1, normal);
  at = planes(raw, at, n, 4, 1, matter);
  if (joints) at = planes(raw, at, n, 4, 1, joints);
  const page = head.painted ? new Uint16Array(n * 2) : null;
  if (page) at = planes(raw, at, n, 2, 2, page);
  const m = head.tris * 3;
  const index = new Uint32Array(m);
  let was = 0;
  for (let i = 0; i < m; i++) {
    const zig = raw[at + i]! | (raw[at + m + i]! << 8) | (raw[at + 2 * m + i]! << 16);
    was += zig & 1 ? -((zig + 1) >> 1) : zig >> 1;
    index[i] = was;
  }
  const box = head.box as unknown as FarModel['box'];
  const rough = roughFaces(place, index, box);
  const drawn = new Uint32Array(m + rough.length);
  drawn.set(index);
  drawn.set(rough, m);
  return { id: head.id, verts: n, tris: head.tris, box, place, normal, matter, joints, page, index: drawn.subarray(0, m), drawn, wears: wornBy(head), bones: head.bones ?? [], marks: head.marks ?? [] };
}
