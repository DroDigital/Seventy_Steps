/**
 * The tall man as a figure for the world (2026-12-28, made 2027-01-02; docs/THE_TALL_MAN.md): the investigator's joints with the body of tallManBody.ts on them, a tenth larger, and nothing
 * in his hands or at his belt but what is his: across the coat a watch chain, and on it a silver key and no watch. The growth that hangs on him beside the throne is the Court's alone
 * (finaleMan.ts). His coat falls as the investigator's does (playerCloth.ts), but he stands and walks as people do (poses.ts, personActs/tallMan.ts): he is nobody's pilot. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MATERIAL } from '../data/fxTuning';
import { bodyModel, pageTexture } from './figureModels';
import type { CreatureModel, ModelBone } from './models/modelFormat';
import type { HandPose } from './figureGrip';
import { part, skeleton, type Figure } from './figures';
import { laidOn } from './coatTopRig';
import { tint } from './meshKit';
import type { Rgb } from './palette';
import { playerSkin } from './playerBody';
import { BODY_JOINTS, hangPlayer, jointOf } from './playerFrame';
import { squareHands } from './personActs/limbs';
import { sleevesOf } from './sleeveRig';
import { HIS_CUT, hisFront, tallManAhead, tallManModel } from './tallManBody';

const FRAME = { hip: 0.92, shoulder: [0.18, 0.565], hipX: 0.11, neck: [0.64, 0], leg: 0.91, thigh: 0.42, upper: 0.3, fore: 0.28, ankle: 0.08 } as const; // investigator.ts
const SILVER: Rgb = [0.74, 0.78, 0.84];
const TARNISH: Rgb = [0.3, 0.32, 0.36];

/** The chain, as high as it is over the ground and how far to his left: from the buttonhole to the pocket under his heart, and where on it the key is. */
export const CHAIN = { from: [-0.052, 1.338], to: [0.112, 1.33], drop: 0.05, links: 38, key: 0.47 } as const;
const RIBS = 1.22; // metres the joint of his ribs is over the ground
const KEY = { size: 0.27 } as const; // of the Court's, which is 0.28 long

const [from, turned] = [new THREE.Vector3(), new THREE.Quaternion()];

/** Where the chain is at `k` of its length, hanging as a chain hangs. */
export function onChain(k: number, out: THREE.Vector3): THREE.Vector3 {
  const { from, to, drop } = CHAIN;
  const [x, y] = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - 4 * drop * k * (1 - k)];
  return out.set(x, y - RIBS, hisFront(x, y) + 0.0035);
}

/** A small key with a fretted bow: its eye at the origin, its bit down. */
function keyForm(): THREE.BufferGeometry {
  const s = KEY.size;
  const ring = (r: number, t: number, x: number, y: number): THREE.BufferGeometry => tint(new THREE.TorusGeometry(r, t, 5, 12).translate(x, y, 0), SILVER);
  const bar = (r: number, h: number, y: number, c: Rgb = SILVER): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r, r, h, 7).translate(0, y, 0), c);
  const block = (w: number, h: number, x: number, y: number): THREE.BufferGeometry => tint(new THREE.BoxGeometry(w, h, 0.012).translate(x, y, 0), SILVER);
  return mergeGeometries([
    ring(0.019, 0.006, 0, -0.012), ring(0.022, 0.0065, -0.021, -0.045), ring(0.022, 0.0065, 0.021, -0.045), ring(0.016, 0.0055, 0, -0.072),
    bar(0.013, 0.012, -0.096), bar(0.0085, 0.19, -0.19), bar(0.0125, 0.01, -0.262), bar(0.009, 0.018, -0.292),
    block(0.05, 0.014, 0.03, -0.242), block(0.036, 0.012, 0.024, -0.268), block(0.05, 0.014, 0.03, -0.286), block(0.012, 0.056, 0.05, -0.264),
  ].map((g) => g.toNonIndexed().scale(s, s, s)));
}

