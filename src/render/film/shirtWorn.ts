/**
 * The nightshirts of whoever goes down the stair in their sleep (2027-01-02, asked for: "everything should have cloth sim in the cinematics to further increase realism"; it was the coat they have in the world,
 * dyed white, over trousers and shoes, and hung about their hips like a bell). Theirs is cut by itself (shirtCut.ts), lies as a solver laid it ahead of time (clothTrack.ts), and is drawn by itself over what is
 * left of them: a head on its neck, two hands, and bare shins and feet (bareFeet.ts). Render only.
 */

import * as THREE from 'three';
import { writeBones } from '../figureBones';
import type { FigureSkin } from '../figureSkin';
import { BONE_FLOATS, skinInto } from '../figureSkinMath';
import type { Rgb } from '../palette';
import { barefoot } from './bareFeet';
import { facing, paged, POINT_FLOATS } from './clothFaces';
import type { Actor } from './filmCast';
import { castsAsItLies, reshape } from './filmShadow';
import { handModel } from './handModel';
import { ownMatter } from './setKit';
import { DROPS, shirtNet, type Grain, type ShirtNet } from './shirtCut';
import { throated } from './bareNeck';

const WIDE = 128; // points to a row of the page
const LAPS = 0.004; // of a mesh: how far what is drawn of it goes on over the next, or a speck of the dark within is seen here and there at a corner
const FINE = { near: 3, far: 2 } as const; // into how many, each way, a mesh of the net is cut where it is drawn
const PLACKET = { rows: 25, half: 0.0155, over: 0.0018, buttons: [6.5, 12, 17.5, 23] } as const; // how far down its front it is open, by rows; half as broad as the strip there, and how thick, metres; and where it is buttoned
const BUTTON = { r: 0.0056, tone: [0.86, 0.8, 0.68] } as const;

const nets = new Map<string, ShirtNet>();
const forms = new Map<string, THREE.BufferGeometry>();

/** The net cut to somebody: everybody in the films is of one build, and a child the same but smaller. */
function netFor({ names, inverseBind }: FigureSkin, grain: Grain): ShirtNet {
  const key = `${grain} ${names.join()}`;
  let net = nets.get(key);
  if (!net) nets.set(key, (net = shirtNet(names, (name) => new THREE.Vector3().setFromMatrixPosition(inverseBind[names.indexOf(name)].clone().invert()), grain)));
  return net;
}

type Three = readonly [number, number, number];

