import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { TRADER_LAMP } from '../src/data/traders';
import { lampPostRadius } from '../src/render/propShapes';
import { NPCS, TRADERS } from '../src/data/npcs';
import { skinPoint } from '../src/render/figureSkinMath';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { showCarriedOil } from '../src/render/investigator';
import { buildFigure, type Figure } from '../src/render/figures';
import { companionTint } from '../src/render/companionFigure';
import { tallMan } from '../src/render/finaleMan';
import { rotateHue, type Rgb } from '../src/render/palette';
import { TINT_SIDE } from '../src/render/shaders/figureSkin';
import { jointOf } from '../src/render/playerFrame';
import type { PlayerJoint } from '../src/data/player/playerIndex';
import { armedMoves } from '../src/data/weapons';
import { ACTS, SEATED } from '../src/data/npcActs';
import { pose } from '../src/render/poses';
import { SLEEVE_POINTS } from '../src/render/sleeveCloth';
import { actProps } from '../src/render/npcProps';
import { figureAssets } from '../tools/demo/assets';
import { parseModel } from '../src/render/models/modelFormat';
import { personPoses, playerPoses, STILL } from './figureSkinPoses';
import { expectPictures } from './pictures';

const ids = ['investigator', ...NPCS.filter((n) => !n.creature).map((n) => n.id)];
const make = (id: string) => buildFigure(id === 'investigator' ? 'player' : 'npc:' + id);
const original = new Map<string, Figure>();
const fitted = new Map<string, Figure>();
const levels = (f: Figure) => (f.skin!.mesh.parent as THREE.LOD).levels.map((l) => l.object as THREE.Mesh);
const material = (f: Figure): THREE.ShaderMaterial => f.skin!.mesh.material as THREE.ShaderMaterial;
const page = (f: Figure): THREE.DataTexture => material(f).uniforms.uMap.value;

/** What a colour of a body's page is shown as, as its shader reads it from its table (shaders/figureSkin.ts `FIGURE_TINT_GLSL`). */
function shown(of: THREE.ShaderMaterial, colour: Rgb): Rgb {
  if (!('FIGURE_TINT' in of.defines)) return colour;
  const table = (of.uniforms.uMap3.value as THREE.DataTexture).image.data as Uint8Array;
  const at = colour.map((v) => v * (TINT_SIDE - 1));
  const out: [number, number, number] = [0, 0, 0];
  for (let corner = 0; corner < 8; corner++) {
    const step = at.map((v, i) => Math.min(Math.floor(v) + ((corner >> i) & 1), TINT_SIDE - 1));
    const share = at.reduce((s, v, i) => s * ((corner >> i) & 1 ? v - Math.floor(v) : 1 - (v - Math.floor(v))), 1);
    const texel = 4 * (step[1] * TINT_SIDE ** 2 + step[2] * TINT_SIDE + step[0]);
    for (let c = 0; c < 3; c++) out[c] += (share * table[texel + c]) / 255;
  }
  return out;
}

/** Some of the colours a body's page has on it. */
function painted(f: Figure): Rgb[] {
  const rgba = page(f).image.data as Uint8Array;
  return Array.from({ length: 400 }, (_, i) => 4 * Math.floor((i * rgba.length) / 1600)).map((at): Rgb => [rgba[at] / 255, rgba[at + 1] / 255, rgba[at + 2] / 255]);
}

beforeAll(async () => {
  for (const id of ids) original.set(id, make(id));
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(join('public', url))).buffer));
  try {
    await loadFigureModels(ids);
  } finally {
    vi.unstubAllGlobals();
  }
  for (const id of ids) fitted.set(id, make(id));
}, 60_000);

