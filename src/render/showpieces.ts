/**
 * What the menus can show in the round, by its id (2026-12-23, asked for: every menu made to look better): the investigator's weapons
 * (the very ones he carries: armsMeshes.ts), his revolver, the supplies as they lie on the ground (lootSupplies.ts, lootVial.ts), the
 * relics, keepsakes and stones (curios.ts), the things the side quests send one to fetch (errandCurios.ts), and the investigator and the companion themselves, standing with the weapon in hand and
 * breathing. Each is built the first time it is asked for and kept. Drawn by showcase.ts. Render only.
 */

import * as THREE from 'three';
import { LANTERN_PAGE } from '../data/lanternLook';
import type { LanternOilId } from '../data/lanternOils';
import { shutIn } from '../data/shutIns';
import type { WareId } from '../data/wares';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { ARMS } from './armsMeshes';
import { companionFigure } from './companionFigure';
import type { CurioPart } from './curioKit';
import { curio, isCurio, type CurioId } from './curios';
import { theirDoor } from './doorShown';
import { formReady, whenForm } from './errandCarveAhead';
import { errandForm, isErrandForm, live, livingParts, stillParts } from './errandCurios';
import type { Figure } from './figures';
import { growthShown } from './growthShown';
import { poseGroundPickup } from './groundPickups';
import { investigator } from './investigator';
import { buildLantern, wearLantern } from './lanternBody';
import { lanternModel } from './lanternModel';
import { newSwing, swingLantern } from './lanternSwing';
import { driveLantern, newLanternState, settleLantern, type LanternAir, type LanternState } from './lanternView';
import { merge } from './lootKit';
import { bodyLost, bodyReady } from './figureModels';
import { bodyOf, npcFigure } from './npcFigures';
import { ammoFigure, oilFigure } from './lootSupplies';
import { VIAL_BELOW, vialFigure } from './lootVial';
import { createPlayerCloth } from './playerCloth';
import { partGeometry } from './playerParts';
import { playerStride } from './playerPose';
import { pose } from './poses';
import { exhibit, onShow, showMaterial, type Exhibit, type Matter, type Pose } from './showcase';
import { layAt } from './showLay';
import type { TextureKind } from './textures';
import { createTexture } from './worldMaterial';

export type ShowId = CurioId | WeaponId | WareId | 'gun' | 'laudanum' | 'reagent' | `errand:${string}`;

/** The texture each matter is drawn in, and how many of its repeats go to a metre of a small thing. */
const TEXTURE: Readonly<Record<Matter, readonly [TextureKind, number]>> = {
  metal: ['cloth', 1], wood: ['wood', 5], stone: ['hewn', 4], cloth: ['cloth', 7], leather: ['cloth', 5], bone: ['cloth', 1], glass: ['cloth', 1], liquid: ['cloth', 1], glow: ['cloth', 1],
};

/** The way a weapon lies in its own frame, from its grip (near the origin) to its business end: the line its faces are strung along, read from the form itself, whatever frame the hand has it in. */
function lengthOf(geo: THREE.BufferGeometry): THREE.Vector3 {
  const pos = geo.getAttribute('position');
  const [a, b, c, mid] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const faces: { at: THREE.Vector3; area: number }[] = [];
  let all = 0;
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    const at = a.clone().add(b).add(c).divideScalar(3);
    const area = b.sub(a).cross(c.sub(a)).length();
    faces.push({ at, area });
    mid.addScaledVector(at, area);
    all += area;
  }
  mid.divideScalar(all);
  const way = new THREE.Vector3(0.1, -1, 0.1).normalize();
  for (let k = 0; k < 24; k++) { // (the greatest of the form's axes, found by turning toward it)
    const next = new THREE.Vector3();
    for (const f of faces) next.addScaledVector(a.copy(f.at).sub(mid), a.dot(way) * f.area);
    way.copy(next.normalize());
  }
  return mid.dot(way) < 0 ? way.negate() : way;
}

const isWeapon = (id: string): id is WeaponId => id in WEAPONS;

/** The material of a thing of one matter; `texture`: a baked model's own, its UVs as the world has them. */
function material(matter: Matter, glow?: number, texture?: TextureKind, clear?: number): THREE.ShaderMaterial {
  const [kind] = TEXTURE[matter];
  return showMaterial(createTexture(texture ?? kind, 1, matter === 'cloth' || matter === 'wood' || matter === 'stone' || matter === 'leather'), matter, { glow, opacity: clear, uv: texture ? undefined : 1 });
}

