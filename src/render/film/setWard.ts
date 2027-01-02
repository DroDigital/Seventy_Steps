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
import { curledUp, flung, headTo, NEST, NESTLED, tousled, upper } from './curledUp';
import { shirtfront } from './nightshirt';
import { sitUp } from './sitUp';
import { ASLEEP, CHILD, HAIR, lain, sleeper } from './sleepers';
import { dreaming, dreams, reading, word, type Mouth } from './asleep';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet, Moment } from './filmSet';
import { reshape } from './filmShadow';
import { filmSky } from './filmSky';
import { cutAway } from './finer';
import { blanket } from './blanket';
import { bedside, IRON, ironBed, LINEN, TICKING } from './furnish';
import { pillow } from './pillow';
import { createKit, matter, slab } from './setKit';
import { toyBear } from './toyBear';
import { FAR, FRAME, HALF, PASSAGE_LAMP, wardDoor, wardRoom } from './wardRoom';

const BEDS_Z = [6.4, 3.7, 1.0, -1.7, -4.4, -7.1] as const;
const FACE: V3 = [-3.6, 0.84, 0.98]; // of the one who is looked at closely
const LAP = 0.8; // metres over the floor that a hand rests on the blanket in somebody's lap
const SEEN = 2; // the bed whose sleeper's face is looked into
const SHOWN = { under: 0.15, aside: 0.15 }; // metres from the nape down, and to either side, that of somebody asleep there is anything to be seen: their shoulders are under the sheet...
const FLUNG: V3 = [0.25, 0.655, -0.87]; // where a child's near hand lies then, if there is nothing to hold, in the bed's own frame (x: to their own side)
const LOWER = 0.2; // ...but for the one whose face is looked into (2027-01-02, the review: a head lay there that belonged to nobody): by night their sheet is folded back so much farther, and there is a shirt and a throat (nightshirt.ts)
const HIGHER: Readonly<Record<number, number>> = { 1: 0.13, 10: 0.105 }; // ...and over a child it has been drawn up by so much, to the ears
const JAW = 0.055; // metres over the nape from which on up there is skin of theirs then: to the end of a beard (the throat is the shirt's own: what they have there was the lining of the collar that they wear in the world)
const BREATH = { breast: 0.008, neck: 0.85, nod: 0.01 }; // radians that it lifts a breast by night; what of that a neck gives; and the nod that is left of it in a head, which lies where it lies
const TUCKED = 0.002; // ...and so far under its edge there is something of their shirt (a pucker of it stood through the sheet); a neck goes on down, and a beard lies on it
const LIFTED = 0.015; // ...but where an arm has lifted that edge one looks in under it, and there is their shirt
const STOOD = 3.7; // the moment of somebody's standing about that the tall man is held at
const LAPPED = 0.95; // how high on somebody standing it lies before them then
const PITS = { at: [0.145, 0.12, -0.03], half: [0.034, 0.062, 0.026] } as const; // under either arm of the tall man, metres, from the middle of his chest: between a sleeve and the side of his coat there was a slit there, and the lit passage showed through it as a bright fleck on a black man
/** The shots of the opening that are lit for themselves, by their number (data/filmsIntro.ts). */
const [CHILDS, CLOSE, ROW, TURNING] = [1, 2, 3, 6]; // (before the first of them: down the room, the shafts coming toward the lens)
const BEAR = { bed: 10, x: 0.17, y: 0.655, z: -0.92, leans: -0.27, looks: 0.5 } as const; // whose it is, and how it sits on their pillow against the bars: by the back of their head, and looking out into the room for them
const LEG = [0.066, -0.006, 0.154] as const; // where a small hand has hold of it, by a foot, in its own frame (toyBear.ts)
/**
 * The way to the moon. High, it lays the windows on the floor between the beds. Low, it reaches across the room, and each window falls on a pillow over there: `ahead`, one and a half windows on, so that
 * whoever comes down the ward has the shafts coming toward them, which is how light in the air is seen; `across`, half a window on, past the faces of those who lie there.
 */
