/**
 * The sleepers' ward at St. Mary's (2026-12-25; data/film.ts): twelve iron beds down a long room with the moon in its windows, eleven
 * of them slept in, two by children, and the twelfth turned down. In the opening the sleepers turn their heads, all at once, to
 * whoever has come to the doors at its far end; after the Gate is shut it is morning there, and they sit up. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import type { V3 } from '../../data/film';
import { box } from '../meshKit';
import type { Rgb } from '../palette';
import { laidAt } from './clothTrack';
import { createCast, type Actor } from './filmCast';
import type { Laying } from './filmCloth';
import { alive } from './filmLife';
import { placesNow } from '../figureBones';
import { boundTo, figureMeshes } from '../figureModels';
import { bend, hang, lean, lids, lie, lookAt, stand } from './filmPoses';
import { sitUp } from './sitUp';
import { ASLEEP, CHILD, sleeper } from './sleepers';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet, Moment } from './filmSet';
import { reshape } from './filmShadow';
import { filmSky } from './filmSky';
import { cutAway } from './finer';
import { blanket } from './blanket';
import { IRON, ironBed, bedside, LINEN } from './furnish';
import { createKit, slab } from './setKit';
import { FAR, FRAME, HALF, PASSAGE_LAMP, wardDoor, wardRoom } from './wardRoom';

const BEDS_Z = [6.4, 3.7, 1.0, -1.7, -4.4, -7.1] as const;
const FACE: V3 = [-3.6, 0.84, 0.98]; // of the one who is looked at closely
const LAP = 0.8; // metres over the floor that a hand rests on the blanket in somebody's lap
const SEEN = 2; // the bed whose sleeper's face is looked into
const SHOWN = { under: 0.15, aside: 0.15 }; // metres from the nape down, and to either side, that of somebody asleep there is anything to be seen: their shoulders are under the sheet
const TUCKED = 0.002; // ...and so far under its edge there is something of their shirt (a pucker of it stood through the sheet); a neck goes on down, and a beard lies on it
const LAPPED = 0.95; // how high on somebody standing it lies before them then
/** The shots of the opening that are lit for themselves, by their number (data/filmsIntro.ts). */
const [WIDE, CLOSE, ROW, TURNING] = [0, 1, 2, 5];
/** The way to the moon. High, it lays the windows on the floor between the beds; low, it reaches across the room, and each window falls on a pillow over there: from the lens' side of it, whether the lens is at the near end or (`turned`) at the doors. */
const MOON: Readonly<Record<'high' | 'low' | 'turned', V3>> = { high: [-1, 0.72, 0.3], low: [-1, 0.32, 0.18], turned: [-1, 0.32, -0.2] };
/** One lamp is two: the moon on the one face that is looked into, from the side and on nothing else; and what falls along a row of beds from the passage, once the doors are open. */
const ON_FACE = { at: [-2.4, 2.2, 4.6], tone: [0.72, 0.88, 1.3], aim: [FACE[0] + 2.4, FACE[1] - 2.2, FACE[2] - 4.6], wide: 10, range: 14 } as const;
const FROM_DOORS = { at: [1.2, 1.7, -10.6], tone: [0.78, 1.0, 0.86], aim: [2.3, -0.9, 9.6], wide: 14, range: 22 } as const;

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
    const size = bed.child ? CHILD : 1;
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    holder.rotation.y = yaw;
    kit.root.add(holder);
    return { bed, i, size, holder, over: blanket(holder, `bed${i}`, size, wool, i), x, z, yaw, side };
  });
  type Bed = NonNullable<(typeof beds)[number]>;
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
    { at: [0, 0, 0], range: 1, tone: [0, 0, 0], power: 0, shadow: true, beam: true }, // ON_FACE or FROM_DOORS
    { at: [0.16, 1.98, FAR - 5.2], range: 22, tone: [0.8, 1.0, 0.88], power: 0, shadow: true, aim: [-0.01, -0.02, 1], wide: 40, beam: true, air: 5 }, // and the light at the end of the passage, before which somebody stands
    { at: [2.2, 0.75, 1.1], range: 3, tone: [1.0, 0.8, 0.6], power: 0 }, // in the morning: the sun off his own bed
  ];
  light.lamps = lamps;
  const asleep = (b: Bed): Actor => {
    const a = cast.on(`bed${b.i}`, () => {
      const made = sleeper(b.bed, b.i === SEEN);
      made.place.position.set(b.x, 0, b.z);
      made.place.rotation.y = b.yaw;
      return made;
    });
    return a;
  };
  /** What of a sleeper is out of the blanket, lying and sitting: under it there is nobody to see, and no knee comes through. */
  const above = new Map<Actor, Map<THREE.Mesh, Record<'lying' | 'sitting', THREE.BufferGeometry>>>();
  const covered = (a: Actor, as: 'lying' | 'sitting', { over, holder }: Bed, laid?: Laying | null): void => {
    if (!above.has(a)) { // (as they and their clothes lie now, under what lies on them now)
      const { names, inverseBind, root } = a.f.skin!;
      const chin = new THREE.Vector3().setFromMatrixPosition(inverseBind[names.indexOf('head')].clone().invert()).y - SHOWN.under;
      const whole = new Map(figureMeshes(a.f).map((o) => [o, o.geometry]));
      a.clothes!.lay(laid);
      holder.updateWorldMatrix(true, false); // (this is done before the first picture is, and nobody had asked yet where the bed stands: nothing at all was cut at its edge)
      const toBed = holder.matrixWorld.clone().invert().multiply(root.matrixWorld);
      const p = new THREE.Vector3();
      cutAway(a.f, (g) => {
        const [worn, at] = [g.getAttribute('aWorn'), g.getAttribute('position')];
        const places = placesNow(a.f.skin!, g);
        a.clothes!.over(places);
        return (v) => {
          p.fromArray(places, v * 3).applyMatrix4(toBed);
          return Math.min(at.getY(v) - chin, SHOWN.aside - Math.abs(at.getX(v)), worn.getX(v) >= 0.5 ? over.hem(p.x) + TUCKED - p.z : Infinity); // (half worn is the neckline's own edge)
        };
      });
      const lying = new Map(figureMeshes(a.f).map((o) => [o, o.geometry]));
      for (const [o, g] of whole) o.geometry = g;
      const legs = boundTo(a.f, (name) => /^(leg|thigh|knee|shin|calf|foot|toe|skirt|coat)/.test(name));
      cutAway(a.f, (g) => {
        const [share, at] = [legs(g), g.getAttribute('position')];
        return (v) => Math.min(0.5 - share(v), Math.max(at.getY(v) - LAPPED, Math.min(-0.05 - at.getZ(v), at.getY(v) - 0.8), Math.abs(at.getX(v)) - 0.42)); // (of a shirt's skirts only what they sit on is seen)
      });
      above.set(a, new Map([...whole.keys()].map((o) => [o, { lying: lying.get(o)!, sitting: o.geometry }])));
    }
    for (const [o, parts] of above.get(a)!) reshape(o, parts[as]);
    for (const hand of [a.f.handR, a.f.handL]) hand.parent!.visible = as === 'sitting';
  };
  const drawn = (b: Bed, m: Moment): Actor => {
    const a = asleep(b);
    a.place.scale.setScalar(b.size);
    lie(a, m.time, 0.56 / b.size - 0.045, b.i, true);
    const head = -0.7; // where the pillow is, along the bed
    a.place.position.set(b.x + Math.sin(b.yaw) * (head + 0.72 * b.size), 0, b.z + Math.cos(b.yaw) * (head + 0.72 * b.size));
    b.over.lay(m.scene.id, m.t, Math.sin(m.time * 1.15 + b.i * 2.3)); // (their breath is `lie`'s)
    covered(a, 'lying', b, laidAt(m.scene.id, m.t)(`bed${b.i}`));
    return a;
  };

  return {
    root: kit.root,
    cast,
    light,
    tick(m) {
      cast.begin(m);
      sky.look.uTime.value = m.time;
      const s = sky.look;
      if (m.scene.id === 'woken') { // the morning they wake
        light.sun = { to: [-1, 0.37, 0.18], tone: [4.0, 2.8, 1.6] }; // (low enough to reach across the room, to the beds that face it)
        light.air = [0.2, 0.225, 0.31];
        light.hemi = [0.7, 1];
        light.haze = { tone: [0.2, 0.18, 0.15], near: 14, far: 70, most: 0.5 };
        light.grade = [[0.012, 0.014, 0.022], [0.2, 0.18, 0.185], [0.72, 0.6, 0.47], [1.03, 0.99, 0.89]];
        light.graded = 0.28;
        s.uTop.value.set(0.24, 0.28, 0.36);
        s.uLow.value.set(0.74, 0.56, 0.37);
        s.uMoonTone.value.set(1.6, 1.2, 0.7);
        s.uCloud.value = 0.8;
        s.uStars.value = 0;
        s.uMoon.value.w = 0;
        for (const l of lamps) l.power = 0;
        if (m.shot === 1) lamps[3].power = 0.3;
        for (const l of leaves) l.hinge.rotation.y = 0;
        for (const b of beds) {
          if (!b) continue;
          const up = m.k(`up${b.i}`);
          const a = drawn(b, m);
          if (up <= 0.001) {
            lids(a, 1 - m.k('lids'));
            continue;
          }
          covered(a, 'sitting', b);
          const hero = b.i === 8;
          sitUp(a, m.time, up, 0.56 / b.size - 0.045, LAP / b.size, b.i, hero ? 0.3 : 0.7 * Math.sin(b.i * 2.4), hero ? m.k('shades') : 0);
        }
        return;
      }
      const moon = m.shot === TURNING ? 'turned' : m.shot === WIDE || m.shot === ROW ? 'low' : 'high';
      light.sun = { to: [...MOON[moon]], tone: moon === 'high' ? [1.9, 2.5, 3.7] : [1.7, 2.25, 3.35] };
      light.air = [0.13, 0.155, 0.235];
      light.mist = [moon === 'high' ? 0.018 : 0.014, 0.45, 0.6, 16]; // (low, there is more of it in the air before the lens)
      light.hemi = [0.6, 1];
      light.haze = { tone: [0.035, 0.05, 0.085], near: 9, far: 34, most: 1 };
      light.grade = [[0.012, 0.016, 0.03], [0.14, 0.19, 0.27], [0.5, 0.58, 0.62], [0.96, 1, 0.95]];
      light.graded = 0.42;
      s.uTop.value.set(0.012, 0.02, 0.05);
      s.uLow.value.set(0.06, 0.08, 0.14);
      s.uMoon.value.set(...MOON[moon], 0.02);
      const [turn, there, near] = [m.k('turn'), m.k('there'), m.k('near')];
      const close = m.shot === CLOSE;
      lamps[0].power = there * 1.3;
      const { at, tone, ...beam } = close ? ON_FACE : FROM_DOORS;
      Object.assign(lamps[1], beam, { at: [...at], tone: [...tone], power: close ? 3.4 : m.shot === TURNING ? 1.1 * m.k('falls') : 0 });
      lamps[2].power = there * 3;
      for (const b of beds) {
        if (!b) continue;
        const a = drawn(b, m);
        const { head } = a.f;
        if (close && b.i === SEEN) { // what goes on under the lids: they read, line after line
          const line = (m.t * 1.35) % 1;
          const glance = line < 0.82 ? line / 0.82 : 1 - (line - 0.82) / 0.18;
          bend(head, [0.16, 0.05]);
          lids(a, 0.985 - 0.06 * Math.abs(Math.sin(glance * Math.PI)));
        }
        if (turn > 0) lean(head, [0.1, -b.side * 0.8, 0], turn * (0.92 + 0.08 * Math.sin(b.i * 3)));
      }
      const open = there;
      for (const l of leaves) l.hinge.rotation.y = l.s * -1.25 * open;
      if (there <= 0) return;
      const man = cast.man();
      man.place.position.set(0.04, 0, FAR - 0.75);
      stand(man, m.time * 0.7, { weight: 0.7, apart: 0.27, before: 0.05 });
      hang(man, 'R', { out: 0.34, back: 0.05, turn: 0.2, bent: 0.24 }); // (they stand off from his coat, or he has none against the light)
      hang(man, 'L', { out: 0.31, back: -0.02, turn: 0.25, bent: 0.34 });
      lookAt(man, 0, 1.6 - 0.35 * (1 - near), 0, 0.8);
      man.f.head.rotation.z += 0.16 * near; // (as one looks at a thing in a case)
      man.hands.R.shape('loose', 'open', near);
      alive(man, m.time, 4, { head: 0.3 });
    },
    dispose: () => kit.dispose(),
  };
}

