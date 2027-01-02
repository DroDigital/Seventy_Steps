/**
 * The tall man's body (2027-01-02; docs/THE_TALL_MAN.md "How he stands and moves"): the investigator's own, whole, and the coat on it, to the last seam, for he took some trouble over that coat.
 * Made anew from public/people/investigator.s7m when he is first wanted, so there is one coat in the game and not two:
 *  - what the investigator carries is not on him (the satchel and its strap, the holster, the oil's loop, the lantern's iron), nor the scarf;
 *  - he has done the coat up. Over the open lapels goes the front as it is buttoned across (`FRONT`), cut from the coat's own cloth, and inside the collar that is turned up a second one
 *    stands closed to his chin (`THROAT`);
 *  - he is leaner at the same length of bone: narrower in the shoulder and at the waist, in the sleeve and the leg. He is drawn a tenth larger than that (tallManFigure.ts), so his head,
 *    his hands and his boots are made smaller by as much, and stay a grown man's;
 *  - the hat is pressed down in front and its brim is wider, and under it lies its shade, on his eyes and down to his lip: painted, for the lantern that lights him hangs lower than any brim;
 *  - all of it is darker, cleaner and better kept: wool, felt and leather. What one sees of himself is left as it is.
 * The page's texels for the new cloth lie where the satchel's and bare page were. Pure of the scene: a model in, a model out.
 */

import * as THREE from 'three';
import { formTexture } from './playerBody';
import type { CreatureModel, ModelBone, ModelLod, ModelPage } from './models/modelFormat';

/** The file's parts (tools/player/body/build.py `PIECES`). */
const PART = { head: 0, upper: 1, legR: 2, legL: 3, gloveR: 5, gloveL: 6, liningR: 9, liningL: 10, gear: 13 } as const;

/** How he is cut from the other, by what of the bone's own measure is left. `small`: head, hands, boots. */
export const HIS_CUT = { tall: 1.1, small: 0.925, girth: 0.92, deep: 0.94, shoulder: 0.94, arm: 0.93, leg: 0.93, hips: 0.95 } as const;
const SPINE = 0.045; // metres ahead of the joints' line that the middle of his trunk lies

/** Where the new cloth lies on the page: texels from its lower left corner. */
const CLOTH = { front: { x: 3, y: 286, w: 150, h: 122 }, throat: { x: 3, y: 527, w: 112, h: 84 } } as const;

interface Turned extends ModelBone {
  turn: readonly [number, number, number, number];
}
type Three = [number, number, number];
/** Work that is done a little at a time, with whatever it comes to at its end. */
type Steps<T> = Generator<void, T, void>;

const { clamp, lerp, smoothstep } = THREE.MathUtils;

/* The page. */

/** What each texel is of: 1 wool, 2 what is sewn or buckled on it, by its colour, 3 breeches and boots, 4 gloves, 5 felt, 6 lining. 0: himself, or nothing. */
function* claims(level: ModelLod, size: number, hat: (v: number) => boolean): Steps<Uint8Array> {
  const out = new Uint8Array(size * size);
  const of = (v: number, part: number): number => {
    if (part === PART.head) return hat(v) ? 5 : 0;
    if (part === PART.legR || part === PART.legL || part === 4) return 3;
    if (part === PART.gloveR || part === PART.gloveL) return 4;
    return part === PART.liningR || part === PART.liningL ? 6 : 1;
  };
  for (let i = 0; i < level.index.length; i += 3) {
    if (i % 1500 === 0) yield;
    const [a, b, c] = [level.index[i], level.index[i + 1], level.index[i + 2]];
    const part = level.part[a];
    if (part >= PART.gear) continue;
    const is = of(a, part);
    if (!is) continue;
    const u = [a, b, c].map((v) => (level.uv[2 * v] / 65535) * size), w = [a, b, c].map((v) => (level.uv[2 * v + 1] / 65535) * size);
    const area = (u[1] - u[0]) * (w[2] - w[0]) - (w[1] - w[0]) * (u[2] - u[0]);
    if (!area) continue;
    const sides = [0, 1, 2].map((k) => {
      const j = (k + 1) % 3, long = Math.hypot(u[j] - u[k], w[j] - w[k]) || 1;
      return { x: u[k], y: w[k], dx: ((u[j] - u[k]) * Math.sign(area)) / long, dy: ((w[j] - w[k]) * Math.sign(area)) / long };
    });
    const [x0, x1] = [Math.max(0, Math.floor(Math.min(...u)) - 2), Math.min(size, Math.ceil(Math.max(...u)) + 2)];
    const [y0, y1] = [Math.max(0, Math.floor(Math.min(...w)) - 2), Math.min(size, Math.ceil(Math.max(...w)) + 2)];
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        let most = Infinity; // texels inside the nearest side
        for (const s of sides) most = Math.min(most, s.dx * (y + 0.5 - s.y) - s.dy * (x + 0.5 - s.x));
        if (most > -1.6 && (most > 0 || !out[y * size + x])) out[y * size + x] = is; // (and the seam about it, which its neighbours' mips read)
      }
  }
  return out;
}

