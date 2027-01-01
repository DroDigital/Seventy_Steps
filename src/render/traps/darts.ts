/**
 * What looses bolts out of a wall (2026-12-31), each in plain sight before anyone has trodden on its plate, and shut: a bank of card drawers in the restricted stacks,
 * whose middle one falls open on three brass barrels, and what they shoot is steel nibs on quills; a loop cut in Curwen's masonry, and a crossbow that is run out of
 * the dark of it and draws; an iris of bronze in the basalt that opens on a lens, and slivers of glass; a hole knocked through the sewer's brick, and the smugglers'
 * whaling irons in a rack, each with its line. The volley flies as the simulation flies it, sticks in the wall across the way and trembles, and stays there until the
 * next. Render only.
 */

import * as THREE from 'three';
import { DART_LOOK } from '../../data/trapLooks';
import { TRAP } from '../../data/tuning';
import { flashLight } from '../flashLights';
import { tint } from '../meshKit';
import { scaleRgb, type Rgb } from '../palette';
import { bar, BRASS, BRONZE, chain, CLOTH, cord, DARK, faceted, flat, hewn, IRON, join, lightOf, mesh, METAL, OAK, own, plate, ring, rod, ROPE, RUST, shade, sheetOf, STEEL, STONE, stud, stuff, tube, turned, VERDIGRIS, WOOD, type Geo, type P3 } from './kit';
import type { LiveTrap } from '../../systems/dungeonTraps';
import type { MakeTrap, TrapStage } from './made';
import { treadOf } from './tread';
import { bits, dust, dustOf, glint, sparks } from './trapFx';
import { wallSeat } from './wall';

/** A mouth: how far open it is (0..1), and how far it has kicked back from its last shot (0..1). */
interface Mouth { root: THREE.Object3D; set(open: number, kick: number, time: number): void; drop?(): void }
const VOID = (): THREE.ShaderMaterial => stuff('void', { texture: 'cloth', neutralCloth: true });

/** A round brass barrel along z, from `z0` to `z1`, its bore dark. */
const barrel = (x: number, y: number, z0: number, z1: number, r: number, c: Rgb): [Geo, Geo] => [
  join([turned([[r * 0.7, z0], [r, z0 + 0.01], [r, z1 - 0.03], [r * 1.28, z1 - 0.026], [r * 1.28, z1], [r * 0.72, z1], [r * 0.72, z1 - 0.04]], c, 12).rotateX(Math.PI / 2).translate(x, y, 0)]),
  flat(tint(new THREE.CircleGeometry(r * 0.74, 10).translate(x, y, z1 - 0.035), DARK)),
];