/** A weapon as he holds it. The sword-cane is shown drawn, its blade beside its stick. */
function weapon(id: WeaponId): Exhibit {
  const root = new THREE.Group();
  const straight = new THREE.Quaternion(); // its length laid along -y, as `lie` has it
  const add = (geo: THREE.BufferGeometry, matter: Matter, texture: TextureKind): THREE.Mesh => {
    if (!root.children.length) straight.setFromUnitVectors(lengthOf(geo), new THREE.Vector3(0, -1, 0));
    const m = new THREE.Mesh(geo.applyQuaternion(straight), material(matter, undefined, texture));
    root.add(m);
    return m;
  };
  if (id === 'cane') {
    add(partGeometry(['arm_cane']), 'wood', 'wood').position.set(0, 0, -0.045);
    add(partGeometry(['arm_cane_drawn']), 'metal', 'cloth').position.set(0, 0, 0.045);
  } else add(ARMS[id][0](), 'metal', ARMS[id][1]);
  return exhibit(root, { way: 'lie', spin: 'sway', from: Math.PI / 2, fill: 0.92 });
}

/** A figure of the world's as a thing on show, less the marks it lies in. */
function loot(f: Figure, hide: readonly string[], pose: Pose): Exhibit {
  for (const name of hide) f.root.getObjectByName(name)?.removeFromParent();
  onShow(f.root);
  return exhibit(f.root, pose);
}

const VIAL_SHOWN = 1.6; // the moment of a Silver Vial's own time that its small picture shows: its hoops crossed and open

/** A Silver Vial as it hangs in a hall, its light left out; it goes on living while it is looked at. */
function silverVial(): Exhibit {
  const f = vialFigure();
  poseGroundPickup(f, VIAL_SHOWN); // before it is measured: unposed, its hoops lie flat about it
  const x = loot(f, VIAL_BELOW, { way: 'stand', spin: 'round', pitch: 0.12, fill: 1.25 });
  x.tick = (time) => poseGroundPickup(f, VIAL_SHOWN + time);
  return x;
}

/** A small thing the off-hand takes up. */
function prop(id: string, pose: Pose): Exhibit {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(merge([partGeometry([id])]), material('metal', undefined, 'cloth')));
  return exhibit(root, pose);
}

/** The parts of a curio, each in its own matter's material. */
function assemble(root: THREE.Object3D, parts: readonly CurioPart[]): void {
  for (const p of parts) {
    const m = new THREE.Mesh(layAt(p.geo, p.grain ?? TEXTURE[p.matter][1]), material(p.matter, p.glow, undefined, p.clear));
    m.renderOrder = p.matter === 'glass' ? 2 : p.matter === 'liquid' ? 1 : 0;
    root.add(m);
  }
}

/** A thing somebody asked to have fetched, and what of it is not quite still (errandCurios.ts). */
function errand(id: string): Exhibit {
  const f = errandForm(id);
  const root = new THREE.Group();
  assemble(root, stillParts(f));
  if (!f.alive) return exhibit(root, f.pose);
  const moving = new THREE.Group();
  moving.position.set(...f.alive.about);
  assemble(moving, livingParts(f).map((p) => ({ ...p, geo: p.geo.translate(-f.alive!.about[0], -f.alive!.about[1], -f.alive!.about[2]) })));
  root.add(moving);
  const x = exhibit(root, f.pose);
  x.tick = (time) => live(f.alive!.way, moving, time);
  return x;
}

const ofErrand = (id: string): string | null => (id.startsWith('errand:') && isErrandForm(id.slice(7)) ? id.slice(7) : null);

function build(id: ShowId): Exhibit {
  if (isWeapon(id)) return weapon(id);
  const fetched = ofErrand(id);
  if (fetched) return errand(fetched);
  if (isCurio(id)) {
    const c = curio(id);
    const root = new THREE.Group();
    assemble(root, c.parts);
    return exhibit(root, c.pose);
  }
  switch (id) {
    case 'gun': return prop('gun', { way: 'lie', spin: 'sway', from: Math.PI / 2, roll: 0.3 });
    case 'laudanum': return prop('prop_laudanum', { way: 'stand', spin: 'round' });
    case 'reagent': return prop('prop_syringe', { way: 'lie', spin: 'round' });
    case 'vial': return silverVial();
    case 'rounds':
    case 'silver': return loot(ammoFigure(id === 'silver'), ['ammo-gleam'], { way: 'stand', spin: 'round', pitch: 0.5, fill: 1.25 });
    case 'oil': return loot(oilFigure(), ['oil-drip', 'oil-ripple', 'oil-gleam'], { way: 'stand', spin: 'round', pitch: 0.4, fill: 1.2 });
  }
  throw new Error(`nothing to show for ${id as string}`);
}