/** Wool, felt and leather as he keeps them. */
function kept(is: number, r: number, g: number, b: number): Three {
  const grey = 0.3 * r + 0.59 * g + 0.11 * b;
  const hued = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(1, Math.max(r, g, b));
  const dark = (k: number, warm: number): Three => [grey * k * (1 + warm), grey * k, grey * k * (1 - 0.6 * warm)];
  if (is === 1 && hued > 0.34) return grey > 118 ? [r * 0.5, g * 0.5, b * 0.62] : dark(0.4, 0.14); // (the buttons, and the belt)
  if (is === 1) return dark(0.64, 0.02); // (half a wool's own light was lost in a barn by night, and he with it)
  if (is === 3) return hued > 0.38 ? dark(0.5, 0.06) : dark(0.54, 0.03);
  if (is === 4) return dark(0.66, 0.08);
  if (is === 5) return dark(0.62, 0.05);
  return [r * 0.62, g * 0.62, b * 0.7];
}

/* The coat as it is done up. */

/** The front: from the overlap above the belt to the collar's root, and out over both lapels; for a height, how far it goes to his right and to his left (`x`, metres; his left is +x). */
const FRONT = {
  low: 1.192,
  high: 1.572,
  right: [[1.192, -0.094], [1.222, -0.1], [1.3, -0.118], [1.38, -0.15], [1.44, -0.176], [1.5, -0.176], [1.54, -0.13], [1.572, -0.092]],
  left: [[1.192, 0.112], [1.222, 0.118], [1.3, 0.13], [1.38, 0.152], [1.44, 0.172], [1.5, 0.17], [1.54, 0.128], [1.572, 0.092]],
  edge: [[1.2, -0.083], [1.3, -0.079], [1.42, -0.084], [1.5, -0.088], [1.572, -0.07]], // where it ends, done up over the other half
  buttons: { middle: 0.0115, apart: 0.066, wider: 0.0055, at: [1.345, 1.425, 1.502] },
  over: 0.006, // metres it lies over what is beneath
} as const;
const along = (rows: readonly (readonly [number, number])[], y: number): number => {
  let i = 0;
  while (i < rows.length - 2 && y > rows[i + 1][0]) i++;
  return lerp(rows[i][1], rows[i + 1][1], clamp((y - rows[i][0]) / (rows[i + 1][0] - rows[i][0]), 0, 1));
};

/** Inside the collar that is turned up, one that is closed: its foot, and its upper edge before him and behind. */
const THROAT = { foot: 1.53, before: 1.608, behind: 1.65, middle: 0.02, wide: 0.076, deep: 0.09, back: 0.07 } as const;

interface Sheet {
  at: Float32Array;
  normal: Float32Array;
  uv: Float32Array; // 0 to 1 on its own piece of the page
  ao: Float32Array;
  index: number[];
}

/** How far forward the cloth of his chest stands: `lies` as it lies buttoned, and `is` as the other wears it. */
interface Chest {
  lies(x: number, y: number): number;
  is(x: number, y: number): number;
}
const BELT = 1.208; // metres: above it there is none of the belt

