/**
 * The matter that lies on a weapon (2027-01-02, docs/AFFLICTION_LOOKS.md "The oils"): the film on its steel, what stands out of it, and, for the sap of the moon tree, the blade seen again a moment late. Small meshes of the
 * weapon's own triangles (bladeSteel.ts) hung on the weapon itself, so that they go wherever it goes and are out of sight when it is; made for one the first time it is oiled. How each looks is shaders/bladeOil.ts. Render only.
 */

import * as THREE from 'three';
import { BLADE_SPAN } from '../../data/ailLook';
import { BLADE_OIL_IDS, type BladeOilId } from '../../data/bladeOils';
import { OIL_LATE, OIL_LOOK, OIL_PER } from '../../data/oilLook';
import { VEILED } from '../blend';
import { OIL_FILM_FRAG, OIL_FILM_VERT, OIL_GROWTH_FRAG, OIL_GROWTH_VERT, OIL_LATE_FRAG, OIL_LATE_VERT } from '../shaders/bladeOil';
import { worldUniforms } from '../worldMaterial';
import { bladeSteel, seeded, type BladeSteel } from './bladeSteel';
import type { WornOil } from '../bladeCoat';

/** What the shaders are told of a coat (shaders/bladeOil.ts `OIL_GIVEN`): shared by all that is drawn of one. */
export interface CoatGiven {
  uOilNow: { value: THREE.Vector4 };
  uOilBand: { value: THREE.Vector4 };
  uOilMove: { value: THREE.Vector4 };
}
export const coatGiven = (): CoatGiven => ({ uOilNow: { value: new THREE.Vector4() }, uOilBand: { value: new THREE.Vector4() }, uOilMove: { value: new THREE.Vector4() } });

/** How a coat moves now, beside what it is (bladeCoat.ts `WornOil`). */
export interface CoatMoves {
  crept: number; // metres along the steel
  burns: number; // 0..1
  hangs: number; // how far its point hangs down, -1 up, 1 down
  leans: number; // and how far its edge does
}

export interface CoatView {
  readonly given: CoatGiven;
  readonly steel: BladeSteel;
  draw(o: WornOil, m: CoatMoves, time: number): void;
  hide(): void;
}

/** A rod of six sides and a foot and a tip, which the shader makes a needle, a bead, a flake, a run or a slug of: round it (x, y), along it (z). */
export function rod(steps: number): THREE.BufferGeometry {
  const SIDES = 6;
  const at: number[] = [];
  const index: number[] = [];
  for (let s = 0; s <= steps; s++) for (let i = 0; i < SIDES; i++) at.push(Math.cos((i / SIDES) * Math.PI * 2), Math.sin((i / SIDES) * Math.PI * 2), s / steps);
  for (let s = 0; s < steps; s++) for (let i = 0; i < SIDES; i++) {
    const [a, b] = [s * SIDES + i, s * SIDES + ((i + 1) % SIDES)];
    index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  return g.setIndex(index);
}

const grown = new WeakMap<BladeSteel, Map<BladeOilId, THREE.InstancedBufferGeometry>>();

/** What of `oil` stands on a steel: where each, how long and how wide. The same for every one of its kind. */
export function growthOf(steel: BladeSteel, oil: BladeOilId): THREE.InstancedBufferGeometry {
  const kept = grown.get(steel) ?? grown.set(steel, new Map()).get(steel)!;
  const was = kept.get(oil);
  if (was) return was;
  const { growth } = OIL_LOOK[oil];
  const small = Math.min(1, 0.55 + 0.45 * (steel.long / OIL_PER)); // (on a razor they are smaller too)
  const seed = 0.13 + BLADE_OIL_IDS.indexOf(oil) * 0.17;
  const places = steel.places(Math.round(growth.n * Math.min(1.2, 0.35 + 0.65 * (steel.long / OIL_PER))), seed, growth.edgy);
  const next = seeded(seed + 0.5);
  const geo = new THREE.InstancedBufferGeometry();
  const base = rod(5);
  geo.index = base.index;
  geo.setAttribute('position', base.attributes.position);
  const [root, way, size] = [0, 1, 2].map(() => new Float32Array(places.length * 4));
  places.forEach((p, i) => {
    const [a, b, k, m] = [next(), next(), next(), next()];
    root.set([p.at.x, p.at.y, p.at.z, p.along], i * 4);
    way.set([p.out.x, p.out.y, p.out.z, p.edge], i * 4);
    const tall = oil === 'rime' ? a * a * (0.55 + 0.45 * p.edge) : a; // (most of the needles are short, and the long ones at the edges)
    size.set([(growth.long[0] + (growth.long[1] - growth.long[0]) * tall) * small, (growth.wide[0] + (growth.wide[1] - growth.wide[0]) * b) * small, k, m], i * 4);
  });
  geo.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root, 4));
  geo.setAttribute('aWay', new THREE.InstancedBufferAttribute(way, 4));
  geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 4));
  geo.instanceCount = places.length;
  geo.boundingSphere = steel.skin.boundingSphere;
  kept.set(oil, geo);
  return geo;
}

