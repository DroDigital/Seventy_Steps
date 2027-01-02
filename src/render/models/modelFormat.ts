/**
 * A creature's baked model as the game reads it (docs/CREATURE_MODELS.md, "The formats"): the `S7CM` container that
 * tools/creatures/s7m.py writes, a meta in JSON and one blob of quantised arrays. Pure: no Three.js, so the tests read a model in
 * Node. What a plan adds of its own (a soft body's `morphs`, a serpent's `spine`, a swarm's `members`, the bodiless `form`) is read by
 * that plan's module from `meta` and the blob (`slice`); a track may turn a bone (`rot`), carry it (`pos`), scale it (`scale`) or weigh
 * a morph (`morph`, its `bone` the morph's index).
 */

export const MODEL_VERSION = 1;

export interface ModelBone { name: string; parent: number; at: readonly [number, number, number] }
export interface ModelAnchor { name: string; bone: number; at: readonly [number, number, number] }
export interface ModelPart { name: string; bones: readonly number[]; capsules: readonly (readonly number[])[] } // a capsule: bone, two ends, a radius
export interface ModelChain { bones: readonly number[]; stiff: number; damp: number; weight: number; sway: readonly [degrees: number, hertz: number] }
/** A long garment hung as cloth (render/models/modelDrape.ts): its columns round it in order, each two bones (to the fold, to the hem) and
 * where its hem is at rest; whether the ring closes; the bones whose capsules keep it out; how it springs, falls, sways and stretches. */
export interface ModelDrape {
  columns: readonly (readonly [number, number])[]; hems: readonly (readonly [number, number, number])[]; closed: boolean; legs: readonly number[];
  stiff: number; damp: number; weight: number; sway: readonly [degrees: number, hertz: number]; stretch: number;
}

export interface ModelLod {
  verts: number;
  tris: number;
  pos: Float32Array; // metres, the rest pose
  nrm: Int8Array; // x, y, z, a pad: ÷127
  uv: Uint16Array; // ÷65535, v up
  ao: Uint8Array; // the occlusion baked into each vertex
  bones: Uint8Array; // four to a vertex
  weights: Uint8Array; // four to a vertex, summing to 255
  part: Uint8Array;
  was?: Uint16Array; // of a body with a page of its forms and a sheet besides (the investigator's): where each vertex is on that page, as `uv` is
  index: Uint16Array | Uint32Array; // (four bytes to a number only where a level has more vertices than two can count: `numbers`)
  cast?: Uint16Array | Uint32Array; // of a body cut along its pictures' islands: the triangles it had before, which are all its shadow needs (tools/creatures/wear_cast.py)
}

export interface ModelPage { name: string; size: number; rgba: Uint8Array } // the row at v = 0 first; alpha: how far a texel is lit of itself

/** What a model wears that has its generator's own pictures (tools/creatures/wear.py): the sheet its unwrap lies on, `size` texels wide and high; the
 * pictures on it, each whole and as it was made (`texture`: public/creatures/textures); and the patches over them that are none of the generator's, what of
 * the body the repository made and what of it is lit of itself. `skins`: the skins a piece is of, all where it names none. Places are texels right and up
 * from the corner where u and v are 0; a patch's rows likewise, and its alpha the other way about from a page's (255: not lit), as a picture's own is. */
export interface ModelSheet {
  size: readonly [number, number];
  grain: readonly [number, number]; // cells across it of the size a texel of the body's baked page had: what goes texel by texel in the game (a death, grit) goes by these
  pieces: readonly { texture: string; at: readonly [number, number]; size: readonly [number, number]; skins?: readonly string[] }[];
  patches: readonly { at: readonly [number, number]; size: readonly [number, number]; rgba: Uint8Array; skins?: readonly string[] }[];
  /** How far a place is lit of itself under the generator's own colours, a byte to each of `cells`: a phosphorescent hide, a pale face. */
  glows: readonly { at: readonly [number, number]; size: readonly [number, number]; cells: readonly [number, number]; lit: Uint8Array; skins?: readonly string[] }[];
  /** Where its pictures lie: `<from>/textures` under public. */
  from: string;
}

export type TrackKind = 'rot' | 'pos' | 'scale' | 'morph';
export const TRACK_WIDTH: Readonly<Record<TrackKind, number>> = { rot: 4, pos: 3, scale: 3, morph: 1 }; // values a key
export interface ModelTrack { bone: number; kind: TrackKind; times: Uint16Array; values: Int16Array; scale: number }
export interface ModelClip {
  name: string;
  frames: number; // at 60 Hz; the samples run 0..frames
  loop: boolean;
  stride: number; // metres of ground a cycle covers (radians, for a turn); 0: stepped by the clock or by its move
  markers: Readonly<Record<string, readonly number[]>>;
  tracks: readonly ModelTrack[];
}

