/**
 * The investigator's lantern as it is baked (2026-12-28, asked: "dramatically improve the model of the lantern"; docs/LANTERN.md "The body"): public/lantern/lantern.s7m,
 * written by tools/lantern/build.py from Poly Haven's "Lantern 01" (CC0): its metal, its shutter and its chain, the glass of its globe and of its font, and three pages: colours
 * and roughness; the way each texel looks, and how much of it is metal; and the light it gets. Each point also carries what a page would say of it from afar, where the
 * page's islands would run together (shaders/lanternMetal.ts). It is read beside the mounts as the game loads; until it is there, and where it cannot be read, the lantern
 * baked with the rest of his kit hangs at his belt. In metres, y up, z ahead, the ring at his belt the origin.
 */
import * as THREE from 'three';
import { still } from '../core/jobs';

export const LANTERN_PARTS = ['metal', 'chain', 'shutter'] as const;
export type LanternPart = (typeof LANTERN_PARTS)[number];
export type LanternGlass = 'globe' | 'font';

interface RawPart { name: string; verts: number; tris: number; pos: number; nrm: number; uv: number; wire: number; colour: number; form: number; light: number; idx: number }
interface RawGlass { name: string; verts: number; tris: number; pos: number; nrm: number; idx: number }
interface RawPage { at: number; bytes: number; size: number; channels: number }
interface Meta {
  id: string; parts: RawPart[]; glass: RawGlass[]; pages: Record<'colour' | 'form' | 'light', RawPage>;
  wick: [number, number, number]; chimney: number; near: number;
  font: { foot: number; head: number; radius: number; swell: number };
  shutter: { low: number; high: number };
}

export interface LanternModel {
  parts: Readonly<Record<LanternPart, THREE.BufferGeometry>>;
  glass: Readonly<Record<LanternGlass, THREE.BufferGeometry>>;
  pages: Readonly<Record<'colour' | 'form' | 'light', THREE.DataTexture>>;
  /** The wick's top, the height of the chimney's mouth over it, where the shutter's foot is let down to and where it waits, and the font: its foot, head, radius and swell. */
  wick: THREE.Vector3;
  chimney: number;
  shutter: { low: number; high: number };
  font: { foot: number; head: number; radius: number; swell: number };
  /** Metres at which the flame gives the light the pages count in. */
  near: number;
}

let model: LanternModel | null = null;

async function opened(blob: Uint8Array, { at, bytes, size, channels }: RawPage): Promise<Uint8Array> {
  const stream = new Blob([blob.slice(at, at + bytes)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const page = new Uint8Array(await new Response(stream).arrayBuffer());
  await still(); // (four million texels to turn over: not while the menu is opening)
  const across = size * channels;
  if (page.length !== across * size || channels !== 4) throw new Error('a page of it is not whole');
  for (let i = across; i < page.length; i++) page[i] += page[i - across]; // (each row in the file is what it differs by from the row above; a byte: it goes round)
  const up = new Uint8Array(page.length); // the file's rows run top first, a texture's from v = 0 up
  for (let row = 0; row < size; row++) up.set(page.subarray(row * across, (row + 1) * across), (size - 1 - row) * across);
  return up;
}

function texture(name: string, data: Uint8Array, size: number): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = `lantern:${name}`;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** Reads the file's bytes. Throws on what is not a lantern. */
export async function parseLantern(buffer: ArrayBuffer): Promise<LanternModel> {
  const head = new DataView(buffer, 0, 12);
  if (head.getUint32(0, false) !== 0x5337434d || head.getUint32(4, true) !== 1) throw new Error('not a model of this game'); // 'S7CM', the container of every model (tools/creatures/s7m.py)
  const length = head.getUint32(8, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 12, length))) as Meta;
  if (meta.id !== 'lantern') throw new Error(`the model of ${meta.id}`);
  const base = 12 + length;
  const blob = new Uint8Array(buffer, base);
  const floats = (at: number, n: number): Float32Array => new Float32Array(buffer.slice(base + at, base + at + n * 4));
  const shorts = (at: number, n: number): Uint16Array => new Uint16Array(buffer.slice(base + at, base + at + n * 2));
  const bytes = (at: number, n: number): Uint8Array => blob.slice(at, at + n);
  const shape = (p: RawGlass): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(floats(p.pos, p.verts * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(buffer.slice(base + p.nrm, base + p.nrm + p.verts * 8)), 4, true));
    g.setIndex(new THREE.BufferAttribute(shorts(p.idx, p.tris * 3), 1));
    g.computeBoundingSphere();
    return g;
  };
  const parts = {} as Record<LanternPart, THREE.BufferGeometry>;
  for (const p of meta.parts) {
    const g = shape(p);
    g.setAttribute('uv', new THREE.BufferAttribute(shorts(p.uv, p.verts * 2), 2, true));
    g.setAttribute('aWire', new THREE.BufferAttribute(floats(p.wire, p.verts), 1));
    g.setAttribute('aColour', new THREE.BufferAttribute(bytes(p.colour, p.verts * 4), 4, true));
    g.setAttribute('aForm', new THREE.BufferAttribute(bytes(p.form, p.verts * 4), 4, true));
    g.setAttribute('aLit', new THREE.BufferAttribute(bytes(p.light, p.verts * 4), 4, true));
    parts[p.name as LanternPart] = g;
  }
  const glass = Object.fromEntries(meta.glass.map((p) => [p.name, shape(p)])) as Record<LanternGlass, THREE.BufferGeometry>;
  const missing = [...LANTERN_PARTS.filter((n) => !parts[n]), ...(['globe', 'font'] as const).filter((n) => !glass[n])];
  if (missing.length) throw new Error(`it has no ${missing.join(', ')}`);
  const names = ['colour', 'form', 'light'] as const;
  const read = await Promise.all(names.map(async (n) => texture(n, await opened(blob, meta.pages[n]), meta.pages[n].size)));
  return {
    parts, glass, pages: Object.fromEntries(names.map((n, i) => [n, read[i]])) as LanternModel['pages'],
    wick: new THREE.Vector3(...meta.wick), chimney: meta.chimney, shutter: meta.shutter, font: meta.font, near: meta.near,
  };
}

/** Reads the lantern. One that cannot be read is told once, and the lantern of his kit is left where it hangs. */
export async function loadLanternModel(): Promise<void> {
  if (model) return;
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}lantern/lantern.s7m`);
    if (!response.ok) throw new Error(String(response.status));
    const bytes = await response.arrayBuffer();
    await still();
    model = await parseLantern(bytes);
  } catch (error) {
    console.warn('Using the lantern baked with the investigator\'s kit', error);
  }
}

export const lanternModel = (): LanternModel | null => model;
/** Puts a model there, or takes it away (the tests). */
export const setLanternModel = (m: LanternModel | null): void => {
  model = m;
};
