/**
 * The sleepers' ward at St. Mary's (2026-12-25; data/film.ts): twelve iron beds down a long room with the moon in its windows, eleven
 * of them slept in, two by children, and the twelfth turned down. In the opening the sleepers turn their heads, all at once, to
 * whoever has come to the doors at its far end; after the Gate is shut it is morning there, and they sit up. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { box } from '../meshKit';
import type { Rgb } from '../palette';
import { actor, createCast, type Actor } from './filmCast';
import { alive } from './filmLife';
import { boundTo, figureMeshes } from '../figureModels';
import { bend, hang, lean, lids, lie, lookAt, stand } from './filmPoses';
import { sitUp } from './sitUp';
import { linen } from './redress';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet, Moment } from './filmSet';
import { filmSky } from './filmSky';
import { cutAway } from './finer';
import { blanketed, IRON, ironBed, bedside, lapOver, LINEN } from './furnish';
import { createKit, slab } from './setKit';
import { FAR, FRAME, HALF, PASSAGE_LAMP, wardDoor, wardRoom } from './wardRoom';

const BEDS_Z = [6.4, 3.7, 1.0, -1.7, -4.4, -7.1] as const;

interface Bed {
  who: string;
  child?: boolean;
  hair?: Rgb;
  hatless?: boolean; // they wear none in the world either
}
/** Down the window side from the near end, then down the other. The last has nobody in it. */
const ASLEEP: readonly (Bed | null)[] = [
  { who: 'willett', hair: [0.3, 0.24, 0.19] }, { who: 'carter', child: true }, { who: 'zamacona' }, { who: 'nathaniel', hair: [0.6, 0.58, 0.54] }, { who: 'wilmarth' }, { who: 'zamacona' },
  { who: 'wilmarth', hair: [0.42, 0.34, 0.26] }, { who: 'willett', hair: [0.56, 0.54, 0.5] }, { who: 'gilman', hatless: true }, { who: 'nathaniel', hair: [0.64, 0.62, 0.58] }, { who: 'carter', child: true, hair: [0.4, 0.27, 0.16] }, null,
];

/** Draws a cloth into another of the same faces, by `k`. */
function drawnInto(cloth: THREE.BufferGeometry, other: THREE.BufferGeometry): (k: number) => void {
  const to = other.index ? other.toNonIndexed() : other;
  const parts = (['position', 'normal'] as const).map((name) => ({ now: cloth.getAttribute(name), from: cloth.getAttribute(name).array.slice(), to: to.getAttribute(name).array }));
  let shown = 0;
  return (k) => {
    if (k === shown) return;
    shown = k;
    for (const p of parts) {
      for (let i = 0; i < p.from.length; i++) p.now.array[i] = p.from[i] + (p.to[i] - p.from[i]) * k;
      p.now.needsUpdate = true;
    }
  };
}