const MOON: Readonly<Record<'high' | 'ahead' | 'across', V3>> = { high: [-1, 0.72, 0.3], ahead: [-1, 0.34, -0.506], across: [-1, 0.32, -0.17] };
const PANES = { night: [0.5, 0.68, 1.02], morning: [1.2, 1.0, 0.74] } as const; // what the glass of the windows shows where the light does not stand behind it
/** Who speaks in the opening, by their beds, and where their mouths are (asleep.ts). */
const SPEAK: Readonly<Record<number, Mouth>> = { [SEEN]: [-0.011, 1.673, 0.09], 8: [-0.004, 1.634, 0.09], 9: [-0.011, 1.673, 0.09] };
/** One lamp is three: the moon on the one face that is looked into, past the window beyond them and low over their breast, so that it goes in under the brow and along the lids; and what falls along a row of beds from the passage, once the doors are open. */
const ON_FACE = { at: [-1.7, 2.0, -0.9], tone: [0.8, 0.92, 1.2], aim: [FACE[0] + 1.7, FACE[1] - 2.0, FACE[2] + 0.9], wide: 12, range: 14, broad: 0.8, sky: true } as const;
const FROM_DOORS = { at: [1.2, 1.7, -10.6], tone: [0.78, 1.0, 0.86], aim: [2.3, -0.9, 9.6], wide: 14, range: 22, broad: 0, sky: false } as const;
/** ...and over the child's bed, what of the sky comes in at all those windows: so little that the moon is still the one light there, and that one sees a small arm go on where that does not reach. */
const OFF_SKY = { at: [-1.2, 3.3, -1.6], tone: [0.5, 0.72, 1.2], aim: [4.9, -2.6, -2.55], wide: 12, range: 14, broad: 1.2, sky: true } as const;
/** ...and, as one comes in, the same low along the far row: the lens sees of those beds the side that the shafts do not come to, and nobody was seen in them (2027-01-02: "Eleven sleepers now"). It is shaded
 *  off over their heads, so that it ends level along the wall, and no round of it is seen there. */
const ON_ROW = { at: [-3.2, 2.4, 4.2], tone: [0.52, 0.74, 1.18], aim: [6.6, -1.5, -5.0], wide: 32, range: 20, broad: 0.8, sky: true, hood: [81.5, 86, 0] } as const;
/** And another is two: the light at the end of the passage, before which somebody stands; and, while the doors are shut, what comes back from the wall and the window over the one face: so little that one sees just that the head goes on, in the dark. */
const AT_END = { at: [0.16, 1.98, FAR - 5.2], range: 22, tone: [0.8, 1.0, 0.88], aim: [-0.01, -0.02, 1], wide: 40, beam: true, air: 5, broad: 0, sky: false } as const;
const OFF_WALL = { at: [-3.93, 1.75, 1.95], range: 6, tone: [0.5, 0.72, 1.25], aim: [FACE[0] + 3.9, FACE[1] - 1.79, FACE[2] - 1.9], wide: 15, beam: true, air: 0, broad: 0.5, sky: true } as const;

/** Closes his coat under the arms, where two cloths of it lie against each other. */
function closed(chest: THREE.Object3D): void {
  if (chest.getObjectByName('gusset')) return;
  for (const side of [-1, 1]) {
    const its = new THREE.SphereGeometry(1, 16, 12).scale(...PITS.half).translate(side * PITS.at[0], PITS.at[1], PITS.at[2]);
    its.setAttribute('color', new THREE.BufferAttribute(new Float32Array(its.getAttribute('position').count * 3).fill(0.002), 3));
    const gusset = new THREE.Mesh(its, matter('felt'));
    gusset.name = 'gusset';
    chest.add(gusset);
  }
}