const LATE = OIL_LATE.lag.length;

const filmMaterial = (given: CoatGiven): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, ...given }, vertexShader: OIL_FILM_VERT, fragmentShader: OIL_FILM_FRAG });
const growthMaterial = (given: CoatGiven): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, ...given }, vertexShader: OIL_GROWTH_VERT, fragmentShader: OIL_GROWTH_FRAG, side: THREE.DoubleSide });
function lateMaterial(given: CoatGiven): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, ...given, uLate: { value: Array.from({ length: LATE }, () => new THREE.Matrix4()) }, uLateOn: { value: new THREE.Vector2() } },
    vertexShader: OIL_LATE_VERT, fragmentShader: OIL_LATE_FRAG, transparent: true, depthWrite: false, ...VEILED,
  });
}

function lateGeometry(steel: BladeSteel): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'aOut', 'aOn']) g.setAttribute(k, steel.skin.attributes[k]);
  g.instanceCount = LATE;
  return g;
}

interface Was { at: THREE.Vector3; turn: THREE.Quaternion; time: number }

/** The places a weapon has been, and where it was `ago` seconds since, between the two nearest. */
class Trace {
  private readonly was: Was[] = [];
  private readonly size = new THREE.Vector3(1, 1, 1);

  note(m: THREE.Matrix4, time: number): void {
    const last = this.was[0];
    if (last && time < last.time) this.was.length = 0; // (a clock that was set back)
    if (last && time === last.time) this.was.shift();
    const w: Was = { at: new THREE.Vector3(), turn: new THREE.Quaternion(), time };
    m.decompose(w.at, w.turn, this.size);
    if (last && (last.at.distanceToSquared(w.at) > 4 || time - last.time > 0.5)) this.was.length = 0; // (carried elsewhere: nothing of it stays behind)
    this.was.unshift(w);
    while (this.was.length > 2 && time - this.was[this.was.length - 2].time > 0.5) this.was.pop();
  }

  at(time: number, out: THREE.Matrix4, sway: THREE.Quaternion): void {
    let i = 0;
    while (i < this.was.length - 1 && this.was[i].time > time) i++;
    const [old, young] = [this.was[i], this.was[Math.max(0, i - 1)]];
    const k = young.time > old.time ? Math.min(1, Math.max(0, (time - old.time) / (young.time - old.time))) : 0;
    TURN.copy(old.turn).slerp(young.turn, k).multiply(sway);
    out.compose(AT.lerpVectors(old.at, young.at, k), TURN, this.size);
  }
}
const [AT, TURN, SWAY, LEAN] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler()];

