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
import { tallMan } from '../src/render/finaleMan';
import { rotateHue } from '../src/render/palette';
import { armedMoves } from '../src/data/weapons';
import { ACTS, SEATED } from '../src/data/npcActs';
import { pose } from '../src/render/poses';
import { actProps, showProps } from '../src/render/npcProps';
import { figureAssets } from '../tools/demo/assets';
import { personPoses, playerPoses, STILL } from './figureSkinPoses';

const ids = ['investigator', ...NPCS.filter((n) => !n.creature).map((n) => n.id)];
const make = (id: string) => buildFigure(id === 'investigator' ? 'player' : 'npc:' + id);
const original = new Map<string, Figure>();
const fitted = new Map<string, Figure>();
const levels = (f: Figure) => (f.skin!.mesh.parent as THREE.LOD).levels.map((l) => l.object as THREE.Mesh);
const page = (f: Figure): THREE.DataTexture => (f.skin!.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value;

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

  it.each(ids)('%s keeps its height, original joints and one page at all three distances', (id) => {
    const old = original.get(id)!,
      f = fitted.get(id)!;
    const a = old.skin!,
      b = f.skin!;
    expect(b.fitted).toBe(true);
    expect(f.root.scale.toArray()).toEqual(old.root.scale.toArray());
    expect(b.names.slice(0, a.bones.length)).toEqual(a.names.slice(0, a.bones.length));
    expect(b.inverseBind.slice(0, a.bones.length)).toEqual(a.inverseBind);
    expect(b.bones.length - a.bones.length).toBe(id === 'investigator' ? 47 : 34);
    const indices = b.mesh.geometry.getAttribute('aSkinIndex');
    const weights = b.mesh.geometry.getAttribute('aSkinWeight');
    const used = new Set<number>();
    for (let i = 0; i < indices.count; i++)
      for (let k = 0; k < 4; k++) {
        if (weights.getComponent(i, k) > 0.01) used.add(indices.getComponent(i, k));
      }
    for (let i = a.bones.length; i < b.bones.length; i++) expect(used.has(i), b.names[i]).toBe(true);
    const geo = a.mesh.geometry;
    geo.computeBoundingBox();
    const boots = Array.from(a.own, (b, i) => (a.names[b].startsWith('foot') ? geo.attributes.position.getY(i) : Infinity));
    const meshes = levels(f);
    expect(meshes).toHaveLength(3);
    const camera = new THREE.PerspectiveCamera();
    const limits = id === 'investigator' ? [8100, 4100, 1800] : id === 'peaslee' ? [5350, 2650, 1200] : [7200, 3500, 1600];
    for (const [i, mesh] of meshes.entries()) {
      camera.position.z = [3, 20, 45][i];
      camera.updateMatrixWorld();
      (b.mesh.parent as THREE.LOD).update(camera);
      expect(meshes.filter((m) => m.visible)).toHaveLength(1);
      expect(mesh.visible).toBe(true);
      expect(mesh.material).toBe(b.mesh.material);
      const g = mesh.geometry;
      g.computeBoundingBox();
      expect(g.boundingBox!.min.y).toBeCloseTo(Math.min(...boots), 4);
      expect(g.boundingBox!.max.y).toBeCloseTo(geo.boundingBox!.max.y, 4);
      expect(g.index!.count / 3).toBeLessThanOrEqual(limits[i]);
      expect(g.getAttribute('aSkinWeight').normalized).toBe(true);
    }
    expect(page(f).image.width).toBe(512);
    expect(page(f).image.height).toBe(512);
    camera.position.z = 3;
    camera.updateMatrixWorld();
    (b.mesh.parent as THREE.LOD).update(camera);
    if (id !== 'investigator') {
      showProps(f, true);
      let triangles = 0;
      f.root.traverseVisible((o) => {
        if (o instanceof THREE.Mesh) triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
      });
      showProps(f, false);
      expect(triangles).toBeLessThan(9000);
    }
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
    let closest = -Infinity;
    for (const time of [1, 4, 8, 11, 15, 20, 23, 26]) {
      pose(f, { ...STILL, act: { kind, k: 1 }, time });
      const bones = bonesNow(skin);
      for (let i = 0; i < g.attributes.position.count; i++) {
        const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position, i);
        const { at } = skinPoint(bones, attr('aSkinIndex', i), attr('aSkinWeight', i), [p.x, p.y, p.z]);
        const v = new THREE.Vector3(...at).applyMatrix4(f.root.matrixWorld);
        const into = lampPostRadius(Math.max(0, v.y), 3.4) - Math.hypot(v.x - post.left, v.z + post.back);
        if (p.y <= 1.55 && v.y >= 1.1) closest = Math.max(closest, into);
        if (v.y < 1.1 && into > 0) throw Error('Coat intersects the post at ' + time);
      }
    }
    expect(closest).toBeGreaterThan(-0.015);
    expect(closest).toBeLessThan(0.025);
  });

  it('shows only stocked oil on the belt and keeps the last flask until the release cue', () => {
    const f = make('investigator');
    const belt = f.beltOil!;
    expect(belt.parent).toBe(f.torso);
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
    const gear = skin.parts.find((p) => p.parent === f.torso)!;
    expect(gear.geometry.attributes.position.count).toBe(1770 * 3);
    expect(gear.geometry.drawRange).toEqual({ start: 1136 * 3, count: 634 * 3 });
    const cage = skin.parts.find((p) => p.parent === f.lantern)!;
    expect(cage.visible && gear.visible).toBe(true);
    const triangles = (skin.mesh.geometry.index!.count + cage.geometry.attributes.position.count +
      gear.geometry.drawRange.count + f.beltOil!.geometry.attributes.position.count) / 3;
    expect(triangles).toBeLessThanOrEqual(9916);
    expect(f.arms!.cane.parent).toBe(f.handR);
    expect(f.props!.flask.parent).toBe(f.handL);
    const bind = bonesNow(skin);
    f.props!.flask.visible = true;
    const grasp = bonesNow(skin);
    f.props!.flask.visible = false;
    expect(bonesNow(skin)).toEqual(bind);
    expect(grasp.slice(0, 18 * 8)).toEqual(bind.slice(0, 18 * 8));
    for (const digit of ['thumb', 'index', 'middle', 'ring', 'little']) {
      const first = 8 * skin.names.indexOf(digit + 'L0');
      expect(grasp.slice(first, first + 8)).not.toEqual(bind.slice(first, first + 8));
    }
    const before = new Uint8Array(page(f).image.data as Uint8Array).slice();
    const other = buildFigure('companion');
    expect(Buffer.compare(before, page(f).image.data as Uint8Array)).toBe(0);
    expect(Buffer.compare(before, page(other).image.data as Uint8Array)).not.toBe(0);
  });

  it('gives the Tall Man the Court hue at every detail level without recoloring the investigator', () => {
    const player = fitted.get('investigator')!;
    const original = page(player).image.data as Uint8Array;
    const before = original.slice();
    const man = tallMan();
    const lod = man.root.children.find((child): child is THREE.LOD => child instanceof THREE.LOD)!;
    const maps = lod.levels.map(({ object }) => ((object as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uMap.value as THREE.DataTexture);
    expect(maps).toHaveLength(3);
    expect(maps.every((map) => map === maps[0])).toBe(true);

    const rgba = maps[0].image.data as Uint8Array;
    const texel = before.findIndex((r, i) => i % 4 === 0 && r - before[i + 2] > 30);
    expect(texel).toBeGreaterThanOrEqual(0);
    const court = rotateHue([before[texel] / 255, before[texel + 1] / 255, before[texel + 2] / 255], -0.12);
    expect(Array.from(rgba.slice(texel, texel + 4))).toEqual([...court.map((value) => Math.round(value * 255)), before[texel + 3]]);
    expect(Buffer.compare(before, rgba)).not.toBe(0);
    expect(Buffer.compare(before, original)).toBe(0);
    expect(Buffer.compare(before, page(make('investigator')).image.data as Uint8Array)).toBe(0);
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
    for (let frame = 0; frame < defs.drink.frames; frame += 0.5) {
      pose(f, { ...STILL, move: 'drink', def: defs.drink, frame, speed: 1.4, stride: frame * 0.11 });
      const label = f.props!.laudanum.localToWorld(new THREE.Vector3(0, -0.145, 0.02));
      const palm = f.handL.localToWorld(new THREE.Vector3(0, -0.055, 0.035));
      expect(label.distanceTo(palm)).toBeLessThan(0.001);
      if (frame < 10 || frame > 28) continue;
      const lip = f.head.localToWorld(new THREE.Vector3(0, 0.13, 0.09));
      const rim = f.props!.laudanum.localToWorld(new THREE.Vector3(0, -0.03, 0.02));
      expect(rim.distanceTo(lip)).toBeLessThan(0.002);
    }
    const index = f.skin!.bones[f.skin!.names.indexOf('indexL0')];
    let last = Infinity;
    for (const frame of [15, 16, 17, 18, 19]) {
      pose(f, { ...STILL, move: 'throw', def: defs.throw, frame });
      bonesNow(f.skin!);
      expect(f.held!.props.includes('flask')).toBe(frame < 17);
      expect(Math.abs(index.rotation.y)).toBeLessThan(last);
      last = Math.abs(index.rotation.y);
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
      const n = old.skin!.bones.length * 8;
      for (const f of [old, fitted.get(id)!]) {
        let i = 0;
        const check = (what: string) => {
          const pose = bonesNow(f.skin!);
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
              if (id !== 'investigator' && what.includes(' t=') && /^(arm|elbow|hand)[RL]$/.test(joint)) continue;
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
