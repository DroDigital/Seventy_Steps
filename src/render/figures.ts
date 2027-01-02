/**
 * Procedural low-poly figures (spec §3B: tweened primitives; no skeletal asset is loaded: since 2026-12-06 the investigator and the people are
 * one skin on these same joints, bending at the elbows, knees, ankles and neck, in the game's own shaders: figureSkin.ts): the investigator,
 * the placeholder Deep One, the training dummy, an Echo drop, a tome on its lectern, the world's gates
 * (its Elder Signs are signViews.ts's; a note is burning paper, paperViews.ts's), and the people met in the dream
 * (npcFigures.ts). Each is a small joint hierarchy that poses.ts drives: shoulders, elbows and wrists;
 * hips and knees. Arms and legs hang along -y from their pivots; forward is +z, the figure's right is
 * -x. Phase 2 replaces the enemies with generated sprites.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { TextureKind } from './textures';
import type { LootId } from '../data/foeLoot';
import type { WareId } from '../data/wares';
import { ARMS } from './armsMeshes';
import { investigator } from './investigator';
import { companionFigure } from './companionFigure';
import { npcFigure } from './npcFigures';
import { isGateFrame } from '../data/gateFrames';
import { gateFrame } from './gateFrames';
import { createWorldMaterial } from './worldMaterial';
import type { FigureSkin } from './figureSkin';
import type { LanternBody } from './lanternBody';
import type { Pour } from './lanternPour';
import type { WeaponHold } from './weaponHold';
import type { Stowed } from '../data/player/playerClips';
import { takesStone } from './figureStone';
import { takesAils } from './figureAils';
import type { WornOil } from './bladeCoat';
import { takesStains } from './stains';
import { echoFigure } from './echoFigure';
import { foeLootFigure } from './foeLootFigures';
import { errandFigure, ammoFigure, armRackFigure, cacheFigure, keepsakeFigure, oilFigure, shardCacheFigure, vialFigure } from './groundPickups';

export type Rig = 'humanoid' | 'dummy' | 'echo' | 'prop';

export interface Figure {
  rig: Rig;
  root: THREE.Group; // at the feet, turned by yaw
  body: THREE.Group; // pelvis: lean, roll, fall
  torso: THREE.Group;
  head: THREE.Group;
  armR: THREE.Group; // shoulders: the upper arms
  armL: THREE.Group;
  elbowR: THREE.Group; // elbows: the forearms
  elbowL: THREE.Group;
  handR: THREE.Group; // wrists: the hands and what they hold
  handL: THREE.Group;
  legR: THREE.Group; // hips: the thighs
  legL: THREE.Group;
  kneeR: THREE.Group; // knees: the shins
  kneeL: THREE.Group;
  footR: THREE.Group; // ankles: the feet, kept level on the ground (gait.ts)
  footL: THREE.Group;
  chest?: THREE.Group; // the investigator's own (2026-12-22, investigator.ts): the ribs, turned on the waist, carry the head and the collarbones...
  clavR?: THREE.Group; // ...these the arms...
  clavL?: THREE.Group;
  toeR?: THREE.Group; // ...and a boot bends at the ball of the foot
  toeL?: THREE.Group;
  hold?: WeaponHold; // the weapon in his right hand hangs on a joint of its own, turned there as his fist or his palm has it (weaponHold.ts)
  skirt: THREE.Group[]; // coat panels hung at the hips, right then left, swinging with the thighs (poses.ts)
  flash: THREE.Object3D | null; // muzzle flash
  gun?: THREE.Object3D; // the investigator's revolver in the hand, shown only while it is drawn (shot or reload)...
  beltOil?: THREE.Mesh; // separate from the coat, visible only when carrying oil
  holstered?: THREE.Object3D; // ...and its grip in the holster the rest of the time (actorViews.ts; round 22)
  oiled?: readonly WornOil[]; // the oil on the weapon in hand, as it is drawn now, and under it one that is going (bladeCoat.ts)
  arms?: Record<string, THREE.Object3D>; // the investigator's weapons in hand, one shown at a time (actorViews.ts); the sword-cane has two, `cane` and `cane_drawn`
  props?: Record<string, THREE.Object3D>; // what his hands take up for a move, shown while they do (flask, laudanum, syringe, powder, match, book, a round for the revolver; playerPose.ts)
  held?: { drawn: boolean; props: readonly string[]; tucked?: boolean; bare?: boolean; stow?: Stowed; yet?: string; idle?: { L?: boolean; R?: boolean } }; // what the investigator holds: the sword-cane's blade drawn, the off-hand's prop, the cane's sheath put through his belt while that hand is wanted, the weapon laid by while both are, or `stow`: put where he takes it up again (playerPose.ts; actorViews.ts shows them, weaponStow.ts hangs it), what he is about to take up (`yet`); `idle`: a hand that has nothing to do, laid open (mountSeats.ts)
  tucked?: THREE.Object3D; // the sheath there
  lantern?: THREE.Object3D; // the investigator's lantern, hung from the belt: a joint of its own that swings (clips baked from Blender: playerClips.ts); the flame and its cage are its children
  flame?: THREE.Object3D; // the investigator's lantern flame: its halo hangs here (worldLights.ts)
  flameMesh?: THREE.Mesh; // ...and the flame drawn there, which goes dark when the mind is Unmoored (lanternLife.ts)
  lamp?: LanternBody; // 2026-12-28: the lantern itself, where its model could be read: its brass, glass, oil and flame (lanternBody.ts), in place of the one baked with his kit
  pour?: Pour; // ...and the flasks of oil he pours into it, with the thread that falls from one (lanternPour.ts)
  fixture?: THREE.Group; // a person's own chair and table: set where they are put and kept there as they stand and turn (npcProps.ts, actorViews.ts)
  pipe?: THREE.Object3D; // the bowl of a smoker's pipe, and where his mouth is (render/pipeSmoke.ts)
  mouth?: THREE.Object3D;
  hip: number; // pelvis height
  thigh: number; // hip to knee
  shin: number; // knee to sole
  ankle: number; // sole to ankle
  hunch: number; // resting forward lean (radians)
  character?: 'player' | 'creature'; // rim-lit in the post pass (Echo drops and props are not characters)
  loose?: Loose; // a person's hat, shawl, scarf and eyes, each on a joint of its own (npcFigures.ts), laid by personLife.ts
  skin?: FigureSkin; // the body drawn as one surface on these joints, its parts kept undrawn where they hang (figureSkin.ts; 2026-12-06)
  materials: THREE.ShaderMaterial[];
}

/** Where an arm hangs from in the torso's frame, as the figure stands posed: the shoulder's own place, or, on the investigator, where his ribs and collarbone have carried it. */
export function shoulderAt(f: Figure, side: 'R' | 'L', out = new THREE.Vector3()): THREE.Vector3 {
  const arm = side === 'R' ? f.armR : f.armL;
  out.copy(arm.position);
  for (let o = arm.parent; o && o !== f.torso; o = o.parent) out.applyQuaternion(o.quaternion).add(o.position);
  return out;
}

