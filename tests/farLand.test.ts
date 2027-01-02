/** What stands at the horizon, as bodies (2026-12-31; docs/HORIZON.md): the files, what they are made of, how they move and by what light they are seen. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { FAR, MATTER, matterOf } from '../src/data/farLooks';
import { FAR_MOTION, looseOf } from '../src/data/farMotion';
import { LAMPS } from '../src/data/horizonLife';
import { SIGHT_BODY } from '../src/data/seaSights';
import { REGIONS } from '../src/data/regions';
import { FALSE_CITY, SKYLINES, type FarBody } from '../src/data/skylines';
import type { FarModel } from '../src/render/far/farFormat';
import { farBodyMesh, farCaster } from '../src/render/far/farBodyMesh';
import { farKey } from '../src/render/far/farKey';
import { farShape } from '../src/render/far/farLibrary';
import { carried, farPose, joined, restPose } from '../src/render/far/farPose';
import { worldUniforms } from '../src/render/worldMaterial';
import { regionAt, regionRect } from '../src/world/worldMap';
import { farFiles, keepAllFar } from './farDisk';

let models: Map<string, FarModel>;
beforeAll(async () => void (models = await keepAllFar()));
const REST = { yaw: 0, nod: 0 };

describe('the far bodies (public/far)', () => {
  it('are all there that the horizons, the sea and a failing mind ask for, and none that nothing asks for', () => {
    const asked = new Set([...Object.values(SKYLINES).flatMap((r) => r.bodies.map((b) => b.id)), ...Object.values(SIGHT_BODY), FALSE_CITY.id]);
    expect(farFiles()).toEqual([...asked].sort());
  });

  it('what was sculpted in the Studio wears its picture, which lies beside it; and no picture is there that nothing wears', () => {
    const dir = join(__dirname, '..', 'public', 'far');
    const worn = new Set<string>();
    for (const [id, m] of models) {
      expect(!!m.page, id).toBe(!!m.wears);
      if (!m.wears) continue;
      worn.add(m.wears);
      expect(existsSync(join(dir, `${m.wears}.webp`)), `${id}: ${m.wears}.webp`).toBe(true);
    }
    expect(worn.size).toBeGreaterThan(10);
    expect(readdirSync(dir).filter((f) => f.endsWith('.webp') && f !== 'star_face.webp').map((f) => f.slice(0, -5)).sort()).toEqual([...worn].sort());
    expect(existsSync(join(dir, 'star_face.webp'))).toBe(true); // (the sky's: render/skyFace.ts)
  });

  it('each read whole: every face of three of its own places, no normal without a length, every matter a known one, every joint a joint', () => {
    for (const [id, m] of models) {
      expect(m.id).toBe(id);
      expect(m.index.length).toBe(m.tris * 3);
      expect(m.index.reduce((a, b) => Math.max(a, b), 0), id).toBeLessThan(m.verts);
      expect(m.box[3] > m.box[0] && m.box[4] > m.box[1] && m.box[5] > m.box[2], id).toBe(true);
      let [flat, strange, loose] = [0, 0, 0];
      for (let i = 0; i < m.verts; i++) {
        if (Math.hypot(m.normal[i * 4]!, m.normal[i * 4 + 1]!, m.normal[i * 4 + 2]!) < 100) flat++;
        if (m.matter[i * 4]! >= MATTER.length) strange++;
        if (m.joints && (m.joints[i * 4]! >= m.bones.length || m.joints[i * 4 + 1]! >= m.bones.length)) loose++;
      }
      expect([flat, strange, loose], id).toEqual([0, 0, 0]);
      for (const k of m.marks) expect(k.bone, `${id} ${k.name}`).toBeLessThan(Math.max(1, m.bones.length));
      m.bones.forEach((b, i) => expect(b.parent, `${id} ${b.name}`).toBeLessThan(i)); // (a joint comes after what carries it)
    }
  });

  it('what is of many faces is mirrored in the water in few, which are its own corners, lie where it lies, and leave none of it out', () => {
    let many = 0;
    for (const [id, m] of models) {
      const few = m.drawn.subarray(m.index.length);
      expect(m.drawn.buffer, id).toBe(m.index.buffer); // one piece of memory, handed from thread to thread once
      if (!few.length) continue;
      many++;
      expect(few.length, id).toBeLessThan(m.index.length * 0.6);
      const span = (index: Uint32Array): number[] => {
        const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
        for (const i of index) {
          for (let k = 0; k < 3; k++) {
            const v = m.box[k]! + (m.place[i * 4 + k]! / 65535) * (m.box[k + 3]! - m.box[k]!);
            b[k] = Math.min(b[k]!, v);
            b[k + 3] = Math.max(b[k + 3]!, v);
          }
        }
        return b;
      };
      const [whole, rough] = [span(m.index), span(few)];
      const cell = Math.max(0.8, Math.max(...[0, 1, 2].map((k) => m.box[k + 3]! - m.box[k]!)) / 160);
      for (let k = 0; k < 6; k++) expect(Math.abs(whole[k]! - rough[k]!), id).toBeLessThan(cell * 2.5);
    }
    expect(many).toBeGreaterThan(15);
    for (const id of ['thalarion', 'celephais', 'yith']) expect(models.get(id)!.drawn.length, id).toBe(models.get(id)!.index.length); // (of flat walls: a wall would take the light of the next)
  });

  it('and it is so drawn in a mirror alone, and whole for the eye and the moon', () => {
    const shape = farShape('rlyeh')!;
    const { mesh, cast } = farBodyMesh('rlyeh', 0, { value: new THREE.Vector4() }, { id: 'rlyeh', at: [0, 0] }, shape, { value: 1 });
    const caster = farCaster(shape, cast);
    const drawn = (m: THREE.Mesh): number => {
      (m.onBeforeRender as () => void)();
      return shape.geometry.drawRange.count;
    };
    const whole = shape.model.index.length;
    expect(shape.geometry.drawRange.count).toBe(whole);
    expect(drawn(mesh)).toBe(whole);
    worldUniforms.uClipY.value = -2;
    expect(drawn(mesh)).toBeLessThan(whole / 2);
    expect(shape.geometry.drawRange.start).toBe(whole);
    worldUniforms.uClipY.value = -1e9;
    expect([drawn(caster), drawn(mesh), shape.geometry.drawRange.start]).toEqual([whole, whole, 0]);
  });

  it('are made of the matters the game knows, in the order the sculptor writes them', () => {
    const made = readFileSync(join(__dirname, '..', 'tools', 'far', 'mesh.py'), 'utf8').match(/^MAT = .*enumerate\(\[(.*)\]\)/m)![1]!;
    expect([...made.matchAll(/'(\w+)'/g)].map((m) => m[1])).toEqual([...MATTER]);
    for (const region of Object.keys(SKYLINES)) for (const m of MATTER) expect(matterOf(region, m), `${region} ${m}`).toBeDefined();
  });

  it('a lamp that turns has a place on its body', () => {
    expect(LAMPS.length).toBeGreaterThanOrEqual(4);
    for (const l of LAMPS) {
      expect(SKYLINES[l.region]!.bodies.some((b) => b.id === l.body), `${l.region} ${l.body}`).toBe(true);
      expect(models.get(l.body)!.marks.some((m) => m.name === 'lamp'), l.body).toBe(true);
    }
  });
});

describe('where they stand in the world (data/skylines.ts)', () => {
  /** Its corners in the world, each as [x, height over its foot, z], as skyline.ts stands it. */
  const stood = (region: string, def: FarBody): [number, number, number][] => {
    const r = regionRect(REGIONS.find((q) => q.id === region)!);
    const [x, z] = [r.x0 + def.at[0], r.z0 + def.at[1]];
    const yaw = Math.atan2((r.x0 + r.x1) / 2 - x, (r.z0 + r.z1) / 2 - z) + ((def.turn ?? 0) * Math.PI) / 180;
    const [s, c, size] = [Math.sin(yaw), Math.cos(yaw), def.size ?? 1];
    const { place, box, verts } = models.get(def.id)!;
    return Array.from({ length: verts }, (_, i) => {
      const [a, h, b] = [0, 1, 2].map((k) => size * (box[k]! + (place[i * 4 + k]! / 65535) * (box[k + 3]! - box[k]!))) as [number, number, number];
      return [x + a * c + b * s, h + (def.lift ?? 0), z - a * s + b * c];
    });
  };
  const WAKING = ['hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont'];

  it('none of it is on ground one can walk to, but a town, which gives way to the real one', () => {
    for (const region of Object.keys(SKYLINES)) {
      const open = WAKING.includes(region) ? WAKING : [region]; // (the other realms are reached by no road)
      for (const def of SKYLINES[region]!.bodies) {
        if (def.town || def.flat) continue;
        const on = stood(region, def).filter(([x, h, z]) => h > 6 && open.includes(regionAt(x, z)?.id ?? ''));
        expect(on.length, `${region}: ${def.id} at ${def.at}, in ${on[0] && regionAt(on[0][0], on[0][2])!.id}`).toBe(0);
      }
    }
  });

  it('Kingsport Head is the same crag in the same place from wherever it is seen, and the reef off Innsmouth lies clear of it', () => {
    const seen = WAKING.flatMap((region) => SKYLINES[region]!.bodies.filter((b) => b.id === 'kingsport_head').map((def) => ({ region, all: stood(region, def) })));
    expect(seen.length).toBe(3);
    const span = (all: [number, number, number][], k: 0 | 2): [number, number] => all.reduce<[number, number]>(([a, b], p) => (p[1] < 2 ? [a, b] : [Math.min(a, p[k]), Math.max(b, p[k])]), [1e9, -1e9]);
    for (const k of [0, 2] as const) for (const o of seen) span(o.all, k).forEach((v, i) => expect(Math.abs(v - span(seen[0]!.all, k)[i]!), o.region).toBeLessThan(30));
    const reef = stood('innsmouth', SKYLINES.innsmouth!.bodies.find((b) => b.id === 'devil_reef')!);
    expect(span(reef, 2)[0]).toBeGreaterThan(span(seen[0]!.all, 2)[1]);
  });
});