/** The chain's links, every second one on its edge. */
function chainForm(): THREE.BufferGeometry {
  const [at, next, way] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const turn = new THREE.Quaternion(), about = new THREE.Quaternion();
  const links = Array.from({ length: CHAIN.links }, (_, i) => {
    onChain((i + 0.5) / CHAIN.links, at);
    onChain((i + 0.6) / CHAIN.links, next);
    way.copy(next).sub(at).normalize();
    turn.setFromUnitVectors(new THREE.Vector3(1, 0, 0), way).multiply(about.setFromAxisAngle(new THREE.Vector3(1, 0, 0), i % 2 ? 1.25 : 0.25));
    return tint(new THREE.TorusGeometry(0.0026, 0.00095, 4, 7).scale(1.35, 1, 1), i % 5 === 3 ? TARNISH : SILVER).applyQuaternion(turn).translate(at.x, at.y, at.z).toNonIndexed();
  });
  return mergeGeometries(links);
}

/** What of his stands apart from his skin, for his act: the key on its chain, turned about the link it hangs by. */
export interface HisThings {
  key: THREE.Group;
  chain: THREE.Mesh;
}
const things = new WeakMap<Figure, HisThings>();
export const hisThings = (f: Figure): HisThings | undefined => things.get(f);

/** Nothing where the investigator's body could not be read: whoever asks has him as anybody is built then. */
export function tallManFigure(): Figure | undefined {
  const of = bodyModel('investigator');
  if (!of) return undefined;
  const model = tallManModel(of);
  const f = skeleton('humanoid', FRAME);
  f.character = 'player'; // (his cloth is made as the investigator's is...)
  hangPlayer(f);
  const file = model.bones as readonly (ModelBone & { turn: readonly [number, number, number, number] })[];
  for (const { name, parent, at } of file.filter((b) => b.parent >= 0)) { // his joints are where his own body has them
    const joint = (BODY_JOINTS as readonly string[]).includes(name) ? jointOf(f, name as (typeof BODY_JOINTS)[number]) : undefined;
    const above = file[parent];
    joint?.position.set(...at).sub(from.set(...above.at)).applyQuaternion(turned.set(...above.turn).invert());
  }
  f.root.updateMatrixWorld(true);
  const bones = BODY_JOINTS.map((name) => jointOf(f, name)!);
  const rig = { root: f.root, names: [...BODY_JOINTS], bones, inverseBind: bones.map((b) => b.matrixWorld.clone().invert()), blends: [], parts: [] };
  if (!playerSkin(f, model, rig, pageTexture(model))) return undefined;
  const chest = jointOf(f, 'chest')!;
  const chain = part(f, chest, chainForm(), 'cloth');
  const key = new THREE.Group();
  onChain(CHAIN.key, key.position);
  key.position.y -= 0.002;
  part(f, key, keyForm(), 'cloth');
  chest.add(key);
  things.set(f, { key, chain });
  const glove = (): HandPose => ({ rest: new THREE.Vector3(), contact: new THREE.Vector3(), turn: new THREE.Quaternion(), curl: -0.5, point: 0 });
  f.skin!.hands = { R: glove(), L: glove() }; // (his act says how far each is open: playerHands.ts)
  squareHands(f);
  f.character = 'creature'; // (...and he is lit, posed and seen as people are)
  for (const m of f.materials) m.uniforms.uCharacter.value = 1;
  for (const silver of [chain, ...key.children]) ((silver as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uGloss.value.set(...MATERIAL.gloss.metal); // (no cloth's: it takes the lantern)
  f.root.scale.setScalar(HIS_CUT.tall);
  return f;
}

/** Whether he can be built without a wait: `ms` of the making of his body, if not (render/actorViews.ts asks for a while before he is wanted, a little to a frame). */
export function tallManReady(ms: number): boolean {
  const of = bodyModel('investigator');
  const model = of && tallManAhead(of, ms);
  if (!of) return true; // (as anybody is built, then)
  if (!model) return false;
  return warmed(model);
}

let warm: { of: CreatureModel; left: (() => unknown)[] } | null = null;
/** What else is worked out from a body but once: one thing at a call. */
function warmed(model: CreatureModel): boolean {
  if (warm?.of !== model) warm = { of: model, left: [() => laidOn(model), () => sleevesOf(model)] };
  warm.left.shift()?.();
  return !warm.left.length;
}