function drawers(mouth: number): Mouth {
  const root = new THREE.Group();
  const [w, h, deep] = [0.66, 0.6, Math.max(0.2, mouth - 0.16)]; // a bank of nine, screwed to the wall
  const [cw, ch] = [(w - 0.09) / 3, (h - 0.1) / 3];
  const oak = (k: number): Rgb => scaleRgb(OAK, 0.82 + 0.3 * own(k, 5));
  const wood: Geo[] = [
    bar(w + 0.08, 0.04, deep + 0.05, 0, h / 2 + 0.02, deep / 2, oak(1)), bar(w + 0.05, 0.035, deep + 0.03, 0, h / 2 - 0.015, deep / 2, oak(2)), bar(w + 0.08, 0.05, deep + 0.05, 0, -h / 2 - 0.025, deep / 2, oak(3)),
    bar(0.03, h, deep, -w / 2 + 0.015, 0, deep / 2, oak(4)), bar(0.03, h, deep, w / 2 - 0.015, 0, deep / 2, oak(5)), bar(0.022, h, deep - 0.005, -cw / 2 - 0.013, 0, deep / 2, oak(6)), bar(0.022, h, deep - 0.005, cw / 2 + 0.013, 0, deep / 2, oak(7)),
    bar(w, 0.022, deep - 0.005, 0, ch / 2 + 0.013, deep / 2, oak(8)), bar(w, 0.022, deep - 0.005, 0, -ch / 2 - 0.013, deep / 2, oak(9)),
  ];
  const brass: Geo[] = [];
  /** A drawer's front with its label's frame, its card and its pull, its middle at (0, 0), its face at z 0. */
  const front = (k: number): { wood: Geo[]; brass: Geo[]; card: Geo[] } => ({
    wood: [bar(cw - 0.008, ch - 0.008, 0.018, 0, 0, -0.009, oak(20 + k), 0.005)],
    brass: [bar(0.1, 0.006, 0.006, 0, 0.055, 0.002, BRASS, 0.001), bar(0.1, 0.006, 0.006, 0, 0.015, 0.002, BRASS, 0.001), bar(0.006, 0.04, 0.006, -0.05, 0.035, 0.002, BRASS, 0.001), bar(0.006, 0.04, 0.006, 0.05, 0.035, 0.002, BRASS, 0.001), tube([[-0.032, -0.03, 0], [-0.028, -0.034, 0.024], [0, -0.042, 0.03], [0.028, -0.034, 0.024], [0.032, -0.03, 0]], 0.0055, BRASS, 6)],
    card: [bar(0.09, 0.034, 0.002, 0, 0.035, 0.0005, scaleRgb([0.74, 0.68, 0.54], 0.8 + 0.25 * own(k, 6)), 0.0004), bar(0.05 + 0.02 * own(k, 7), 0.004, 0.001, -0.006, 0.04, 0.002, [0.12, 0.09, 0.07], 0.0002)],
  });
  const cards: Geo[] = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    if (!i && !j) continue;
    const f = front(i * 3 + j + 5);
    const ajar = own(i * 3 + j, 9) > 0.8 ? 0.02 : 0;
    const [x, y] = [i * (cw + 0.022), j * (ch + 0.022)];
    for (const [to, from] of [[wood, f.wood], [brass, f.brass], [cards, f.card]] as const) to.push(...from.map((q) => q.translate(x, y, deep - 0.006 + ajar)));
  }
  root.add(mesh(join(wood), WOOD()), mesh(join(brass), METAL()), mesh(join(cards), CLOTH()));
  root.add(mesh(flat(tint(new THREE.PlaneGeometry(cw, ch).translate(0, 0, deep - 0.13), DARK)), VOID()));
  const f = front(5); // the one in the middle: hinged at its foot
  const flap = new THREE.Group();
  flap.position.set(0, -ch / 2, deep - 0.004);
  flap.add(mesh(join(f.wood.map((q) => q.translate(0, ch / 2, 0))), WOOD()), mesh(join(f.brass.map((q) => q.translate(0, ch / 2, 0))), METAL()), mesh(join(f.card.map((q) => q.translate(0, ch / 2, 0))), CLOTH()));
  const guns = new THREE.Group();
  const made = [[-0.048, -0.022], [0.048, -0.022], [0, 0.036]].map(([x, y]) => barrel(x!, y!, -0.1, 0.1, 0.026, BRASS));
  guns.add(mesh(join([...made.map((b) => b[0]), bar(0.16, 0.13, 0.03, 0, 0, -0.06, scaleRgb(BRASS, 0.6))]), METAL()), mesh(join(made.map((b) => b[1])), VOID()));
  root.add(flap, guns);
  return {
    root,
    set(open, kick, time) {
      const fall = Math.min(1, open * 1.6);
      flap.rotation.x = 1.92 * fall * fall + (fall >= 1 ? 0.1 * Math.exp(-(open - 0.62) * 9) * Math.sin(open * 40) : 0) + kick * 0.12 * Math.sin(time * 60);
      guns.position.z = deep - 0.16 + 0.12 * Math.max(0, (open - 0.45) / 0.55) - kick * DART_LOOK.recoil;
      guns.visible = open > 0.05;
    },
  };
}

