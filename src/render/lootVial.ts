/**
 * A Silver Vial of West's Reagent (2026-12-28, asked: "give them a fancy new model and floating animation"; until then a hand-high vial on a dark
 * stone foot, which nobody saw). It hangs in the air at a hand's reach: a long ampoule of glass with the Reagent alight in it, held by five silver
 * arms that wind up out of its foot and curl away at the neck; its stopper is a five-pointed star of the Old Ones' with one ember in its heart; its
 * foot runs out into a needle, for the Reagent is injected ("Herbert West: Reanimator"), and off the needle's point a drop gathers, falls and rings
 * the light under it. Two graven silver hoops turn about it, one within the other. It beats as a heart does, twice and a rest, and at each beat the
 * arms take a firmer hold. What moves it is `vial` in lootPose.ts, by the names of its groups; how it rises out of the floor, `riseVial` below.
 *
 *   vial-float  all that hangs: vial-arms, vial-core, vial-bubble-0.., vial-top (what of the Reagent is seen at its level), vial-hoop-0, -1
 *   vial-drip   the drop on its way down        vial-halo   the marks on the floor        vial-ripple   the ring a drop makes there
 */
import * as THREE from 'three';
import { VIAL_HANG, VIAL_RISE } from '../data/vialTuning';
import { star, tube } from './curioKit';
import type { Figure } from './figures';
import { cyl, gem, lathe, lootSkeleton, merge, named, put, ring, rivet } from './lootKit';
import { box, tint } from './meshKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';

export const VIAL = { hang: VIAL_HANG.height, bubbles: 5, needle: -0.43, floor: 0.055, level: 0.075, arms: 5, hoops: [0.235, 0.285] as const };

/** What lies on the floor under it, and what falls from it: left behind when it is taken, and not shown in the menus. */
export const VIAL_BELOW = ['vial-halo', 'vial-ripple', 'vial-drip'] as const;

const SILVER: Rgb = [0.9, 0.93, 0.97];
const WORN: Rgb = [0.3, 0.32, 0.37]; // silver gone dark where no hand has rubbed it
const GLASS: Rgb = [0.74, 0.86, 0.8];
const SOAPSTONE: Rgb = [0.56, 0.72, 0.62];