const built = new Map<string, Exhibit>();

/** The thing with this id, stood ready. */
export function showpiece(id: ShowId): Exhibit {
  let x = built.get(id);
  if (!x) built.set(id, (x = build(id)));
  return x;
}

/** Whether a thing can be stood ready at once: one that somebody sends for may still be in the making (errandCarveAhead.ts), and is asked for by this. */
export function pieceReady(id: ShowId): boolean {
  const fetched = ofErrand(id);
  return !fetched || built.has(id) || formReady(fetched);
}

/** Calls `then` when it can. */
export function whenPiece(id: ShowId, then: () => void): void {
  const fetched = ofErrand(id);
  if (fetched) whenForm(fetched, true, then);
  else then();
}

/** Whether there is a thing to show by this id. */
export const isShown = (id: string): id is ShowId => isWeapon(id) || isCurio(id) || !!ofErrand(id) || ['gun', 'laudanum', 'reagent', 'vial', 'rounds', 'silver', 'oil', 'star_stone'].includes(id);

export type Who = 'investigator' | 'companion';

/** How a person is framed: whole, or from the waist up. */
const FRAMES: Readonly<Record<'whole' | 'bust', readonly [low: number, high: number]>> = { whole: [0, 1.9], bust: [0.86, 1.93] };
const people = new Map<string, { f: Figure; x: Exhibit; weapon: string; lamp: LanternState; hangs: (time: number) => void; grown?: (time: number) => void }>();
/** How bright each of them is meant to be, the mean of what their body is painted in: the investigator a dark figure, the companion's coat the paler of the two. */
const TONE: Readonly<Record<Who, number>> = { investigator: 0.145, companion: 0.25 };

/** The mean brightness of the page a body is painted from, by the area of its faces; undefined where the page cannot be read. */
function paintedIn(mesh: THREE.Mesh | undefined): number | undefined {
  const map = (mesh?.material as THREE.ShaderMaterial | undefined)?.uniforms?.uMap?.value as THREE.DataTexture | undefined;
  const { data, width, height } = (map?.image ?? {}) as { data?: ArrayLike<number>; width: number; height: number };
  const [pos, uv, index] = [mesh?.geometry.getAttribute('position'), mesh?.geometry.getAttribute('uv'), mesh?.geometry.index];
  if (!data || !pos || !uv || !index || data.length < width * height * 4) return undefined;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let [sum, all] = [0, 0];
  for (let i = 0; i < index.count; i += 3) {
    const [p, q, r] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const area = b.fromBufferAttribute(pos, q).sub(a.fromBufferAttribute(pos, p)).cross(c.fromBufferAttribute(pos, r).sub(a)).length();
    const [u, v] = [(uv.getX(p) + uv.getX(q) + uv.getX(r)) / 3, (uv.getY(p) + uv.getY(q) + uv.getY(r)) / 3];
    const at = 4 * (Math.min(height - 1, Math.max(0, Math.floor(v * height))) * width + Math.min(width - 1, Math.max(0, Math.floor(u * width))));
    sum += ((0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2]) / 255) * area;
    all += area;
  }
  return all > 0 ? sum / all : undefined;
}

/** How someone met in the dream is framed, by the metres below and above the joint of the head (one is stooped, one sits, one stands tall): from the waist up, or the face alone. */
const PORTRAITS: Readonly<Record<'bust' | 'face', readonly [below: number, above: number]>> = { bust: [0.56, 0.4], face: [0.08, 0.34] };
const folk = new Map<string, Exhibit>();

/** Whether somebody can be shown as they are: their body is fetched as one comes near them (figureModels.ts), and whoever opens the journal before that is not to see them, for good, as the boxes that stand in for it (2027-01-02). It is sent for by this. */
export const personReady = (id: string): boolean => !!shutIn(id) || (bodyReady(bodyOf(id)) && !bodyLost(bodyOf(id)));

const LOOKS_AGAIN = 150; // ms between two looks whether a body has come
/** Calls `then` when they can; `wanted`: whether anybody still waits for it. */
export function whenPerson(id: string, wanted: () => boolean, then: () => void): void {
  const look = (): void => {
    if (!wanted() || bodyLost(bodyOf(id))) return; // (one that cannot be had is not waited for: their sign stays)
    if (personReady(id)) then();
    else setTimeout(look, LOOKS_AGAIN);
  };
  setTimeout(look, LOOKS_AGAIN);
}

