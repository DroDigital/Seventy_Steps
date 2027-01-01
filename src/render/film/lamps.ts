/**
 * The lamps of the films' rooms (2026-12-26, asked for: "it all looks too evenly lit"): the green glass ones a library's tables have, and the enamel ones that hang in a hospital. What each throws and
 * what its shade keeps back is told with its light (filmLight.ts `hood`). Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import type { Kit, Place } from './setKit';
import { casts, ownMatter, sheet, slab } from './setKit';
import { BRASS, IRON, rod, turned } from './furnish';

const [EMERALD, LIT_GREEN, OPAL]: readonly Rgb[] = [[0.012, 0.17, 0.085], [0.2, 0.86, 0.36], [1, 0.93, 0.76]];
/** Where a table lamp's light is, over what it stands on. */
export const TABLE_LAMP = 0.33;
/** The shade over it, as its light has it. */
export const TABLE_HOOD = [58, 84, 0.07] as const;

/** A shade like a trough turned over, `long` by `wide`, its ends rounded; `at` its rim's height; `inward`: how far within the outer one it lies. */
function trough(long: number, wide: number, tall: number, at: number, inward: number, tone: (along: number, up: number) => Rgb): THREE.BufferGeometry {
  return sheet(56, 28, (u, v) => {
    const s = u * 2 - 1;
    const round = Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(s) - 0.66) / 0.34) ** 2.4));
    const a = Math.PI * (v * 1.06 - 0.03);
    return [s * (long / 2 - inward), at + (tall - inward) * (0.12 + 0.88 * round) * Math.sin(a), (wide / 2 - inward) * (0.1 + 0.9 * round) * Math.cos(a)];
  }, (u, v) => tone(u * 2 - 1, Math.sin(Math.PI * v)));
}

const RIM = 0.318;

/** What of a reader's lamp shows whether it burns: its glass, and the white it is lined with. */
function shade(on: boolean): { glass: THREE.BufferGeometry; lining: THREE.BufferGeometry } {
  const lit = (along: number, up: number): number => (on ? Math.exp(-((Math.abs(along) - 0.3) ** 2) / 0.11) * (0.3 + 0.7 * up ** 1.5) : 0); // (two lamps burn within, end to end)
  return {
    glass: trough(0.27, 0.152, 0.08, RIM, 0, (s, up) => {
      const k = 0.08 + 0.92 * lit(s, up);
      return [0, 1, 2].map((i) => EMERALD[i] + (LIT_GREEN[i] - EMERALD[i]) * (on ? k * 0.8 : 0)) as unknown as Rgb;
    }),
    lining: trough(0.266, 0.148, 0.077, RIM - 0.001, 0.0025, (s, up) => OPAL.map((x) => x * (on ? 0.62 + 0.38 * lit(s, up) : 0.6)) as unknown as Rgb),
  };
}

/** A reader's lamp: brass, under a shade of green glass lined with white, a chain to put it out by. It throws its light down (`TABLE_LAMP`, `TABLE_HOOD`). `on`: whether it burns. */
export function tableLamp(kit: Kit, p: Place, on = true): void {
  stem(kit, p);
  const { glass, lining } = shade(on);
  kit.put(on ? 'shade' : 'enamel', p, glass);
  kit.put(on ? 'glow' : 'enamel', p, lining);
}

/** One that is lit and put out. What it gives is told how brightly it is seen to burn (1: as it should, 0: it is out): between the two its glass is as dim as the wire within. */
export function switchedLamp(kit: Kit, p: Place): (glow: number) => void {
  stem(kit, p);
  const [lit, cold] = [shade(true), shade(false)];
  const parts = (['glass', 'lining'] as const).map((part) => {
    const its = kit.thing(part === 'glass' ? 'shade' : 'glow', cold[part]);
    its.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
    const material = ownMatter(part === 'glass' ? 'shade' : 'glow');
    its.material = material;
    const tone = its.geometry.getAttribute('color') as THREE.BufferAttribute;
    const [from, to] = [Float32Array.from(tone.array), (lit[part].index ? lit[part].toNonIndexed() : lit[part]).getAttribute('color').array];
    return { its, tone, from, to, shines: material.uniforms.uEmissive, full: material.uniforms.uEmissive.value as number };
  });
  let was = -1;
  return (glow) => {
    if (glow === was) return;
    was = glow;
    for (const { its, tone, from, to, shines, full } of parts) {
      for (let i = 0; i < from.length; i++) tone.array[i] = from[i] + (to[i] - from[i]) * glow;
      tone.needsUpdate = true;
      shines.value = full * glow;
      if (glow > 0) its.layers.set(0); // (a shade keeps nothing from the lamp within it: what it does is told with the light)
      else casts(its);
    }
  };
}