function loophole(mouth: number, s: TrapStage): Mouth {
  const root = new THREE.Group();
  const stone: Rgb = s.kit.tone ? [0.6 * s.kit.tone[0], 0.6 * s.kit.tone[1], 0.6 * s.kit.tone[2]] : [0.54, 0.53, 0.5];
  const deep = Math.max(0.14, mouth - 0.24);
  const [hw, hh, slit] = [0.32, 0.44, 0.085];
  const blocks: Geo[] = [ // two jambs of three stones, a lintel, a sill worn by the tiller
    ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => hewn(hw - 0.09 + (i % 2) * 0.05, 0.27, deep, k * (0.09 + slit * 0.6 + (hw - 0.09 + (i % 2) * 0.05) / 2), -0.28 + i * 0.275, deep / 2 - 0.01, scaleRgb(stone, 0.86 + 0.2 * own(i + k, 2)), { seed: i * 7 + k, cell: 0.09, round: 0.02 }))),
    hewn(0.78, 0.18, deep + 0.03, 0, hh + 0.05, deep / 2, scaleRgb(stone, 0.95), { seed: 31, cell: 0.1, round: 0.025 }), hewn(0.84, 0.13, deep + 0.05, 0, -hh - 0.02, deep / 2, scaleRgb(stone, 0.9), { seed: 32, cell: 0.1, round: 0.03 }),
  ];
  root.add(mesh(join(blocks), STONE()), mesh(flat(tint(new THREE.PlaneGeometry(0.3, 0.86).translate(0, 0, 0.012), DARK)), VOID()));
  const bow = new THREE.Group(); // run out of the dark, its tiller along z, its prod across
  bow.add(mesh(join([bar(0.05, 0.06, 0.4, 0, -0.02, -0.16, scaleRgb(OAK, 0.7)), bar(0.03, 0.02, 0.36, 0, 0.018, -0.15, [0.62, 0.56, 0.44])]), WOOD()), mesh(join([bar(0.075, 0.085, 0.05, 0, -0.015, 0.03, RUST), tube([[0, -0.05, 0.05], [0, -0.13, 0.09], [0, -0.16, 0.05], [0, -0.1, 0.02]], 0.01, RUST, 6)]), METAL()));
  const bolt = mesh(quarrel().translate(0, 0.04, -0.18), WOOD());
  bow.add(bolt);
  const arms = [-1, 1].map((k) => { // each half of the prod bends from its middle: drawn, it stands back
    const arm = new THREE.Group();
    arm.position.set(k * 0.02, 0, 0.035);
    arm.add(mesh(tube([[0, 0, 0], [k * 0.13, 0, 0.018], [k * 0.25, 0, 0.004], [k * 0.3, 0, 0.02]], (t) => 0.017 * (1.1 - 0.55 * t), scaleRgb(STEEL, 0.72), 6), METAL()));
    bow.add(arm);
    return arm;
  });
  const cords = [-1, 1].map(() => { const c = mesh(rod([0, 0, 0], [0, 0, 1], 0.0045, scaleRgb(ROPE, 1.1), 4), CLOTH()); bow.add(c); return c; });
  root.add(bow);
  const tip = new THREE.Vector3();
  const nock = new THREE.Vector3();
  return {
    root,
    set(open, kick) {
      const out = Math.min(1, open * 1.5);
      bow.position.set(0, 0, -0.02 + (deep + 0.05) * out * out * (3 - 2 * out) - kick * DART_LOOK.recoil);
      bow.rotation.x = 0.05 * (1 - out);
      bow.visible = open > 0.02;
      const drawn = kick > 0.02 ? 1 - kick : Math.max(0, (open - 0.4) / 0.6); // loosed, the prod leaps forward and the cord with it
      nock.set(0, 0.03, 0.02 - 0.2 * drawn);
      arms.forEach((a, i) => {
        const k = i ? 1 : -1;
        a.rotation.y = k * (0.12 + 0.42 * drawn);
        tip.set(k * 0.3, 0, 0.02).applyAxisAngle(UP, a.rotation.y).add(a.position);
        const c = cords[i]!;
        c.position.copy(nock);
        c.lookAt(c.parent!.localToWorld(tip.clone()));
        c.scale.z = tip.distanceTo(nock);
      });
      bolt.visible = kick < 0.3 && open > 0.3;
      bolt.position.z = -0.2 * drawn + 0.12;
    },
  };
}
const UP = new THREE.Vector3(0, 1, 0);