describe('the shipped people', () => {
  it('ships one bake per person and only the opening cast in the demo', () => {
    expect(ids).toHaveLength(15);
    expect(figureAssets(process.cwd(), false)).toEqual([...ids].sort());
    expect(figureAssets(process.cwd(), true)).toEqual(['gilman', 'investigator', 'morgan', 'peaslee']);
  });

  it('wears pictures that are there, each at the size its sheet says, and none lies there unworn', () => {
    expectPictures(ids.map((id) => parseModel(Uint8Array.from(readFileSync(join('public', 'people', `${id}.s7m`))).buffer)), 'people', join('public', 'people', 'textures'));
  });

  it.each(ids)('%s keeps its height, original joints and one page at all three distances', (id) => {
    const old = original.get(id)!,
      f = fitted.get(id)!;
    const a = old.skin!,
      b = f.skin!;
    expect(b.fitted).toBe(true);
    expect(f.root.scale.toArray()).toEqual(old.root.scale.toArray());
    const player = id === 'investigator';
    if (player) {
      // his skin is bound arms away from his sides, on a skeleton of his own: the same joints in the same places, and what hangs from them (his gloves, sleeves, hat, scarf and coat, his satchel, holster and flask)
      const own = a.names.slice(0, 20);
      expect(b.names.slice(0, 20)).toEqual(own);
      expect(b.bones.slice(0, 20)).toEqual(own.map((n) => jointOf(f, n as PlayerJoint)));
      for (const n of own) expect(jointOf(f, n as PlayerJoint)!.position.toArray(), n).toEqual(jointOf(old, n as PlayerJoint)!.position.toArray());
      expect(b.bones).toHaveLength(120 + 2 * SLEEVE_POINTS); // (the file's own, and one at each node of his sleeves: sleeveRig.ts)
    } else {
      expect(b.names.slice(0, a.bones.length)).toEqual(a.names.slice(0, a.bones.length));
      expect(b.inverseBind.slice(0, a.bones.length)).toEqual(a.inverseBind);
      expect(b.bones.length - a.bones.length).toBe(34);
    }
    const indices = b.mesh.geometry.getAttribute('aSkinIndex');
    const weights = b.mesh.geometry.getAttribute('aSkinWeight');
    const used = new Set<number>();
    for (let i = 0; i < indices.count; i++)
      for (let k = 0; k < 4; k++) {
        if (weights.getComponent(i, k) > 0.01) used.add(indices.getComponent(i, k));
      }
    for (let i = player ? 20 : a.bones.length; i < b.bones.length; i++) expect(used.has(i), b.names[i]).toBe(true);
    const geo = a.mesh.geometry;
    geo.computeBoundingBox();
    const boots = Array.from(a.own, (b, i) => (a.names[b].startsWith('foot') ? geo.attributes.position.getY(i) : Infinity));
    const meshes = levels(f);
    expect(meshes).toHaveLength(3);
    const camera = new THREE.PerspectiveCamera();
    let finer = Infinity;
    for (const [i, mesh] of meshes.entries()) {
      camera.position.z = [3, 20, 45][i];
      camera.updateMatrixWorld();
      (b.mesh.parent as THREE.LOD).update(camera);
      expect(meshes.filter((m) => m.visible)).toHaveLength(1);
      expect(mesh.visible).toBe(true);
      expect(mesh.material).toBe(b.mesh.material);
      const g = mesh.geometry;
      g.computeBoundingBox();
      expect(Math.abs(g.boundingBox!.min.y - Math.min(...boots))).toBeLessThan(player ? 0.002 : 0.00005);
      expect(Math.abs(g.boundingBox!.max.y - geo.boundingBox!.max.y)).toBeLessThan(player ? 0.002 : 0.00005);
      expect(g.index!.count / 3).toBeLessThan(finer);
      finer = g.index!.count / 3;
      expect(g.getAttribute('aSkinWeight').normalized).toBe(true);
    }
    expect(page(f).image.width, 'one square page in its file, worn at every distance').toBe(page(f).image.height);
  });

  it('the Trader shares Morgan’s geometry and page while retaining his own pose', () => {
    const morgan = fitted.get('morgan')!;
    const trader = make(TRADERS[0].id);
    expect(trader.skin!.fitted).toBe(true);
    expect(page(trader).image.data).toBe(page(morgan).image.data);
    expect(trader.handL).not.toBe(morgan.handL);
    for (const [i, mesh] of levels(trader).entries()) expect(mesh.geometry.index!.array).toBe(levels(morgan)[i].geometry.index!.array);
  });

  it.each(['lounge', 'shoulder'] as const)('checks the skinned Trader against his post in %s', (kind) => {
    const post = TRADER_LAMP[kind];
    const f = make(TRADERS[0].id);
    const skin = f.skin!;
    const g = skin.mesh.geometry;
    const attr = (name: string, i: number) =>
      new THREE.Vector4().fromBufferAttribute(g.getAttribute(name) as THREE.BufferAttribute, i).toArray();
    const corners = Array.from(g.index!.array);
    const into = (v: THREE.Vector3): number => lampPostRadius(Math.max(0, v.y), 3.4) - Math.hypot(v.x - post.left, v.z + post.back);
    const between = new THREE.Vector3();
    let closest = -Infinity;
    for (const time of [1, 4, 8, 11, 15, 20, 23, 26]) {
      pose(f, { ...STILL, act: { kind, k: 1 }, time });
      const bones = bonesNow(skin);
      const rest = Array.from({ length: g.attributes.position.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, i));
      const now = rest.map((p, i) => new THREE.Vector3(...skinPoint(bones, attr('aSkinIndex', i), attr('aSkinWeight', i), [p.x, p.y, p.z]).at).applyMatrix4(f.root.matrixWorld));
      for (const v of now) if (v.y < 1.1 && into(v) > 0) throw Error('Coat intersects the post at ' + time);
      // his back all over, not its corners alone: a post is thin, and may lie between them
      for (let t = 0; t < corners.length; t += 3) {
        const three = corners.slice(t, t + 3);
        if (three.some((i) => rest[i].y > 1.55 || Math.hypot(now[i].x - post.left, now[i].z + post.back) > 0.25)) continue;
        for (let a = 0; a <= 6; a++) {
          for (let b = 0; b <= 6 - a; b++) {
            between.set(0, 0, 0);
            [a, b, 6 - a - b].forEach((share, k) => between.addScaledVector(now[three[k]], share / 6));
            if (between.y >= 1.1) closest = Math.max(closest, into(between));
          }
        }
      }
    }
    expect(closest).toBeGreaterThan(-0.015);
    expect(closest).toBeLessThan(0.03);
  });

  it('shows only stocked oil on the belt and keeps the last flask until the release cue', () => {
    const f = make('investigator');
    const belt = f.beltOil!;
    expect(belt.parent!.name, 'in the loop at his belt, which swings').toBe('flask');
    expect(belt.parent!.parent).toBe(f.torso);
    expect(belt.geometry).toBe((f.props!.flask as THREE.Mesh).geometry);
    expect(belt.visible).toBe(false);
    showCarriedOil(f, 1, false);
    expect(belt.visible).toBe(true);
    for (const stock of [0, 2]) {
      for (const frame of [0, 16, 17, 38]) {
        pose(f, { ...STILL, move: 'throw', def: armedMoves('cane').throw, frame });
        showCarriedOil(f, stock, true);
        expect(belt.visible).toBe(false);
        expect(f.held!.props.includes('flask')).toBe(frame < 17);
      }
      pose(f, STILL);
      showCarriedOil(f, stock, false);
      expect(belt.visible).toBe(stock > 0);
    }
    // The ground pickup has its own spilling bottle and animated pool on main.
    const pickup = buildFigure('flask');
    for (const name of ['oil-drip', 'oil-ripple', 'oil-gleam']) expect(pickup.root.getObjectByName(name)).toBeDefined();
  });

  it('contracts the burst around a fixed marker and resets on replay', () => {
    const f = make('investigator');
    const def = armedMoves('cane').shoot;
    const marker = f.flash!;
    const mesh = marker.children[0] as THREE.Mesh;
    const origin = marker.position.clone();
    const sample = (age: number) => {
      pose(f, { ...STILL, weapon: 'cane', move: 'shoot', def, frame: def.shot!.frame + age });
      expect(marker.position).toEqual(origin);
      expect(marker.visible).toBe(age >= 0 && age < 2);
      expect(f.held?.props.includes('gun')).toBe(true);
      return mesh.scale.y;
    };
    expect(mesh.geometry.attributes.position.count).toBeGreaterThan(36);
    sample(-1);
    expect(sample(0)).toBe(1);
    expect(sample(1)).toBeLessThan(0.7);
    sample(2);
    expect(sample(0)).toBe(1);
    expect(mesh.rotation.y).toBe(0);
  });

  it('keeps the original items, articulates both gloves, and tints only the companion page', () => {
    const f = fitted.get('investigator')!;
    const skin = f.skin!;
    expect(skin.parts.every((p) => !p.visible), 'the body he is given where this one cannot be read').toBe(true);
    const drawn = (on: THREE.Object3D) => on.children.filter((o) => o instanceof THREE.Mesh && o.visible);
    expect(drawn(f.lantern!), 'the lantern on its strap').not.toHaveLength(0);
    expect(f.holstered!.parent!.name, 'the revolver in its holster').toBe('holster');
    expect(f.holstered!.visible).toBe(true);
    expect(drawn(f.torso), 'what he wears over the coat is his skin: nothing rigid on his body').toHaveLength(0);
    for (const arm of Object.values(f.arms!)) expect(arm.parent).toBe(f.hold);
    expect(f.hold!.parent).toBe(f.handR);
    expect(f.gun!.parent).toBe(f.handL);
    expect(f.props!.flask.parent).toBe(f.handL);
    for (const arm of Object.values(f.arms!)) arm.visible = false; // (what is in his right hand is closed upon by both, where both have hold of it)
    const bind = bonesNow(skin);
    f.props!.flask.visible = true;
    const grasp = bonesNow(skin);
    f.props!.flask.visible = false;
    expect(bonesNow(skin)).toEqual(bind);
    expect(grasp.slice(0, 20 * 8)).toEqual(bind.slice(0, 20 * 8));
    for (const digit of ['thumb', 'index', 'middle', 'ring', 'little']) {
      const first = 8 * skin.names.indexOf(digit + 'L0');
      expect(grasp.slice(first, first + 8)).not.toEqual(bind.slice(first, first + 8));
    }
    const other = buildFigure('companion');
    expect(Buffer.compare(page(f).image.data as Uint8Array, page(other).image.data as Uint8Array), 'the same picture').toBe(0);
    let turned = 0;
    for (const colour of painted(f)) {
      expect(shown(material(f), colour)).toEqual(colour);
      const [is, meant] = [shown(material(other), colour), companionTint(colour)];
      is.forEach((v, c) => expect(Math.abs(v - meant[c]), `${colour}`).toBeLessThan(0.05));
      if (is.some((v, c) => Math.abs(v - colour[c]) > 0.05)) turned++;
    }
    expect(turned).toBeGreaterThan(40);
  });

  it('gives the Tall Man the Court hue at every detail level without recoloring the investigator', () => {
    const player = fitted.get('investigator')!;
    const man = tallMan();
    const lod = man.root.children.find((child): child is THREE.LOD => child instanceof THREE.LOD)!;
    const worn = lod.levels.map(({ object }) => (object as THREE.Mesh).material as THREE.ShaderMaterial);
    expect(worn).toHaveLength(3);
    expect(worn.every((m) => m === worn[0])).toBe(true);
    expect(material(player).defines).not.toHaveProperty('FIGURE_TINT');
    for (const colour of painted(player)) {
      const court = rotateHue(colour, -0.12);
      shown(worn[0], colour).forEach((v, c) => expect(Math.abs(v - court[c]), `${colour}`).toBeLessThan(0.03));
    }
  });

  it.each(ids.slice(1))('%s has continuous arm motion through the idle and its transitions', (id) => {
    const f = fitted.get(id)!;
    const items = actProps(f)!;
    const arms = [f.armR, f.armL, f.elbowR, f.elbowL, f.handR, f.handL, ...f.skin!.bones.slice(-34)];
    const previous = arms.map(() => new THREE.Quaternion());
    let worst = 0,
      at = '';
    // A continuous second sitting down, 24 seconds of every act, then standing up.
    for (let frame = -60; frame <= 1500; frame++) {
      const k = Math.min(1, 1 + frame / 60, 25 - frame / 60);
      pose(f, { ...STILL, time: frame / 60, act: { kind: ACTS[id].kind, k } });
      f.skin!.grip!();
      for (const [i, j] of arms.entries()) {
        const angle = previous[i].angleTo(j.quaternion);
        if (!Number.isFinite(angle)) throw Error('Non-finite rotation ' + frame);
        if (frame > -60 && angle > worst) {
          worst = angle;
          at = 'joint ' + i + ' frame ' + frame;
        }
        previous[i].copy(j.quaternion);
      }
    }
    expect(worst, at).toBeLessThan(0.35);
    expect(items.held.every((obj) => !obj.visible)).toBe(true);
    pose(f, { ...STILL, time: 1, act: { kind: ACTS[id].kind, k: 1 } });
    pose(f, STILL);
    expect(items.held.every((obj) => !obj.visible)).toBe(true);
    expect(items.lap?.visible || items.seat?.visible || items.line?.some((o) => o.visible)).toBeFalsy();
  });

  it.each(ids.slice(1))('%s has weighted knuckles around the contact points', (id) => {
    const f = fitted.get(id)!;
    const skin = f.skin!;
    const g = skin.mesh.geometry;
    const attr = (name: string, i: number) =>
      new THREE.Vector4().fromBufferAttribute(g.getAttribute(name) as THREE.BufferAttribute, i).toArray();
    f.root.updateMatrixWorld(true);
    const inverseRoot = f.root.matrixWorld.clone().invert();
    for (const time of [1, 6.6, 8.75, 10, 12.5]) {
      pose(f, { ...STILL, time, act: { kind: ACTS[id].kind, k: 1 } });
      const bones = bonesNow(skin);
      for (const side of ['R', 'L'] as const) {
        const wrist = side === 'R' ? f.handR : f.handL;
        const center = skin.hands![side].contact.clone().applyMatrix4(wrist.matrixWorld).applyMatrix4(inverseRoot);
        const first = skin.names.indexOf('palm' + side);
        const bounds = new THREE.Box3();
        let closest = Infinity;
        for (let i = 0; i < skin.own.length; i++) {
          if (skin.own[i] < first || skin.own[i] >= first + 16) continue;
          const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position, i);
          const { at } = skinPoint(bones, attr('aSkinIndex', i), attr('aSkinWeight', i), [p.x, p.y, p.z]);
          p.fromArray(at);
          bounds.expandByPoint(p);
          closest = Math.min(closest, p.distanceTo(center));
        }
        expect(closest, side + ' at ' + time).toBeLessThan(0.035);
        expect(bounds.expandByScalar(0.009).containsPoint(center)).toBe(true);
      }
    }
  });

  it('plants both boots in front of each seat, including through the reader’s leg shift', () => {
    for (const [id, { kind }] of Object.entries(ACTS)) {
      if (!SEATED.has(kind) && kind !== 'lounge') continue;
      const f = fitted.get(id)!;
      const times = id === 'peaslee' ? Array.from({ length: 151 }, (_, i) => 14.9 + i / 60) : [1, 8.75, 16];
      let previous: THREE.Vector3 | undefined;
      for (const time of times) {
        pose(f, { ...STILL, time, act: { kind, k: 1 } });
        for (const foot of [f.footR, f.footL]) {
          const at = f.root.worldToLocal(foot.getWorldPosition(new THREE.Vector3()));
          expect(Math.abs(at.y - (f.hip - f.thigh - f.shin + f.ankle)), id).toBeLessThan(0.006);
          const reach = at.z - f.body.position.z;
          if (kind === 'lounge') expect(reach, id).toBeGreaterThan(0.1);
          else if (foot === f.footL) expect(reach, id).toBeCloseTo(0.46, 2);
          else {
            expect(reach, id).toBeGreaterThan(0.36);
            if (previous) expect(at.distanceTo(previous), id).toBeLessThan(0.005);
            if (id === 'peaslee' && time === 16) expect(reach).toBeGreaterThan(0.45);
            previous = at;
          }
        }
      }
    }
  });

  it('keeps the supporting boot clear of the stationary crate or stump through sitting and rising', () => {
    for (const [id, { kind }] of Object.entries(ACTS)) {
      if (!SEATED.has(kind) || kind === 'read') continue;
      const f = fitted.get(id)!;
      const seat = actProps(f)!.seat!;
      const bounds = new THREE.Box3().setFromObject(seat);
      const front = f.root.worldToLocal(bounds.max.clone()).z;
      const anchor = seat.position.clone();
      let lift = 0;
      for (let frame = 0; frame <= 120; frame++) {
        const k = 1 - Math.abs(1 - frame / 60);
        pose(f, { ...STILL, time: frame / 60, act: { kind, k } });
        const r = f.root.worldToLocal(f.footR.getWorldPosition(new THREE.Vector3()));
        const l = f.root.worldToLocal(f.footL.getWorldPosition(new THREE.Vector3()));
        expect(seat.position.equals(anchor), id).toBe(true);
        expect(Math.min(r.z, l.z) - front, id).toBeGreaterThan(0.13);
        expect(Math.abs(r.z), id).toBeLessThan(0.05);
        lift = Math.max(lift, l.y - r.y);
      }
      expect(lift, id).toBeGreaterThan(0.025);
    }
  });

  it('keeps the handle or staff in the palm through walking and entry into an act', () => {
    for (const id of ['morgan', TRADERS[0].id, 'willett', 'kuranes', 'akeley', 'carter', 'nathaniel']) {
      const f = fitted.get(id) ?? make(id);
      const { cane, bag, staff } = f.loose!;
      const object = (cane ?? bag ?? staff)!;
      const side = cane ? 'R' : 'L';
      const wrist = cane ? f.handR : f.handL;
      const kind = (ACTS[id] ?? ACTS.morgan).kind;
      for (const k of [0, 0.01, 0.1, 0.33, 0.5, 0.85, 1, 0.45, 0]) {
        pose(f, { ...STILL, time: 8.55, speed: k ? 0 : 1.2, stride: 1.8, act: k ? { kind, k } : undefined });
        const at = object.localToWorld(new THREE.Vector3(0, cane ? -0.062 : 0, 0));
        const grip = wrist.localToWorld(f.skin!.hands![side].contact.clone());
        expect(at.distanceTo(grip), id).toBeLessThan(0.001);
        if (bag) {
          const base = bag.localToWorld(new THREE.Vector3(0, -0.22, 0));
          expect(at.y - base.y, id).toBeGreaterThan(0.20);
        }
        if (staff && k === 1) {
          const base = staff.localToWorld(new THREE.Vector3(0, -0.95 * 0.985, 0));
          expect(Math.abs(base.y)).toBeLessThan(0.01);
        }
      }
    }
  });

  it('reaches the edge before the leaf moves and holds it through the page turn', () => {
    const f = fitted.get('peaslee')!;
    const leaf = actProps(f)!.leaf!;
    for (let frame = 0; frame <= 90; frame++) {
      pose(f, { ...STILL, time: 8 + frame / 60, act: { kind: 'read', k: 1 } });
      const edge = leaf.localToWorld(new THREE.Vector3(0.097, 0.031, 0));
      const palm = f.handL.localToWorld(f.skin!.hands!.L.contact.clone());
      expect(edge.distanceTo(palm), 'frame ' + frame).toBeLessThan(0.003);
    }
  });

  it('the open rim tracks the new face and the fingers uncurl across the existing release frame', () => {
    const f = fitted.get('investigator')!;
    const defs = armedMoves('cane');
    const swallow = defs.drink.item!;
    for (let frame = 0; frame < defs.drink.frames; frame += 0.5) {
      pose(f, { ...STILL, move: 'drink', def: defs.drink, frame, speed: 1.4, stride: frame * 0.11 });
      const bottle = f.props!.laudanum;
      const middle = f.handL.worldToLocal(bottle.localToWorld(new THREE.Vector3(0, -0.14, 0.02)));
      expect(middle.distanceTo(new THREE.Vector3(-0.044, -0.082, 0)), 'the bottle in his palm').toBeLessThan(0.01);
      if (frame < 13 || frame > swallow + 2) continue;
      const lip = f.head.localToWorld(new THREE.Vector3(-0.004, 0.088, 0.187)); // (tools/player/clips/items.py LIPS)
      const rim = bottle.localToWorld(new THREE.Vector3(0, -0.031, 0.02));
      expect(rim.distanceTo(lip), `@${frame}`).toBeLessThan(0.004);
    }
    const index = f.skin!.bones[f.skin!.names.indexOf('indexL0')];
    const bent = () => 2 * Math.acos(Math.min(1, Math.abs(index.quaternion.w)));
    let last = Infinity;
    for (const frame of [14, 15, 16, 17, 18, 19]) {
      pose(f, { ...STILL, move: 'throw', def: defs.throw, frame });
      bonesNow(f.skin!);
      expect(f.held!.props.includes('flask')).toBe(frame < 17);
      expect(bent()).toBeLessThan(last);
      last = bent();
    }
  });

  it('meets lips, paper and the ground on the original sound beats', () => {
    const sample = (id: string, time: number) => {
      const f = fitted.get(id)!;
      pose(f, { ...STILL, time, act: { kind: ACTS[id].kind, k: 1 } });
      f.root.updateMatrixWorld(true);
      return { f, ...actProps(f)! };
    };
    const point = (o: THREE.Object3D, x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld);
    for (const id of ['morgan', 'wilmarth', 'zadok']) {
      for (const time of [8, 8.75, 9.5, 10]) {
        const { f, held } = sample(id, time);
        const lip =
          id === 'zadok' ? point(f.head, -0.009, 0.097, 0.166) : id === 'morgan' ? point(f.mouth!, 0, 0, 0) : point(f.head, 0.004, 0.124, 0.111);
        expect(point(held[0], 0, 0, id === 'zadok' ? 0.264 : 0.006).distanceTo(lip), id).toBeLessThan(0.002);
        if (id === 'morgan') expect(point(held[1], 0, 0.052, 0.148).distanceTo(point(f.pipe!, 0, 0, 0))).toBeLessThan(0.003);
      }
    }
    for (const time of [1, 2.4, 6.1, 8.2, 13]) {
      const { held } = sample('gilman', time);
      const nib = held[0].worldToLocal(point(held[1], 0, -0.148, 0.03));
      expect(Math.abs(nib.x)).toBeLessThan(0.055);
      expect(Math.abs(nib.y + 0.08)).toBeLessThan(0.08);
      expect(nib.z).toBeCloseTo(0.069, 3);
      for (const id of ['akeley', 'nathaniel', 'carter']) {
        const { f } = sample(id, time);
        expect(Math.abs(point(f.loose!.cane!, 0, -0.887, 0).y), id).toBeLessThan(0.022);
      }
    }
    expect(sample('peaslee', 8.75).leaf!.rotation.y).toBeCloseTo(-Math.PI / 2);
    expect(sample('peaslee', 10).leaf!.visible).toBe(false);
  });

  it.each(ids)(
    '%s matches the fallback rig and its item cues over the full pose sweep',
    (id) => {
      const originalFrames: Float32Array[] = [];
      const cues: string[] = [];
      const old = original.get(id)!;
      const player = id === 'investigator';
      const n = (player ? 20 : old.skin!.bones.length) * 8;
      // the investigator's two skins are bound in two poses: what must agree is where his joints are, not what their points are turned by
      const place = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3();
      const joints = (f: Figure) =>
        Float32Array.from(f.skin!.bones.slice(0, 20).flatMap((b) => (b.matrixWorld.decompose(place, turn, size), [...turn.toArray(), ...place.toArray(), size.x])));
      for (const f of [old, fitted.get(id)!]) {
        let i = 0;
        const check = (what: string) => {
          const pose = player ? (bonesNow(f.skin!), joints(f)) : bonesNow(f.skin!);
          const held = JSON.stringify(f.held);
          if (f === old) {
            originalFrames.push(pose.slice(0, n));
            cues.push(held);
          } else {
            if (cues[i] !== held || !pose.every(Number.isFinite)) throw Error(what);
            for (let k = 0; k < n; k++) {
              const joint = f.skin!.names[k >> 3];
              // The fitted NPC palms have individual measured sockets. Only their arms
              // may compensate, and only while they are carrying out their own idle.
              if (!player && what.includes(' t=') && /^(arm|elbow|hand)[RL]$/.test(joint)) continue;
              if (pose[k] !== originalFrames[i][k]) throw Error(what + ' ' + joint);
            }
          }
          i++;
        };
        if (id === 'investigator') playerPoses(f, check);
        else personPoses(f, id, check);
        expect(i).toBe(originalFrames.length);
        expect(i).toBeGreaterThan(100);
      }
    },
    60_000,
  );
});