export function ward(): FilmSet {
  const kit = createKit();
  const glass = wardRoom(kit);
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
    ironBed(kit, at, bed?.child ? 'bare' : bed && lain(bed), i, i === SEEN);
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
    const under = new THREE.Group(); // (what they lie on: of the cloth on the bed itself only the blanket's is asked for)
    holder.add(under);
    const pillows = bed.child ? [NEST, lain(bed)].map((head) => kit.thing('cloth', pillow(head, i, TICKING), under)) : []; // (as they lie by night, and as they wake)
    return { bed, i, size, holder, over: blanket(holder, `bed${i}`, size, wool, i, (scene) => (scene === 'woken' ? 0 : i === SEEN ? LOWER : -(HIGHER[i] ?? 0))), pillows, x, z, yaw, side };
  });
  type Bed = NonNullable<(typeof beds)[number]>;
  const bear = toyBear((m, g, parent) => kit.thing(m, g, parent));
  bear.position.set(BEAR.x, BEAR.y, BEAR.z);
  bear.rotation.set(BEAR.leans, BEAR.looks, 0, 'YXZ');
  beds[BEAR.bed]!.holder.add(bear);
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
    { at: [0, 0, 0], range: 1, tone: [0, 0, 0], power: 0, shadow: true, beam: true }, // ON_FACE, OFF_SKY or FROM_DOORS
    { at: [0, 0, 0], range: 1, tone: [0, 0, 0], power: 0, shadow: true }, // AT_END or OFF_WALL
    { at: [2.2, 0.75, 1.1], range: 3, tone: [1.0, 0.8, 0.6], power: 0 }, // in the morning: the sun off his own bed
  ];
  light.lamps = lamps;
  const heads = new Map<Actor, THREE.Vector3>(); // where each of their heads sits on them
  const asleep = (b: Bed): Actor => cast.on(`bed${b.i}`, () => {
    const made = sleeper(b.bed, !!SPEAK[b.i]); // (the long lens down the row is as near to two of them as the other is to the one)
    made.place.position.set(b.x, 0, b.z);
    made.place.rotation.y = b.yaw;
    dreams(made, SPEAK[b.i]);
    if (b.bed.child) tousled(made.f, b.bed.hair ?? HAIR);
    heads.set(made, made.f.head.position.clone());
    return made;
  });
  /** What of a sleeper is out of the blanket, lying and sitting: under it there is nobody to see, and no knee comes through. */
  const above = new Map<Actor, Map<THREE.Mesh, Record<'whole' | 'lying' | 'sitting', THREE.BufferGeometry>>>();
  const cutFor = new Map<Actor, string>(); // how they lay then
  const shirt = new THREE.Group(); // the one that is looked into from near by: it goes with their breast
  shirt.name = 'nightshirt';
  /** Cuts it for them as they lie there, breathed half out; `whole` is all of their skin. */
  const sewn = (a: Actor, holder: THREE.Object3D, whole: THREE.BufferGeometry): void => {
    shirt.clear();
    const { torso } = a.f;
    const breathed = torso.rotation.x;
    torso.rotation.x = 0;
    const places = placesNow(a.f.skin!, whole);
    a.clothes!.over(places);
    const toBed = holder.matrixWorld.clone().invert().multiply(a.f.skin!.root.matrixWorld);
    const p = new THREE.Vector3();
    for (let i = 0; i < places.length; i += 3) p.fromArray(places, i).applyMatrix4(toBed).toArray(places, i);
    const [worn, index] = [whole.getAttribute('aWorn'), whole.index!.array];
    const faces: number[] = [];
    for (let i = 0; i < index.length; i += 3) if (worn.getX(index[i]) >= 0.5 && worn.getX(index[i + 1]) >= 0.5 && worn.getX(index[i + 2]) >= 0.5) faces.push(index[i], index[i + 1], index[i + 2]);
    const { cloth, bone, skin, hair } = shirtfront(places, faces);
    kit.thing('cloth', cloth, shirt);
    kit.thing('enamel', bone, shirt);
    kit.thing('flesh', skin, shirt);
    kit.thing('hair', hair, shirt);
    torso.matrixWorld.clone().invert().multiply(holder.matrixWorld).decompose(shirt.position, shirt.quaternion, shirt.scale);
    torso.add(shirt);
    torso.rotation.x = breathed;
  };
  const covered = (a: Actor, as: 'lying' | 'sitting', { bed, over, holder, i, side }: Bed, night: boolean, laid?: Laying | null): void => {
    const low = night && i === SEEN;
    const curled = night && !!bed.child;
    const lies = low ? 'low' : curled ? 'curled' : 'straight';
    if (i === SEEN) shirt.visible = low;
    if (cutFor.get(a) !== lies) { // (as they and their clothes lie now, under what lies on them now)
      cutFor.set(a, lies);
      const { names, inverseBind, root } = a.f.skin!;
      const nape = new THREE.Vector3().setFromMatrixPosition(inverseBind[names.indexOf('head')].clone().invert()).y;
      for (const [o, { whole }] of above.get(a) ?? []) o.geometry = whole;
      const whole = new Map(figureMeshes(a.f).map((o) => [o, o.geometry]));
      a.clothes!.lay(laid);
      holder.updateWorldMatrix(true, false); // (this is done before the first picture is, and nobody had asked yet where the bed stands: nothing at all was cut at its edge)
      if (low) sewn(a, holder, a.f.skin!.mesh.geometry);
      const toBed = holder.matrixWorld.clone().invert().multiply(root.matrixWorld);
      const p = new THREE.Vector3();
      cutAway(a.f, (g) => {
        const [worn, at] = [g.getAttribute('aWorn'), g.getAttribute('position')];
        if (low) return (v) => Math.min(0.5 - worn.getX(v), at.getY(v) - nape - JAW); // (all that is of cloth is the shirt's)
        const places = placesNow(a.f.skin!, g);
        a.clothes!.over(places);
        return (v) => {
          p.fromArray(places, v * 3).applyMatrix4(toBed);
          if (curled) return over.hem(p.x) + LIFTED - p.z; // (one arm of theirs is out)
          return Math.min(at.getY(v) - nape + SHOWN.under, SHOWN.aside - Math.abs(at.getX(v)), worn.getX(v) >= 0.5 ? over.hem(p.x) + TUCKED - p.z : Infinity); // (half worn is the neckline's own edge)
        };
      });
      const lying = new Map(figureMeshes(a.f).map((o) => [o, o.geometry]));
      for (const [o, g] of whole) o.geometry = g;
      const legs = boundTo(a.f, (name) => /^(leg|thigh|knee|shin|calf|foot|toe|skirt|coat)/.test(name));
      cutAway(a.f, (g) => {
        const [share, at] = [legs(g), g.getAttribute('position')];
        return (v) => Math.min(0.5 - share(v), Math.max(at.getY(v) - LAPPED, Math.min(-0.05 - at.getZ(v), at.getY(v) - 0.8), Math.abs(at.getX(v)) - 0.42)); // (of a shirt's skirts only what they sit on is seen)
      });
      above.set(a, new Map([...whole].map(([o, all]) => [o, { whole: all, lying: lying.get(o)!, sitting: o.geometry }])));
    }
    for (const [o, parts] of above.get(a)!) reshape(o, parts[as]);
    const out = curled ? a.f[`hand${upper(side > 0 ? -1 : 1)}`] : null;
    for (const hand of [a.f.handR, a.f.handL]) hand.parent!.visible = as === 'sitting' || hand === out;
  };
  /** How far somebody has breathed in: -1, out, to 1 (it is `lie`'s). */
  const breathOf = (b: Bed, m: Moment): number => Math.sin(m.time * 1.15 + b.i * 2.3);
  const [at, palm, along, elbow] = Array.from({ length: 4 }, () => new THREE.Vector3());
  /** A child of theirs by night: curled up with the back to the near end of the room, the blanket up to their ears, and the one who has the bear has it by a foot. */
  const nestled = (b: Bed, a: Actor, m: Moment, breath: number): void => {
    const to = b.side > 0 ? -1 : 1;
    curledUp(a, m.time, 0.56 / b.size, to, BREATH.breast * breath);
    b.holder.updateMatrixWorld(true);
    headTo(a, b.holder.localToWorld(at.set(...NESTLED)));
    const way = (v: THREE.Vector3, x: number, y: number, z: number): THREE.Vector3 => v.set(-to * x, y, z).transformDirection(b.holder.matrixWorld);
    if (b.i === BEAR.bed) {
      bear.updateWorldMatrix(true, false);
      bear.localToWorld(at.set(...LEG));
      flung(a, to, at, way(palm, -1, -0.25, -0.2), way(along, -0.15, 0.25, -1), way(elbow, 1, -0.35, 0.1), 0.6);
      return;
    }
    b.holder.localToWorld(at.set(-to * FLUNG[0], FLUNG[1], FLUNG[2]));
    flung(a, to, at, way(palm, -0.25, 1, 0.1), way(along, -0.25, 0.1, -1), way(elbow, 1, -0.5, 0));
  };
  const drawn = (b: Bed, m: Moment): Actor => {
    const a = asleep(b);
    const night = m.scene.id !== 'woken';
    for (const [k, p] of b.pillows.entries()) p.visible = night === (k === 0);
    a.place.scale.setScalar(b.size);
    lie(a, m.time, 0.56 / b.size - 0.045, b.i, true);
    const head = -0.7; // where the pillow is, along the bed
    a.place.position.set(b.x + Math.sin(b.yaw) * (head + 0.72 * b.size), 0, b.z + Math.cos(b.yaw) * (head + 0.72 * b.size));
    a.f.head.position.copy(heads.get(a)!);
    const breath = breathOf(b, m);
    if (night && b.bed.child) nestled(b, a, m, breath);
    else if (night) bend(a.f.torso, [BREATH.breast * breath]);
    b.over.lay(m.scene.id, m.t, breath);
    covered(a, 'lying', b, night, laidAt(m.scene.id, m.t)(`bed${b.i}`));
    return a;
  };
  /** Lets a head lie where it lies while the breast under it goes up and down. */
  const settled = ({ f: { head, torso } }: Actor, breath: number): void => {
    head.position.z -= head.position.y * Math.sin(torso.rotation.x) * BREATH.neck;
    head.rotation.x -= torso.rotation.x + BREATH.nod * breath;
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
        glass.lit(PANES.morning, light.sun.to, 0.5, 0.3);
        light.air = [0.2, 0.225, 0.31];
        light.mist = [0.014, 0.35, 0.6];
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
          covered(a, 'sitting', b, false);
          const hero = b.i === 8;
          sitUp(a, m.time, up, 0.56 / b.size - 0.045, LAP / b.size, b.i, hero ? 0.3 : 0.7 * Math.sin(b.i * 2.4), hero ? m.k('shades') : 0);
        }
        return;
      }
      const moon = m.shot < CHILDS ? 'ahead' : m.shot === CHILDS || m.shot === TURNING || m.shot === ROW ? 'across' : 'high';
      light.sun = { to: [...MOON[moon]], tone: moon === 'high' ? [1.9, 2.5, 3.7] : [1.7, 2.25, 3.35] };
      glass.lit(PANES.night, MOON[moon], 1.7, 1);
      light.air = [0.13, 0.155, 0.235];
      light.mist = [moon === 'high' ? 0.018 : 0.014, 0.45, 0.6, 16]; // (low, there is more of it in the air before the lens)
      light.hemi = [0.6, 1];
      light.haze = { tone: [0.035, 0.05, 0.085], near: 9, far: 34, most: 1 };
      light.grade = [[0.012, 0.016, 0.03], [0.14, 0.19, 0.27], [0.5, 0.58, 0.62], [0.96, 1, 0.95]];
      light.graded = 0.42;
      s.uTop.value.set(0.012, 0.02, 0.05);
      s.uLow.value.set(0.06, 0.08, 0.14);
      s.uMoon.value.set(...MOON[moon], 0.02);
      s.uMoonTone.value.set(1.1, 1.12, 1.05);
      s.uCloud.value = 0.5;
      s.uStars.value = 1;
      lamps[3].power = 0; // (the morning's: the night and the morning each say all there is to their light, so that whoever shows them one after the other sees nothing of the one in the other)
      const [turn, there, near] = [m.k('turn'), m.k('there'), m.k('near')];
      const close = m.shot === CLOSE;
      lamps[0].power = there * 1.3;
      Object.assign(lamps[1], { hood: undefined }, close ? ON_FACE : m.shot === CHILDS ? OFF_SKY : m.shot < CHILDS ? ON_ROW : FROM_DOORS, { power: close ? 3.2 : m.shot === CHILDS ? 0.6 : m.shot < CHILDS ? 5 : m.shot === TURNING ? 1.1 * m.k('falls') : 0 });
      Object.assign(lamps[2], close ? OFF_WALL : AT_END, { power: close ? 0.7 : there * 3 });
      for (const b of beds) {
        if (!b) continue;
        const a = drawn(b, m);
        if (b.bed.child) continue;
        const { head } = a.f;
        if (close && b.i === SEEN) bend(head, [0.16, 0.05]);
        dreaming(a, reading(m.t), word(m.since('says')) + word(m.since('say')));
        if (turn > 0) lean(head, [0.1, -b.side * 0.8, 0], turn * (0.92 + 0.08 * Math.sin(b.i * 3)));
        settled(a, breathOf(b, m));
      }
      const open = there;
      for (const l of leaves) l.hinge.rotation.y = l.s * -1.25 * open;
      if (there <= 0) return;
      const man = cast.man();
      man.place.position.set(0.04, 0.004, FAR - 0.75); // (so much his weight pressed a sole into the tiles)
      if (man.f.chest) closed(man.f.chest);
      const shift = m.k('shifts'); // (but for that he is quite still: nobody who waits stands so, and that is what is wrong with him)
      stand(man, STOOD, { weight: 1.3 - 1.1 * shift, apart: 0.17, before: 0.06 });
      bend(man.f.chest, [-0.03, 0.03, 0.05 - 0.05 * shift]);
      hang(man, 'L', { out: 0.118, back: 0.02, turn: 0.3, bent: 0.14 }); // (the one on the side he stands on hangs along his coat, the other a hand's breadth off it)
      hang(man, 'R', { out: 0.242, back: 0.0, turn: 0.22, bent: 0.24 });
      lookAt(man, 0, 1.25, 0, 0.8);
      man.f.head.rotation.x += 0.2 * (1 - near); // (under his hat, until he looks up)
      man.f.head.rotation.z += 0.17 * near; // (as one looks at a thing in a case)
      man.hands.R.shape('loose', 'open', near);
      alive(man, m.time, 4, { head: 0.1, back: 0.12, hands: 0.3 });
    },
    dispose: () => kit.dispose(),
  };
}