/** ...over a grid of `STEP` metres, with the scarf's place filled from what is about it. */
const STEP = 0.006;
const FIELD = { x: -0.24, y: 1.17, w: 81, h: 75 } as const;
function* chestOf(level: ModelLod, scarf: (i: number) => boolean): Steps<Chest> {
  const { w, h } = FIELD;
  const z = new Float32Array(w * h).fill(NaN);
  const p = (v: number): Three => [(level.pos[3 * v] - FIELD.x) / STEP, (level.pos[3 * v + 1] - FIELD.y) / STEP, level.pos[3 * v + 2]];
  for (let i = 0; i < level.index.length; i += 3) {
    if (level.part[level.index[i]] !== PART.upper || scarf(i)) continue;
    const [a, b, c] = [p(level.index[i]), p(level.index[i + 1]), p(level.index[i + 2])];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (area <= 0 || Math.min(a[1], b[1], c[1]) * STEP + FIELD.y < BELT) continue; // (it looks behind him, or is the belt)
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(h - 1, Math.max(a[1], b[1], c[1])); y++)
      for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(w - 1, Math.max(a[0], b[0], c[0])); x++) {
        const kb = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area, kc = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area;
        if (kb < 0 || kc < 0 || kb + kc > 1) continue;
        const at = a[2] * (1 - kb - kc) + b[2] * kb + c[2] * kc;
        if (!(z[y * w + x] >= at)) z[y * w + x] = at;
      }
  }
  // what is open is drawn in from its edges, and then all of it lies as wool does over a shirt-front: in one sweep
  const open = z.map((v) => (Number.isNaN(v) ? 1 : 0));
  for (let i = 0; i < z.length; i++) if (open[i]) z[i] = 0.1;
  const next = z.slice(), raw = z.slice();
  const about = (x: number, y: number, of = z): number => of[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
  for (let round = 0; round < 260; round++) {
    if (round % 12 === 0) yield;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (open[i] || round < 34) next[i] = lerp(z[i], (about(x - 1, y) + about(x + 1, y) + about(x, y - 1) + about(x, y + 1)) / 4, open[i] ? 1 : 0.8);
      }
    z.set(next);
  }
  for (let i = 0; i < raw.length; i++) if (open[i]) raw[i] = z[i];
  const read = (of: Float32Array<ArrayBuffer>) => (x: number, y: number): number => {
    const [u, v] = [clamp((x - FIELD.x) / STEP, 0, w - 1.001), clamp((Math.max(y, BELT + 0.006) - FIELD.y) / STEP, 0, h - 1.001)];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    return lerp(lerp(about(i, j, of), about(i + 1, j, of), u - i), lerp(about(i, j + 1, of), about(i + 1, j + 1, of), u - i), v - j);
  };
  return { lies: read(z), is: read(raw) };
}

/** Where the front is at a point of it: at its sides it goes in under the cloth that is there, below it goes in under the belt, and it has a step where its edge lies over the other half. */
function frontAt(chest: Chest, x: number, y: number): number {
  const inside = Math.min(x - along(FRONT.right, y), along(FRONT.left, y) - x);
  const lap = smoothstep(x - along(FRONT.edge, y), -0.0035, 0.001) * 0.0055;
  let fold = 0; // where the buttons draw it
  for (const b of FRONT.buttons.at) fold += 0.0022 * Math.exp(-(((y - b) / 0.016) ** 2)) * Math.cos(clamp((x - FRONT.buttons.middle) / 0.075, -1, 1) * Math.PI);
  const is = chest.is(x, y);
  const z = lerp(is - 0.004, chest.lies(x, y) + FRONT.over + lap - fold, smoothstep(inside, 0.004, 0.034));
  return Math.max(z, lerp(is - 0.004, is + 0.0015, smoothstep(inside, 0.006, 0.013))) - 0.006 * (1 - smoothstep(y, FRONT.low, FRONT.low + 0.016));
}

function front(chest: Chest, across: number, up: number): Sheet {
  const s: Sheet = { at: new Float32Array(3 * (across + 1) * (up + 1)), normal: new Float32Array(3 * (across + 1) * (up + 1)), uv: new Float32Array(2 * (across + 1) * (up + 1)), ao: new Float32Array((across + 1) * (up + 1)), index: [] };
  const z = (x: number, y: number): number => frontAt(chest, x, y);
  for (let j = 0, v = 0; j <= up; j++)
    for (let i = 0; i <= across; i++, v++) {
      const y = lerp(FRONT.low, FRONT.high, j / up);
      const [r, l, e] = [along(FRONT.right, y), along(FRONT.left, y), along(FRONT.edge, y)];
      const u = i / across, turn = 0.2; // (its edge lies along a line of points, and the next are close by it)
      const x = u < turn ? lerp(r, e - 0.0035, u / turn) : lerp(e + 0.001, l, (u - turn) / (1 - turn));
      s.at.set([x, y, z(x, y)], 3 * v);
      const d = 0.004;
      const n = new THREE.Vector3(z(x - d, y) - z(x + d, y), z(x, y - d) - z(x, y + d), 2 * d).normalize();
      n.toArray(s.normal, 3 * v);
      s.uv.set([(x + 0.18) / 0.36, j / up], 2 * v);
      s.ao[v] = 1;
      if (i < across && j < up) s.index.push(v, v + 1, v + across + 1, v + 1, v + across + 2, v + across + 1);
    }
  return s;
}

