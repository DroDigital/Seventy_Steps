// What tools/film_nets.mjs asks of a page: one of the world's people as a film has them before anything is cut (src/render/film/filmCast.ts): with their arms out, and bound so.
import * as THREE from 'three';
import { loadFigureModels } from '/src/render/figureModels.ts';
import { buildFigure } from '/src/render/figures.ts';
import { armsOut } from '/src/render/film/armsOut.ts';
import { parted } from '/src/render/film/yoke.ts';

/** Whoever wears a coat in a film; the investigator's is his own (src/render/film/filmCoat.ts). */
export const WHO = ['carter', 'curtis', 'dyer', 'gilman', 'morgan', 'peaslee', 'willett', 'wilmarth', 'zamacona'];

const SPOTS = [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2], [0.45, 0.45], [0.1, 0.45], [0.45, 0.1]]; // of a face: its colour is what is painted there

export async function rested(who) {
  await loadFigureModels([who], 'film/people');
  const f = buildFigure(`npc:${who}`);
  parted(f, armsOut(f), f.skin.mesh.geometry);
  const { names, inverseBind, mesh } = f.skin;
  const g = mesh.geometry;
  const each = (name, k) => {
    const a = g.getAttribute(name);
    return Array.from({ length: a.count * k }, (_, i) => +a.getComponent(Math.floor(i / k), i % k).toFixed(5));
  };
  const { width, height, data } = mesh.material.uniforms.uMap.value.image;
  const [uv, index] = [g.getAttribute('uv'), g.index.array];
  const tone = (face) => [0, 1, 2].map((k) => +(SPOTS.reduce((sum, [a, b]) => {
    const [x, y] = [uv.getX.bind(uv), uv.getY.bind(uv)].map((at) => at(index[face]) * a + at(index[face + 1]) * b + at(index[face + 2]) * (1 - a - b));
    const [col, row] = [Math.min(width - 1, Math.floor(x * width)), Math.min(height - 1, Math.floor(y * height))];
    return sum + data[(row * width + col) * 4 + k] / 255 / SPOTS.length;
  }, 0)).toFixed(3));
  return {
    who, names,
    places: each('position', 3),
    ways: each('normal', 3),
    joints: each('aSkinIndex', 4),
    shares: each('aSkinWeight', 4),
    faces: Array.from(index),
    tones: Array.from({ length: index.length / 3 }, (_, i) => tone(i * 3)).flat(),
    at: names.map((_, j) => (inverseBind[j] ? new THREE.Vector3().setFromMatrixPosition(inverseBind[j].clone().invert()).toArray() : null)),
  };
}