export interface CreatureModel {
  id: string;
  plan: string;
  height: number;
  radius: number;
  box: readonly number[];
  bones: readonly ModelBone[];
  anchors: readonly ModelAnchor[];
  parts: readonly ModelPart[];
  chains: readonly ModelChain[];
  drapes: readonly ModelDrape[];
  /** The simulation's moves it has no clip of its own for, and whose clip each plays meanwhile: declared by its maker, never a silent fallback. */
  borrows: Readonly<Record<string, string>>;
  /** The phases of its fight a clip played only later, or across a change, begins and ends in (src/data/modelStages.ts): its maker's
   *  `STAGES`, as Wilbur Whateley's `phase` act runs from his buttoned coat to his burst one. A clip not named begins and ends in its own. */
  stages: Readonly<Record<string, readonly [number, number]>>;
  /** The parts a blade may take (render/models/modelParts.ts): on the killing cut, or, for a part no blow of its own uses, at any time. */
  sever: Readonly<Record<string, 'kill' | 'any'>>;
  lods: readonly ModelLod[];
  pages: readonly ModelPage[]; // (of a model with a `sheet`: the small ones it wears till its pictures are in)
  sheet?: ModelSheet;
  skins: Readonly<Record<string, readonly number[]>>;
  clips: ReadonlyMap<string, ModelClip>;
  bytes: number;
  /** The meta as written, for what a plan adds of its own (`morphs`, `spine`, `members`, `form`). */
  meta: Readonly<Record<string, unknown>>;
  /** `n` bytes of the blob from `at` (an offset the meta gives), for a plan's own arrays. */
  slice: (at: number, n: number) => ArrayBuffer;
}

interface RawLod { verts: number; tris: number; pos: number; nrm: number; uv: number; ao: number; bi: number; bw: number; part: number; idx: number; was?: number; cast?: { tris: number; idx: number } }
interface RawPage { name: string; size: number; colours: number; palette: number; texels: number }
interface RawPatch { at: [number, number]; size: [number, number]; skins?: string[]; colours: number; palette: number; texels: number }
interface RawGlow { at: [number, number]; size: [number, number]; cells: [number, number]; skins?: string[]; texels: number }
interface RawSheet { size: [number, number]; grain: [number, number]; pieces: { texture: string; at: [number, number]; size: [number, number]; skins?: string[] }[]; patches: RawPatch[]; glows?: RawGlow[]; from?: string }
interface RawTrack { bone: number; kind: TrackKind; keys: number; scale?: number; times: number; values: number }
interface RawClip { name: string; frames: number; loop: boolean; stride: number; markers: Record<string, number[]>; tracks: RawTrack[] }

/** A sheet as the file has it (rows from its top, places from its top left corner), turned to a texture's way up. */
function readSheet(raw: RawSheet, u8: (at: number, n: number) => Uint8Array): ModelSheet {
  const up = (at: readonly [number, number], size: readonly [number, number]): [number, number] => [at[0], raw.size[1] - at[1] - size[1]];
  return {
    size: raw.size, grain: raw.grain,
    pieces: raw.pieces.map((p) => ({ ...p, at: up(p.at, p.size) })),
    patches: raw.patches.map((p) => {
      const [w, h] = p.size;
      const [palette, texels] = [u8(p.palette, p.colours * 4), u8(p.texels, w * h)];
      const rgba = new Uint8Array(w * h * 4);
      for (let i = 0; i < w * h; i++) {
        const from = texels[i] * 4;
        const to = ((h - 1 - Math.floor(i / w)) * w + (i % w)) * 4;
        rgba[to] = palette[from];
        rgba[to + 1] = palette[from + 1];
        rgba[to + 2] = palette[from + 2];
        rgba[to + 3] = 255 - palette[from + 3];
      }
      return { at: up(p.at, p.size), size: p.size, rgba, ...(p.skins && { skins: p.skins }) };
    }),
    glows: (raw.glows ?? []).map((g) => {
      const [w, h] = g.cells;
      const rows = u8(g.texels, w * h);
      const lit = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) lit.set(rows.subarray(y * w, (y + 1) * w), (h - 1 - y) * w);
      return { at: up(g.at, g.size), size: g.size, cells: g.cells, lit, ...(g.skins && { skins: g.skins }) };
    }),
    from: raw.from ?? 'creatures',
  };
}

