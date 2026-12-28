/**
 * A person in the picture their generator made for them (2026-12-27, the author: "Also improve the player characters' and NPC textures as well";
 * docs/FIGURE_MODELS.md, tools/people/dress.py): the body's sheet (models/modelSheet.ts) in the place of its page. Whichever renderer is about to draw
 * the body, the game's or the menus' own, is asked for its sheet, and till that is whole the body wears the small page of its file. The companion and the
 * tall man wear the investigator's in other colours: a table of what every colour becomes, which the shader reads (shaders/figureSkin.ts `FIGURE_TINT_GLSL`).
 */

import * as THREE from 'three';
import type { CreatureModel } from './models/modelFormat';
import { sheetsOf } from './models/modelSheet';
import type { Rgb } from './palette';
import { TINT_SIDE } from './shaders/figureSkin';

/** Readies a body's material for its sheet, if its file has one: what goes texel by texel keeps the grain its page had. */
export function readySheet(material: THREE.ShaderMaterial, model: CreatureModel): void {
  if (!model.sheet) return;
  material.defines.SKIN_SHEET = '';
  material.uniforms.uGrain = { value: new THREE.Vector2(...model.sheet.grain) };
}

/** Before a body is drawn: puts its sheet on it, or `page` while that is being made. */
export function wearSheet(renderer: THREE.WebGLRenderer, material: THREE.ShaderMaterial, model: CreatureModel, page: THREE.Texture): void {
  if (!model.sheet) return;
  const map = sheetsOf(renderer).take(model, 'base') ?? page;
  if (material.uniforms.uMap.value === map) return;
  material.uniforms.uMap.value = map;
  material.uniformsNeedUpdate = true; // (what was drawn last may wear this same material)
}

/** Has the sheet made of a body that is about and may not be in the picture: the eye has only to turn to it (render/actorViews.ts asks every SHEETS.ahead seconds). */
export function sendForSheet(renderer: THREE.WebGLRenderer, model: CreatureModel): void {
  sheetsOf(renderer).ahead(model, 'base');
}

/** What each colour becomes, as `FIGURE_TINT_GLSL` reads it: red along each of a row of squares, green up them, blue from square to square. */
export function tintTable(tint: (colour: Rgb) => Rgb): THREE.DataTexture {
  const n = TINT_SIDE;
  const data = new Uint8Array(n ** 3 * 4).fill(255);
  for (let i = 0; i < n ** 3; i++) {
    const [red, blue, green] = [i % n, Math.floor(i / n) % n, Math.floor(i / n ** 2)];
    tint([red / (n - 1), green / (n - 1), blue / (n - 1)]).forEach((v, c) => (data[i * 4 + c] = Math.round(THREE.MathUtils.clamp(v, 0, 1) * 255)));
  }
  const table = new THREE.DataTexture(data, n * n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  table.name = 'figure:tint';
  table.magFilter = table.minFilter = THREE.LinearFilter;
  table.needsUpdate = true;
  return table;
}