export function ward(): FilmSet {
  const kit = createKit();
  wardRoom(kit);
  const sky = filmSky();
  kit.root.add(sky.mesh);
  const cast = createCast(kit.root);
  const rng = createRng(37);
  const beds = ASLEEP.map((bed, i) => {
    const side = i < 6 ? -1 : 1;
    const z = BEDS_Z[i % 6];
    const x = side * (HALF - 1.12);
    const yaw = side < 0 ? Math.PI / 2 : -Math.PI / 2; // the heads to the walls
    const at = { x, z, yaw };
    ironBed(kit, at);
    const wool: Rgb = [0.3 + 0.05 * rng(), 0.33 + 0.05 * rng(), 0.42 + 0.05 * rng()];
    // a cabinet by each, and the chart that hangs at the foot
    bedside(kit, { x: side * (HALF - 0.27), z: z + 0.78, yaw: (-side * Math.PI) / 2 }, FRAME);
    kit.put('paper', at, box(0.24, 0.32, 0.012, 0, 0.68, 1.035, [0.84, 0.82, 0.74]));
    kit.put('metal', at, box(0.1, 0.03, 0.02, 0, 0.84, 1.04, IRON));
    if (!bed) { // turned down
      kit.put('wool', at, slab(-0.47, 0.47, 0.56, 0.59, -0.1, 0.99, wool));
      kit.put('cloth', at, slab(-0.48, 0.48, 0.585, 0.605, -0.22, 0.06, LINEN));
      return null;
    }
    const size = bed.child ? 0.68 : 1;
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    holder.rotation.y = yaw;
    kit.root.add(holder);
    const wrap = kit.thing('wool', blanketed(size, wool, i * 3 + 1), holder);
    const thrown = drawnInto(wrap.geometry, blanketed(size, wool, i * 3 + 1, true));
    return { bed, i, size, holder, wrap, thrown, x, z, yaw, side };
  });
  const leaves = [-1, 1].map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(s * 0.95, 0, FAR - 0.02);
    hinge.scale.x = -s;
    kit.root.add(hinge);
    const door = wardDoor();
    kit.thing('enamel', door.paint, hinge);
    kit.thing('metal', door.brass, hinge);
    kit.thing('glass', door.panes, hinge);
    return { hinge, s };
  });
  kit.build();

  const light = newLight();
  const lamps: FilmLamp[] = [
    { at: [PASSAGE_LAMP[0], PASSAGE_LAMP[1] - 0.03, PASSAGE_LAMP[2]], range: 11, tone: [0.78, 0.98, 0.86], power: 0, shadow: true, aim: [0, -0.24, 1], halo: 0.4, air: 1, hood: [74, 101, 0.1] }, // behind the doors
    { at: [-2.7, 1.7, 2.0], range: 3, tone: [0.75, 0.85, 1.2], power: 0 }, // on the face that is looked at closely
    { at: [0, 2.6, 7.5], range: 8, tone: [0.55, 0.68, 1.0], power: 0.35 },
  ];
  light.lamps = lamps;
  const asleep = (b: NonNullable<(typeof beds)[number]>): Actor => {
    const a = cast.on(`bed${b.i}`, () => {
      const made = actor(b.bed.who, { worn: linen([0.62, 0.6, 0.55]), cuff: [0.62, 0.6, 0.55], bare: b.bed.hatless ? undefined : (b.bed.hair ?? [0.3, 0.24, 0.19]) });
      made.place.position.set(b.x, 0, b.z);
      made.place.rotation.y = b.yaw;
      return made;
    });
    return a;
  };
  /** What of a sleeper is out of the blanket, lying and sitting: under it there is nobody to see, and no knee comes through. */
  const above = new Map<Actor, Map<THREE.Mesh, Record<'lying' | 'sitting', THREE.BufferGeometry>>>();
  const covered = (a: Actor, as: 'lying' | 'sitting'): void => {
    if (!above.has(a)) {
      const { names, inverseBind } = a.f.skin!;
      const chin = new THREE.Vector3().setFromMatrixPosition(inverseBind[names.indexOf('head')].clone().invert()).y - 0.15;
      const whole = new Map(figureMeshes(a.f).map((o) => [o, o.geometry]));
      cutAway(a.f, (g) => (v) => g.getAttribute('position').getY(v) - chin);
      const lying = new Map(figureMeshes(a.f).map((o) => [o, o.geometry]));
      for (const [o, g] of whole) o.geometry = g;
      const legs = boundTo(a.f, (name) => /^(leg|thigh|knee|shin|calf|foot|toe|skirt|coat)/.test(name));
      cutAway(a.f, (g) => {
        const share = legs(g);
        return (v) => 0.5 - share(v);
      });
      above.set(a, new Map([...whole.keys()].map((o) => [o, { lying: lying.get(o)!, sitting: o.geometry }])));
    }
    for (const [o, parts] of above.get(a)!) o.geometry = parts[as];
    for (const hand of [a.f.handR, a.f.handL]) hand.parent!.visible = as === 'sitting';
  };
  const drawn = (b: NonNullable<(typeof beds)[number]>, m: Moment): Actor => {
    const a = asleep(b);
    a.place.scale.setScalar(b.size);
    lie(a, m.time, 0.56 / b.size - 0.045, b.i, true);
    covered(a, 'lying');
    const head = -0.7; // where the pillow is, along the bed
    a.place.position.set(b.x + Math.sin(b.yaw) * (head + 0.72 * b.size), 0, b.z + Math.cos(b.yaw) * (head + 0.72 * b.size));
    b.thrown(0);
    b.wrap.scale.y = 1 + 0.02 * Math.sin(m.time * 1.15 + b.i * 2.3);
    return a;
  };

  return {
    root: kit.root,
    cast,
    light,
    tick(m) {
      cast.begin();
      sky.look.uTime.value = m.time;
      const s = sky.look;
      if (m.scene.id === 'woken') { // the morning they wake
        light.sun = { to: [-1, 0.37, 0.18], tone: [4.0, 2.8, 1.6] }; // (low enough to reach across the room, to the beds that face it)
        light.air = [0.2, 0.225, 0.31];
        light.hemi = [0.7, 1];
        light.haze = { tone: [0.2, 0.18, 0.15], near: 14, far: 70, most: 0.5 };
        light.grade = [[0.012, 0.014, 0.022], [0.2, 0.18, 0.185], [0.72, 0.6, 0.47], [1.03, 0.99, 0.89]];
        light.graded = 0.28;
        light.bloom = 1.35;
        s.uTop.value.set(0.24, 0.28, 0.36);
        s.uLow.value.set(0.74, 0.56, 0.37);
        s.uMoonTone.value.set(1.6, 1.2, 0.7);
        s.uCloud.value = 0.8;
        s.uStars.value = 0;
        s.uMoon.value.w = 0;
        lamps[0].power = lamps[2].power = 0;
        [lamps[1].at, lamps[1].power, lamps[1].range, lamps[1].tone] = [[2.2, 0.75, 1.1], m.shot === 1 ? 0.3 : 0, 3, [1.0, 0.8, 0.6]]; // (the sun off his own bed)
        for (const l of leaves) l.hinge.rotation.y = 0;
        for (const b of beds) {
          if (!b) continue;
          const up = m.k(`up${b.i}`);
          const a = drawn(b, m);
          if (up <= 0.001) {
            lids(a, 1 - m.k('lids'));
            continue;
          }
          covered(a, 'sitting');
          const hero = b.i === 8;
          sitUp(a, m.time, up, 0.56 / b.size - 0.045, lapOver(b.size) / b.size, b.i, hero ? 0.3 : 0.7 * Math.sin(b.i * 2.4), hero ? m.k('shades') : 0);
          b.wrap.scale.y = 1;
          b.thrown(up);
        }
        return;
      }
      light.sun = { to: [-1, 0.72, 0.3], tone: [1.4, 1.8, 2.6] };
      light.air = [0.3, 0.335, 0.45];
      light.hemi = [0.6, 1];
      light.haze = { tone: [0.035, 0.05, 0.085], near: 9, far: 34, most: 1 };
      light.grade = [[0.012, 0.016, 0.03], [0.14, 0.19, 0.27], [0.5, 0.58, 0.62], [0.96, 1, 0.95]];
      light.graded = 0.42;
      light.bloom = 1.1;
      s.uTop.value.set(0.012, 0.02, 0.05);
      s.uLow.value.set(0.06, 0.08, 0.14);
      s.uMoon.value.set(-1, 0.72, 0.3, 0.02);
      const [turn, there, near] = [m.k('turn'), m.k('there'), m.k('near')];
      const close = m.shot === 1;
      lamps[0].power = there * 1.7;
      lamps[1].power = close ? 0.4 : m.shot === 2 ? 0.6 : 0;
      lamps[1].at = m.shot === 2 ? [-1.9, 2.1, 2.1 - 3.3 * m.k('row')] : [-2.7, 1.7, 2.0];
      lamps[2].power = m.shot === 0 ? 0.4 : 0.16;
      for (const b of beds) {
        if (!b) continue;
        const a = drawn(b, m);
        const { head } = a.f;
        if (close && b.i === 2) { // what goes on under the lids: they read, line after line
          const line = (m.t * 1.35) % 1;
          const glance = line < 0.82 ? line / 0.82 : 1 - (line - 0.82) / 0.18;
          bend(head, [0.16, 0.05]);
          lids(a, 0.985 - 0.06 * Math.abs(Math.sin(glance * Math.PI)));
        }
        if (turn > 0) lean(head, [0.1, -b.side * 0.8, 0], turn * (0.7 + 0.3 * Math.sin(b.i * 3)));
      }
      const open = there;
      for (const l of leaves) l.hinge.rotation.y = l.s * -1.25 * open;
      if (there <= 0) return;
      const man = cast.man();
      man.place.position.set(0.04, 0, FAR - 0.75);
      stand(man, m.time * 0.7, { weight: 0.7, apart: 0.27, before: 0.05 });
      hang(man.f, 'R', { out: 0.34, back: 0.05, turn: 0.2, bent: 0.24 }); // (they stand off from his coat, or he has none against the light)
      hang(man.f, 'L', { out: 0.31, back: -0.02, turn: 0.25, bent: 0.34 });
      lookAt(man, 0, 1.6 - 0.35 * (1 - near), 0, 0.8);
      man.f.head.rotation.z += 0.16 * near; // (as one looks at a thing in a case)
      man.hands.R.shape('loose', 'open', near);
      alive(man, m.time, 4, { head: 0.3 });
    },
    dispose: () => kit.dispose(),
  };
}

