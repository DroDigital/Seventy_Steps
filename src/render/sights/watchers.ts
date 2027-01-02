/**
 * The heads that come up to look (2026-12-31; "...the forms of the frog-fish-men of the nameless design"; docs/HORIZON.md): off Innsmouth's shore some of them rise out of the
 * water, one after another and without a sound, to the shoulders, and stay, and turn as one walks, their eyes giving back what light there is; and then all of them are
 * gone at once. They are not creatures, and cannot be come at. Render only.
 */

import * as THREE from 'three';
import { MATTER } from '../../data/farLooks';
import { farShape, fetchFar, type FarShape } from '../far/farLibrary';
import { addRipple } from '../seaRipples';
import { createWorldMaterial } from '../worldMaterial';
import { ease } from './courses';
import { dice, placed, SEA_LEVEL, type Sight, type SightPlace } from './kit';

export const HEADS = { count: [5, 9], near: 15, deep: 23, spread: 0.6, stay: [17, 26], rise: 2.6, gone: 0.55, shy: 7.5 } as const; // `near`: no nearer than this, and within `deep` metres past where the water is deep enough; `shy`: metres at which they will not be looked at nearer

const EYE = MATTER.indexOf('glow');

/** The form as the world's own materials draw it: its skin, which wears the picture it was sculpted with, and its eyes by themselves. */
function flesh({ model }: FarShape): { skin: THREE.BufferGeometry; eyes: THREE.BufferGeometry } {
  const [x0, y0, z0, x1, y1, z1] = model.box;
  const { verts: n, place, normal, matter, page } = model;
  const [pos, nrm, col, uv] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 2)];
  for (let i = 0; i < n; i++) { // (forty-five thousand of them, in the frame they are first wanted: number by number)
    const [v, p, t] = [i * 3, i * 4, i * 2];
    pos[v] = x0 + (place[p]! / 65535) * (x1 - x0);
    pos[v + 1] = y0 + (place[p + 1]! / 65535) * (y1 - y0);
    pos[v + 2] = z0 + (place[p + 2]! / 65535) * (z1 - z0);
    nrm[v] = normal[p]! / 127;
    nrm[v + 1] = normal[p + 1]! / 127;
    nrm[v + 2] = normal[p + 2]! / 127;
    const eye = matter[p] === EYE;
    const open = 0.35 + 0.65 * (place[p + 3]! / 65535);
    col[v] = eye ? 1 : open;
    col[v + 1] = eye ? 0.98 : open;
    col[v + 2] = eye ? 0.72 : open;
    uv[t] = page![t]! / 65535;
    uv[t + 1] = page![t + 1]! / 65535;
  }
  const part = (eye: boolean): THREE.BufferGeometry => {
    const all = new Uint32Array(model.index.length);
    let k = 0;
    for (let t = 0; t < model.index.length; t += 3) {
      if ((matter[model.index[t]! * 4] === EYE) !== eye) continue;
      all[k++] = model.index[t]!;
      all[k++] = model.index[t + 1]!;
      all[k++] = model.index[t + 2]!;
    }
    const g = new THREE.BufferGeometry();
    for (const [name, a, size] of [['position', pos, 3], ['normal', nrm, 3], ['color', col, 3], ['uv', uv, 2]] as const) g.setAttribute(name, new THREE.BufferAttribute(a, size));
    return g.setIndex(new THREE.BufferAttribute(all.slice(0, k), 1));
  };
  return { skin: part(false), eyes: part(true) };
}

interface Head { x: number; z: number; late: number; size: number; high: number; aside: number; group: THREE.Group; eyes: THREE.Mesh; yaw: number; blink: number; sank: number }

/** Where they come up: apart from each other, in a loose line before the shore, each where the water will hide it. Pure. */
export function headsAt(p: SightPlace, water: (x: number, z: number) => boolean): { x: number; z: number; late: number; size: number; high: number; aside: number }[] {
  const r = dice(p.seed + 0.71);
  for (let i = 0; i < 3; i++) r();
  const [few, many] = HEADS.count;
  const count = few + Math.floor(r() * (many - few + 1));
  return Array.from({ length: count }, (_, k) => {
    const a = (((k + 0.5) / count) * 2 - 1) * HEADS.spread + (r() - 0.5) * 0.09;
    let d: number = HEADS.near;
    while (d < 40 && !water(...placed(p, Math.sin(a) * (d - 1.5), Math.cos(a) * (d - 1.5)))) d += 1;
    d += HEADS.deep * r() ** 1.4;
    const [x, z] = placed(p, Math.sin(a) * d, Math.cos(a) * d);
    return { x, z, late: r() * 3.4, size: 1.85 + 0.65 * r(), high: 0.08 + 0.92 * r(), aside: (r() < 0.5 ? 1 : -1) * (0.04 + 0.3 * r()) };
  });
}