/** A button's low dome, and where its picture is taken from. */
function buttons(chest: Chest, sides: number): Sheet {
  const s: { at: number[]; normal: number[]; uv: number[]; index: number[] } = { at: [], normal: [], uv: [], index: [] };
  FRONT.buttons.at.forEach((y, row) => {
    for (const side of [-1, 1]) {
      const x = FRONT.buttons.middle + side * (FRONT.buttons.apart + FRONT.buttons.wider * (row + 1));
      const z = frontAt(chest, x, y), lies = chest.lies;
      const n = new THREE.Vector3(lies(x - 0.01, y) - lies(x + 0.01, y), lies(x, y - 0.01) - lies(x, y + 0.01), 0.02).normalize();
      const a = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(), b = new THREE.Vector3().crossVectors(n, a);
      const first = s.at.length / 3;
      const put = (r: number, out: number, k: number): void => {
        const t = (k / sides) * Math.PI * 2;
        const way = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t));
        s.at.push(...new THREE.Vector3(x, y, z).addScaledVector(way, r).addScaledVector(n, out).toArray());
        s.normal.push(...way.clone().multiplyScalar(r / 0.0115).addScaledVector(n, 1.1).normalize().toArray());
        s.uv.push(0.5 + (Math.cos(t) * r) / 0.026, 0.5 + (Math.sin(t) * r) / 0.026);
      };
      for (let k = 0; k < sides; k++) put(0.0118, -0.001, k);
      for (let k = 0; k < sides; k++) put(0.0098, 0.0042, k);
      put(0, 0.0056, 0);
      for (let k = 0; k < sides; k++) {
        const [i, j] = [first + k, first + ((k + 1) % sides)];
        s.index.push(i, j, i + sides, j, j + sides, i + sides, i + sides, j + sides, first + 2 * sides);
      }
    }
  });
  return { at: Float32Array.from(s.at), normal: Float32Array.from(s.normal), uv: Float32Array.from(s.uv), ao: new Float32Array(s.at.length / 3).fill(1), index: s.index };
}

/** The closed collar about his neck: a wall that leans out a little, a turned edge, and what of its inside one sees from above, in the dark. */
function throat(sides: number, rows: number): Sheet {
  const { middle, wide, deep, back } = THROAT;
  const rings = rows + 3;
  const s: Sheet = { at: new Float32Array(3 * (sides + 1) * rings), normal: new Float32Array(3 * (sides + 1) * rings), uv: new Float32Array(2 * (sides + 1) * rings), ao: new Float32Array((sides + 1) * rings), index: [] };
  for (let k = 0, v = 0; k < rings; k++)
    for (let i = 0; i <= sides; i++, v++) {
      const t = (i / sides) * 2 * Math.PI - Math.PI; // (its seam is behind him)
      const before = 0.5 + 0.5 * Math.cos(t);
      const top = lerp(THROAT.behind, THROAT.before, smoothstep(before, 0.25, 1));
      const wall = Math.min(1, k / rows);
      const r = k <= rows ? 1 + 0.05 * wall * wall : k === rows + 1 ? 1.01 : 0.86;
      const y = k <= rows ? lerp(THROAT.foot, top, wall) : k === rows + 1 ? top + 0.0015 : top - 0.016;
      s.at.set([Math.sin(t) * r * wide, y, middle + Math.cos(t) * r * (Math.cos(t) > 0 ? deep : back)], 3 * v);
      const n = k <= rows ? new THREE.Vector3(Math.sin(t), -0.12 + (k === rows ? 0.7 : 0), Math.cos(t)) : k === rows + 1 ? new THREE.Vector3(Math.sin(t) * 0.1, 1, Math.cos(t) * 0.1) : new THREE.Vector3(-Math.sin(t), 0.5, -Math.cos(t));
      n.normalize().toArray(s.normal, 3 * v);
      s.uv.set([i / sides, Math.min(1, wall * 0.94 + (k > rows ? 0.03 * (k - rows) : 0))], 2 * v);
      s.ao[v] = k > rows + 1 ? 0.12 : lerp(0.5, 1, smoothstep(wall, 0, 0.5)) * lerp(0.62, 1, before);
      if (i < sides && k < rings - 1) s.index.push(v, v + 1, v + sides + 1, v + 1, v + sides + 2, v + sides + 1);
    }
  return s;
}

/* All of it. */

const quaternion = (b: Turned): THREE.Quaternion => new THREE.Quaternion(...b.turn);