/** What is drawn of a net, each mesh of it cut into smaller ones; and, near by, on its front the strip where it is buttoned. */
function sewn(net: ShirtNet, linen: Rgb): THREE.BufferGeometry {
  const { quads, on, light, full, front, rest, grain } = net;
  const n = FINE[grain];
  const [face, at, off, way, uv, tone, index]: number[][] = [[], [], [], [], [], [], []];
  /** A corner on the mesh `q`, `u` across it and `v` up it, `out` from there and looking `looks` in the cloth's own frame. */
  const corner = (q: readonly number[], u: number, v: number, out: Three, looks: Three, on_: readonly [number, number], c: Three): number => {
    face.push(...q);
    at.push(u, v, 0, 0);
    off.push(...out, 1);
    way.push(...looks);
    uv.push(...on_);
    tone.push(...c);
    return face.length / 4 - 1;
  };
  const near = (x: number, other: number): number => (x > 0 && x < 0.05 ? x : other);
  for (let f = 0; f < quads.length; f += 4) {
    const q = [...quads.subarray(f, f + 4)];
    const x = q.map((i) => on[i * 2]);
    const low = near(x[1] - x[0], 0.0153); // (where it closes round them, and where a sleeve begins, it is told from elsewhere)
    const top = Math.abs(x[3] - x[0]) < 0.03 ? [x[3], near(x[2] - x[3], low)] : [x[0], low];
    const first = face.length / 4;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const [u, v] = [i, j].map((k) => k / n + (k === n ? LAPS : k ? 0 : -LAPS));
      const w = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
      const k = q.reduce((sum, p, e) => sum + w[e] * light[p], 0);
      const across = (x[0] + low * u) * (1 - v) + (top[0] + top[1] * u) * v;
      corner(q, u, v, [0, 0, 0], [0, 0, 1], [across * full[q[0]], on[q[0] * 2 + 1] * (1 - v) + on[q[3] * 2 + 1] * v], [linen[0] * k, linen[1] * k, linen[2] * k]);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const o = first + j * (n + 1) + i;
      index.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1);
    }
  }
  if (grain === 'near') {
    // the strip it is buttoned by: it lies on the front, wherever that lies
    const spot = new THREE.Vector3();
    const next = new THREE.Vector3();
    /** By rows, how far each point of the front is from its middle, metres. */
    const far = front.map((row) => {
      const its = [0];
      for (let c = 1; c < row.length; c++) its.push(its[c - 1] + spot.fromArray(rest, row[c] * 3).distanceTo(next.fromArray(rest, row[c - 1] * 3)));
      const middle = (its[row.length / 2 - 1] + its[row.length / 2]) / 2;
      return its.map((d) => d - middle);
    });
    const placed = (r: number, x: number): readonly [number[], number, number] => {
      const [j, k] = [Math.min(front.length - 2, Math.floor(r)), r - Math.min(front.length - 2, Math.floor(r))];
      const d = far[j].map((a, c) => a * (1 - k) + far[j + 1][c] * k);
      const c = Math.max(0, d.findIndex((a) => a > x) - 1);
      return [[front[j + 1][c], front[j + 1][c + 1], front[j][c + 1], front[j][c]], (x - d[c]) / (d[c + 1] - d[c]), 1 - k];
    };
    const across = [[-1, 0, -1], [-1, 1, 0], [-0.8, 1, 0], [-0.4, 1, 0], [0, 1, 0], [0.4, 1, 0], [0.8, 1, 0], [1, 1, 0], [1, 0, 1]] as const; // where, how high, and which way its edge looks
    const steps = PLACKET.rows * 2;
    const first = face.length / 4;
    for (let j = 0; j <= steps; j++) for (const [x, up, side] of across) {
      const r = (j / steps) * PLACKET.rows + 0.02;
      const [q, u, v] = placed(r, x * PLACKET.half);
      const stitched = Math.abs(Math.abs(x) - 0.8) < 0.01 ? 0.72 : side ? 0.6 : 1;
      corner(q, u, v, [0, 0, up * PLACKET.over * (j === steps ? 0.2 : 1)], side ? [side * 0.9, 0, 0.44] : [0, 0, 1], [x * PLACKET.half + 0.6, r * 0.011], [linen[0] * stitched, linen[1] * stitched, linen[2] * stitched]);
    }
    for (let j = 0; j < steps; j++) for (let i = 0; i < across.length - 1; i++) {
      const o = first + j * across.length + i;
      index.push(o, o + across.length, o + 1, o + 1, o + across.length, o + across.length + 1);
    }
    for (const r of PLACKET.buttons) {
      const [q, u, v] = placed(r, 0);
      const round = 12;
      const dome: readonly (readonly [number, number, number])[] = [[1, 0, 0], [0.96, 0.0016, 0.5], [0.72, 0.0026, 0.96], [0.45, 0.0016, 0.9], [0, 0.0014, 1]]; // how far out, how high, and how much of its way is up
      const from = face.length / 4;
      for (const [k, up, looks] of dome) for (let i = 0; i < round; i++) {
        const a = (i / round) * Math.PI * 2;
        const flat = Math.sqrt(1 - looks * looks);
        const [x, y] = [Math.cos(a), Math.sin(a)];
        const c = k < 0.5 ? 0.55 : 1;
        corner(q, u, v, [x * k * BUTTON.r, y * k * BUTTON.r, PLACKET.over + up], [x * flat, y * flat, looks], [0, 0], [BUTTON.tone[0] * c, BUTTON.tone[1] * c, BUTTON.tone[2] * c]);
      }
      for (let d = 0; d < dome.length - 1; d++) for (let i = 0; i < round; i++) {
        const [a, b] = [from + d * round + i, from + d * round + ((i + 1) % round)];
        index.push(a, b, a + round, b, b + round, a + round);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  const count = face.length / 4;
  const put = (name: string, of: number[], size: number): void => void g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(of), size));
  g.setAttribute('aFace', new THREE.BufferAttribute(Uint16Array.from(face), 4));
  put('aCloth', at, 4);
  put('aOff', off, 4);
  put('aWay', way, 3);
  put('uv', uv, 2);
  put('color', tone, 3);
  put('position', new Array<number>(count * 3).fill(0), 3); // (a page tells where they are)
  put('normal', way, 3);
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2);
  return g;
}