/** A point of the torso's frame carried into the one that `joint`, a joint of his upper body, hangs in. */
export function intoParent(f: Figure, joint: THREE.Object3D, p: THREE.Vector3): THREE.Vector3 {
  const line: THREE.Object3D[] = [];
  for (let o = joint.parent; o && o !== f.torso; o = o.parent) line.push(o);
  for (const o of line.reverse()) p.sub(o.position).applyQuaternion(turned.copy(o.quaternion).invert());
  return p;
}
const turned = new THREE.Quaternion();

/** What a person has on a joint of its own (round 83): hung from `group`'s pivot; `k` is how freely a hat sits; `wares`, what a merchant shows while any is left. */
export interface Loose {
  cane?: THREE.Object3D;
  bag?: THREE.Object3D;
  staff?: THREE.Object3D;
  pipe?: THREE.Object3D;
  hat?: { group: THREE.Group; k: number };
  shawl?: THREE.Group;
  scarf?: THREE.Group;
  eyes?: THREE.Group;
  wares?: Partial<Record<WareId, THREE.Object3D>>;
}

interface Frame {
  hip: number;
  hunch?: number;
  shoulder: readonly [x: number, y: number];
  hipX: number;
  neck: readonly [y: number, z: number];
  leg?: number; // hip to sole (default: the pelvis height)
  thigh?: number; // hip to knee (default: under half the leg)
  upper?: number; // shoulder to elbow
  fore?: number; // elbow to wrist
  ankle?: number; // sole to ankle
}