/** The matter on `weapon`, whose steel lies over `span`. */
export function createCoatView(weapon: THREE.Mesh, span: readonly [number, number]): CoatView {
  const given = coatGiven();
  const steel = bladeSteel(weapon.geometry, span);
  const film = new THREE.Mesh(steel.skin, filmMaterial(given));
  const growth = new THREE.Mesh(growthOf(steel, 'leech'), growthMaterial(given));
  film.name = 'oil film';
  growth.name = 'oil growth';
  weapon.add(film, growth);
  let late: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> | null = null;
  const trace = new Trace();
  let grows: BladeOilId | null = null;
  film.visible = growth.visible = false;

  function again(o: WornOil, time: number): void {
    if (!late) {
      late = new THREE.Mesh(lateGeometry(steel), lateMaterial(given));
      late.name = 'oil late';
      late.frustumCulled = false;
      weapon.add(late);
    }
    late.visible = true;
    trace.note(weapon.matrixWorld, time);
    const mats = late.material.uniforms.uLate.value as THREE.Matrix4[];
    for (let i = 0; i < LATE; i++) { // at rest it strays about where the blade is, each to its own side
      const [side, a] = [i % 2 ? -1 : 1, OIL_LATE.strays[i]];
      LEAN.set(side * a * (0.62 + 0.38 * Math.sin(time * 0.9 + i * 2.1)), 0.3 * a * Math.sin(time * 0.57 + i), a * 0.7 * Math.sin(time * 0.71 + 1.3 + i * 1.7));
      trace.at(time - OIL_LATE.lag[i], mats[i], SWAY.setFromEuler(LEAN));
    }
    const there = Math.min(1, o.share * 1.15) * (1 - o.dry) * (1 - 0.35 * o.worn);
    (late.material.uniforms.uLateOn.value as THREE.Vector2).set(OIL_LATE.there[0] * there, OIL_LATE.there[1] * there);
  }

  return {
    given, steel,
    draw(o, m, time) {
      if (grows !== o.oil) growth.geometry = growthOf(steel, (grows = o.oil));
      given.uOilNow.value.set(BLADE_OIL_IDS.indexOf(o.oil), o.share, o.there, o.dry);
      given.uOilBand.value.set(o.from, o.ran, o.worn, o.since);
      given.uOilMove.value.set(m.crept, m.burns, m.hangs, m.leans);
      film.visible = o.oil !== 'moontree';
      growth.visible = true;
      if (o.oil === 'moontree') again(o, time);
      else if (late) late.visible = false;
    },
    hide() {
      film.visible = growth.visible = false;
      if (late) late.visible = false;
    },
  };
}

/** Reads the steel of every weapon that takes an oil ahead of the first cloth on it, which would stop the picture for it: under the menu's cover (render/kindsAhead.ts). One at a time. */
export function* steelsAhead(arms: Readonly<Record<string, THREE.Object3D>>): Generator<undefined> {
  for (const [name, span] of Object.entries(BLADE_SPAN)) {
    const weapon = arms[name] as THREE.Mesh | undefined;
    if (!weapon) continue;
    const steel = bladeSteel(weapon.geometry, span);
    for (const oil of BLADE_OIL_IDS) growthOf(steel, oil);
    yield;
  }
}

/** One of each, for the programs made before the menu (render/kindsAhead.ts). */
export function coatKinds(): THREE.Object3D {
  const g = new THREE.Group();
  const point = new THREE.BufferGeometry();
  for (const [name, n] of [['position', 3], ['normal', 3], ['aOut', 3], ['aOn', 4]] as const) point.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(3 * n), n));
  const one = new THREE.InstancedBufferGeometry();
  one.setAttribute('position', point.attributes.position);
  for (const name of ['aRoot', 'aWay', 'aSize']) one.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
  const again = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'aOut', 'aOn']) again.setAttribute(k, point.attributes[k]);
  const given = coatGiven();
  return g.add(new THREE.Mesh(point, filmMaterial(given)), new THREE.Mesh(one, growthMaterial(given)), new THREE.Mesh(again, lateMaterial(given)));
}