/** Half the breadth of the glass at height `y` (its middle at 0). */
const PROFILE: readonly (readonly [number, number])[] = [[0.012, -0.205], [0.05, -0.185], [0.078, -0.14], [0.09, -0.07], [0.086, 0.005], [0.068, 0.075], [0.046, 0.12], [0.034, 0.145], [0.034, 0.185]];
export function breadthAt(y: number): number {
  for (let i = 1; i < PROFILE.length; i++) {
    const [[r0, y0], [r1, y1]] = [PROFILE[i - 1], PROFILE[i]];
    if (y <= y1) return y <= y0 ? r0 : r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return PROFILE[PROFILE.length - 1][0];
}

/** One arm: out of the foot, most of a turn about the glass, and its tip curled away from the neck; its suckers go along the outside. */
function arm(turn: number): THREE.BufferGeometry[] {
  const at = (u: number): THREE.Vector3 => {
    const y = -0.2 + 0.37 * u;
    const a = turn + 2.5 * u;
    const away = u > 0.8 ? ((u - 0.8) / 0.2) ** 2 : 0; // the tip
    const r = breadthAt(y) + 0.009 + 0.05 * away;
    return new THREE.Vector3(Math.cos(a) * r, y - 0.012 * away, Math.sin(a) * r);
  };
  const path = Array.from({ length: 12 }, (_, i) => at(i / 11));
  const last = path[path.length - 1];
  const out = new THREE.Vector3(last.x, 0, last.z).normalize();
  path.push(last.clone().addScaledVector(out, 0.022).add(new THREE.Vector3(0, -0.018, 0)), last.clone().addScaledVector(out, 0.012).add(new THREE.Vector3(0, -0.034, 0)));
  const body = tube(path, 0.0125, SILVER, 6, 46, 0.32);
  const beads = Array.from({ length: 9 }, (_, i) => {
    const p = at(0.08 + i * 0.09);
    const o = new THREE.Vector3(p.x, 0, p.z).normalize();
    return rivet(0.0062 - 0.0003 * i, scaleRgb(SILVER, 1.12)).translate(p.x + o.x * 0.011, p.y, p.z + o.z * 0.011);
  });
  return [body, ...beads];
}

/** A hoop standing in the xy plane: a flat band with beaded edges, and the marks cut into it, alight. */
function hoop(r: number, marks: number): [silver: THREE.BufferGeometry, light: THREE.BufferGeometry] {
  const band = tint(new THREE.TorusGeometry(r, 0.0085, 6, 56).scale(1, 1, 0.55), SILVER);
  const studs = [0, 1, 2, 3].map((i) => gem(0.013, 1.5, SILVER).rotateZ(Math.PI / 2).rotateZ((i * Math.PI) / 2).translate(Math.cos((i * Math.PI) / 2) * (r + 0.01), Math.sin((i * Math.PI) / 2) * (r + 0.01), 0));
  const light = Array.from({ length: marks }, (_, i) => box(0.004, i % 3 === 0 ? 0.017 : 0.01, 0.0145, 0, r, 0, mixRgb(ANOMALY.green, BASE.bone, 0.55)).rotateZ((i / marks) * Math.PI * 2));
  return [merge([band, ...studs]), merge(light)];
}

export function vialFigure(): Figure {
  const f = lootSkeleton();
  f.root.userData.hang = VIAL.hang; // (its middle, not its foot, is what is drawn into whoever takes it: lootTake.ts)
  const green = ANOMALY.green;
  const float = named(f.root, 'vial-float', VIAL.hang);

  // The glass and what is in it.
  const inner = PROFILE.filter(([, y]) => y < VIAL.level).map(([r, y]) => [Math.max(0.002, r - 0.009), y + 0.006] as const);
  const brim = breadthAt(VIAL.level) - 0.009;
  put(f, float, lathe([...inner, [brim, VIAL.level], [0, VIAL.level]], mixRgb(green, BASE.bone, 0.12), 18), 'liquid', 0.8);
  put(f, float, lathe(PROFILE, GLASS, 18), 'glass', 0.2);
  const top = named(float, 'vial-top', VIAL.level + 0.003); // its level, which stays level as the glass leans
  put(f, top, tint(new THREE.CircleGeometry(brim * 0.97, 18).rotateX(-Math.PI / 2), mixRgb(green, BASE.bone, 0.45)), 'glow', 0.9);
  const core = named(float, 'vial-core', -0.06);
  put(f, core, gem(0.036, 2.7, mixRgb(green, BASE.bone, 0.5)), 'glow');
  for (let i = 0; i < VIAL.bubbles; i++) {
    const b = named(float, `vial-bubble-${i}`, -0.15, 0.035 * Math.cos(i * 2.4), 0.035 * Math.sin(i * 2.4));
    put(f, b, rivet(0.0065 + 0.003 * (i % 3), mixRgb(green, BASE.bone, 0.7)), 'glow');
  }

  // The silver: the foot and its needle, the neck's collar, the stopper.
  const n = VIAL.needle;
  put(f, float, merge([
    lathe([[0, n], [0.0035, n + 0.012], [0.006, -0.32], [0.011, -0.3], [0.017, -0.292], [0.017, -0.28], [0.011, -0.274], [0.014, -0.255], [0.034, -0.243], [0.034, -0.234], [0.024, -0.226], [0.034, -0.212], [0.058, -0.19], [0.071, -0.168], [0.067, -0.162], [0.05, -0.18]], SILVER, 14),
    ...Array.from({ length: 10 }, (_, i) => rivet(0.0075, SILVER).translate(Math.cos((i * Math.PI) / 5) * 0.07, -0.166, Math.sin((i * Math.PI) / 5) * 0.07)),
    lathe([[0.037, 0.138], [0.045, 0.142], [0.045, 0.152], [0.037, 0.156], [0.036, 0.18], [0.052, 0.186], [0.054, 0.196], [0.046, 0.204], [0.03, 0.21], [0.02, 0.226], [0.024, 0.234], [0.014, 0.244], [0, 0.246]], SILVER, 14),
    ring(0.054, 0.0045, scaleRgb(SILVER, 1.1), 18).translate(0, 0.191, 0),
  ]), 'metal', 0.38);
  put(f, float, merge([ring(0.0345, 0.0025, WORN, 14).translate(0, -0.2385, 0), cyl(0.0365, 0.0365, 0.02, WORN, 14).translate(0, 0.168, 0)]), 'metal', 0.2); // the dark in its grooves
  put(f, float, star(0.08, 0.46, 0.03, SOAPSTONE).translate(0, 0.28, 0), 'stone', 0.55);
  put(f, float, gem(0.032, 1, [1, 0.78, 0.4]).scale(0.85, 1.05, 1.65).translate(0, 0.28, 0), 'glow'); // the flame in its heart, seen from either side

  const arms = named(float, 'vial-arms');
  put(f, arms, merge(Array.from({ length: VIAL.arms }, (_, i) => arm((i / VIAL.arms) * Math.PI * 2)).flat()), 'metal', 0.42);
  VIAL.hoops.forEach((r, i) => {
    const g = named(float, `vial-hoop-${i}`, -0.02);
    const [silver, light] = hoop(r, i ? 36 : 30);
    put(f, g, silver, 'metal', 0.42);
    put(f, g, light, 'glow');
  });

  // Under it: a drop, the ring it makes, and the marks the light has drawn on the floor.
  put(f, named(f.root, 'vial-drip', VIAL.hang + n), gem(0.013, 1.9, mixRgb(green, BASE.bone, 0.4)), 'glow');
  put(f, named(f.root, 'vial-ripple', VIAL.floor + 0.003), ring(0.1, 0.0018, mixRgb(green, BASE.bone, 0.35), 28), 'glow');
  const pale = mixRgb(BASE.bone, SILVER, 0.7);
  const halo = named(f.root, 'vial-halo', VIAL.floor);
  const at = (i: number): [number, number] => { // the star-stone's own outline (the five-pointed one of Mnar, its points a little swept), not a pentagram's crossed lines
    const a = (i / 10) * Math.PI * 2 + (i % 2 ? 0.1 : 0);
    const r = i % 2 ? 0.155 : 0.375;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const line = ([x0, z0]: [number, number], [x1, z1]: [number, number], w: number, k: number): THREE.BufferGeometry =>
    box(Math.hypot(x1 - x0, z1 - z0) + w, 0.004, w, 0, 0, 0, scaleRgb(pale, k)).rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const outline = Array.from({ length: 10 }, (_, i) => line(at(i), at((i + 1) % 10), 0.009, 0.7));
  const lids = [1, -1].flatMap((side) => Array.from({ length: 10 }, (_, i) => { // and the eye in its heart
    const lid = (u: number): [number, number] => [0.135 * (2 * u - 1), side * 0.062 * Math.sin(Math.PI * u) ** 1.3];
    return line(lid(i / 10), lid((i + 1) / 10), 0.006, 0.75);
  }));
  put(f, halo, merge([ring(0.4, 0.007, scaleRgb(pale, 0.8), 44), ring(0.5, 0.005, scaleRgb(pale, 0.55), 48), ...outline, ...lids, ring(0.03, 0.008, pale, 16), ...Array.from({ length: 20 }, (_, i) => box(0.045, 0.004, i % 4 ? 0.008 : 0.016, 0.45, 0, 0, scaleRgb(pale, 0.7)).rotateY((i / 20) * Math.PI * 2))]), 'glow', 0.7);
  return f;
}

/** Where a bubble is at `time`: its height in the vial over the foot of its rise, and its size, the five going up one after another and bursting at the Reagent's level. */
export function bubbleAt(i: number, time: number): { y: number; size: number } {
  const u = (time * (0.3 + 0.05 * (i % 3)) + i / VIAL.bubbles) % 1;
  return { y: 0.004 + u * 0.2, size: u > 0.92 ? (1 - u) / 0.08 : Math.min(1, u * 6) };
}

/** The Reagent's beat: two strokes close together and a rest, about one a second; 0 to 1. */
export function heartbeat(time: number): number {
  const u = (time * 0.95) % 1;
  const stroke = (at: number, k: number): number => k * Math.exp(-(((u - at) / 0.055) ** 2));
  return Math.min(1, stroke(0.08, 1) + stroke(0.28, 0.7));
}

const DRIP = { swell: 0.72, falls: 0.42 }; // the share of its time a drop gathers, and the seconds it falls
/** The drop at `time`: how far it has gathered (0 to 1), how far it has fallen (0 to 1), how far its ring has run out (0 to 1; under 0 before there is one), and the seconds since it let go (0 before it does). */
export function dripAt(time: number): { swell: number; fall: number; ring: number; since: number; falls: number } {
  const beat = time / VIAL_HANG.drip;
  const s = (beat - Math.floor(beat)) * VIAL_HANG.drip;
  const go = DRIP.swell * VIAL_HANG.drip;
  const land = go + DRIP.falls;
  return { swell: Math.min(1, s / go), fall: Math.min(1, Math.max(0, (s - go) / DRIP.falls)) ** 2, ring: s < land ? -1 : (s - land) / (VIAL_HANG.drip - land), since: Math.max(0, s - go), falls: Math.floor(beat) + (s >= land ? 1 : 0) }; // (`falls`: how many have come down by now, so that each is heard once)
}

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const span = (s: number, [a, b]: readonly [number, number]): number => Math.min(1, Math.max(0, (s - a) / (b - a)));

/** A vial `s` seconds into its rising: how far the marks on the floor have opened, how high it is (1: its own height), how large, how far it has still to turn, and how far its hoops are out. */
export function riseAt(s: number): { mark: number; up: number; size: number; turn: number; open: number } {
  const u = span(s, VIAL_RISE.up);
  const settled = 1 - (1 - u) ** 3;
  const swing = u < 1 ? Math.sin(Math.PI * smooth(span(u, [0.45, 1]))) : 0; // past its height and back
  return {
    mark: 1 - (1 - span(s, VIAL_RISE.mark)) ** 3,
    up: settled + (VIAL_RISE.over / VIAL.hang) * swing,
    size: smooth(Math.min(1, u * 2.4)),
    turn: VIAL_RISE.turns * Math.PI * 2 * (1 - u) ** 2.2,
    open: smooth(span(s, VIAL_RISE.open)),
  };
}

const HIDDEN = 1e-3;
/** Lays the rising over the pose the vial would have at rest (lootPose.ts): called after it, each picture, until it has risen. */
export function riseVial(f: Figure, s: number): void {
  if (s >= VIAL_RISE.done) return;
  const part = (name: string): THREE.Object3D | undefined => f.root.getObjectByName(name);
  const r = riseAt(s);
  const [float, arms, halo] = [part('vial-float'), part('vial-arms'), part('vial-halo')];
  if (float) {
    float.position.y = 0.08 + (float.position.y - 0.08) * r.up;
    float.scale.setScalar(Math.max(HIDDEN, r.size));
    float.rotation.y -= r.turn;
  }
  if (arms) arms.scale.multiply(new THREE.Vector3(0.86 + 0.14 * r.open, 1, 0.86 + 0.14 * r.open)); // clenched until it is whole
  for (let i = 0; i < VIAL.hoops.length; i++) part(`vial-hoop-${i}`)?.scale.setScalar(Math.max(HIDDEN, r.open * (1 + 0.12 * Math.sin(Math.PI * r.open))));
  halo?.scale.set(Math.max(HIDDEN, halo.scale.x * r.mark), 1, Math.max(HIDDEN, halo.scale.z * r.mark));
  if (halo) halo.rotation.y += (1 - r.mark) * 2.4;
  for (const name of ['vial-drip', 'vial-ripple']) part(name)?.scale.setScalar(HIDDEN);
}