/** `n` numbers of a level's vertices from `at`: two bytes each, or four where the level has more of them than two can count (s7m.py `named`; the last,
 * 65,535, is WebGL's own word for the end of a strip). */
export function numbers(buffer: ArrayBuffer, at: number, n: number, verts: number): Uint16Array | Uint32Array {
  return verts < 65536 ? new Uint16Array(buffer, at, n) : new Uint32Array(buffer, at, n);
}

/** Reads a model's bytes. Throws on what is not one, or one of another version. */
export function parseModel(buffer: ArrayBuffer): CreatureModel {
  const head = new DataView(buffer, 0, 12);
  const magic = String.fromCharCode(head.getUint8(0), head.getUint8(1), head.getUint8(2), head.getUint8(3));
  if (magic !== 'S7CM') throw new Error('not a creature model');
  const version = head.getUint32(4, true);
  if (version !== MODEL_VERSION) throw new Error(`creature model version ${version}, not ${MODEL_VERSION}`);
  const length = head.getUint32(8, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 12, length)));
  const base = 12 + length;
  const u8 = (at: number, n: number): Uint8Array => new Uint8Array(buffer, base + at, n);
  const box = meta.box as number[];
  const lods = (meta.lods as RawLod[]).map((l): ModelLod => {
    const q = new Int16Array(buffer, base + l.pos, l.verts * 3);
    const pos = new Float32Array(l.verts * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = box[i % 3] + ((q[i] + 32768) / 65535) * (box[(i % 3) + 3] - box[i % 3]);
    return {
      verts: l.verts, tris: l.tris, pos,
      nrm: new Int8Array(buffer, base + l.nrm, l.verts * 4),
      uv: new Uint16Array(buffer, base + l.uv, l.verts * 2),
      ...(l.was !== undefined && { was: new Uint16Array(buffer, base + l.was, l.verts * 2) }),
      ao: u8(l.ao, l.verts), bones: u8(l.bi, l.verts * 4), weights: u8(l.bw, l.verts * 4), part: u8(l.part, l.verts),
      index: numbers(buffer, base + l.idx, l.tris * 3, l.verts),
      ...(l.cast && { cast: numbers(buffer, base + l.cast.idx, l.cast.tris * 3, l.verts) }),
    };
  });
  const pages = (meta.pages as RawPage[]).map((p): ModelPage => {
    return { name: p.name, size: p.size, rgba: pageOf(u8(p.palette, p.colours * 4), u8(p.texels, p.size * p.size), p.size) };
  });
  const clips = new Map<string, ModelClip>();
  for (const c of meta.clips as RawClip[]) {
    clips.set(c.name, {
      name: c.name, frames: c.frames, loop: c.loop, stride: c.stride, markers: c.markers,
      tracks: c.tracks.map((t) => ({
        bone: t.bone, kind: t.kind, scale: t.scale ?? 1,
        times: new Uint16Array(buffer, base + t.times, t.keys),
        values: new Int16Array(buffer, base + t.values, t.keys * TRACK_WIDTH[t.kind]),
      })),
    });
  }
  return {
    id: meta.id, plan: meta.plan, height: meta.height, radius: meta.radius, box, bones: meta.bones, anchors: meta.anchors ?? [],
    parts: meta.parts ?? [], chains: meta.chains ?? [], drapes: meta.drapes ?? [], borrows: meta.borrows ?? {}, stages: meta.stages ?? {}, sever: meta.sever ?? {}, lods, pages, ...(meta.sheet && { sheet: readSheet(meta.sheet, u8) }), skins: meta.skins ?? { base: [0] }, clips, bytes: buffer.byteLength,
    meta, slice: (at, n) => buffer.slice(base + at, base + at + n),
  };
}

/** A page's colours laid out from its palette, a whole colour at a time (2026-12-28: a byte array set for every texel was a fifth of the work of a
 * start). The file's rows run top first; a texture's run from v = 0 up. */
export function pageOf(palette: Uint8Array, texels: Uint8Array, size: number): Uint8Array {
  const colours = new Uint32Array(256); // (a palette lies anywhere in the file: copied to where whole words can be read; a texel past its end is clear black)
  new Uint8Array(colours.buffer).set(palette.subarray(0, 1024));
  const out = new Uint32Array(size * size);
  for (let y = 0; y < size; y++) {
    const from = y * size;
    const to = (size - 1 - y) * size;
    for (let x = 0; x < size; x++) out[to + x] = colours[texels[from + x]];
  }
  return new Uint8Array(out.buffer);
}