/** The colour of somebody's hands. */
function skinOf({ hands: { R } }: Actor): Rgb {
  const colour = R.skin!.mesh.geometry.getAttribute('color');
  const sum = [0, 0, 0];
  for (let v = 0; v < colour.count; v++) for (let k = 0; k < 3; k++) sum[k] += colour.getComponent(v, k) / colour.count;
  return sum.map((x, k) => x * handModel('hand').tone[k]) as unknown as Rgb;
}

/** Puts somebody who is in the ward's linen into a nightshirt of this colour, barefoot and with a bare neck. `who` they are; `near`: a lens comes near them. */
export function inNightshirt(a: Actor, who: string, linen: Rgb, near: boolean): void {
  const skin = a.f.skin!;
  const grain = near ? 'near' : 'far';
  const net = netFor(skin, grain);
  const key = `${grain} ${skin.names.join()} ${linen.join()}`;
  let form = forms.get(key);
  if (!form) forms.set(key, (form = sewn(net, linen)));

  const { count, rest, quads } = net;
  const tall = Math.ceil(count / WIDE);
  const page = new Float32Array(WIDE * tall * POINT_FLOATS);
  const texture = new THREE.DataTexture(page, WIDE, tall, THREE.RGBAFormat, THREE.FloatType);
  texture.name = 'film:shirt';
  const material = ownMatter('cloth');
  Object.assign(material.defines, { FILM_CLOTH: '', CLOTH_FACES: '' });
  material.uniforms.uCloth = { value: texture };
  material.side = THREE.DoubleSide; // (one may look up under a hem)
  material.addEventListener('dispose', () => texture.dispose());
  const mesh = new THREE.Mesh(form, material);
  mesh.name = 'nightshirt';
  mesh.frustumCulled = false;
  reshape(skin.mesh, throated(skin, who));
  skin.mesh.parent!.add(mesh);
  castsAsItLies(mesh, material.uniforms.uCloth);
  for (const [i, bone] of skin.bones.entries()) if (bone && /^(arm|elbow|fore|torso|body|leg|knee|foot|skirt)/.test(skin.names[i])) for (const o of bone.children) if (o instanceof THREE.Mesh) o.visible = false; // (what was sewn to the coat, or hung on it)
  const feet = barefoot(a, skinOf(a), near);
  const hangs = (o: THREE.Object3D): THREE.Vector3 => o.position.clone().add(new THREE.Vector3(-Math.sign(o.position.x) * DROPS.in, -DROPS.down, 0));
  a.shoulders = { R: hangs(a.f.armR), L: hangs(a.f.armL) };

  const bones = new Float32Array(skin.names.length * BONE_FLOATS);
  const places = new Float32Array(count * 3);
  const looks = new Float32Array(count * 3);
  const parts = net.parts.map(({ name, points: its }) => ({ name, its, off: new Float32Array(its.length * 3) }));
  const one = [1, 0, 0, 0];
  const joint = [0];
  a.clothes = {
    nets: [],
    coat: net,
    stuff: 'linen',
    lay(as) {
      a.f.root.updateWorldMatrix(true, true);
      writeBones(skin, bones);
      for (const { name, its, off: far } of parts) {
        if (as?.(name, far)) {
          for (let k = 0; k < its.length; k++) {
            const o = its[k] * 3;
            joint[0] = net.joint[its[k]];
            skinInto(bones, joint, one, 0, rest[o] + far[k * 3], rest[o + 1] + far[k * 3 + 1], rest[o + 2] + far[k * 3 + 2], places, o);
          }
        } else for (const i of its) skinInto(bones, net.ids, net.weights, i * 4, rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], places, i * 3);
      }
      facing(quads, places, looks);
      paged(places, looks, page);
      texture.needsUpdate = true;
      feet.lay();
    },
    over() {}, // (nothing of their skin goes with it)
  };
  a.place.userData.actor.clothes = a.clothes;
}
