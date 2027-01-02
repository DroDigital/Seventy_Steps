/**
 * What breathes fire out of a wall (2026-12-31): one bronze nozzle did for all four. The Outer Ones' is a thing of ribbed discs and three claws, between whose tips a
 * light jumps; it throws no fire but an arc. In Tsath's baths, a face cut in the blue stone, broad-mouthed, heavy-lidded, half asleep: what it is named for. In the
 * chute of Yuggoth, an engine's bell of overlapping leaves that draw apart. In the alchemist's wall, the iron door of his furnace, in an arch of burnt brick: it is
 * pushed open from within. Each opens as it warns, and its throat is lit before anything leaves it. +z is out into the room, the wall's face at 0. Render only.
 */

import * as THREE from 'three';
import { JET_LOOK } from '../../data/trapLooksBreath';
import { flameColour, type FlameHue } from '../flameRamp';
import { tint } from '../meshKit';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { egg, limbOf } from '../sculpt';
import { bar, BRASS, bent, chain, DARK, faceted, flat, hewn, IRON, join, laid, lightOf, mesh, METAL, own, plate, ring, rod, rough, RUST, shade, STONE, stud, tube, turned, type Geo } from './kit';
import { carved, lump } from './melted';

/** A mouth of fire: how far open it is (0..1), how hot its throat (0..1), and a shiver it is in (0..1). */
export interface JetMouth { root: THREE.Object3D; lip: number; set(open: number, hot: number, shiver: number, time: number): void; drop(): void }

/** A bed of fire `r` metres across its half, as it burns down a throat: pale in its middle, an ember at its rim, and broken between. */
export function throatOf(hue: FlameHue, r: number): Geo {
  const g = new THREE.RingGeometry(0, r, 34, 12);
  const at = g.getAttribute('position');
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => {
    const [x, y] = [at.getX(i) / r, at.getY(i) / r];
    const d = Math.min(1, Math.hypot(x, y));
    const burnt = 0.62 * rough(x * 3.1, y * 3.1, 2.7, 4) * Math.sin(Math.PI * d); // (nothing in the very middle, nor at the rim)
    return flameColour(hue, Math.max(0.05, 0.88 - 0.72 * d + burnt));
  }).flat(), 3));
  return g;
}

interface Throat { mesh: THREE.Group; glow: THREE.ShaderMaterial; heat(hot: number, time?: number): void; drop(): void }
/** Two beds of it, one turning over the other, so that it is never still. */
const throat = (hue: FlameHue, r: number, z: number, sx = 1, sy = 1): Throat => {
  const m = lightOf(0);
  const root = new THREE.Group();
  root.position.z = z;
  root.scale.set(sx, sy, 1);
  const disc = mesh(flat(throatOf(hue, r)), m);
  disc.castShadow = false;
  root.add(disc);
  return { mesh: root, glow: m, heat: (hot, time = 0) => { root.visible = hot > 0.02; m.uniforms.uEmissive!.value = JET_LOOK.throat * hot; disc.rotation.z = time * 1.7 + 0.5 * Math.sin(time * 4.3); }, drop: () => m.dispose() };
};
const pit = (r: number, z: number, sx = 1, sy = 1): THREE.Mesh => mesh(flat(tint(new THREE.CircleGeometry(r, 20).scale(sx, sy, 1).translate(0, 0, z), DARK)), lightOf(0));

