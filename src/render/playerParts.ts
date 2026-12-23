/**
 * The investigator's parts as geometry (round 81): what tools/player/bake.py writes of what he carries, `data/player/playerPack` (a part's welded points in its
 * joint's own frame, its faces, a colour and a gloss for each, as the game draws them) turned into vertex-coloured geometry like every other figure's. The data is a
 * module of its own that the figures import; nothing here knows what the parts are (data/player/playerIndex: which joint, which group), and render/investigator.ts
 * hangs them on the figure. 2026-12-23: what is turned or swept is shaded round, what is cut keeps its edges (`CREASE`).
 */

import * as THREE from 'three';
import { PLAYER_PACK } from '../data/player/playerPack';

/** UV density: texture units to the metre, so a cloth's folds (4 texels) and patches (8) come out the size they were on the old boxes. */
const UV_PER_METRE = 3.6;
/** Two faces that meet at less than this are one curved surface: a barrel's sides are, a blade's flats are not. */
const CREASE = Math.cos((33 * Math.PI) / 180);

interface Decoded {
  points: Float32Array;
  faces: Uint16Array;
  colours: Float32Array; // four to a colour: its red, green and blue, and its gloss
  colour: Uint8Array;
  normals: Float32Array; // one for each corner of each face
}

const decoded = new Map<string, Decoded>();

function decode(id: string): Decoded {
  const hit = decoded.get(id);
  if (hit) return hit;
  const text = PLAYER_PACK[id];
  if (!text) throw new Error(`player part ${id} is not in the pack`);
  const bytes = Uint8Array.from(atob(text), (ch) => ch.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const [nv, nf, nc] = [view.getUint16(0, true), view.getUint16(2, true), view.getUint16(4, true)];
  const box = Array.from({ length: 6 }, (_, i) => view.getFloat32(6 + i * 4, true));
  let at = 30;
  const points = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++, at += 2) {
    const axis = i % 3;
    points[i] = box[axis] + ((view.getInt16(at, true) + 32768) / 65535) * (box[axis + 3] - box[axis]);
  }
  const faces = new Uint16Array(nf * 3);
  for (let i = 0; i < nf * 3; i++, at += 2) faces[i] = view.getUint16(at, true);
  const colour = bytes.slice(at, at + nf);
  at += nf;
  const colours = new Float32Array(nc * 4);
  for (let i = 0; i < nc * 4; i++, at += 4) colours[i] = view.getFloat32(at, true);
  const out = { points, faces, colours, colour, normals: cornerNormals(points, faces) };
  decoded.set(id, out);
  return out;
}

/** Which way each corner of each face looks: with the faces about its point that turn from its own by less than the crease, each by the angle it has there. */
export function cornerNormals(points: Float32Array, faces: Uint16Array): Float32Array {
  const [a, b, c, e1, e2, n] = Array.from({ length: 6 }, () => new THREE.Vector3());
  const count = faces.length / 3;
  const own = new Float32Array(faces.length); // a face's own
  const angle = new Float32Array(faces.length); // a corner's
  const about = new Map<number, number[]>(); // the corners at a point
  for (let t = 0; t < count; t++) {
    const p = [a, b, c].map((q, k) => q.fromArray(points, faces[t * 3 + k] * 3));
    n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)).normalize().toArray(own, t * 3);
    for (let k = 0; k < 3; k++) {
      angle[t * 3 + k] = e1.subVectors(p[(k + 1) % 3], p[k]).angleTo(e2.subVectors(p[(k + 2) % 3], p[k]));
      const at = about.get(faces[t * 3 + k]);
      if (at) at.push(t * 3 + k);
      else about.set(faces[t * 3 + k], [t * 3 + k]);
    }
  }
  const out = new Float32Array(faces.length * 3);
  for (let i = 0; i < faces.length; i++) {
    const f = i - (i % 3);
    n.set(0, 0, 0);
    for (const j of about.get(faces[i])!) {
      const g = j - (j % 3);
      if (own[f] * own[g] + own[f + 1] * own[g + 1] + own[f + 2] * own[g + 2] < CREASE && g !== f) continue;
      n.x += own[g] * angle[j];
      n.y += own[g + 1] * angle[j];
      n.z += own[g + 2] * angle[j];
    }
    if (n.lengthSq() < 1e-12) n.fromArray(own, f);
    n.normalize().toArray(out, i * 3);
  }
  return out;
}

/** The parts `ids` as one geometry: faces unwelded, a vertex colour for each, UVs by the plane a face lies in; `gloss`: and how much each shines (`aSplat`: shaders/playerShade.ts). */
export function partGeometry(ids: readonly string[], gloss = false): THREE.BufferGeometry {
  const parts = ids.map(decode);
  const n = parts.reduce((s, p) => s + p.faces.length, 0);
  const [pos, nor, col, uv, shine] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 2), new Float32Array(n)];
  let v = 0;
  const [a, b, c, e1, e2, nm] = Array.from({ length: 6 }, () => new THREE.Vector3());
  for (const p of parts) {
    for (let t = 0; t < p.faces.length; t += 3) {
      a.fromArray(p.points, p.faces[t] * 3);
      b.fromArray(p.points, p.faces[t + 1] * 3);
      c.fromArray(p.points, p.faces[t + 2] * 3);
      nm.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)).normalize();
      const [ax, ay, az] = [Math.abs(nm.x), Math.abs(nm.y), Math.abs(nm.z)];
      const ci = p.colour[t / 3] * 4;
      for (const [k, q] of [a, b, c].entries()) {
        pos.set([q.x, q.y, q.z], v * 3);
        nor.set(p.normals.subarray((t + k) * 3, (t + k) * 3 + 3), v * 3);
        shine[v] = p.colours[ci + 3];
        col.set([p.colours[ci], p.colours[ci + 1], p.colours[ci + 2]], v * 3);
        const [u, w] = ay >= ax && ay >= az ? [q.x, q.z] : ax >= az ? [q.z, q.y] : [q.x, q.y];
        uv.set([u * UV_PER_METRE, w * UV_PER_METRE], v * 2);
        v++;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (gloss) g.setAttribute('aSplat', new THREE.BufferAttribute(shine, 1));
  return g;
}
