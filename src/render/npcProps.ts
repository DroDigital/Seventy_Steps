/**
 * What the people hold and sit on while they do what they do (round 39; data/npcActs.ts): a book, a notebook and
 * pen, a pipe with its ember, a bottle, a knife and a stick, a chart, a sword across the knees and a cloth, a coil
 * of rope, a silver key, a vial, a watch; and, for those who sit, the crate or stump under them. Built into a
 * figure for the act of its own person only, and shown only while they are at it. Render only.
 */

import * as THREE from 'three';
import { isPostLean, type ActKind, type Post } from '../data/npcActs';
import { bevel } from './bodyKit';
import { part, type Figure } from './figures';
import { box } from './meshKit';
import { ANOMALY, BASE, mixRgb, scaleRgb as shade, type Rgb } from './palette';
import { MODEL_LOD } from './models/modelSwitch';
import { readerChair, SEAT_SETBACK, seatOf, teaTable } from './npcFurniture';
import {
  bottle,
  brass,
  briar,
  chart,
  disc,
  hide,
  hoop,
  ink,
  iron,
  join,
  ledger,
  maroon,
  paper,
  pocketWatch,
  silver,
  silverKey,
  spun,
  strand,
  stud,
  volume,
} from './propCraft';

const EMBER: Rgb = [1, 0.37, 0.09];
const BOTTLE = mixRgb(ANOMALY.green, ink, 0.72);
const smoking = [
  { hand: 'R', geo: briar },
  {
    hand: 'R',
    glow: 1,
    geo: () =>
      join([
        disc(0.018, 0.004, shade(EMBER, 0.64)).translate(0, 0.05, 0.148),
        stud(0.006, EMBER, 0.006, 0.052, 0.15),
        stud(0.005, EMBER, -0.008, 0.052, 0.144),
      ]),
  },
] as const;

/** Held pieces stay in the original wrist frames. Glowing details have their own material. */
const HELD: Readonly<Record<ActKind, readonly { hand: 'R' | 'L'; geo: () => THREE.BufferGeometry; glow?: number }[]>> = {
  read: [{ hand: 'R', geo: ledger }],
  write: [
    {
      hand: 'L',
      geo: () =>
        join([
          volume(0.139, 0.028, 0.176, hide)
            .rotateX(Math.PI / 2)
            .translate(0, -0.08, 0.05),
          box(0.117, 0.16, 0.003, 0, -0.08, 0.066, paper),
          ...Array.from({ length: 10 }, (_, i) => box(0.083 + 0.014 * Math.sin(i), 0.002, 0.001, 0, -0.021 - i * 0.012, 0.068, iron)),
          box(0.003, 0.149, 0.001, -0.043, -0.08, 0.068, maroon),
        ]),
    },
    {
      hand: 'R',
      geo: () =>
        join([
          disc(0.006, 0.204, ink).translate(0, -0.022, 0.03),
          spun(
            [
              [0, -0.148],
              [0.006, -0.126],
              [0.006, -0.117],
              [0, -0.117],
            ],
            brass,
            6,
          ).translate(0, 0, 0.03),
          disc(0.007, 0.006, brass).translate(0, 0.067, 0.03),
          box(0.002, 0.041, 0.003, 0.006, 0.056, 0.03, brass),
        ]),
    },
  ],
  smoke: smoking,
  lounge: smoking,
  shoulder: smoking,
  gaze: [],
  drink: [{ hand: 'R', geo: () => bottle(BOTTLE, true) }],
  whittle: [
    {
      hand: 'R',
      geo: () =>
        join([
          bevel(0.022, 0.082, 0.022, 0, 0, 0.03, hide, 0.005),
          box(0.006, 0.096, 0.022, 0, -0.086, 0.03, silver),
          box(0.007, 0.067, 0.005, 0, -0.077, 0.042, iron),
          disc(0.012, 0.006, brass).translate(0, -0.036, 0.03),
          stud(0.004, brass, 0.01, 0.024, 0.03),
        ]),
    },
    {
      hand: 'L',
      geo: () =>
        spun(
          [
            [0, -0.271],
            [0.014, -0.235],
            [0.011, -0.21],
            [0.015, -0.191],
            [0.012, -0.08],
            [0.017, -0.064],
            [0.014, 0.028],
            [0, 0.029],
          ],
          shade(hide, 1.56),
          7,
        ).translate(0, 0, 0.04),
    },
  ],
  map: [{ hand: 'L', geo: chart }],
  polish: [
    {
      hand: 'R',
      geo: () =>
        join([
          bevel(0.073, 0.064, 0.03, 0, -0.029, 0.03, hide, 0.006),
          box(0.066, 0.008, 0.02, 0, -0.063, 0.026, maroon),
          box(0.02, 0.04, 0.021, 0.029, -0.05, 0.03, shade(hide, 1.3)).rotateZ(0.27),
        ]),
    },
  ],
  mend: [],
  brood: [],
  key: [{ hand: 'L', glow: 0.4, geo: silverKey }],
  vial: [{ hand: 'R', glow: 0.5, geo: () => bottle(ANOMALY.green).scale(0.47, 0.47, 0.47) }],
  watch: [{ hand: 'R', geo: pocketWatch }],
  lean: [],
};