function outer(deep: number): JetMouth {
  const root = new THREE.Group();
  const pale: Rgb = [0.56, 0.6, 0.62];
  const metal = (k: number): Rgb => mixRgb(pale, [0.36, 0.42, 0.5], own(k, 3));
  const parts: Geo[] = [
    turned([[0, 0], [0.3, 0], [0.31, 0.03], [0.25, 0.06], [0.23, 0.09], [0, 0.1]], metal(1), 24),
    ...Array.from({ length: 5 }, (_, i) => turned([[0.09, 0], [0.19 - 0.018 * i, 0.012], [0.2 - 0.018 * i, 0.03], [0.1, 0.045]], metal(i + 2), 20).translate(0, 0.1 + (i * (deep - 0.12)) / 5, 0)), // its ribs
    turned([[0.085, 0.05], [0.085, deep]], [0.16, 0.17, 0.2], 14),
  ].map((g) => g.rotateX(Math.PI / 2));
  for (let i = 0; i < 7; i++) { // what runs from it over the wall, and into it
    const a = i * 0.9 + 0.3;
    const [c, q] = [Math.cos(a), Math.sin(a)];
    parts.push(tube([[c * 0.12, q * 0.12, 0.09], [c * 0.3, q * 0.3, 0.13], [c * (0.42 + 0.1 * own(i, 5)), q * 0.44, 0.05], [c * 0.5 + 0.06, q * 0.52, -0.03]], 0.014 + 0.008 * own(i, 6), scaleRgb([0.3, 0.26, 0.32], 0.8 + 0.5 * own(i, 7)), 6));
  }
  root.add(mesh(join(parts), METAL()));
  const claws = [0, 1, 2].map((i) => {
    const claw = new THREE.Group();
    claw.rotation.z = Math.PI / 2 + (i * Math.PI * 2) / 3;
    const hinge = new THREE.Group();
    hinge.position.set(0.12, 0, deep - 0.07);
    hinge.add(mesh(join([faceted(tube([[0, 0, 0], [0.09, 0, 0.09], [0.075, 0, 0.2], [-0.035, 0, 0.29]], (t) => 0.032 * (1.1 - 0.85 * t), (t) => (t > 0.8 ? [0.84, 0.9, 0.95] : metal(i + 9)), 6, 12)), stud([0, 0, 0], [1, 0, 0.3], 0.036, metal(3))]), METAL()));
    claw.add(hinge);
    root.add(claw);
    return hinge;
  });
  const hot = throat('cold', 0.075, deep + 0.012);
  root.add(hot.mesh);
  return {
    root, lip: deep + 0.2,
    set(open, heat, shiver, time) {
      claws.forEach((c, i) => void (c.rotation.y = 0.16 - 0.5 * open + 0.02 * shiver * Math.sin(time * 90 + i * 2)));
      hot.heat(heat, time);
    },
    drop: hot.drop,
  };
}

function baths(deep: number): JetMouth {
  const root = new THREE.Group();
  const blue: Rgb = [0.6, 0.74, 0.95], low: Rgb = [0.1, 0.13, 0.19];
  const face = carved('trap toad face', () => [
    lump(egg([0, 0.02, 0], [1.02, 0.86, 0.62]), blue), lump(egg([0, 0.56, 0.02], [0.74, 0.42, 0.5]), blue, 0.3),
    lump(egg([-0.52, 0.52, 0.3], [0.31, 0.27, 0.3]), blue, 0.1), lump(egg([0.52, 0.52, 0.3], [0.31, 0.27, 0.3]), blue, 0.1), // its eyes, all but shut
    lump(limbOf([-0.8, 0.5, 0.52], [-0.28, 0.44, 0.66], 0.05, 0.045), scaleRgb(blue, 1.15), 0.04), lump(limbOf([0.8, 0.5, 0.52], [0.28, 0.44, 0.66], 0.05, 0.045), scaleRgb(blue, 1.15), 0.04),
    lump(limbOf([-0.72, 0.43, 0.58], [-0.32, 0.38, 0.68], 0.022, 0.022), low, 0.02, true), lump(limbOf([0.72, 0.43, 0.58], [0.32, 0.38, 0.68], 0.022, 0.022), low, 0.02, true),
    lump(limbOf([-0.94, 0.0, 0.3], [0, 0.14, 0.72], 0.1, 0.12), blue, 0.08), lump(limbOf([0.94, 0.0, 0.3], [0, 0.14, 0.72], 0.1, 0.12), blue, 0.08), // the upper lip, from corner to corner
    lump(limbOf([-0.9, -0.16, 0.28], [0, -0.62, 0.66], 0.1, 0.13), blue, 0.08), lump(limbOf([0.9, -0.16, 0.28], [0, -0.62, 0.66], 0.1, 0.13), blue, 0.08),
    lump(egg([0, -0.23, 0.72], [0.72, 0.29, 0.75]), low, 0.05, true),
    lump(egg([-0.1, 0.24, 0.72], [0.035, 0.045, 0.08]), low, 0.02, true), lump(egg([0.1, 0.24, 0.72], [0.035, 0.045, 0.08]), low, 0.02, true),
    ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => lump(egg([k * (0.9 - 0.12 * i), 0.2 + 0.23 * i, 0.12 + 0.05 * i], [0.07, 0.07, 0.07]), blue, 0.05))), // warts
  ], 0.4, 0.05, 0.85);
  shade(face, (x, y, z) => 0.72 + 0.4 * Math.min(1, Math.max(0, (z + 0.02) / 0.26)) * (0.85 + 0.15 * Math.sin(x * 30 + y * 17)));
  face.translate(0, 0.08, deep - 0.24);
  const back0 = Math.max(0.05, deep - 0.2); // the slab it is cut from, standing out of the wall by a hand
  const block = hewn(1.0, 0.94, back0, 0, 0.07, back0 / 2, scaleRgb(blue, 0.8), { seed: 8, round: 0.04, wear: 0.012 });
  root.add(mesh(join([flat(face), block]), STONE()));
  const [back, hot] = [pit(0.3, deep - 0.075, 1, 0.42), throat('cold', 0.29, deep - 0.06, 1, 0.42)];
  back.position.y = hot.mesh.position.y = -0.01;
  // what burns in it is seen under its lids
  const slits = mesh(join([-1, 1].map((k) => tube([[k * 0.285, 0.25, deep - 0.012], [k * 0.21, 0.236, deep + 0.022], [k * 0.13, 0.232, deep + 0.028]], (t) => 0.011 * Math.sin(Math.PI * (0.12 + 0.76 * t)), flameColour('cold', 0.7), 6))), hot.glow);
  slits.castShadow = false;
  root.add(slits);
  root.add(back, hot.mesh);
  return {
    root, lip: deep,
    set: (_open, heat, _shiver, time) => hot.heat(heat, time),
    drop: () => { hot.drop(); (back.material as THREE.Material).dispose(); },
  };
}