/** Someone met in the dream, by their id (data/npcs.ts), as they stand when nothing is in their hands; of somebody shut in, who is never seen, their door (doorShown.ts). */
export function person(id: string, frame: 'bust' | 'face' = 'bust'): Exhibit {
  const key = `${id}:${frame}`;
  let x = folk.get(key);
  const behind = x ? undefined : shutIn(id);
  if (behind) folk.set(key, (x = theirDoor(behind, frame)));
  if (!x) {
    const f = npcFigure(id);
    pose(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, time: 0, flinch: 0, rollYaw: 0 });
    const painted = paintedIn(f.skin?.mesh);
    onShow(f.root, painted ? THREE.MathUtils.clamp(TONE.companion / painted, 0.5, 1.3) : 1);
    const [below, above] = PORTRAITS[frame];
    const half = (below + above) / 2;
    f.root.updateMatrixWorld(true);
    const head = f.head.getWorldPosition(new THREE.Vector3());
    const from = new THREE.Vector3(head.x - half * 0.8, head.y - below, head.z - 0.25);
    x = exhibit(f.root, { way: 'stand', spin: 'sway', from: 0.3, pitch: 0.04, fill: 0.97 }, new THREE.Box3(from, new THREE.Vector3(head.x + half * 0.8, head.y + above, head.z + 0.25)));
    folk.set(key, x);
  }
  return x;
}

/** A page's own light is cool and strong: his lantern's is taken deeper into its hue there, or it would be seen as white. */
const PAGE_HUE = 1.9;
/** How his lantern burns where a page shows him (render/lanternLife.ts `asItBurns`); plain oil at its full, where that is not said. */
export type Burns = Pick<LanternAir, 'gain' | 'hood' | 'oil' | 'left'>;

/** What his clothes go by on a page: they hang as they do on him, out of the wind (2026-12-30), and hang already when the page opens; a slow picture's time goes by in steps they can follow. */
const HUNG = {
  before: 1.2, step: 0.05, away: 1, // seconds: gone by before the first picture, the most at once, and how long unseen before they are hung anew
  feels: 0.4, // of a turn on the page, how much his clothes feel: it is the reader who turns him, not he who spins about
};
const UP = new THREE.Vector3(0, 1, 0);
/** `f`: whose clothes they are, stood in `turner`, which the page turns about its upright; and the lantern at his belt, which swings as it does in play, and which his skirts are laid about (2026-12-31: it hung as stiff as a rod there, through his coat). */
export function hung(cloth: ReturnType<typeof createPlayerCloth>, f: Figure, turner: THREE.Object3D): (time: number) => void {
  let [was, faced, felt, laid] = [-Infinity, 0, 0, 0]; // when they last moved, how he faced then, how much of all his turning they have felt, and how he faces as his skirts lie
  const node = new THREE.Vector3(), swing = newSwing();
  return (time) => {
    const faces = 2 * Math.atan2(turner.quaternion.y, turner.quaternion.w);
    if (!(time >= was && time - was < HUNG.away)) [was, faced] = [time - HUNG.before, faces];
    const steps = Math.ceil((time - was) / HUNG.step - 1e-6);
    if (steps) {
      const more = Math.atan2(Math.sin(faces - faced), Math.cos(faces - faced)) * HUNG.feels;
      for (let i = 1; i <= steps; i++) { // (a picture that was long in coming is not one jerk)
        const at = was + ((time - was) * i) / steps;
        turner.quaternion.setFromAxisAngle(UP, felt + (more * i) / steps);
        swingLantern(f, swing, at);
        cloth?.(at, false, true);
      }
      turner.quaternion.setFromAxisAngle(UP, faces);
      turner.updateMatrixWorld(true);
      felt = laid = felt + more;
      [was, faced] = [time, faces];
    }
    const now = f.skin?.coat?.now;
    if (now && laid !== faces) for (let i = 0; i < now.length; i += 3) node.fromArray(now, i).applyAxisAngle(UP, faces - laid).toArray(now, i); // (his skirts are laid in the world: they go round with him)
    laid = faces;
  };
}

