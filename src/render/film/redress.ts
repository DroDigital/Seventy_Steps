/**
 * Puts one of the world's people into other clothes (2026-12-25: the ward's sleepers into linen, Dr. Armitage into tweed): on their own copy of the
 * painted page, whatever is worn on the trunk, the arms and the legs is dyed. The face, the neck's skin on the head, the hands and the
 * hair stay as they were painted. Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import type { FigureSkin } from '../figureSkin';

const BARE = /^(head|hat|jaw|hand|palm|thumb|index|middle|ring|little|pinky)/;

/** What colour a painted cloth becomes, by how light it was painted (0..1). */
export type Dye = (light: number) => Rgb;

/** One plain cloth that keeps the light and shade of its folds: the dark of a fold stays one, a black coat's and a white shirt's come near each other. */
export const linen = (tone: Rgb): Dye => (light) => {
  const fold = 0.66 + 0.34 * Math.min(1, Math.sqrt(light) * 1.5);
  return [tone[0] * fold, tone[1] * fold, tone[2] * fold];
};
/** Wool as dark as it was light. */
export const tweed: Dye = (light) => [light * 0.4, light * 0.33, light * 0.26];

/** What a texel becomes: from the colour it was painted (0..1) and where on the body it lies (metres, as the body was made), which way that looks (`way`); null leaves it. */
type Paint = (was: Rgb, x: number, y: number, z: number, way: (out: THREE.Vector3) => THREE.Vector3, gloss: number) => readonly number[] | null;

/** Repaints, on the figure's own copy of its page (or on `page`), every triangle that is `wanted`, by how much of each of its points goes with the joints `bone` names. */
function repaint(skin: FigureSkin | undefined, wanted: (shares: readonly number[], face: readonly number[]) => boolean, bone: RegExp, paint: Paint, page?: THREE.DataTexture): void {
  if (!skin?.fitted) return;
  const geometry = skin.mesh.geometry;
  const [pos, nor, uv, bones, weights, index] = [geometry.getAttribute('position'), geometry.getAttribute('normal'), geometry.getAttribute('uv'), geometry.getAttribute('aSkinIndex'), geometry.getAttribute('aSkinWeight'), geometry.index!];
  const texture = page ?? ((skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value as THREE.DataTexture);
  const { width, height } = texture.image as { width: number; height: number };
  const was = texture.image.data as Uint8Array;
  const rgba = new Uint8Array(was);
  const share = (v: number): number => {
    let sum = 0;
    for (let k = 0; k < 4; k++) if (bone.test(skin.names[bones.getComponent(v, k)])) sum += weights.getComponent(v, k);
    return sum;
  };
  /** Every texel of a face, and `past` texels over its edges. */
  const over = (face: readonly number[], past: number, texel: (n: number, u: number, v: number, inside: boolean) => void): void => {
    const [a, b, c] = face.map((v) => [uv.getX(v) * width, uv.getY(v) * height]);
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-9) return;
    const [x0, x1] = [Math.floor(Math.min(a[0], b[0], c[0])) - 1, Math.ceil(Math.max(a[0], b[0], c[0])) + 1];
    const [y0, y1] = [Math.floor(Math.min(a[1], b[1], c[1])) - 1, Math.ceil(Math.max(a[1], b[1], c[1])) + 1];
    const reach = past * (Math.hypot(x1 - x0, y1 - y0) / Math.abs(area));
    for (let y = Math.max(0, y0); y <= Math.min(height - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(width - 1, x1); x++) {
        const [px, py] = [x + 0.5, y + 0.5];
        const u = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) / area;
        const v = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) / area;
        if (u > -reach && v > -reach && u + v < 1 + reach) texel(y * width + x, u, v, u >= 0 && v >= 0 && u + v <= 1);
      }
    }
  };
  const faces = Array.from({ length: index.count / 3 }, (_, i) => [index.getX(i * 3), index.getX(i * 3 + 1), index.getX(i * 3 + 2)]);
  const mine = faces.map((face) => wanted(face.map(share), face));
  const others = new Uint8Array(width * height); // what lies beside a sleeve on the page may be a cheek
  faces.forEach((face, i) => over(face, mine[i] ? 0 : 0.4, (n, _u, _v, inside) => {
    if (!mine[i] || inside) others[n] = 1; // (nor does one face's margin go over what is another's: a lining's over the cloth it lines)
  }));
  faces.forEach((face, i) => {
    if (!mine[i]) return;
    over(face, 1.2, (texel, u, v, inside) => { // (a texel past each edge, or the old cloth shows along the seams)
      if (others[texel] && !inside) return;
      const n = texel * 4;
      const at = (k: number, of = pos): number => u * of.getComponent(face[0], k) + v * of.getComponent(face[1], k) + (1 - u - v) * of.getComponent(face[2], k);
      const way = (out: THREE.Vector3): THREE.Vector3 => out.set(at(0, nor), at(1, nor), at(2, nor)).normalize();
      const now = paint([was[n] / 255, was[n + 1] / 255, was[n + 2] / 255], at(0), at(1), at(2), way, was[n + 3] / 255);
      for (let k = 0; now && k < now.length; k++) rgba[n + k] = Math.round(255 * Math.min(1, now[k]));
    });
  });
  texture.image.data = rgba;
  texture.needsUpdate = true;
}

const lightOf = ([r, g, b]: Rgb): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Skin as it was painted, and neither a scarf nor a braid of a warm colour. */
const flesh = ([r, g, b]: Rgb): boolean => r > 0.4 && r - b > 0.18 && (r - b) / r < 0.56 && g / r > 0.6;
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

/**
 * White hair combed (a painted white crown is one flat white, and under a lamp reads as a cap): whatever on the head is painted light and
 * without colour turns iron grey going to white, in strands that run from the brow to the nape.
 */
export function combed(skin: FigureSkin | undefined): void {
  const pos = skin?.mesh.geometry.getAttribute('position');
  if (!skin || !pos) return;
  let top = -Infinity;
  for (let i = 0; i < pos.count; i++) top = Math.max(top, pos.getY(i));
  repaint(skin, (head) => head.every((h) => h > 0.5), /^(head|hat|jaw)/, (was, x, y, z) => {
    const [most, least] = [Math.max(...was), Math.min(...was)];
    const plain = Math.min(1, Math.max(0, (0.3 - (most - least) / Math.max(0.01, most)) / 0.12)) * Math.min(1, Math.max(0, (most - 0.35) / 0.15));
    if (plain <= 0) return null;
    const round = Math.atan2(x, y - (top - 0.11)) * 0.1; // metres round the skull from the crown
    const [lock, strand] = [wander(round / 0.011 + 1.5 * wander(z / 0.05, 2), 5), wander(round / 0.0032 + wander(z / 0.03, 7), 9)];
    const grey = lightOf(was) * (0.34 + 0.3 * lock + 0.24 * strand);
    return [was[0] + (grey * 1.02 - was[0]) * plain, was[1] + (grey - was[1]) * plain, was[2] + (grey * 0.97 - was[2]) * plain];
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
