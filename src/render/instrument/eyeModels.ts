/**
 * The four eyes of the HUD's dial, one for each band of the mind (docs/HUD.md "The four eyes"; tools/eye/bake.py): Tripo Studio's sculpts in their own pictures, in the creatures'
 * container (render/models/modelFormat.ts). They are read beside the people's and the mounts' as the game loads; one that is missing leaves the dial without its eye, and nothing waits on it.
 */
import * as THREE from 'three';
import { still } from '../../core/jobs';
import { parseModel, type CreatureModel } from '../models/modelFormat';

export const EYE_IDS = ['lucid', 'uneasy', 'fractured', 'unmoored'] as const;
export type EyeId = (typeof EYE_IDS)[number];

/** What the baker says of an eye. Widths are in the ball's radii: a person's has a pupil and a limbus (the rim of the iris), the last has a pit and small eyes. */
interface EyeMeta {
  pupil?: number;
  limbus?: number;
  pit?: number;
  watchers?: readonly (readonly [number, number, number, number])[];
  cells: readonly (readonly [number, number, number])[];
  picture: { type: string; size: number; bytes: number; at: number };
}

export interface EyeModel {
  id: EyeId;
  geometry: THREE.BufferGeometry;
  skin: THREE.Texture;
  /** How wide the pupil is, how wide the iris; the pit's width (0 for a person's eye). */
  disc: THREE.Vector3;
  /** The middles of the pieces it breaks into. */
  cells: readonly THREE.Vector3[];
  /** Its small eyes: where each lies, how wide its white is. */
  watchers: readonly THREE.Vector4[];
}

const eyes = new Map<EyeId, EyeModel>();

/** What the drawing asks of a file: one without it is of another make. */
export function eyeMeta(id: EyeId, model: CreatureModel): EyeMeta {
  const eye = model.meta.eye as EyeMeta | undefined;
  if (model.id !== id || model.plan !== 'eye' || !eye || model.lods.length !== 1) throw new Error('not one of the eyes');
  if (!eye.pit && !(eye.pupil && eye.limbus)) throw new Error('it has neither a pupil nor a pit');
  if (model.lods[0].part.some((p) => p >= eye.cells.length)) throw new Error('a point of it is of no piece');
  return eye;
}

function geometry(model: CreatureModel): THREE.BufferGeometry {
  const l = model.lods[0];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(l.pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(l.nrm, 4, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2, true));
  geo.setAttribute('aAo', new THREE.BufferAttribute(l.ao, 1, true));
  geo.setAttribute('aOwn', new THREE.BufferAttribute(l.bones, 4));
  geo.setAttribute('aCell', new THREE.BufferAttribute(l.part, 1));
  geo.setIndex(new THREE.BufferAttribute(l.index, 1));
  return geo;
}

async function skin(id: EyeId, model: CreatureModel, { type, bytes, at }: EyeMeta['picture']): Promise<THREE.Texture> {
  const image = await createImageBitmap(new Blob([model.slice(at, bytes)], { type }), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const tex = new THREE.Texture(image);
  tex.name = `eye:${id}`;
  tex.flipY = false; // (turned over as it was read)
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Reads the four. Each that cannot be read is told once. */
export async function loadEyeModels(): Promise<void> {
  if (typeof createImageBitmap !== 'function') return;
  await Promise.all(EYE_IDS.map(async (id) => {
    if (eyes.has(id)) return;
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}eye/${id}.s7m`);
      if (!response.ok) throw new Error(String(response.status));
      const bytes = await response.arrayBuffer();
      await still();
      const model = parseModel(bytes);
      const meta = eyeMeta(id, model);
      eyes.set(id, {
        id,
        geometry: geometry(model),
        skin: await skin(id, model, meta.picture),
        disc: new THREE.Vector3(meta.pupil ?? 0, meta.limbus ?? 1, meta.pit ?? 0),
        cells: meta.cells.map((c) => new THREE.Vector3(...c)),
        watchers: (meta.watchers ?? []).map((w) => new THREE.Vector4(...w)),
      });
    } catch (error) {
      console.warn(`The dial goes without the eye of the ${id} mind`, error);
    }
  }));
}

/** The four, or none while any of them is wanting. */
export const eyeModels = (): ReadonlyMap<EyeId, EyeModel> | null => (eyes.size === EYE_IDS.length ? eyes : null);