/** What becomes of a place that goes with each bone. */
function cuts(bones: readonly Turned[]): THREE.Matrix4[] {
  const at = (name: string): THREE.Vector3 => new THREE.Vector3(...bones.find((b) => b.name === name)!.at);
  const about = (c: THREE.Vector3, turn: THREE.Quaternion, s: THREE.Vector3): THREE.Matrix4 => {
    const back = new THREE.Matrix4().compose(c, turn, new THREE.Vector3(1, 1, 1)).invert();
    return new THREE.Matrix4().compose(c, turn, s).multiply(back);
  };
  const [none, { small, girth, deep, shoulder, arm, leg, hips }] = [new THREE.Quaternion(), HIS_CUT];
  const trunk = about(new THREE.Vector3(0, 0, SPINE), none, new THREE.Vector3(girth, 1, deep));
  const head = about(at('head'), none, new THREE.Vector3(small, small, small));
  const side = (s: 'R' | 'L'): Record<string, THREE.Matrix4> => {
    const go = new THREE.Matrix4().makeTranslation(at(`arm${s}`).x * (shoulder - 1), 0, 0), legs = new THREE.Matrix4().makeTranslation(at(`leg${s}`).x * (hips - 1), 0, 0);
    const limb = (name: string): THREE.Matrix4 => go.clone().multiply(about(at(name), quaternion(bones.find((b) => b.name === name)!), new THREE.Vector3(arm, 1, arm)));
    const [ankle, hip] = [at(`foot${s}`), at(`leg${s}`)];
    return {
      clav: about(new THREE.Vector3(0, at(`clav${s}`).y, SPINE), none, new THREE.Vector3(shoulder, 1, deep)),
      shoulder: go.clone().multiply(about(at(`arm${s}`), none, new THREE.Vector3(0.97, 1, deep))),
      arm: limb(`arm${s}`),
      fore: limb(`elbow${s}`),
      hand: go.clone().multiply(about(at(`hand${s}`), none, new THREE.Vector3(small, small, small))),
      leg: legs.clone().multiply(about(hip, none, new THREE.Vector3(leg, 1, leg))),
      shin: legs.clone().multiply(about(at(`knee${s}`), none, new THREE.Vector3(leg, 1, leg))),
      foot: legs.clone().multiply(about(new THREE.Vector3(ankle.x, 0, ankle.z), none, new THREE.Vector3(small, 1, small))),
    };
  };
  const both = { R: side('R'), L: side('L') };
  return bones.map(({ name }) => {
    if (name === 'head' || name === 'hat') return head;
    const s = name.match(/^(clav|arm|elbow|hand|leg|knee|foot|toe|shoulder|upper|forearm|palm|thumbBase|index|middle|ring|little|thumb)([RL])\d?$/);
    if (!s) return trunk;
    const of = both[s[2] as 'R' | 'L'];
    switch (s[1]) {
      case 'clav': return of.clav;
      case 'shoulder': return of.shoulder;
      case 'arm': case 'upper': return of.arm;
      case 'elbow': case 'forearm': return of.fore;
      case 'leg': return of.leg;
      case 'knee': return of.shin;
      case 'foot': case 'toe': return of.foot;
      default: return of.hand;
    }
  });
}

/** The hat's own shape: the brim wider and pressed down in front. */
const HAT = { x: -0.006, z: 0.075, brim: 1.772, crown: 0.108, wider: 1.17, dips: 0.026, back: 0.004 } as const;
function pressed(p: THREE.Vector3): void {
  const [dx, dz] = [p.x - HAT.x, p.z - HAT.z];
  const r = Math.hypot(dx, dz);
  const brim = smoothstep(r, HAT.crown, HAT.crown + 0.05) * (1 - smoothstep(p.y, 1.825, 1.85));
  const k = lerp(1, HAT.wider, brim);
  p.x = HAT.x + dx * k;
  p.z = HAT.z + dz * k;
  p.y += dz * (dz > 0 ? -HAT.dips : HAT.back) * (1 / 0.16) * brim - 0.006;
}

/** How much light comes to his face under it: by how high a place is, in the investigator's own measure. */
const SHADE = { lip: 1.667, nose: 1.694, left: 0.05, sides: 0.3 } as const;

/** Where his coat's front is, in his own measure: for what hangs on it (tallManFigure.ts). */
let worn: Chest | null = null;
export function hisFront(x: number, y: number): number {
  return worn ? SPINE + (frontAt(worn, x / HIS_CUT.girth, y) - SPINE) * HIS_CUT.deep : 0.19;
}

let last: { of: CreatureModel; made: CreatureModel } | null = null;

let doing: { of: CreatureModel; steps: Steps<CreatureModel> } | null = null;

/** The tall man's body, of the investigator's: `for` so many milliseconds' work on it, and the body once it is whole. Kept: he is one man. */
export function tallManAhead(of: CreatureModel, ms: number): CreatureModel | undefined {
  if (last?.of === of) return last.made;
  if (doing?.of !== of) doing = { of, steps: making(of) };
  const from = performance.now();
  for (;;) {
    const step = doing.steps.next();
    if (step.done) {
      doing = null;
      last = { of, made: step.value };
      return step.value;
    }
    if (performance.now() - from >= ms) return undefined;
  }
}

/** ...all of it now. */
export const tallManModel = (of: CreatureModel): CreatureModel => tallManAhead(of, Infinity)!;