function group(parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function skeleton(rig: Rig, f: Frame): Figure {
  const root = new THREE.Group();
  const body = group(root, 0, f.hip, 0);
  const torso = group(body);
  const [sx, sy] = f.shoulder;
  const [leg, upper, fore] = [f.leg ?? f.hip, f.upper ?? 0.3, f.fore ?? 0.28];
  const thigh = f.thigh ?? leg * 0.47;
  const [armR, armL] = [group(torso, -sx, sy, 0), group(torso, sx, sy, 0)];
  const [legR, legL] = [group(body, -f.hipX, 0, 0), group(body, f.hipX, 0, 0)];
  const [elbowR, elbowL] = [group(armR, 0, -upper, 0), group(armL, 0, -upper, 0)];
  const ankle = f.ankle ?? 0.07;
  const [kneeR, kneeL] = [group(legR, 0, -thigh, 0), group(legL, 0, -thigh, 0)];
  return {
    rig,
    root,
    body,
    torso,
    head: group(torso, 0, f.neck[0], f.neck[1]),
    armR,
    armL,
    elbowR,
    elbowL,
    handR: group(elbowR, 0, -fore, 0),
    handL: group(elbowL, 0, -fore, 0),
    legR,
    legL,
    kneeR,
    kneeL,
    footR: group(kneeR, 0, ankle + thigh - leg, 0),
    footL: group(kneeL, 0, ankle + thigh - leg, 0),
    skirt: [],
    flash: null,
    hip: f.hip,
    thigh,
    shin: leg - thigh,
    ankle,
    hunch: f.hunch ?? 0,
    character: rig === 'echo' || rig === 'prop' ? undefined : 'creature',
    materials: [],
  };
}

/** A figure's own world material, so a hit flash lights only this figure; `figure`: for its skin, placed by its joints (figureSkin.ts). */
export function partMaterial(fig: Figure, texture: TextureKind, emissive = 0, figure = false, wake = 0, scale = 0.5, move = false): THREE.ShaderMaterial {
  const material = createWorldMaterial({ texture, uvScale: [scale, scale], emissive, ...(wake && { wake }), ...(move && { move }), vertexColors: true, character: fig.character, faced: fig.character === 'player', coat: fig.character === 'creature' ? true : undefined, ...(figure && { figure }) }); // (the people take the realm's matter on what faces up, in the world shader: round 83)
  if (fig.character === 'player' && !emissive) { // (a gaze can turn them to stone, and an affliction be seen on them, but not on the flame they carry)
    takesStone(material);
    takesAils(material);
    takesStains(material); // the blood of what he strikes
  }
  fig.materials.push(material);
  return material;
}

/** Adds a mesh with its own world material. */
export function part(fig: Figure, parent: THREE.Object3D, geo: THREE.BufferGeometry, texture: TextureKind, emissive = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, partMaterial(fig, texture, emissive));
  parent.add(mesh);
  return mesh;
}

export const shade = (c: Rgb, k: number): Rgb => scaleRgb(c, k);
export const cylinder = (r0: number, r1: number, h: number, y: number, c: Rgb): THREE.BufferGeometry =>
  tint(new THREE.CylinderGeometry(r0, r1, h, 9).translate(0, y, 0), c);

/** Placeholder Deep One: hunched, broad, a flat fish head with pale staring eyes that glint, a dorsal fin, long clawed arms. */
function deepOne(): Figure {
  const f = skeleton('humanoid', { hip: 0.82, hunch: 0.38, shoulder: [0.33, 0.6], hipX: 0.13, neck: [0.66, 0.1], leg: 0.825, thigh: 0.4, upper: 0.42, fore: 0.44, ankle: 0.055 });
  const hide = shade(mixRgb(BASE.seaGrey, BASE.bone, 0.4), 1.7); // pale grey-green: never merges with the dark player
  const eye = shade(BASE.bone, 1.15);
  part(f, f.torso, mergeGeometries([box(0.54, 0.7, 0.38, 0, 0.35, 0, hide), box(0.04, 0.6, 0.34, 0, 0.42, -0.24, shade(hide, 0.7))]), 'flesh');
  part(f, f.head, mergeGeometries([box(0.36, 0.26, 0.42, 0, 0.12, 0.08, hide), box(0.28, 0.03, 0.03, 0, 0.03, 0.3, shade(BASE.charcoal, 1.5))]), 'flesh');
  part(f, f.head, mergeGeometries([box(0.1, 0.1, 0.1, -0.16, 0.17, 0.25, eye), box(0.1, 0.1, 0.1, 0.16, 0.17, 0.25, eye)]), 'cloth', 0.85);
  const claws = (x: number): THREE.BufferGeometry => box(0.03, 0.18, 0.03, x, -0.53, 0.03, shade(BASE.bone, 0.9));
  for (const [arm, elbow] of [[f.armR, f.elbowR], [f.armL, f.elbowL]]) {
    part(f, arm, box(0.14, 0.45, 0.15, 0, -0.21, 0, hide), 'flesh');
    part(f, elbow, mergeGeometries([box(0.13, 0.45, 0.14, 0, -0.21, 0, hide), claws(-0.05), claws(0), claws(0.05)]), 'flesh');
  }
  for (const [leg, knee, foot] of [[f.legR, f.kneeR, f.footR], [f.legL, f.kneeL, f.footL]]) {
    part(f, leg, box(0.21, 0.43, 0.23, 0, -0.2, 0, hide), 'flesh');
    part(f, knee, box(0.19, 0.41, 0.21, 0, -0.195, 0, hide), 'flesh');
    part(f, foot, box(0.24, 0.05, 0.34, 0, -0.03, 0.07, hide), 'flesh');
  }
  return f;
}

