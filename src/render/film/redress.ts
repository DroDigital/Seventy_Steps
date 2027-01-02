/**
 * Puts one of the world's people into other clothes (2026-12-25: the ward's sleepers into linen, Dr. Armitage into tweed): on their own copy of the
 * painted page, whatever is worn on the trunk, the arms and the legs is dyed. The face, the neck's skin on the head, the hands and the
 * hair stay as they were painted. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import type { FigureSkin } from '../figureSkin';

export const BARE = /^(head|hat|jaw|hand|palm|thumb|index|middle|ring|little|pinky)/;

/** What colour a painted cloth becomes, by how light it was painted (0..1). */
export type Dye = (light: number) => Rgb;

/** One plain cloth that keeps the light and shade of its folds: the dark of a fold stays one, a black coat's and a white shirt's come near each other. */
export const linen = (tone: Rgb): Dye => (light) => {
  const fold = 0.66 + 0.34 * Math.min(1, Math.sqrt(light) * 1.5);
  return [tone[0] * fold, tone[1] * fold, tone[2] * fold];
};
/** Wool as dark as it was light. */
export const tweed: Dye = (light) => [light * 0.4, light * 0.33, light * 0.26];

/** Where in a face a texel lies: the share of its first corner and of its second. */
export interface Spot {
  face: readonly number[];
  u: number;
  v: number;
  texel: number;
}
/** What a texel becomes: from the colour it was painted (0..1) and where on the body it lies (metres, as the body was made), which way that looks (`way`); null leaves it. */
type Paint = (was: Rgb, x: number, y: number, z: number, way: (out: THREE.Vector3) => THREE.Vector3, gloss: number, on: Spot) => readonly number[] | null;

const SPOT = 8;
/** How a form's faces lie on a page. */
interface OnPage {
  width: number;
  height: number;
  spots: Float64Array; // of each its corners there, texels; twice its area; and how far past an edge a texel over is
  boxes: Int32Array; // of each the texels about it: from, to; from, to (nothing, where it has no area)
}
const lies = new WeakMap<THREE.BufferGeometry, OnPage>();
function laidOn(g: THREE.BufferGeometry, width: number, height: number): OnPage {
  const known = lies.get(g);
  if (known?.width === width && known.height === height) return known;
  const [uv, index] = [g.getAttribute('uv'), g.index!.array];
  const count = index.length / 3;
  const its: OnPage = { width, height, spots: new Float64Array(count * SPOT), boxes: new Int32Array(count * 4) };
  const { spots, boxes } = its;
  for (let i = 0, o = 0, b = 0; i < count; i++, o += SPOT, b += 4) {
    for (let k = 0; k < 3; k++) {
      spots[o + k * 2] = uv.getX(index[i * 3 + k]) * width;
      spots[o + k * 2 + 1] = uv.getY(index[i * 3 + k]) * height;
    }
    const area = (spots[o + 2] - spots[o]) * (spots[o + 5] - spots[o + 1]) - (spots[o + 4] - spots[o]) * (spots[o + 3] - spots[o + 1]);
    if (Math.abs(area) < 1e-9) {
      boxes[b + 1] = boxes[b + 3] = -1;
      continue;
    }
    const x0 = Math.floor(Math.min(spots[o], spots[o + 2], spots[o + 4])) - 1;
    const x1 = Math.ceil(Math.max(spots[o], spots[o + 2], spots[o + 4])) + 1;
    const y0 = Math.floor(Math.min(spots[o + 1], spots[o + 3], spots[o + 5])) - 1;
    const y1 = Math.ceil(Math.max(spots[o + 1], spots[o + 3], spots[o + 5])) + 1;
    spots[o + 6] = area;
    spots[o + 7] = Math.hypot(x1 - x0, y1 - y0) / Math.abs(area);
    boxes[b] = Math.max(0, x0);
    boxes[b + 1] = Math.min(width - 1, x1);
    boxes[b + 2] = Math.max(0, y0);
    boxes[b + 3] = Math.min(height - 1, y1);
  }
  lies.set(g, its);
  return its;
}

/** What a corner's shares are told in: how much of them is all of it. */
export const wholeOf = ({ array }: THREE.BufferAttribute): number => (array instanceof Float32Array ? 1 : array instanceof Uint16Array ? 65535 : 255);