function stem(kit: Kit, p: Place): void {
  const rim = RIM;
  kit.put('metal', p,
    turned([[0, 0], [0.088, 0], [0.094, 0.004], [0.094, 0.011], [0.086, 0.017], [0.07, 0.02], [0.052, 0.027], [0.03, 0.034], [0.017, 0.046], [0.0125, 0.06], [0.0135, 0.072], [0.0195, 0.079], [0.0135, 0.086], [0.0095, 0.1], [0.0085, 0.2], [0.0095, 0.262], [0.014, 0.268], [0.0095, 0.275], [0.0075, 0.29], [0, 0.29]], BRASS, 48),
    rod([-0.055, 0.29, 0], [0.055, 0.29, 0], 0.0055, BRASS, 16), ...[-1, 1].flatMap((s) => [
      rod([s * 0.055, 0.29, 0], [s * 0.055, rim + 0.062, 0], 0.0045, BRASS, 14),
      turned([[0, 0], [0.012, 0.004], [0.014, 0.018], [0.012, 0.038], [0, 0.042]], BRASS, 20).rotateZ(-s * Math.PI / 2).translate(s * 0.026, rim + 0.012, 0), // the lamps' sockets
    ]),
    turned([[0, 0], [0.012, 0], [0.013, 0.006], [0.006, 0.01], [0.0085, 0.018], [0.006, 0.026], [0, 0.028]], BRASS, 20).translate(0, rim + 0.078, 0),
    ...[-1, 1].map((s) => slab(-0.125, 0.125, rim - 0.003, rim + 0.0035, s * 0.0755 - 0.002, s * 0.0755 + 0.002, BRASS, 0.001)),
    ...Array.from({ length: 11 }, (_, i) => new THREE.SphereGeometry(0.0022, 8, 6).translate(0.062, rim - 0.012 - i * 0.0062, 0.03)).map((g) => brassy(g)),
    brassy(new THREE.SphereGeometry(0.0062, 14, 10).translate(0.062, rim - 0.086, 0.03)));
}
const brassy = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => BRASS[i % 3]), 3));
  return g;
};

/** An enamelled shade on its rod from a ceiling `drop` metres over it, dark outside and white within; its lamp hangs at the place it is put. `on`: whether it burns. */
export function pendant(kit: Kit, p: Place, drop: number, on: boolean, outside: Rgb = [0.1, 0.2, 0.17]): void {
  kit.put('enamel', p, turned([[0.21, -0.012], [0.214, -0.004], [0.2, 0.03], [0.16, 0.075], [0.1, 0.112], [0.056, 0.128], [0.04, 0.15], [0.038, 0.19], [0, 0.196]], outside, 56));
  kit.put(on ? 'glow' : 'enamel', p, turned([[0.036, 0.12], [0.096, 0.104], [0.155, 0.068], [0.196, 0.024], [0.208, -0.01]], on ? [0.9, 0.98, 0.9] : [0.7, 0.72, 0.68], 56));
  kit.put('iron', p, rod([0, 0.19, 0], [0, drop, 0], 0.009, IRON, 10), turned([[0, drop - 0.03], [0.05, drop - 0.026], [0.055, drop], [0, drop]], IRON, 24));
  if (on) kit.put('glow', p, new THREE.SphereGeometry(0.032, 20, 14).translate(0, 0.035, 0));
}