function engine(deep: number): JetMouth {
  const root = new THREE.Group();
  const burnt = (t: number): Rgb => mixRgb([0.2, 0.18, 0.24], [0.56, 0.44, 0.62], t); // metal that has been hot, and hotter toward the lip
  const parts: Geo[] = [turned([[0.24, 0], [0.42, 0], [0.43, 0.05], [0.36, 0.09], [0.33, Math.max(0.1, deep - 0.2)], [0.29, Math.max(0.12, deep - 0.16)], [0.24, 0.1]], [0.3, 0.29, 0.34], 26).rotateX(Math.PI / 2)];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const [c, q] = [Math.cos(a), Math.sin(a)];
    parts.push(stud([c * 0.385, q * 0.385, 0.075], [0, 0, 1], 0.026, [0.42, 0.4, 0.46]), tube([[c * 0.36, q * 0.36, 0.08], [c * 0.42, q * 0.42, 0.16], [c * 0.34, q * 0.34, deep - 0.18]], 0.016, burnt(own(i, 4) * 0.6), 6));
  }
  root.add(mesh(join(parts), METAL()));
  const n = 11;
  const leaves = Array.from({ length: n }, (_, i) => {
    const arm = new THREE.Group();
    arm.rotation.z = (i / n) * Math.PI * 2;
    const leaf = new THREE.Group();
    leaf.position.set(0.31, 0, deep - 0.17);
    const g = plate([[0, -0.105], [0.27, -0.075], [0.3, 0], [0.27, 0.075], [0, 0.105]], 0.012, [1, 1, 1], [], 0.003).rotateY(-Math.PI / 2);
    shade(g, (_x, _y, z) => burnt(Math.min(1, Math.max(0, z / 0.3)) ** 1.5 * (0.7 + 0.5 * own(i, 9))));
    leaf.add(mesh(bent(g, (v) => { v.x -= 0.9 * v.y * v.y; }), METAL()));
    arm.add(leaf);
    root.add(arm);
    return leaf;
  });
  const [back, hot] = [pit(0.28, deep - 0.2), throat('violet', 0.27, deep - 0.185)];
  const vanes = mesh(join([turned([[0, 0.06], [0.03, 0.05], [0.055, 0.02], [0.06, 0]], [0.24, 0.22, 0.28], 14).rotateX(Math.PI / 2), ...Array.from({ length: 9 }, (_, i) => plate([[0.04, -0.012], [0.27, -0.05], [0.285, 0.0], [0.27, 0.03], [0.04, 0.016]], 0.006, [0.2, 0.18, 0.24], [], 0.002).rotateX(0.5).rotateZ((i / 9) * Math.PI * 2))]), METAL());
  vanes.position.z = deep - 0.165;
  let [spin, was] = [0, 0]; // it runs up as it warms
  root.add(back, hot.mesh, vanes);
  return {
    root, lip: deep + 0.06,
    set(open, heat, shiver, time) {
      leaves.forEach((l, i) => void (l.rotation.y = -0.86 + 0.98 * open + 0.03 * shiver * Math.sin(time * 80 + i * 1.7) + 0.05 * open * (own(i, 11) - 0.5)));
      spin += heat ** 1.5 * 33 * Math.min(0.1, Math.max(0, time - was));
      was = time;
      vanes.rotation.z = spin;
      hot.heat(heat, time);
    },
    drop: () => { hot.drop(); (back.material as THREE.Material).dispose(); },
  };
}