/** Repaints, on the figure's own copy of its page (or on `page`), every triangle that is `wanted`, by how much of each of its points goes with the joints `bone` names. */
export function repaint(skin: FigureSkin | undefined, wanted: (shares: readonly number[], face: readonly number[]) => boolean, bone: RegExp, paint: Paint, page?: THREE.DataTexture): void {
  if (!skin?.fitted) return;
  const geometry = skin.mesh.geometry;
  const [pos, nor, bones, weights] = ['position', 'normal', 'aSkinIndex', 'aSkinWeight'].map((n) => geometry.getAttribute(n) as THREE.BufferAttribute);
  const index = geometry.index!.array;
  const texture = page ?? ((skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value as THREE.DataTexture);
  const { width, height } = texture.image as { width: number; height: number };
  const was = texture.image.data as Uint8Array;
  const rgba = new Uint8Array(was);
  const named = skin.names.map((n) => bone.test(n));
  const whole = wholeOf(weights);
  const shares = new Float64Array(pos.count); // how much of each corner is theirs
  for (let v = 0; v < pos.count; v++) for (let k = v * 4; k < v * 4 + 4; k++) if (named[bones.array[k]]) shares[v] += weights.array[k] / whole;
  const mine = new Uint8Array(index.length / 3);
  for (let i = 0; i < mine.length; i++) {
    const face = [index[i * 3], index[i * 3 + 1], index[i * 3 + 2]];
    mine[i] = wanted([shares[face[0]], shares[face[1]], shares[face[2]]], face) ? 1 : 0;
  }

  const { spots, boxes } = laidOn(geometry, width, height);
  const across = (o: number, px: number, py: number): number => ((spots[o + 2] - px) * (spots[o + 5] - py) - (spots[o + 4] - px) * (spots[o + 3] - py)) / spots[o + 6]; // the share of a face's first corner in a point...
  const along = (o: number, px: number, py: number): number => ((spots[o + 4] - px) * (spots[o + 1] - py) - (spots[o] - px) * (spots[o + 5] - py)) / spots[o + 6]; // ...and of its second

  const FIELD = 3; // (the page in fields of eight texels: only what lies near a face that is wanted can lie under its margin)
  const fields = Math.ceil(width / 8);
  const near = new Uint8Array(fields * Math.ceil(height / 8));
  for (let i = 0, b = 0; i < mine.length; i++, b += 4) {
    if (!mine[i]) continue;
    for (let y = boxes[b + 2] >> FIELD; y <= boxes[b + 3] >> FIELD; y++) for (let x = boxes[b] >> FIELD; x <= boxes[b + 1] >> FIELD; x++) near[y * fields + x] = 1;
  }
  const isNear = (b: number): boolean => {
    for (let y = boxes[b + 2] >> FIELD; y <= boxes[b + 3] >> FIELD; y++) for (let x = boxes[b] >> FIELD; x <= boxes[b + 1] >> FIELD; x++) if (near[y * fields + x]) return true;
    return false;
  };
  const others = new Uint8Array(width * height); // what lies beside a sleeve on the page may be a cheek
  for (let i = 0, b = 0, o = 0; i < mine.length; i++, b += 4, o += SPOT) {
    if (!isNear(b)) continue;
    const reach = mine[i] ? 0 : 0.4 * spots[o + 7];
    for (let y = boxes[b + 2]; y <= boxes[b + 3]; y++) for (let x = boxes[b]; x <= boxes[b + 1]; x++) {
      const u = across(o, x + 0.5, y + 0.5);
      const v = along(o, x + 0.5, y + 0.5);
      if (mine[i] ? u >= 0 && v >= 0 && u + v <= 1 : u > -reach && v > -reach && u + v < 1 + reach) others[y * width + x] = 1; // (nor does one face's margin go over what is another's: a lining's over the cloth it lines)
    }
  }

  const on = { face: [0, 0, 0], u: 0, v: 0, texel: 0 };
  const at = (k: number, { array, itemSize }: THREE.BufferAttribute): number => on.u * array[on.face[0] * itemSize + k] + on.v * array[on.face[1] * itemSize + k] + (1 - on.u - on.v) * array[on.face[2] * itemSize + k];
  const way = (out: THREE.Vector3): THREE.Vector3 => out.set(at(0, nor), at(1, nor), at(2, nor)).normalize();
  for (let i = 0, b = 0, o = 0; i < mine.length; i++, b += 4, o += SPOT) {
    if (!mine[i]) continue;
    on.face = [index[i * 3], index[i * 3 + 1], index[i * 3 + 2]];
    const reach = 1.2 * spots[o + 7]; // (a texel past each edge, or the old cloth shows along the seams)
    for (let y = boxes[b + 2]; y <= boxes[b + 3]; y++) for (let x = boxes[b]; x <= boxes[b + 1]; x++) {
      const u = across(o, x + 0.5, y + 0.5);
      const v = along(o, x + 0.5, y + 0.5);
      if (!(u > -reach && v > -reach && u + v < 1 + reach)) continue;
      const texel = y * width + x;
      if (others[texel] && !(u >= 0 && v >= 0 && u + v <= 1)) continue;
      const n = texel * 4;
      [on.u, on.v, on.texel] = [u, v, texel];
      const now = paint([was[n] / 255, was[n + 1] / 255, was[n + 2] / 255], at(0, pos), at(1, pos), at(2, pos), way, was[n + 3] / 255, on);
      for (let k = 0; now && k < now.length; k++) rgba[n + k] = Math.round(255 * Math.min(1, now[k]));
    }
  }
  texture.image.data = rgba;
  texture.needsUpdate = true;
}

/** Whether a corner of somebody's skin is of their coat or its collar (wornCoat.ts `marked`). */
export const clothOf = (skin: FigureSkin): ((v: number) => boolean) => {
  const worn = skin.mesh.geometry.getAttribute('aWorn');
  return (v) => !!worn && worn.getY(v) > 0.5;
};
export const lightOf = ([r, g, b]: Rgb): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Skin as it was painted, and neither a scarf nor a braid of a warm colour. */
export const flesh = ([r, g, b]: Rgb): boolean => r > 0.4 && r - b > 0.18 && (r - b) / r < 0.56 && g / r > 0.6;
const warm = ([r, , b]: Rgb): boolean => r > 0.3 && (r - b) / r > 0.6;

const VEST = { foot: -0.17, slope: 0.44 }; // a waistcoat's opening: where it closes, metres under the nape, and how it widens from there: the linen shows in it alone

export function redress(skin: FigureSkin | undefined, dye: Dye): void {
  if (!skin) return;
  const at = skin.names.indexOf('head');
  const head = new THREE.Vector3().setFromMatrixPosition(skin.inverseBind[at].clone().invert()); // the nape, a hand's breadth under the ears
  repaint(skin, (bare) => bare.every((b) => b < 0.5), BARE, (was, x, y, z) => {
    const [up, before] = [y - head.y, z - head.z];
    if (y < 0.1) return null; // what is on their feet
    if (up > -0.1 && Math.hypot(x - head.x, before) < 0.09 && flesh(was)) return null; // the throat
    const dyed = dye(lightOf(was));
    const [most, least] = [Math.max(...was), Math.min(...was)];
    if (before > 0.075 && up > -0.035 && most > 0.35 && (most - least) / most < 0.3) return null; // the end of a white beard...
    if ((most - least) / most > 0.27) return dyed;
    const { smoothstep } = THREE.MathUtils;
    const vest = VEST.slope * (up - VEST.foot); // half as wide as it stands open there
    const white = smoothstep(lightOf(was), 0.15, 0.27) * smoothstep(before, 0, 0.03) * (1 - smoothstep(Math.abs(x - head.x), Math.min(0.075, vest - 0.004), Math.min(0.1, vest + 0.002))); // ...or the white linen under it, and no torn edge where a shade falls on it
    return [0, 1, 2].map((k) => dyed[k] + (was[k] - dyed[k]) * white) as unknown as Rgb;
  });
  repaint(skin, (bare) => bare.some((b) => b >= 0.5), BARE, (was, x, y, z) => { // a collar that turns with the head: outside a neck, and not what hangs from a face
    const [up, before, aside] = [y - head.y, z - head.z, Math.abs(x - head.x)];
    if (up < -0.14 || up > 0.115 || flesh(was)) return null;
    if (warm(was) && up < 0.06) return dye(lightOf(was));
    if (before > 0.03 && up > -0.055 && aside < 0.078 + 0.1 * Math.max(0, up)) return null; // the jaw and the beard
    const out = Math.hypot(aside, before);
    return out > 0.075 + 0.25 * Math.max(0, up) && out < 0.3 ? dye(lightOf(was)) : null;
  });
}

const [EVEN, OWN, DULL] = [0.12, 0.19, 0.18]; // metres over the wrist: under the one a sleeve's end looks the way its cloth lies, over the other as its page has it (and how glossy its wool is)...
const PLAIN = { edge: 0.012, under: 0.09, over: 0.16, share: 0.85 }; // ...and it is that much of one colour, to there
const sleeveOf = (side: string): RegExp => new RegExp(`^(elbow|forearm|palm|hand).*${side}$`);
const evens = new WeakMap<THREE.Texture, THREE.DataTexture>();

/**
 * The ends of the investigator's sleeves smoothed (2026-12-26): the page of his forms (shaders/playerShade.ts) has torn patches there that look the way their lining does, and his
 * colours have blotches with straight edges, which a lens at the hands sees. They look the way the cloth itself lies, and are nearly of one colour.
 */
export function evened(skin: FigureSkin | undefined): void {
  if (!skin?.fitted) return;
  const { uMap2 } = (skin.mesh.material as THREE.ShaderMaterial).uniforms;
  const page = uMap2.value as THREE.DataTexture;
  let own = evens.get(page);
  if (!own) {
    const { width, height, data } = page.image as { width: number; height: number; data: Uint8Array };
    evens.set(page, (own = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType))); // (the world's goes on being his there)
    own.name = 'film:form';
    [own.magFilter, own.minFilter, own.generateMipmaps] = [page.magFilter, page.minFilter, page.generateMipmaps];
    const [p, n] = [new THREE.Vector3(), new THREE.Vector3()];
    for (const side of ['R', 'L']) {
      const into = skin.inverseBind[skin.names.indexOf('hand' + side)];
      repaint(skin, (arm) => arm.every((s) => s > 0.6), sleeveOf(side), (was, x, y, z, way, gloss) => {
        const over = p.set(x, y, z).applyMatrix4(into).y;
        if (over > OWN) return null;
        const keep = THREE.MathUtils.smoothstep(over, EVEN, OWN);
        way(n);
        return [...[n.x, n.y, n.z].map((c, k) => (c * 0.5 + 0.5) * (1 - keep) + was[k] * keep), DULL + (gloss - DULL) * keep];
      }, own);
    }
  }
  uMap2.value = own;
  const [p, n] = [new THREE.Vector3(), new THREE.Vector3()];
  for (const side of ['R', 'L']) {
    const into = skin.inverseBind[skin.names.indexOf('hand' + side)];
    const outside = (): boolean => p.y < PLAIN.edge || n.transformDirection(into).dot(p.setY(0)) > 0; // (the lining stays in its own dark, but for where it is turned out at the edge)
    const tone = paintedTone(skin, sleeveOf(side), (v, { pos, nor }) => {
      n.fromBufferAttribute(nor, v);
      const over = p.fromBufferAttribute(pos, v).applyMatrix4(into).y;
      return over > PLAIN.under && over < PLAIN.over + 0.04 && outside();
    });
    repaint(skin, (arm) => arm.every((s) => s > 0.6), sleeveOf(side), (was, x, y, z, way) => {
      const over = p.set(x, y, z).applyMatrix4(into).y;
      way(n);
      if (over > PLAIN.over || !outside()) return null;
      const share = PLAIN.share * (1 - THREE.MathUtils.smoothstep(over, PLAIN.under, PLAIN.over));
      return was.map((c, k) => c + (tone[k] - c) * share);
    });
  }
}