function lens(mouth: number): Mouth {
  const root = new THREE.Group();
  const deep = Math.max(0.14, mouth - 0.24);
  const rock: Rgb = [0.3, 0.31, 0.33];
  const eight = ring(0.36, 8, Math.PI / 8, Math.PI / 8 + Math.PI * 2);
  root.add(mesh(join([faceted(plate(eight, deep, rock, [ring(0.215, 24)], 0.03)).translate(0, 0, deep / 2)]), STONE()));
  const old = (t: number): Rgb => { const k = own(Math.floor(t * 30), 3); return k > 0.6 ? scaleRgb(VERDIGRIS, 0.8) : scaleRgb(BRONZE, 0.75 + 0.4 * k); };
  const hoop = (r: number, thick: number, z: number): Geo => tube(Array.from({ length: 25 }, (_, i): P3 => [Math.cos((i / 24) * Math.PI * 2) * r, Math.sin((i / 24) * Math.PI * 2) * r, z]), thick, old, 7, 48);
  root.add(mesh(join([hoop(0.225, 0.026, deep), hoop(0.168, 0.014, deep - 0.012), ...ring(0.29, 8).map(([x, y]) => stud([x, y, deep - 0.004], [0, 0, 1], 0.019, scaleRgb(BRONZE, 0.8)))]), METAL()));
  const leaves = Array.from({ length: 7 }, (_, i) => { // an iris: each leaf turns about a pin on the ring
    const a = (i / 7) * Math.PI * 2;
    const pin = new THREE.Group();
    pin.position.set(Math.cos(a) * 0.185, Math.sin(a) * 0.185, deep - 0.034 + i * 0.0016);
    pin.rotation.z = a;
    const leaf = new THREE.Group();
    leaf.add(mesh(plate([[0.02, -0.02], [0.012, 0.09], [-0.08, 0.13], [-0.19, 0.07], [-0.2, 0.0], [-0.1, -0.03]], 0.004, scaleRgb(BRONZE, 0.62 + 0.25 * own(i, 4)), [], 0.001), METAL()));
    pin.add(leaf);
    root.add(pin);
    return leaf;
  });
  const light = lightOf(0.12, { gloss: [1, 40, 0.6] });
  const glass = turned([[0.17, -0.02], [0.16, 0.004], [0.12, 0.024], [0.06, 0.036], [0, 0.04]], [0.5, 0.72, 0.66], 24).rotateX(Math.PI / 2).translate(0, 0, deep - 0.085);
  shade(glass, (x, y) => { const r = Math.hypot(x, y) / 0.17; return 1.25 - 0.85 * r * r; });
  root.add(mesh(glass, light), mesh(flat(tint(new THREE.CircleGeometry(0.2, 20).translate(0, 0, deep - 0.11), DARK)), VOID()));
  return {
    root,
    set(open, kick, time) {
      for (const leaf of leaves) leaf.rotation.z = -1.12 * Math.min(1, open * 1.35) + 0.03 * kick * Math.sin(time * 70);
      light.uniforms.uEmissive!.value = 0.12 + 0.55 * open + 0.5 * kick;
    },
    drop: () => light.dispose(),
  };
}

function rack(mouth: number): Mouth {
  const root = new THREE.Group();
  const brick: Rgb = [0.46, 0.28, 0.21];
  const deep = Math.max(0.14, mouth - 0.24);
  const bricks: Geo[] = [];
  for (let i = 0; i < 15; i++) { // knocked through from behind: what is left of the courses about the hole
    const a = (i / 15) * Math.PI * 2;
    const [r, k] = [0.31 + 0.05 * own(i, 2), own(i, 3)];
    bricks.push(hewn(0.2 + 0.05 * k, 0.075, 0.06 + 0.07 * own(i, 4), 0, 0, 0, scaleRgb(brick, 0.7 + 0.5 * k), { seed: i, cell: 0.05, round: 0.012, wear: 0.006 }).rotateZ((own(i, 5) - 0.5) * 0.35).rotateY((own(i, 6) - 0.5) * 0.3).translate(Math.cos(a) * r * 1.12, Math.round((Math.sin(a) * r) / 0.085) * 0.085, 0.02));
  }
  root.add(mesh(join(bricks), STONE()), mesh(flat(tint(new THREE.CircleGeometry(0.31, 11).scale(1.12, 0.95, 1).translate(0, 0, 0.012), DARK)), VOID()));
  root.add(mesh(join([bar(0.8, 0.07, 0.07, 0.02, -0.31, deep * 0.5, scaleRgb(OAK, 0.6)), bar(0.06, 0.74, 0.06, -0.34, 0.0, deep * 0.4, scaleRgb(OAK, 0.52)).rotateZ(0.05)]), WOOD())); // ship's timber, nailed across
  const guns = new THREE.Group();
  const made = [[-0.1, -0.05], [0.1, -0.05], [0, 0.11]].map(([x, y]) => barrel(x!, y!, -0.28, 0.08, 0.042, scaleRgb(IRON, 0.8)));
  guns.add(mesh(join([...made.map((b) => b[0]), bar(0.36, 0.035, 0.05, 0, -0.095, -0.02, RUST), tube([[-0.16, -0.06, -0.02], [-0.13, 0.12, -0.02], [0, 0.18, -0.02], [0.13, 0.12, -0.02], [0.16, -0.06, -0.02]], 0.013, RUST, 6)]), METAL()), mesh(join(made.map((b) => b[1])), VOID()));
  const heads = made.map((_, i) => {
    const head = mesh(iron().translate(...([[-0.1, -0.05], [0.1, -0.05], [0, 0.11]][i] as [number, number]), -0.3), METAL());
    guns.add(head);
    return head;
  });
  root.add(guns);
  const coil = Array.from({ length: 60 }, (_, i): P3 => { const a = i * 0.62; return [0.3 + Math.sin(a) * (0.085 + 0.008 * Math.sin(i * 1.7)), -0.52 + Math.cos(a) * 0.13, deep * 0.5 + 0.05 + 0.022 * Math.sin(i * 0.9)]; });
  root.add(mesh(cord(coil, 0.017, scaleRgb(ROPE, 0.8), 60), CLOTH()), mesh(join([chain(0.3, -0.34, deep * 0.5 + 0.05, 0.08, RUST, 0.06, 0.009)]), METAL()));
  let shot = 0;
  let was = 0;
  return {
    root,
    set(open, kick, time) {
      if (open < 0.05) shot = 0;
      if (kick > was + 0.3) shot++;
      was = kick;
      guns.position.set(0, 0.04 - 0.05 * (1 - open), deep - 0.05 + 0.1 * open - kick * DART_LOOK.recoil);
      guns.rotation.set(0.22 * (1 - Math.min(1, open * 1.3)) - 0.06 * kick, 0.02 * Math.sin(time * 40) * kick, 0);
      heads.forEach((h, i) => void (h.visible = i >= shot));
    },
  };
}