const LAP: Partial<Record<ActKind, () => THREE.BufferGeometry>> = {
  polish: () =>
    join([
      bevel(0.86, 0.012, 0.045, 0, 0, 0, silver, 0.004),
      box(0.72, 0.003, 0.006, 0, 0.006, 0, iron),
      bevel(0.03, 0.017, 0.16, -0.44, 0, 0, brass, 0.006),
      hoop(0.048, 0.005, brass)
        .rotateX(Math.PI / 2)
        .translate(-0.471, 0, 0),
      box(0.1, 0.03, 0.03, -0.5, 0, 0, hide),
      stud(0.022, brass, -0.557, 0, 0),
      ...Array.from({ length: 6 }, (_, i) =>
        disc(0.018, 0.004, i % 2 ? iron : brass)
          .rotateZ(Math.PI / 2)
          .translate(-0.47 - 0.014 * i, 0, 0),
      ),
    ]),
  mend: () => {
    const hemp = mixRgb(BASE.bone, BASE.rust, 0.53);
    const g = [
      strand(
        [
          [0.114, 0, 0],
          [0.128, 0.01, 0.12],
          [0.107, -0.048, 0.19],
          [0.11, -0.206, 0.21],
        ],
        0.011,
        hemp,
      ),
    ];
    for (let i = 0; i < 6; i++)
      g.push(
        hoop(0.063 + (i % 3) * 0.024, 0.012, shade(hemp, 1 - 0.08 * (i % 3)), 16)
          .rotateX(Math.PI / 2)
          .translate(0, 0.026 * Math.floor(i / 3), 0),
      );
    return join(g);
  },
};

export interface Props {
  leaf?: THREE.Mesh;
  line?: THREE.Mesh[];
  seat: THREE.Object3D | null;
  lap: THREE.Object3D | null;
  held: THREE.Object3D[];
}
const made = new WeakMap<Figure, Props>();
export const actProps = (f: Figure) => made.get(f);

/** A reader's corner: an armchair of dark wood with a worn cushion, and a small round table at its side with a few books and a cup. Standing about the seat's own centre, facing +z, as the figure does. */
function chairSet(f: Figure): THREE.Group {
  const g = new THREE.Group();
  for (const [build, x] of [
    [readerChair, 0],
    [teaTable, -0.92],
  ] as const) {
    const levels = new THREE.LOD();
    const far = part(f, levels, build(true), x === 0 ? 'wood' : 'cloth');
    if (f.skin?.fitted) {
      levels.addLevel(new THREE.Mesh(build(false), far.material), 0);
      far.visible = false;
    }
    levels.addLevel(far, f.skin?.fitted ? MODEL_LOD[0] : 0);
    levels.position.set(x, 0, x === 0 ? 0 : -0.05);
    g.add(levels);
  }
  f.root.add(g);
  return g;
}

/** Builds what `kind` holds and sits on into `f`, out of sight till they are at it; for one with a place of their own, the chair set or the pipe's markers. */
export function addProps(f: Figure, kind: ActKind, seated: boolean, post?: Post): void {
  const p: Props = { seat: null, lap: null, held: [] };
  if (post?.fixture === 'chair') {
    f.fixture = chairSet(f);
    seated = false; // the chair is the world's, not the figure's
  }
  if (isPostLean(kind)) {
    f.pipe = new THREE.Object3D(); // the bowl's top, in the right hand's own frame
    f.pipe.position.set(0, 0.053, 0.148);
    f.mouth = new THREE.Object3D();
    f.mouth.position.set(0, 0.127, 0.135);
    f.head.add(f.mouth);
  }
  for (const h of HELD[kind]) {
    const mesh = part(f, h.hand === 'R' ? f.handR : f.handL, h.geo(), 'cloth', h.glow ?? 0);
    mesh.visible = false;
    p.held.push(mesh);
  }
  if (isPostLean(kind)) p.held[0].add(f.pipe!);
  if (kind === 'read') {
    const paperLeaf = [box(0.112, 0.162, 0.001, 0.056, 0, 0, paper)];
    for (let i = 0; i < 8; i++) paperLeaf.push(box(i === 7 ? 0.052 : 0.08, 0.003, 0.002, 0.058, 0.048 - 0.013 * i, 0, hide));
    p.leaf = part(f, p.held[0], join(paperLeaf), 'cloth');
    p.leaf.position.set(0.1, -0.06, 0.089);
  }
  if (kind === 'mend') {
    const hemp = mixRgb(BASE.bone, BASE.rust, 0.53);
    p.line = Array.from({ length: 3 }, () => part(f, f.torso, disc(0.009, 1, hemp, 6), 'cloth'));
    for (const piece of p.line) piece.visible = false;
  }
  if (seated) {
    p.seat = part(f, f.root, seatOf(kind), 'wood');
    p.seat.position.set(0, 0, -0.1 - SEAT_SETBACK);
    p.seat.visible = false;
  }
  const lap = LAP[kind];
  if (lap) {
    p.lap = part(f, f.body, lap(), 'cloth');
    p.lap.position.set(0, 0.1, 0.28);
    p.lap.visible = false;
  }
  made.set(f, p);
}

/** Shows or hides what they hold and sit on. */
export function showProps(f: Figure, on: boolean): void {
  const p = made.get(f);
  if (!p) return;
  if (p.seat) p.seat.visible = on;
  if (p.lap) p.lap.visible = on;
  for (const mesh of p.held) mesh.visible = on;
  if (p.line) for (const mesh of p.line) mesh.visible = on;
  if (f.loose?.cane && !on) {
    f.loose.cane.position.setScalar(0);
    f.loose.cane.scale.y = 1;
    f.loose.cane.quaternion.identity();
  }
  if (f.loose?.pipe && !on) f.loose.pipe.visible = true;
}