/** A post with a crossbar and a stuffed sack; the whole thing wobbles from its base. */
function dummy(): Figure {
  const f = skeleton('dummy', { hip: 0.05, shoulder: [0, 0], hipX: 0, neck: [0, 0] });
  const wood = shade(BASE.bone, 0.9);
  part(f, f.body, mergeGeometries([box(0.14, 1.85, 0.14, 0, 0.9, 0, wood), box(1.1, 0.1, 0.1, 0, 1.25, 0, wood)]), 'wood');
  part(f, f.body, mergeGeometries([box(0.46, 0.66, 0.32, 0, 1.02, 0, BASE.bone), box(0.28, 0.28, 0.28, 0, 1.56, 0, BASE.bone)]), 'rot');
  return f;
}

/** A tome lying open on a lectern: a post, a slanted desk, and pale pages that glow faintly, so it reads in the dark. */
function tome(): Figure {
  const f = skeleton('prop', { hip: 0, shoulder: [0, 0], hipX: 0, neck: [0, 0] });
  const wood = shade(mixRgb(BASE.rust, BASE.charcoal, 0.4), 1.6);
  const desk = box(0.62, 0.05, 0.46, 0, 0, 0, wood).rotateX(0.45).translate(0, 1.08, 0); // slopes down toward the reader (+z)
  part(f, f.body, mergeGeometries([box(0.12, 1.02, 0.12, 0, 0.51, 0, wood), box(0.44, 0.06, 0.34, 0, 0.03, 0, wood), desk]), 'wood');
  const leaf = (x: number, tilt: number): THREE.BufferGeometry =>
    box(0.25, 0.025, 0.34, x, 0.04, 0, shade(BASE.bone, 1.05)).rotateZ(tilt).rotateX(0.45).translate(0, 1.1, 0);
  part(f, f.body, mergeGeometries([leaf(-0.13, 0.12), leaf(0.13, -0.12)]), 'cloth', 0.7);
  return f;
}

/** A gate to another realm: a frame in the look of where it leads (round 104: gateFrames.ts; the veil between its jambs is portalViews.ts's: round 60). */
function gate(theme: string): Figure {
  const f = skeleton('prop', { hip: 0, shoulder: [0, 0], hipX: 0, neck: [0, 0] });
  for (const p of gateFrame(isGateFrame(theme) ? theme : 'miskatonic')) f.body.add(new THREE.Mesh(p.geo, partMaterial(f, p.texture, p.emissive, false, p.wake, 1, p.move))); // (the geometry is the frame's, shared by every gate that wears it)
  return f;
}

const BUILDERS: Record<string, () => Figure> = {
  player: investigator, companion: companionFigure, deepOne, dummy, echo: echoFigure, tome, vial: vialFigure, gate: () => gate('miskatonic'), cache: cacheFigure, shardCache: shardCacheFigure, ammo: () => ammoFigure(), silverAmmo: () => ammoFigure(true), flask: oilFigure, keepsake: keepsakeFigure,
  ...Object.fromEntries(Object.entries(ARMS).map(([id, [geo, texture]]) => [`arm:${id}`, () => armRackFigure(geo, texture)])),
};

export function buildFigure(model: string): Figure {
  if (model.startsWith('npc:')) return npcFigure(model.slice(4));
  if (model.startsWith('gate:')) return gate(model.slice(5));
  if (model.startsWith('loot:')) { // what an ordinary foe has left, and how many of it (2026-12-28)
    const [, id, n] = model.split(':');
    return foeLootFigure(id as LootId, n ? Number(n) : undefined);
  }
  if (model.startsWith('errand:')) return errandFigure(model.slice(7));
  return (BUILDERS[model] ?? dummy)();
}