/** A quill whose nib is steel: 0.42 m, its point at +z. */
const quill = (): Geo => join([
  tube([[0, 0, -0.2], [0, 0.004, -0.05], [0, 0, 0.12]], 0.0085, [0.78, 0.72, 0.58], 5),
  faceted(tube([[0, 0, 0.1], [0, 0, 0.16], [0, 0, 0.235]], (t) => 0.013 * (1.03 - t), [0.62, 0.64, 0.68], 5, 6)),
  ...[-1, 1].map((k) => sheetOf([[k * 0.006, 0, -0.03], [k * 0.05, 0.006, -0.09], [k * 0.056, 0.004, -0.2], [k * 0.008, 0, -0.25]], [[1.15, 1.12, 1.02], [0.9, 0.87, 0.8]])),
]);
/** A quarrel: 0.44 m, ash and leather and a square iron head. */
function quarrel(): Geo {
  return join([
    rod([0, 0, -0.2], [0, 0, 0.16], 0.0125, [0.9, 0.74, 0.52], 6), faceted(tube([[0, 0, 0.13], [0, 0, 0.17], [0, 0, 0.26]], (t) => (t < 0.4 ? 0.018 + 0.02 * t : 0.026 * (1.02 - t) * 1.66), [0.5, 0.49, 0.48], 4, 6)),
    ...[0, 1, 2].map((k) => sheetOf([[0, 0.012, -0.05], [0, 0.05, -0.12], [0, 0.05, -0.2], [0, 0.012, -0.21]], [[1.05, 0.98, 0.82], [0.8, 0.7, 0.54]]).rotateZ((k * Math.PI * 2) / 3)),
  ]);
}
/** A sliver of glass as long as a forearm. */
const sliver = (): Geo => shade(faceted(tube([[0, 0, -0.24], [0.006, 0, -0.05], [0, 0.004, 0.24]], (t) => 0.026 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.8, [0.66, 0.92, 0.84], 4, 8)), (_x, _y, _z, i) => 0.7 + 0.6 * own(Math.floor(i / 3), 8));
/** A whaling iron: a shank, a barbed head, an eye for its line. */
function iron(): Geo {
  const head = plate([[0, 0.3], [0.055, 0.17], [0.05, 0.15], [0.016, 0.19], [0.014, 0.1], [-0.014, 0.1], [-0.016, 0.19], [-0.05, 0.15], [-0.055, 0.17]], 0.014, [0.85, 0.84, 0.82], [], 0.004).rotateX(Math.PI / 2);
  return join([rod([0, 0, -0.26], [0, 0, 0.13], 0.0135, scaleRgb(RUST, 0.85), 6), head, flat(tint(new THREE.TorusGeometry(0.024, 0.007, 5, 9).rotateY(Math.PI / 2).translate(0, 0, -0.27), RUST))]);
}

