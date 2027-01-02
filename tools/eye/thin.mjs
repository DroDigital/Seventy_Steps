// Thins a dense mesh out (tools/eye/bake.py; docs/HUD.md "The four eyes"): meshoptimizer's collapse, which keeps a triangle's corners among the points that are
// there, so that every one of them stays where it was sculpted and keeps its own place on the picture. A point may be told to weigh more (`weight`): what it
// lies on is thinned out less.
//
//   node tools/eye/thin.mjs <in.bin> <out.bin> <triangles> [loose]
//
// `loose`: for a thing of many parts that hang together with nothing (hairs, buds, whiskers; tools/wonders/bake.py), drawn from afar: its picture's seams may be closed over, and a part smaller than what is
// lost anyway may go whole; but no more is taken than leaves its shape.
//
// In: points, triangles (uint32 each), then for every point x y z (float32), normal x y z, u v, weight; then the triangles' corners (uint32).
// Out: triangles (uint32), then their corners (uint32), into the same points.
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';

const [src, out, target, loose] = process.argv.slice(2);
if (!src || !out || !target) throw new Error('thin.mjs <in.bin> <out.bin> <triangles>');
const file = readFileSync(src);
const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
const [points, triangles] = new Uint32Array(buffer, 0, 2);
const WIDE = 9;
const all = new Float32Array(buffer, 8, points * WIDE);
const corners = new Uint32Array(buffer, 8 + points * WIDE * 4, triangles * 3);
const at = new Float32Array(points * 3);
const goes = new Float32Array(points * 5);
for (let i = 0; i < points; i++) {
  const w = all[i * WIDE + 8];
  for (let k = 0; k < 3; k++) at[i * 3 + k] = all[i * WIDE + k] * w; // (a place held larger loses less)
  for (let k = 0; k < 5; k++) goes[i * 5 + k] = all[i * WIDE + 3 + k];
}
await MeshoptSimplifier.ready;
const [left, error] = MeshoptSimplifier.simplifyWithAttributes(corners, at, 3, goes, 5, [0.35, 0.35, 0.35, 0.6, 0.6], null, Number(target) * 3, loose ? 0.16 : 1, loose ? ['Permissive', 'Prune'] : []);
const head = new Uint32Array(1 + left.length);
head[0] = left.length / 3;
head.set(left, 1);
writeFileSync(out, Buffer.from(head.buffer));
console.log(`${triangles} triangles to ${left.length / 3}, off by ${(error * 100).toFixed(2)}%`);
