/**
 * The films' fine materials (2026-12-25; data/filmMatter.ts, tools/film/materials.py): what a room is made of, seen from a hand's breadth. Each is the world's own
 * material (so the same lamps, shadows and air are on it as on the people) with a picture of its colour and one of its surface, both read smoothly where the
 * world's textures are read by the texel. The pictures come as files, are asked for when a set first wears them, and are waited for before a film begins. Render only.
 */

import * as THREE from 'three';
import { FINE, GRAIN, WOOL, WOOLS, type FineLook, type FineName, type GrainName, type WoolName } from '../../data/filmMatter';
import { createWorldMaterial } from '../worldMaterial';

const pictures = new Map<string, THREE.Texture>();
const coming = new Set<Promise<void>>();
/** A picture of four numbers a texel. */
const withAlpha = (file: string): boolean => file === 'hand.form' || file === 'glove.form' || (file.startsWith('props/') && file.endsWith('.form')) || (file.startsWith('views/') && file !== 'views/moon');

/** A picture of one texel. */
function oneOf(colour: readonly [number, number, number]): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = `rgb(${colour.map((x) => Math.round(255 * x)).join(',')})`;
  pen.fillRect(0, 0, 1, 1);
  return canvas;
}

/** One of the films' pictures (public/film), by its name; `blank`: what it is until its file has come. */
export function finePicture(file: string, blank: readonly [number, number, number]): THREE.Texture {
  let t = pictures.get(file);
  if (t) return t;
  t = new THREE.Texture(oneOf(blank)); // (what it is until its file has come)
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 16;
  t.flipY = false; // (its first row is v 0)
  t.name = `film:${file}`;
  t.needsUpdate = true;
  pictures.set(file, t);
  const image = new Image();
  const come = new Promise<void>((done) => {
    image.onload = () => {
      t.dispose(); // (three keeps the size a texture was first sent at)
      t.image = image;
      t.needsUpdate = true;
      done();
    };
    image.onerror = () => {
      console.warn('a film’s picture did not come', file);
      done();
    };
  });
  image.src = `${import.meta.env.BASE_URL}film/${file}.${withAlpha(file) ? 'webp' : 'jpg'}`;
  coming.add(come);
  void come.then(() => coming.delete(come));
  return t;
}

/** What a stuff is from a hand's breadth (tools/film/grain.py). */
export const grainPicture = (name: GrainName): THREE.Texture => finePicture(`${name}.grain`, [0.5, 0.5, 0.5]);

/** Gives a person's own body the pores of a skin and the twill of a coat (shaders/playerShade.ts `figureGrain`), or the `wool` their clothes are of (woollen.ts). */
export function grained(m: THREE.ShaderMaterial, wool?: WoolName): void {
  if (!('FIGURE_BIND' in m.defines) || 'FINE_PAGE' in m.defines) return; // (a hand's own pages have them: tools/film/hand.py)
  m.uniforms.uMap3.value = grainPicture('skin');
  m.uniforms.uMap4.value = grainPicture('twill');
  m.uniforms.uHasMap3.value = m.uniforms.uHasMap4.value = 0;
  m.defines.FIGURE_GRAIN = '';
  if (!wool) return;
  const { metres, slope, tone, sheen, seam } = WOOLS[wool];
  m.uniforms.uMap4.value = finePicture(`${wool}.form`, [0.5, 0.5, 0.1]);
  m.uniforms.uMap5.value = finePicture(wool, [WOOL.mean, WOOL.mean, WOOL.mean]);
  m.uniforms.uHasMap5.value = 0;
  m.uniforms.uGrain = { value: new THREE.Vector4(1 / metres, slope, tone, sheen) };
  m.uniforms.uBackSeam = { value: new THREE.Vector2(...seam) };
  m.defines.FIGURE_WOOL = '';
}

/** Lays on somebody's page what it lacks for a near lens (tools/film/originals.py; shaders/playerShade.ts `FIGURE_FINE`): on a picture their body does not use otherwise. */
export function detailed(m: THREE.ShaderMaterial, who: string): void {
  if (!('FIGURE_BIND' in m.defines) || 'FINE_PAGE' in m.defines) return;
  const [map, its] = 'FIGURE_FORM' in m.defines ? ['uMap5', 'uHasMap5'] : ['uMap2', 'uHasMap2'];
  m.uniforms[map].value = finePicture(`people/${who === 'player' ? 'investigator' : who}`, [128 / 255, 128 / 255, 128 / 255]);
  m.uniforms[its].value = 0;
  m.defines.FIGURE_FINE = '';
}

/** Lets go of what the graphics card has of them all: a film that shows one again sends it there again, from its image. */
export const releasePictures = (): void => pictures.forEach((t) => t.dispose());

/** Every picture asked for so far has come, or will not. */
export const finePictures = async (): Promise<void> => void (await Promise.all(coming));

/** One of the fine materials; `more`: what this use of it has otherwise. Its pieces' UVs count metres. */
export function fineMaterial(name: FineName, more: Partial<FineLook> = {}): THREE.ShaderMaterial {
  const look: FineLook = { ...FINE[name], ...more };
  const m = createWorldMaterial({ texture: 'cloth', neutralCloth: true, gloss: look.gloss, vertexColors: true, vertexSnap: false, coat: false });
  m.uniforms.uMap.value = finePicture(name, [0.6, 0.6, 0.6]);
  m.uniforms.uMap2.value = finePicture(`${name}.form`, [0.5, 0.5, 0.3]);
  m.uniforms.uUvScale.value.set(1 / look.metres, 1 / look.metres);
  m.uniforms.uPolish = { value: look.polish ?? 0 };
  m.uniforms.uMetal = { value: look.metal ?? 0 };
  const [grain, slope, tone] = look.near ?? [null, 0, 0];
  if (grain) m.uniforms.uMap3.value = grainPicture(grain);
  m.uniforms.uGrain = { value: new THREE.Vector3(grain ? look.metres / GRAIN[grain].metres : 0, slope, tone) };
  m.defines.FINE = m.defines.FILM = '';
  if (look.slope !== undefined) m.defines.FINE_BENT = look.slope.toFixed(3);
  return m;
}

/** What is too smooth to have a picture: blown glass with a light in it, enamel, lacquer. `keen`: how clear a mirror it is, 0 to 1. */
export function smoothMaterial(gloss: FineLook['gloss'], keen: number, emissive = 0): THREE.ShaderMaterial {
  const m = createWorldMaterial({ texture: 'cloth', neutralCloth: true, gloss, emissive, vertexColors: true, vertexSnap: false, coat: false });
  const plain = (colour: readonly [number, number, number]): THREE.Texture => {
    const t = new THREE.Texture(oneOf(colour));
    t.needsUpdate = true;
    return t;
  };
  m.uniforms.uMap.value = plain([1, 1, 1]);
  m.uniforms.uMap2.value = plain([0.502, 0.502, keen]);
  m.uniforms.uPolish = { value: 0 };
  m.uniforms.uMetal = { value: 0 };
  m.uniforms.uGrain = { value: new THREE.Vector3() };
  m.defines.FINE = m.defines.FILM = '';
  return m;
}

/** Lets a material of the world's be lit as the films' are: its lamps' shadows soft (shaders/lampShadow.ts `FILM`). */
export function filmed<T extends THREE.ShaderMaterial>(m: T): T {
  m.defines.FILM = '';
  m.needsUpdate = true;
  return m;
}
