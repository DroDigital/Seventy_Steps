// Thins a sculpt without tearing its picture (docs/HORIZON.md): meshoptimizer, which comes with three, folds the edges that change its form and its
// shading least, and keeps to the seams of the picture it wears. Called by tools/far/studio_sculpt.py.
//
//   node tools/far/thin.mjs <in.bin> <out.bin> <verts> <share of its size it may stray> <fewest triangles>
//
// <in.bin>: the vertices' places (3 floats each), then their normals and places on the picture (5 floats each), then the triangles (uint32).
// <out.bin>: the triangles that are left, over the same vertices.
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const [src, out, n, error, fewest] = process.argv.slice(2);
const verts = Number(n);
const file = readFileSync(src);
const all = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
const places = new Float32Array(all, 0, verts * 3);
const looks = new Float32Array(all, verts * 12, verts * 5);
const index = new Uint32Array(all, verts * 32);
await MeshoptSimplifier.ready;
const [left, strayed] = MeshoptSimplifier.simplifyWithAttributes(index, places, 3, looks, 5, [0.25, 0.25, 0.25, 0.6, 0.6], null, Number(fewest) * 3, Number(error), []);
writeFileSync(out, Buffer.from(left.buffer, left.byteOffset, left.byteLength));
console.log(`${index.length / 3} -> ${left.length / 3} triangles, strayed ${strayed.toFixed(5)}`);