const FORMS = {
  panel: { mouth: (m: number) => drawers(m), bolt: quill, of: CLOTH },
  loophole: { mouth: loophole, bolt: quarrel, of: WOOD },
  lens: { mouth: (m: number) => lens(m), bolt: sliver, of: METAL },
  harpoon: { mouth: (m: number) => rack(m), bolt: iron, of: METAL },
} as const;

export const makeDarts: MakeTrap = (l, s) => {
  const { p } = l;
  const form = p.form as keyof typeof FORMS;
  const F = FORMS[form];
  const root = new THREE.Group();
  const seat = wallSeat(l, s);
  const mouth: Mouth = F.mouth(seat.mouth, s);
  seat.mount.add(mouth.root);
  root.add(seat.mount);
  const shine = form === 'lens' ? lightOf(0.3, { gloss: [1, 30, 0.6] }) : null;
  const yaw = Math.atan2(seat.way.x, seat.way.z);
  const geo = F.bolt();
  const line = form === 'harpoon' ? cord([[0, 0, 0], [0, -0.01, 0.35], [0, 0.006, 0.7], [0, 0, 1]], 0.011, scaleRgb(ROPE, 0.85), 26) : null;
  const bolts = Array.from({ length: TRAP.darts.volley }, (_, i) => {
    const body = mesh(geo, shine ?? F.of());
    body.visible = false;
    body.rotation.order = 'YXZ';
    root.add(body);
    const rope = line ? mesh(line, CLOTH()) : null;
    if (rope) {
      rope.visible = false;
      root.add(rope);
    }
    return { body, rope, of: null as LiveTrap['darts'][number] | null, stuck: NaN, x: (own(i, s.seed) - 0.5) * 2 * DART_LOOK.stray, y: (own(i, s.seed + 1) - 0.5) * 2 * DART_LOOK.stray, lean: (own(i, s.seed + 2) - 0.5) * 0.2, last: new THREE.Vector3() };
  });
  const tread = treadOf(l, s);
  const wallDust = dustOf(s.kit.wall);
  const across = Math.hypot(seat.far.x - p.from!.x, seat.far.z - p.from!.z);
  let [open, kick, next] = [0, 0, 0];
  const hole = new THREE.Vector3();
  const seen = new WeakSet<object>();
  mouth.set(0, 0, 0);
  return {
    root,
    step(m) {
      tread.step(m);
      if (m.passed('warn', 0)) for (const b of bolts) { // the last volley's are gone from the wall before the next
        b.body.visible = false;
        b.of = null;
        b.stuck = NaN;
        if (b.rope) b.rope.visible = false;
      }
      const goal = l.state === 'warn' ? Math.min(1, m.warn / DART_LOOK.open) : l.state === 'on' || l.darts.length ? 1 : 0;
      open = goal > open ? goal : Math.max(goal, open - m.dt * 1.1);
      kick = Math.max(0, kick - m.dt * 9);
      if (m.near) for (const q of DART_LOOK.glints) if (m.passed('warn', Math.ceil(q * TRAP.darts.warn))) {
        const at = { x: p.from!.x + seat.way.x * 0.12, y: p.from!.y, z: p.from!.z + seat.way.z * 0.12 };
        glint(s.particles, at, DART_LOOK.glint, form === 'lens' ? [0.6, 0.95, 0.85] : undefined);
        dust(s.particles, at, { n: 3, r: 0.06, out: 0.12, up: -0.1, size: 0.16, alpha: 0.35, life: 1, sink: 0.4, color: wallDust, caught: 0.4, way: { x: seat.way.x * 0.5, y: 0, z: seat.way.z * 0.5 } });
      }
      for (const d of l.darts) {
        if (seen.has(d)) continue;
        seen.add(d);
        const b = bolts[next++ % bolts.length]!;
        b.of = d;
        b.stuck = NaN;
        b.last.set(0, 0, 0);
        b.body.visible = true;
        kick = 1;
        if (m.near) {
          const at = p.from!;
          s.felt(at, 0.012, 5);
          if (form === 'lens') flashLight(at, [0.55, 0.95, 0.85], 0.7, 4, 0.16);
          else dust(s.particles, { x: at.x, y: at.y - 0.05, z: at.z }, { n: form === 'harpoon' ? 4 : 2, r: 0.05, out: 0.25, up: 0.12, size: 0.16, alpha: 0.22, life: 0.9, color: [0.3, 0.29, 0.28], way: { x: seat.way.x * 1.4, y: 0, z: seat.way.z * 1.4 } });
        }
      }
      for (const b of bolts) {
        if (!b.body.visible) continue;
        const [ox, oz] = [seat.way.z * b.x, -seat.way.x * b.x];
        if (b.of && l.darts.includes(b.of)) {
          const { pos } = b.of;
          if (m.near && Number.isFinite(b.last.x) && b.last.lengthSq()) for (const k of [0.125, 0.375, 0.625, 0.875]) { // the air it has parted
            dust(s.particles, { x: b.last.x + (pos.x - b.last.x) * k + ox - seat.way.x * 0.3, y: pos.y + b.y - 0.06, z: b.last.z + (pos.z - b.last.z) * k + oz - seat.way.z * 0.3 }, { n: 1, r: 0.01, out: 0.05, up: 0.02, size: DART_LOOK.wake, grow: 1.3, alpha: 0.6, life: 0.3, sink: 0, color: [0.62, 0.61, 0.58], caught: DART_LOOK.caught });
          }
          b.last.set(pos.x, pos.y, pos.z);
          b.body.position.set(pos.x + ox - p.at.x, pos.y + b.y - p.at.y, pos.z + oz - p.at.z);
          b.body.rotation.set(0, yaw, form === 'harpoon' ? 0 : m.time * 24);
        } else if (b.of) { // it has come to the end of its flight: in the wall, or in somebody
          const gone = Math.hypot(b.last.x - p.from!.x, b.last.z - p.from!.z);
          b.of = null;
          if (gone < across - 0.95) b.body.visible = false;
          else {
            b.stuck = 0;
            b.body.position.set(seat.far.x + ox - seat.way.x * 0.2 - p.at.x, seat.far.y + b.y - p.at.y, seat.far.z + oz - seat.way.z * 0.2 - p.at.z);
            if (m.near) {
              const at = { x: seat.far.x + ox - seat.way.x * 0.05, y: seat.far.y + b.y, z: seat.far.z + oz - seat.way.z * 0.05 };
              const back = { x: -seat.way.x * 0.9, y: 0, z: -seat.way.z * 0.9 };
              dust(s.particles, at, { n: 3, r: 0.05, out: 0.35, up: 0.2, size: 0.18, alpha: 0.32, color: wallDust, way: back });
              bits(s.particles, at, { n: 7, r: 0.03, out: 0.7, up: 1.1, size: 0.028, long: ['wood', 'panel', 'boards'].includes(s.kit.wall), color: form === 'lens' ? [0.66, 0.9, 0.84] : wallDust, other: scaleRgb(wallDust, 0.6), way: back });
              if (form === 'harpoon' || form === 'loophole') sparks(s.particles, at, 5, 2.4, back);
            }
          }
        }
        if (!Number.isNaN(b.stuck)) {
          b.stuck += m.dt;
          const shake = b.stuck < DART_LOOK.tremble * 2 ? 0.16 * Math.exp((-b.stuck / DART_LOOK.tremble) * 4) * Math.sin(b.stuck * 130) : 0;
          b.body.rotation.set(b.lean + shake, yaw + b.lean * 0.7, 0);
        }
        if (b.rope) { // its line runs after it, is paid out, and is hauled in again when the rack goes back
          b.rope.visible = b.body.visible && (Number.isNaN(b.stuck) || open > 0.05);
          hole.set(p.from!.x - seat.way.x * 0.05 - p.at.x, p.from!.y - 0.02 - p.at.y, p.from!.z - seat.way.z * 0.05 - p.at.z);
          b.rope.position.copy(hole);
          b.rope.scale.set(1, 1, hole.distanceTo(b.body.position));
          b.rope.rotation.set(0, yaw, 0);
        }
      }
      if (shine) shine.uniforms.uEmissive!.value = l.darts.length ? 0.5 : 0.18;
      mouth.set(open, kick, m.time);
    },
    drop: () => { mouth.drop?.(); shine?.dispose(); },
  };
};