describe('how they move (render/far/farPose.ts)', () => {
  it('every motion belongs to a body, and every joint it names is one of its', () => {
    for (const [id, motion] of Object.entries(FAR_MOTION)) {
      const names = models.get(id)?.bones.map((b) => b.name) ?? [];
      if (motion.sways.length || motion.gaze || motion.walk) expect(names.length, id).toBeGreaterThan(0);
      const asked = [...motion.sways.map((s) => s.joint), ...(motion.gaze?.joints ?? []), ...(motion.walk?.legs.flat() ?? [])];
      for (const j of asked) expect(names.some((n) => joined(n, j)), `${id}: ${j}`).toBe(true);
    }
  });

  it('and every body that has joints has a motion: none was given them for nothing', () => {
    for (const [id, m] of models) if (m.bones.length && id !== 'leviathan') expect(FAR_MOTION[id], id).toBeDefined(); // (the long back is laid along its own course: render/sights/leviathan.ts)
  });

  it('what the air moves of a body hangs loose on it, and on no other does anything', () => {
    for (const [id, m] of models) {
      if (!m.page) continue; // (on the others that byte is their tint)
      let loose = 0;
      for (let i = 0; i < m.verts; i++) if (m.matter[i * 4 + 1]! > 60) loose++;
      const [reach, waves, pace] = looseOf(id);
      if (reach > 0) expect(loose / m.verts, id).toBeGreaterThan(0.002);
      expect(loose / m.verts, id).toBeLessThan(0.6); // (most of anything stands fast)
      expect(reach * waves, `${id}: no steeper than it can hang`).toBeLessThan(0.95);
      if (reach > 0) expect(pace, id).toBeGreaterThan(0.5);
    }
    expect(looseOf('tsath')[0]).toBe(0);
  });

  it('is never far from how it was made, is never still, and never jumps', () => {
    for (const [id, motion] of Object.entries(FAR_MOTION)) {
      if (!motion.sways.length || motion.walk) continue;
      const m = models.get(id)!;
      const [a, b] = [restPose(m.bones.length), restPose(m.bones.length)];
      const tall = m.box[4] - m.box[1];
      let most = 0;
      for (let t = 0; t < 30; t += 0.5) {
        farPose(m.bones, motion, t, REST, a);
        farPose(m.bones, motion, t + 1 / 60, REST, b);
        m.bones.forEach((_, k) => {
          const at: [number, number, number] = [0, m.box[4], 0];
          const [p, q] = [carried(a, k, at), carried(b, k, at)];
          expect(Number.isFinite(p[0] + p[1] + p[2]), id).toBe(true);
          most = Math.max(most, Math.hypot(p[0], p[1] - m.box[4], p[2]));
          expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), `${id} at ${t}`).toBeLessThan(tall * 0.05);
        });
      }
      expect(most, id).toBeGreaterThan(tall * 0.002);
      expect(most, id).toBeLessThan(tall * 1.6);
    }
  });

  it('what is carved turns its heads as far as it is told, and what is told nothing stands as it was made', () => {
    const m = models.get('carven')!;
    const out = restPose(m.bones.length);
    farPose(m.bones, FAR_MOTION.carven!, 12, REST, out);
    expect([...out].every((v, i) => Math.abs(v - restPose(m.bones.length)[i]!) < 1e-6)).toBe(true);
    const heads = m.bones.flatMap((b, i) => (b.name.startsWith('head') ? [i] : []));
    expect(heads).toHaveLength(2);
    farPose(m.bones, FAR_MOTION.carven!, 12, { yaw: 60, nod: 0 }, out);
    for (const i of heads) {
      const at = m.bones[i]!.at;
      const p = carried(out, i, [at[0], at[1], at[2] + 100]);
      expect(Math.hypot(p[0] - at[0], p[2] - at[2])).toBeCloseTo(100, 3);
      expect((Math.atan2(p[0] - at[0], p[2] - at[2]) * 180) / Math.PI).toBeCloseTo(60, 3); // (each of them all of it: they are on two necks)
    }
    const one = models.get('kneeling')!; // and where a head is on a neck that turns too, the two share it
    const head = one.bones.findIndex((b) => b.name === 'head');
    const turned = restPose(one.bones.length);
    farPose(one.bones, { sways: [], gaze: FAR_MOTION.kneeling!.gaze! }, 0, { yaw: 40, nod: 0 }, turned);
    const [o, far] = [carried(turned, head, [0, 0, 0]), carried(turned, head, [0, 0, 100])];
    expect((Math.atan2(far[0] - o[0], far[2] - o[2]) * 180) / Math.PI).toBeCloseTo(40, 3);
  });
});

describe('the light they are seen by (render/far/farKey.ts)', () => {
  it('rakes across them from the side their realm chooses, goes round with the moon, and is the moon itself where none is chosen', () => {
    const moon: [number, number, number] = [0, 0.6, 0.8];
    expect(farKey(moon, undefined)).toEqual(moon);
    const west = farKey(moon, -90);
    expect(west[0]).toBeLessThan(-0.7);
    expect(Math.hypot(...west)).toBeCloseTo(1, 9);
    expect(west[1]).toBeCloseTo(FAR.key.rise, 9);
    const later = farKey([0.8, 0.6, 0], -90);
    expect(Math.atan2(later[0], later[2]) - Math.atan2(west[0], west[2])).toBeCloseTo((Math.PI / 2) * FAR.key.follow, 6);
  });
});