/** The investigator (or the companion) at rest, the weapon carried in hand; `lit` is where their lantern burns, for `paint`, and `burns` how. */
export function standing(who: Who, weaponId: string, frame: 'whole' | 'bust' = 'whole', burns: Burns = {}): { x: Exhibit; lit: THREE.Vector4 } {
  const key = `${who}:${frame}`;
  let p = people.get(key);
  if (!p) {
    const f = who === 'companion' ? companionFigure(true) : investigator(true);
    const painted = paintedIn(f.skin?.mesh);
    onShow(f.root, painted ? THREE.MathUtils.clamp(TONE[who] / painted, 0.4, 1.25) : 1);
    const [low, high] = FRAMES[frame];
    const x = exhibit(f.root, { way: 'stand', spin: 'sway', from: -0.42, pitch: 0.05, fill: 0.97 }, new THREE.Box3(new THREE.Vector3(-0.36, low, -0.3), new THREE.Vector3(0.36, high, 0.3)));
    p = { f, x, weapon: '', lamp: newLanternState(who === 'companion' ? 0.71 : 0.37), hangs: hung(createPlayerCloth(f), f, x.holder), grown: who === 'investigator' ? growthShown(f) : undefined }; // (the companion's body is their own)
    people.set(key, p);
  }
  const { f, x, lamp, hangs, grown } = p;
  if (p.weapon !== weaponId) {
    p.weapon = weaponId;
    for (const [w, m] of Object.entries(f.arms ?? {})) m.visible = w === weaponId;
  }
  const lit = new THREE.Vector4();
  const hue = (x.hue ??= new THREE.Vector3());
  let burnt = false; // (the page's first picture has been drawn)
  x.tick = (time) => {
    if (!f.lamp) { // (he was built before its model was read, and is kept: it is hung on him as soon as it is there)
      wearLantern(f, true);
      if (f.lamp) burnt = false;
    }
    playerStride(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, time, weapon: weaponId });
  };
  x.hang = (time) => {
    hangs(time);
    grown?.(time); // (once his coat hangs: what grows out of it lies over that)
    (burnt ? driveLantern : settleLantern)(f, lamp, time, burns); // (2026-12-28: it hangs and burns on a page as it does at his belt, and lights him as strongly as it burns)
    burnt = true;
    if (f.lamp) f.lamp.clock.value = time;
    lit.set(lamp.flame.x, lamp.flame.y, lamp.flame.z, lamp.fire.cast * (1 - lamp.hood));
    const [r, gr, b] = lamp.light.near, most = Math.max(r, gr, b);
    hue.set((r / most) ** PAGE_HUE, (gr / most) ** PAGE_HUE, (b / most) ** PAGE_HUE);
  };
  return { x, lit };
}

let alone: { x: Exhibit; hung: THREE.Object3D; lamp: ReturnType<typeof buildLantern>; s: LanternState } | null = null;

/** How far its hood is down, so many seconds into this page: up a while, let down, down a while, and up again. */
export function hoodAt(time: number): number {
  const [up, falls, down, rises] = LANTERN_PAGE.hood;
  const t = time % (up + falls + down + rises);
  const eased = (k: number): number => k * k * (3 - 2 * k);
  if (t < up) return 0;
  if (t < up + falls) return eased((t - up) / falls);
  return t < up + falls + down ? 1 : 1 - eased((t - up - falls - down) / rises);
}

/**
 * The lantern by itself, hung from its chain and burning: each of `oils` in turn, one poured as the last runs low (plain oil, where there are none), or, for `hood`, its hood let down over the flame and up again. Turned by hand it swings, its oil
 * slops and its flame leans, as at his belt. Null where its model could not be read.
 */
export function lanternAlone(shows: 'oils' | 'hood', oils: readonly LanternOilId[] = [], still = false): Exhibit | null {
  const model = lanternModel();
  if (!model) return null;
  if (!alone) {
    const lamp = buildLantern(model, true, LANTERN_PAGE);
    lamp.now.uHaze.value = LANTERN_PAGE.haze[1];
    const hung = new THREE.Group();
    hung.add(lamp.group);
    const box = new THREE.Box3(new THREE.Vector3(-0.1, -0.352, -0.1), new THREE.Vector3(0.1, -0.035, 0.1)); // (from its foot to its bail: the chain runs up out of the picture)
    alone = { x: exhibit(hung, { way: 'stand', spin: 'round', from: 0.5, pitch: 0.1, fill: 0.94 }, box), hung, lamp, s: newLanternState(0.53) };
  }
  const { x, hung, lamp, s } = alone;
  let burnt = false;
  x.tick = (time) => {
    const turn = time / LANTERN_PAGE.oil;
    const oil = shows === 'oils' && oils.length ? oils[Math.floor(turn) % oils.length]! : null;
    const hood = shows !== 'hood' ? 0 : still ? 1 : hoodAt(time);
    (burnt ? driveLantern : settleLantern)({ lantern: hung, lamp }, s, time, { oil, left: 1 - LANTERN_PAGE.spends * (turn % 1), hood, carried: false });
    burnt = true;
    lamp.clock.value = time;
  };
  return x;
}