function* making(of: CreatureModel): Steps<CreatureModel> {
  const bones = of.bones as readonly Turned[];
  const hat = bones.findIndex((b) => b.name === 'hat');
  const scarfs = bones.map((b) => b.name.startsWith('scarf'));
  const size = of.pages[0].size, rgba = of.pages[0].rgba;
  const felt = (level: ModelLod, v: number): boolean => { // (some of the brim's underside goes with the head)
    if ([0, 1, 2, 3].some((k) => level.bones[4 * v + k] === hat && level.weights[4 * v + k] > 127)) return true;
    const y = level.pos[3 * v + 1];
    return y > 1.79 || (y > 1.728 && Math.hypot(level.pos[3 * v] - HAT.x, level.pos[3 * v + 2] - HAT.z) > 0.122);
  };
  const texel = (level: ModelLod, v: number): number => 4 * (Math.min(size - 1, Math.floor((level.uv[2 * v + 1] / 65535) * size)) * size + Math.min(size - 1, Math.floor((level.uv[2 * v] / 65535) * size)));
  /** Whether a face of the coat is the scarf: by what is sewn to it, or by its colour above the belt. */
  const scarfOf = (level: ModelLod) => (i: number): boolean => {
    let [r, g, y, sewn] = [0, 0, 0, 0];
    for (let k = i; k < i + 3; k++) {
      const v = level.index[k], t = texel(level, v);
      r += rgba[t];
      g += rgba[t + 1];
      y += level.pos[3 * v + 1] / 3;
      for (let b = 4 * v; b < 4 * v + 4; b++) if (scarfs[level.bones[b]]) sewn += level.weights[b] / 765;
    }
    return sewn > 0.3 || (y > 1.24 && r > 1.55 * g && r > 110);
  };

  const cut = cuts(bones);
  const chest = yield* chestOf(of.lods[0], scarfOf(of.lods[0]));
  const at = new THREE.Vector3(), moved = new THREE.Vector3(), sum = new THREE.Vector3(), n = new THREE.Vector3();

  const lods: ModelLod[] = [];
  for (const [l, level] of of.lods.entries()) {
    yield;
    const scarf = scarfOf(level);
    const fine = [[34, 30, 12, 34, 5], [18, 16, 8, 20, 3], [9, 8, 6, 12, 2]][l];
    const sheets = [
      { s: front(chest, fine[0], fine[1]), on: CLOTH.front },
      { s: throat(fine[3], fine[4]), on: CLOTH.throat },
      { s: buttons(chest, fine[2]), on: null },
    ];
    const under = (i: number): boolean => { // the lapels, and all that the front lies over by a finger's breadth and more
      for (let k = i; k < i + 3; k++) {
        const v = 3 * level.index[k], [x, y, z] = [level.pos[v], level.pos[v + 1], level.pos[v + 2]];
        const edge = l === 2 ? 0.004 : 0.016;
        if (z < 0.02 || y < BELT + 0.004 || y > 1.562 || x < along(FRONT.right, y) + edge || x > along(FRONT.left, y) - edge) return false;
      }
      return true;
    };
    const index: number[] = [];
    for (let i = 0; i < level.index.length; i += 3) {
      const part = level.part[level.index[i]];
      if (part >= PART.gear || (part === PART.upper && (scarf(i) || under(i)))) continue;
      index.push(level.index[i], level.index[i + 1], level.index[i + 2]);
    }
    const more = sheets.reduce((k, { s }) => k + s.ao.length, 0), verts = level.verts + more;
    const grow = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(old: T, width: number): T => {
      const out = new (old.constructor as new (size: number) => T)(verts * width);
      out.set(old);
      return out;
    };
    const made: ModelLod = { verts, tris: 0, pos: grow(level.pos, 3), nrm: grow(level.nrm, 4), uv: grow(level.uv, 2), ao: grow(level.ao, 1), bones: grow(level.bones, 4), weights: grow(level.weights, 4), part: grow(level.part, 1), index: new Uint16Array(0) };

    // the new cloth goes with what it lies on
    const wool: number[] = [];
    for (let v = 0; v < level.verts; v++) if (level.part[v] === PART.upper && level.pos[3 * v + 2] > 0 && !scarfs[level.bones[4 * v]] && Math.abs(level.pos[3 * v]) < 0.22 && level.pos[3 * v + 1] > 1.19) wool.push(v);
    const ribs = bones.findIndex((b) => b.name === 'chest');
    let to = level.verts;
    for (const { s, on } of sheets) {
      for (const i of s.index) index.push(to + i);
      for (let v = 0; v < s.ao.length; v++, to++) {
        made.pos.set(s.at.subarray(3 * v, 3 * v + 3), 3 * to);
        for (let k = 0; k < 3; k++) made.nrm[4 * to + k] = Math.round(s.normal[3 * v + k] * 127);
        const spot = on ? [on.x + 0.5 + s.uv[2 * v] * (on.w - 1), on.y + 0.5 + s.uv[2 * v + 1] * (on.h - 1)] : [BUTTON.x + s.uv[2 * v] * BUTTON.size, BUTTON.y + s.uv[2 * v + 1] * BUTTON.size];
        made.uv.set([Math.round((spot[0] / size) * 65535), Math.round((spot[1] / size) * 65535)], 2 * to);
        made.ao[to] = Math.round(255 * s.ao[v]);
        made.part[to] = PART.upper;
        if (on === CLOTH.throat) {
          made.bones[4 * to] = ribs;
          made.weights[4 * to] = 255;
          continue;
        }
        if (v % 64 === 0) yield;
        let [best, near] = [Infinity, wool[0]];
        for (const w of wool) {
          const d = (level.pos[3 * w] - s.at[3 * v]) ** 2 + (level.pos[3 * w + 1] - s.at[3 * v + 1]) ** 2;
          if (d < best) [best, near] = [d, w];
        }
        for (let k = 0; k < 4; k++) {
          const loose = scarfs[level.bones[4 * near + k]];
          made.bones[4 * to + k] = loose ? ribs : level.bones[4 * near + k];
          made.weights[4 * to + k] = level.weights[4 * near + k];
        }
      }
    }
    made.index = Uint16Array.from(index);
    (made as { tris: number }).tris = index.length / 3;

    // the shade of the brim, and then all of him to his own measure
    for (let v = 0; v < verts; v++) {
      if (v % 2048 === 0) yield;
      at.fromArray(made.pos, 3 * v);
      const brim = made.part[v] === PART.head && felt(made, v);
      if (made.part[v] === PART.head && !brim) {
        const before = smoothstep(at.z, 0.0, 0.06);
        const lit = lerp(SHADE.left, 1, 1 - smoothstep(at.y, SHADE.lip, SHADE.nose));
        made.ao[v] *= lerp(Math.min(1, Math.max(lit, SHADE.sides * (1 - smoothstep(at.y, 1.66, 1.75)))), lit, before);
      }
      if (made.part[v] >= 1 && made.part[v] <= 12 && at.y > 0.8 && at.y < 1.2 && (at.z < 0.03 || at.x > 0.02)) made.ao[v] = Math.max(made.ao[v], 196); // (where the satchel and the holster hung there is no shade of them)
      if (brim) pressed(at);
      sum.set(0, 0, 0);
      for (let k = 4 * v; k < 4 * v + 4; k++) if (made.weights[k]) sum.addScaledVector(moved.copy(at).applyMatrix4(cut[made.bones[k]]), made.weights[k] / 255);
      sum.toArray(made.pos, 3 * v);
      if (brim && at.y < 1.8) { // (a brim that is bent looks another way)
        n.set(made.nrm[4 * v], made.nrm[4 * v + 1], made.nrm[4 * v + 2] + (at.z > HAT.z ? 0.16 * made.nrm[4 * v + 1] : 0)).normalize();
        for (let k = 0; k < 3; k++) made.nrm[4 * v + k] = Math.round(n.getComponent(k) * 127);
      }
    }
    lods.push(made);
  }

  const { page, forms } = yield* dressed(of, chest, (level, v) => felt(level, v));
  const goes = (p: readonly number[], m: THREE.Matrix4): Three => at.fromArray(p as Three).applyMatrix4(m).toArray() as Three;
  const trunk = cut[bones.findIndex((b) => b.name === 'torso')];
  const coat = of.meta.coat as Record<'R' | 'L', Three[][]>;
  const eyes = of.meta.eyes as number[];
  const [right, left] = [goes([eyes[0] / 1000, eyes[1] / 1000, 0.11], cut[hat]), goes([eyes[2] / 1000, eyes[3] / 1000, 0.11], cut[hat])];
  const made: CreatureModel = {
    ...of,
    lods,
    pages: [page],
    bones: bones.map((b, i) => ({ ...b, at: goes(b.at, cut[i]) })),
    meta: { ...of.meta, forms, eyes: [right[0], right[1], left[0], left[1]].map((x) => 1000 * x), coat: { R: coat.R.map((c) => c.map((p) => goes(p, trunk))), L: coat.L.map((c) => c.map((p) => goes(p, trunk))) } },
  };
  worn = chest;
  return made;
}