export function createWatchersInSea(scene: THREE.Scene): Sight {
  let geo: ReturnType<typeof flesh> | null = null;
  const skin = createWorldMaterial({ texture: 'flesh', vertexColors: true, seed: 4, gloss: [0.24, 18, 0.12] });
  const shine = createWorldMaterial({ texture: 'cloth', vertexColors: true, emissive: 0.9 });
  let live: Head[] = [];
  let leave = Infinity; // when they go, all of them
  let stay = 20;
  return {
    get ready() {
      void fetchFar(['watcher']);
      return !!farShape('watcher');
    },
    begin(p, water) {
      this.end();
      if (!geo) {
        const form = farShape('watcher')!;
        geo = flesh(form);
        skin.uniforms.uMap!.value = form.page;
        skin.uniforms.uUvScale!.value.set(1, 1);
      }
      leave = Infinity;
      stay = HEADS.stay[0] + (HEADS.stay[1] - HEADS.stay[0]) * dice(p.seed)();
      live = headsAt(p, water).map((h) => {
        const group = new THREE.Group();
        const eyes = new THREE.Mesh(geo!.eyes, shine);
        group.add(new THREE.Mesh(geo!.skin, skin), eyes);
        group.scale.setScalar(h.size);
        group.visible = false;
        scene.add(group);
        return { ...h, group, eyes, yaw: p.yaw + Math.PI, blink: h.late * 3, sank: 0 };
      });
    },
    update(age, air) {
      const me = air.camera.position;
      if (leave === Infinity && (age > stay || live.some((h) => age > h.late && Math.hypot(h.x - me.x, h.z - me.z) < HEADS.shy))) leave = age;
      let on = false;
      for (const h of live) {
        const up = ease((age - h.late) / HEADS.rise);
        const down = ease((age - leave - h.size * 0.12) / HEADS.gone);
        const wet = air.water(h.x, h.z);
        h.group.visible = up > 0 && down < 1 && wet;
        on ||= wet && down < 1;
        if (!h.group.visible) continue;
        const sea = SEA_LEVEL + air.sea(h.x, h.z);
        const show = 0.74 + 0.8 * h.high; // how much of itself it shows: some to the eyes, some to the shoulders
        h.group.position.set(h.x, sea + h.size * (show * up - 0.78 - 1.5 * down) + 0.05 * Math.sin(age * 1.1 + h.late * 5), h.z);
        const want = Math.atan2(me.x - h.x, me.z - h.z) + h.aside; // (none of them quite straight at him: a fish looks with the side of its head)
        const turn = Math.atan2(Math.sin(want - h.yaw), Math.cos(want - h.yaw));
        h.yaw += turn * Math.min(1, air.dt * 0.9) + 0.0006 * Math.sin(age * 0.7 + h.late);
        h.group.rotation.set(0.06 * Math.sin(age * 0.8 + h.late), h.yaw, 0.05 * Math.sin(age * 0.6 + h.late * 2));
        const lid = (age * 0.31 + h.blink) % 1; // a lid goes across them now and then, sideways and quick
        h.eyes.scale.set(1, lid < 0.028 ? 0.12 : 1, 1);
        h.eyes.position.y = lid < 0.028 ? 0.088 : 0;
        if (up < 0.9 && age - h.sank > 1.1) {
          h.sank = age;
          addRipple(h.x, h.z, air.clock, 0.22);
        }
        if (down > 0 && down < 0.3 && Math.random() < 24 * air.dt) air.spawn({ x: h.x, y: sea + 0.1, z: h.z, vx: 0, vy: 1.2, vz: 0, life: 0.6, size: 0.5, grow: 2, color: [0.6, 0.68, 0.66], alpha: 0.35, gravity: 5, drag: 0.4 });
      }
      return on || age < 4;
    },
    end() {
      for (const h of live) scene.remove(h.group);
      live = [];
    },
  };
}