function furnace(deep: number): JetMouth {
  const root = new THREE.Group();
  const brick: Rgb = [0.5, 0.3, 0.22];
  const bricks: Geo[] = [];
  const [w, spring] = [0.31, 0.06];
  const soot = (x: number, y: number): number => 0.35 + 0.65 * Math.min(1, Math.max(0, Math.hypot(x, y - 0.12) - 0.36) / 0.2);
  for (let i = 0; i < 11; i++) { // the arch
    const a = (i / 10) * Math.PI;
    const [x, y] = [Math.cos(a) * (w + 0.09), spring + Math.sin(a) * (w + 0.09)];
    bricks.push(hewn(0.18, 0.085, Math.max(0.12, deep - 0.1) + 0.02 * own(i, 3), 0, 0, 0, scaleRgb(brick, (0.7 + 0.45 * own(i, 4)) * soot(x, y)), { seed: i, cell: 0.05, round: 0.012, wear: 0.006 }).rotateZ(a).translate(x, y, (deep - 0.1) / 2));
  }
  for (const k of [-1, 1]) for (let j = 0; j < 4; j++) bricks.push(hewn(0.18, 0.085, Math.max(0.12, deep - 0.1) + 0.02 * own(j, k + 5), k * (w + 0.09), spring - 0.09 - j * 0.092, (deep - 0.1) / 2, scaleRgb(brick, 0.7 + 0.45 * own(j, k + 7)), { seed: j + 20 * k + 30, cell: 0.05, round: 0.012, wear: 0.006 }));
  bricks.push(hewn(1.02, 0.1, deep + 0.02, 0, -0.42, deep / 2, scaleRgb([0.5, 0.48, 0.45], 0.8), { seed: 61, round: 0.02, wear: 0.01 }));
  root.add(mesh(join(bricks), STONE()));
  const arch: [number, number][] = [[-w, -0.36], ...ring(w, 13, Math.PI, 0, 0, spring), [w, -0.36]];
  const z = deep - 0.075;
  root.add(mesh(join([plate([[-w - 0.05, -0.38], ...ring(w + 0.05, 13, Math.PI, 0, 0, spring), [w + 0.05, -0.38]], 0.03, scaleRgb(IRON, 0.8), [arch]).translate(0, 0, z), chain(w + 0.02, -0.18, z + 0.05, 0.08, RUST, 0.05, 0.008)]), METAL()));
  const back = mesh(flat(tint(plate(arch, 0.004, [1, 1, 1], [], 0), DARK).translate(0, 0, 0.02)), lightOf(0));
  const hot = throat('warm', 0.3, 0.035, 1, 1.12);
  const grate = mesh(join([...[-0.2, -0.1, 0, 0.1, 0.2].map((x) => rod([x, -0.36, 0.06], [x, 0.36, 0.06], 0.012, scaleRgb(RUST, 0.5))), ...Array.from({ length: 16 }, (_, i) => hewn(0.09 + 0.05 * own(i, 41), 0.07 + 0.04 * own(i, 42), 0.05, (own(i, 43) - 0.5) * 0.52, -0.33 + 0.12 * own(i, 44), 0.05, [0.09, 0.07, 0.07], { seed: i + 70, cell: 0.03, round: 0.02, wear: 0.012 }))]), METAL());
  const door = new THREE.Group();
  door.position.set(-w, 0, z + 0.02);
  const iron = (k: number): Rgb => scaleRgb(mixRgb(IRON, RUST, 0.35 + 0.4 * own(k, 3)), 0.9 + 0.3 * own(k, 4));
  const slots = [-0.06, 0.03, 0.12].map((y): [number, number][] => [[-0.15, y], [0.15, y], [0.15, y + 0.035], [-0.15, y + 0.035]]);
  const leaf = join([
    plate(arch, 0.03, iron(1), slots).translate(w, 0, 0),
    bar(0.62, 0.045, 0.014, w * 0.95, 0.24, 0.02, iron(2)), bar(0.62, 0.045, 0.014, w * 0.95, -0.24, 0.02, iron(3)), // its straps
    ...[0.06, 0.28, 0.5].flatMap((x) => [0.24, -0.24].map((y) => stud([x, y, 0.028], [0, 0, 1], 0.014, iron(5)))),
    tube([[w * 1.78, 0.02, 0.02], [w * 1.78, 0.01, 0.075], [w * 1.78, -0.09, 0.075], [w * 1.78, -0.1, 0.02]], 0.012, BRASS, 7),
    ...[0.24, -0.24].map((y) => laid(tint(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 10).translate(0, y, 0.015), iron(6)))),
  ]);
  door.add(mesh(leaf, METAL()));
  root.add(back, hot.mesh, grate, door);
  return {
    root, lip: deep - 0.02,
    set(open, heat, shiver, time) {
      door.rotation.y = -(1.95 * open + 0.035 * shiver * Math.abs(Math.sin(time * 37)));
      hot.heat(Math.max(heat, 0.14 + 0.04 * Math.sin(time * 5.1) + 0.03 * Math.sin(time * 8.7)), time); // (there is always a fire in it: seen through the slots of its door)
    },
    drop: () => { hot.drop(); (back.material as THREE.Material).dispose(); },
  };
}

export const JETS = { outer, baths, engine, furnace } as const;