/** A button of the coat's own on the page, as it is found there. */
const BUTTON = { x: 220.5, y: 32, size: 13 } as const;

/** His page, and the two beside it (which way each texel looks, and how it shines: playerBody.ts `formPage`). */
function* dressed(of: CreatureModel, chest: Chest, hat: (level: ModelLod, v: number) => boolean): Steps<{ page: ModelPage; forms: { size: number; data: Uint8Array } }> {
  const [level] = of.lods, from = of.pages[0], size = from.size;
  const rgba = new Uint8Array(from.rgba);
  const forms = formTexture(of).image as unknown as { data: Uint8Array; width: number };
  const ways = forms.data.slice(), wide = forms.width;
  const is = yield* claims(level, size, (v) => hat(level, v));
  for (let i = 0; i < is.length; i++) {
    if (i % 65536 === 0) yield;
    if (!is[i]) continue;
    const c = kept(is[i], rgba[4 * i], rgba[4 * i + 1], rgba[4 * i + 2]);
    for (let k = 0; k < 3; k++) rgba[4 * i + k] = Math.min(255, Math.round(c[k]));
  }
  // the new cloth: the nap of the coat's own, from the broad of its skirt, and a seam a finger's breadth inside each edge
  const nap = { x: 152, y: 72, w: 128, h: 158 };
  const wool = (x: number, y: number, k: number, out: number): void => {
    const s = 4 * ((nap.y + (Math.floor(y / nap.h) % 2 ? nap.h - 1 - (y % nap.h) : y % nap.h)) * size + nap.x + (x % nap.w));
    for (let c = 0; c < 3; c++) rgba[out + c] = Math.min(255, Math.round(rgba[s + c] * k));
    rgba[out + 3] = rgba[s + 3];
  };
  const look = (x: number, y: number, n: THREE.Vector3): void => {
    for (let k = 0; k < 3; k++) ways[4 * (y * wide + x) + k] = Math.round(n.getComponent(k) * 127.5 + 127.5);
    ways[4 * (y * wide + x) + 3] = 20;
  };
  const n = new THREE.Vector3();
  const sheet = function* (on: { x: number; y: number; w: number; h: number }, paint: (u: number, v: number, n: THREE.Vector3) => number): Steps<void> {
    for (let y = -2; y < on.h + 2; y++) {
      yield;
      for (let x = -2; x < on.w + 2; x++) {
        const [u, v] = [clamp(x / (on.w - 1), 0, 1), clamp(y / (on.h - 1), 0, 1)];
        const [px, py] = [on.x + x, on.y + y];
        if (px < 0 || py < 0) continue;
        const k = paint(u, v, n);
        wool(x + 2, y + 2, k, 4 * (py * size + px));
        look(px, py, n.normalize());
      }
    }
  };
  yield* sheet(CLOTH.front, (u, v, out) => {
    const x = u * 0.36 - 0.18, y = lerp(FRONT.low, FRONT.high, v), d = 0.003;
    const z = (a: number, b: number): number => frontAt(chest, a, b);
    out.set(z(x - d, y) - z(x + d, y), z(x, y - d) - z(x, y + d), 2 * d);
    const e = x - along(FRONT.edge, y);
    let k = 1 + 0.16 * smoothstep(e, -0.001, 0.003) * (1 - smoothstep(e, 0.003, 0.007)); // the edge, rubbed a little...
    k *= 1 - 0.62 * smoothstep(e, -0.014, -0.001) * (1 - smoothstep(e, -0.001, 0.001)); // ...the dark under it...
    k *= 1 - 0.3 * Math.exp(-(((e - 0.011) / 0.0016) ** 2)); // ...and the stitching
    for (const b of FRONT.buttons.at) for (const side of [-1, 1]) {
      const [bx, far] = [FRONT.buttons.middle + side * (FRONT.buttons.apart + FRONT.buttons.wider * (FRONT.buttons.at.indexOf(b) + 1)), 0.0205];
      k *= 1 - 0.5 * (1 - smoothstep(Math.hypot(x - bx, y - b + 0.003), 0.009, far));
    }
    return k * lerp(1, 0.74, smoothstep(y, 1.53, 1.57)); // (the shade of the collar)
  });
  yield* sheet(CLOTH.throat, (u, v, out) => {
    const t = u * 2 * Math.PI - Math.PI;
    out.set(Math.sin(t), v > 0.9 ? 0.9 : -0.1, Math.cos(t));
    const seam = Math.exp(-(((v - 0.84) / 0.03) ** 2)), edge = Math.exp(-(((t - 0.16) / 0.035) ** 2)), by = Math.exp(-(((t - 0.24) / 0.03) ** 2));
    return (1 - 0.28 * seam) * (1 - 0.6 * edge) * (1 + 0.14 * by);
  });
  return { page: { ...from, rgba }, forms: { size: wide, data: ways } };
}
