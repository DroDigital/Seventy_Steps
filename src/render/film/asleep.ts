/**
 * What is seen in the faces of the sleepers of St. Mary's (2027-01-02; the tale's own words: "Their eyes move under the lids, as if they were reading. All of them speak of the same things"): the eyes go along a
 * line in four or five quick starts and back in one sweep, line after line, both alike and in every bed alike; and their lips make the same word at the same moment, without a sound. How it is drawn is
 * shaders/sleeping.ts'. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import type { Actor } from './filmCast';
import { divided } from './finer';
import { reshape } from './filmShadow';
import { ownMatter } from './setKit';
import { STRANDS } from './strands';

const LINE = { half: 0.006, starts: [4, 5] as const, rests: [0.17, 0.3] as const, down: 0.0008, lines: 5 }; // metres aside that an eye goes from the middle of a line; how often it starts along one; seconds it rests between; metres down to the next, and how many there are to a page
const [START, SWEEP] = [0.05, 0.11]; // seconds it is on its way then, and back to the next line
const LONG = 30; // seconds of reading that are told
/** A word of three syllables: when each opens, how far (radians of the jaw), and how long it takes to open and to close, seconds. */
const WORD = [[0, 0.06, 0.09, 0.13], [0.24, 0.034, 0.07, 0.1], [0.43, 0.072, 0.1, 0.22]] as const;
const FINE = 0.0028; // metres between the corners about a mouth that opens

/** Where somebody's mouth is on their head as it was made: the middle of its line, metres. */
export type Mouth = readonly [x: number, y: number, z: number];

interface Look {
  at: number; // seconds
  x: number;
  y: number;
}
const page: readonly Look[] = (() => {
  const chance = createRng(731);
  const out: Look[] = [];
  let [at, line] = [0, 0];
  while (at < LONG) {
    const n = LINE.starts[0] + Math.floor(chance() * (LINE.starts[1] - LINE.starts[0] + 1));
    for (let i = 0; i < n; i++) {
      const k = (i + (i && i < n - 1 ? 0.5 * (chance() - 0.5) : 0)) / (n - 1);
      out.push({ at, x: LINE.half * (1 - 2 * k), y: LINE.down * ((LINE.lines - 1) / 2 - (line % LINE.lines)) }); // (from their own left to their right)
      at += LINE.rests[0] + (LINE.rests[1] - LINE.rests[0]) * chance();
    }
    line++;
  }
  return out;
})();
const smooth = (k: number): number => k * k * (3 - 2 * k);

/** Where eyes that read look, `t` seconds in: metres aside and up from the middle of a closed lid. */
export function reading(t: number): readonly [number, number] {
  const now = ((t % LONG) + LONG) % LONG;
  let i = 0;
  while (i < page.length - 1 && page[i + 1].at <= now) i++;
  const [to, from] = [page[i], page[Math.max(0, i - 1)]];
  const k = smooth(Math.min(1, (now - to.at) / (to.x > from.x ? SWEEP : START)));
  return [from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k];
}

/** How far a jaw is down `t` seconds into the word, radians. */
export function word(t: number): number {
  let down = 0;
  for (const [at, far, opens, closes] of WORD) {
    const since = t - at;
    if (since <= 0 || since >= opens + closes) continue;
    down = Math.max(down, far * smooth(since < opens ? since / opens : 1 - (since - opens) / closes));
  }
  return down;
}

const pageOf = (a: Actor): THREE.ShaderMaterial => a.f.skin!.mesh.material as THREE.ShaderMaterial;

const CHEEK = { aside: 0.02, from: 0.012, to: 0.032 } as const; // metres beside the middle of an eye, and under it, that the skin there is asked for its colour
/** What somebody's skin is painted with under their eyes: a lid is of the same. */
function skinOf(a: Actor): THREE.Vector3 {
  const { uMap, uEyes } = pageOf(a).uniforms;
  const { data, width, height } = uMap.value.image as { data: Uint8Array; width: number; height: number };
  const g = a.f.skin!.mesh.geometry;
  const [at, uv, index] = [g.getAttribute('position'), g.getAttribute('uv'), g.index!];
  const [p, q, r, middle, its, sum] = Array.from({ length: 6 }, () => new THREE.Vector3());
  let all = 0;
  for (let i = 0; i < index.count; i += 3) {
    const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    [p, q, r].forEach((to, k) => to.fromBufferAttribute(at, face[k]));
    middle.copy(p).add(q).add(r).divideScalar(3);
    if (middle.z < 0.03) continue;
    const under = [[uEyes.value.x, uEyes.value.y], [uEyes.value.z, uEyes.value.w]].some(([x, y]) => Math.abs(middle.x - x) < CHEEK.aside && y - middle.y > CHEEK.from && y - middle.y < CHEEK.to);
    if (!under) continue;
    const [u, v] = [0, 1].map((k) => face.reduce((way, c) => way + uv.getComponent(c, k) / 3, 0));
    const o = (Math.min(height - 1, Math.floor(v * height)) * width + Math.min(width - 1, Math.floor(u * width))) * 4;
    const size = q.sub(p).cross(r.sub(p)).length();
    sum.addScaledVector(its.fromArray(data, o), size / 255);
    all += size;
  }
  return all ? sum.divideScalar(all) : sum.set(0.56, 0.37, 0.29);
}

/** Makes `a` ready for it, before they are first drawn: eyes that can be seen to go, and, where it is told where their mouth is, one that can open. */
export function dreams(a: Actor, mouth?: Mouth): void {
  const skin = a.f.skin!;
  const m = pageOf(a);
  m.uniforms.uUnder = { value: new THREE.Vector3() };
  m.uniforms.uLid = { value: skinOf(a) };
  m.defines.FILM_DREAMS = '';
  m.needsUpdate = true;
  if (!mouth) return;
  const its = new THREE.Vector4(...mouth, 0);
  m.uniforms.uMouth = { value: its };
  m.uniforms.uMouthFrom = { value: new THREE.Vector3() };
  m.defines.FILM_MOUTH = '';
  const at = skin.mesh.geometry.getAttribute('position');
  const near = (v: number): boolean => Math.abs(at.getX(v) - mouth[0]) < 0.05 && at.getY(v) < mouth[1] + 0.022 && at.getY(v) > mouth[1] - 0.05 && at.getZ(v) > mouth[2] - 0.06;
  reshape(skin.mesh, divided(skin.mesh.geometry, near, FINE)); // (a lip is some millimetres high: it needs corners of its own to part from the other)
  const head = skin.names.indexOf('head');
  const beard = skin.bones[head].children.find((o): o is THREE.Mesh => o.name === STRANDS);
  if (!beard) return;
  const hair = ownMatter('hair');
  hair.uniforms.uMouth = { value: its };
  hair.uniforms.uMouthFrom = { value: new THREE.Vector3().setFromMatrixPosition(skin.inverseBind[head]).negate() };
  hair.defines.FILM_MOUTH = '';
  beard.material = hair;
}

/** What goes on in their face now: where their eyes look under the lids, and how far their jaw is down. */
export function dreaming(a: Actor, [x, y]: readonly [number, number], jaw = 0): void {
  const u = pageOf(a).uniforms;
  u.uUnder?.value.set(x, y, 1);
  if (u.uMouth) u.uMouth.value.w = jaw;
}