/** Smooth noise along a line, 0..1. */
function wander(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const at = (n: number): number => {
    const h = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  return at(i) + (at(i + 1) - at(i)) * f * f * (3 - 2 * f);
}

const BROW = { aside: 0.066, before: 0.055, from: 0.088, to: 0.048 }; // metres from the middle, before it, and under the crown between which there is a brow: the light painted on one has no more colour than white hair

const HAIR = { plain: [0.18, 0.3], dark: [0.13, 0.2], grey: 0.6, tint: [1.18, 1, 0.78], under: 0.095 } as const; // what is hair, by how little colour it has and by its light; what that becomes; and how far under the crown a face begins (metres)

/**
 * White hair made grey (a painted white crown is one flat white, and under a lamp reads as a cap): whatever on the head is painted without colour goes to iron grey, a warm one, in the locks it was
 * painted with, and a little whiter here than there. Its strands are on his finer page (tools/film/combed.py, which has the same numbers: on this one a texel is as wide as ten of them).
 */
export function combed(skin: FigureSkin | undefined): void {
  const pos = skin?.mesh.geometry.getAttribute('position');
  if (!skin || !pos) return;
  let top = -Infinity;
  for (let i = 0; i < pos.count; i++) top = Math.max(top, pos.getY(i));
  const cloth = clothOf(skin); // (a collar goes with the head as well)
  const { smoothstep } = THREE.MathUtils;
  repaint(skin, (head, face) => head.every((h) => h > 0.5) && !face.some(cloth), /^(head|hat|jaw)/, (was, x, y, z) => {
    const [most, least] = [Math.max(...was), Math.min(...was)];
    if (z > BROW.before && Math.abs(x) < BROW.aside && y > top - BROW.from && y < top - BROW.to) return null;
    if (z > 0.06 && y < top - HAIR.under) return null;
    const plain = (1 - smoothstep((most - least) / Math.max(0.01, most), ...HAIR.plain)) * smoothstep(most, ...HAIR.dark);
    if (plain <= 0) return null;
    const grey = lightOf(was) * HAIR.grey * (0.92 + 0.16 * wander(x / 0.03 + 2 * wander(z / 0.05, 2), 5));
    return [0, 1, 2].map((k) => was[k] + (grey * HAIR.tint[k] - was[k]) * plain);
  });
}

/**
 * What hair is painted about somebody's ears, in the colour of the hair they were given (hair.ts), in strands: from the height `nape` up. A beard stays as it is.
 */
export function groomed(skin: FigureSkin, hair: Rgb, nape: number): void {
  const cloth = clothOf(skin);
  const { smoothstep } = THREE.MathUtils;
  repaint(skin, (head, face) => head.every((h) => h > 0.5) && !face.some(cloth), /^(head|hat|jaw)/, (was, x, y, z) => {
    if (y < nape - 0.008 || (z > 0.035 && y < nape + 0.035)) return null;
    const plain = (was[0] - was[2]) / Math.max(0.004, was[0]);
    const its = Math.max(1 - smoothstep(lightOf(was), 0.085, 0.15), 1 - smoothstep(plain, 0.24, 0.32));
    if (its <= 0) return null;
    const along = Math.abs(x) > 0.05 ? 0.8 * y + 0.55 * z : x; // (they lie back over the ears, and down behind)
    const strand = 0.55 + 0.32 * wander(along / 0.0085 + wander(y / 0.05, 3), 5) + 0.22 * wander(along / 0.0026, 9);
    return [0, 1, 2].map((k) => was[k] + (hair[k] * strand - was[k]) * its) as unknown as Rgb;
  });
}

/** The mean colour (0..1) painted on what of a body goes with the joints named so (and is `wanted`). */
export function paintedTone(skin: FigureSkin, joints: RegExp, wanted?: (v: number, of: Record<'pos' | 'nor', THREE.BufferAttribute>) => boolean): Rgb {
  const g = skin.mesh.geometry;
  const of = { pos: g.getAttribute('position') as THREE.BufferAttribute, nor: g.getAttribute('normal') as THREE.BufferAttribute };
  const [uv, bones, weights] = [g.getAttribute('uv'), g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight')];
  const { image } = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value as THREE.DataTexture;
  const { width, height, data } = image as { width: number; height: number; data: Uint8Array };
  const sum = [0, 0, 0, 0];
  for (let v = 0; v < uv.count; v++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (joints.test(skin.names[bones.getComponent(v, k)])) w += weights.getComponent(v, k);
    if (w < 0.9 || (wanted && !wanted(v, of))) continue;
    const i = (Math.min(height - 1, Math.floor(uv.getY(v) * height)) * width + Math.min(width - 1, Math.floor(uv.getX(v) * width))) * 4;
    for (let k = 0; k < 3; k++) sum[k] += data[i + k];
    sum[3]++;
  }
  return sum.slice(0, 3).map((x) => x / 255 / Math.max(1, sum[3])) as unknown as Rgb;
}
