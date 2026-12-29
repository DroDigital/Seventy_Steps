/**
 * WebGL fixture for lanternLightWebGL.test.ts (2026-12-28; docs/LANTERN.md "The light"): the lantern's light as the world's own shader lays it on a bare grey floor, on a wall and on a
 * body, seen square on. Every number is a share: a point's light against the same point's with nothing standing in it, so the cloth's grain and the falling off do not count.
 */
import * as THREE from 'three';
import { LANTERN_FRIEZE } from '../src/data/lanternLook';
import { LANTERN_OILS, type LanternOilId } from '../src/data/lanternOils';
import { LANTERN } from '../src/data/tuning';
import { lightNight, throwLight } from '../src/render/lantern';
import { lightOf } from '../src/render/lanternPool';
import { newLanternState, type LanternState } from '../src/render/lanternView';
import { createWorldMaterial, worldUniforms as u } from '../src/render/worldMaterial';

const SIZE = 480;
const WIDE = 12; // metres across the picture
const HIGH = LANTERN_FRIEZE.stands; // the flame over the floor

type Lit = (x: number, y: number) => [number, number, number];
/** x: metres to its left (its tubes' side, as it hangs unturned); y: ahead of it on the floor, up on the wall. */
export interface LanternLight {
  /** The light the floor keeps past its own brass, two metres off, all round it (a step each ten degrees, from its left); as it hangs, and turned a quarter. */
  round: Record<'asIs' | 'turned', number[]>;
  /** The same, straight out ahead of it: right under it, and farther and farther off. */
  under: { at: readonly number[]; keeps: number[] };
  /** How much redder over blue it is right under it than farther out, with an oil that is red: what comes down through the font. */
  through: number;
  /** Behind a leg that stands at its side, a metre and four metres from the flame; and a metre off with him astride a mount. */
  legs: { near: number; far: number; astride: number };
  /** A body beside it, where the floor lies in the tubes' shadow. */
  body: number;
  /** Dothur's procession: on a wall three metres off, on the floor, and how much of the wall has changed a second and a half later. `lines`: how much light they are drawn with, on a pale
   *  wall and on a black one; `turned`: how much of the wall is no longer as it was when half of the line, and all of it, are men no longer; `hue`: of the lines on the black one, in degrees, before and after. */
  march: { wall: Shown; high: number; floor: Shown; moves: number; without: number; lines: { pale: number; black: number }; turned: { half: number; all: number }; hue: { men: number; things: number } };
  /** How bright a pale floor is, farther and farther out (metres `out`, or shares of what each oil reaches), against a metre from it: the light runs out, and nothing marks where. */
  fades: Record<'sanctuary' | 'petrol' | 'dothur', number[]>;
  /** Red over blue where the lantern outshines a cold sky, a metre off: the two lights added, and as they are laid; and how bright that is against the sum. */
  over: { sum: number; laid: number; bright: number };
}
/** Of the places looked at: how many are darker by a quarter, the least and the most light there is. */
export interface Shown { dark: number; least: number; most: number }

/** Shares of the way to where an oil's work ends. */
export const OUT = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.25] as const;
const UNDER = [0.1, 0.3, 0.6, 1.2, 2.4] as const;

export function renderLanternLight(): LanternLight {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType });
  renderer.setRenderTarget(target);
  for (const light of u.uLamps.value) light.setScalar(0);
  for (const w of u.uLampWindows.value) w.setScalar(0);
  for (const c of [u.uGlowColor, u.uFill, u.uFogColor]) c.value.setScalar(0);
  [u.uFogNear.value, u.uFogFar.value] = [400, 800];
  u.uGradeShare.value = 0;
  u.uTime.value = 5;
  lightNight();
  const dark = (): void => {
    u.uAmbient.value.setScalar(0);
    u.uLightColor.value.setScalar(0);
  };
  dark();

  const grey = (tint: number, character = false): THREE.ShaderMaterial => {
    const m = createWorldMaterial({ texture: 'cloth', neutralCloth: true });
    const paint = new THREE.DataTexture(new Uint8Array([tint, tint, tint, 255]), 1, 1);
    paint.needsUpdate = true;
    m.uniforms.uMap!.value = paint;
    m.uniforms.uGloss?.value.setScalar?.(0);
    if (character) m.uniforms.uCharacter!.value = 1;
    return m;
  };
  const [pale, black, skin] = [grey(190), grey(40), grey(190, true)];
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, WIDE), pale);
  const scene = new THREE.Scene().add(plane);
  const camera = new THREE.OrthographicCamera(-WIDE / 2, WIDE / 2, WIDE / 2, -WIDE / 2, 0.1, 30);

  /** The floor from above, the eye's right the lantern's left and its up straight ahead; or a wall `ahead` of it, from behind the lantern. */
  let wall = 0;
  const look = (ahead: number): void => {
    wall = ahead;
    plane.rotation.set(ahead ? 0 : -Math.PI / 2, ahead ? Math.PI : 0, 0);
    plane.position.set(0, ahead ? WIDE / 2 : 0, ahead);
    camera.position.set(0, ahead ? WIDE / 2 : 10, ahead ? ahead - 10 : 0);
    camera.up.set(0, ahead ? 1 : 0, ahead ? 0 : 1);
    camera.lookAt(plane.position);
    camera.updateMatrixWorld();
    u.uCamPos.value.copy(camera.position);
  };
  look(0);
  const raw = new Float32Array(SIZE * SIZE * 4);
  const at = new THREE.Vector3();
  const draw = (): Lit => {
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, raw);
    const seen = raw.slice();
    const ahead = wall;
    return (x, y) => {
      at.set(x, ahead ? y : 0, ahead ? ahead : y).project(camera);
      const i = (Math.min(SIZE - 1, Math.floor((at.y * 0.5 + 0.5) * SIZE)) * SIZE + Math.min(SIZE - 1, Math.floor((at.x * 0.5 + 0.5) * SIZE))) * 4;
      return [seen[i]!, seen[i + 1]!, seen[i + 2]!];
    };
  };

  const lamp = (oil: LanternOilId | null = null): LanternState => {
    const s = newLanternState(0, oil);
    s.light = lightOf(oil);
    s.flame.set(0, HIGH, 0);
    s.fire.cast = 1;
    for (const leg of s.legs) leg.set(0, -50, 0, 0.05);
    return s;
  };
  /** The picture in this lantern's light; `bare`: with nothing standing in it. */
  const lit = (s: LanternState, walks = false, bare = false): Lit => {
    throwLight(s, walks);
    if (bare) u.uCage.value.set(0, 1, 0, 0);
    return draw();
  };
  const share = (a: Lit, b: Lit, x: number, y: number): number => a(x, y)[1] / b(x, y)[1];

  // Its own brass.
  const plain = lamp(), bare = lit(plain, false, true);
  const ring = (s: LanternState): number[] => {
    const now = lit(s);
    return Array.from({ length: 36 }, (_, i) => share(now, bare, 2 * Math.cos(i * Math.PI / 18), 2 * Math.sin(i * Math.PI / 18)));
  };
  const asIs = ring(plain);
  const turnedLamp = lamp();
  turnedLamp.way.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
  const turned = ring(turnedLamp);
  const now = lit(plain);
  const keeps = UNDER.map((d) => share(now, bare, 0.35 * d, d)); // (a little to the side: before it stands a wire)
  const deep = lamp('dothur');
  deep.light = { ...deep.light, far: [1, 1, 1], frieze: 0 };
  const under = lit(deep), [ur, , ub] = under(0.02, 0.05), [or, , ob] = under(0.7, 2);
  const through = (ur / ub) / (or / ob);

  // His legs: one, a post at its left from the hip to the ground.
  const walker = lamp();
  [0.9, 0.5, 0.02].forEach((y, i) => walker.legs[i]!.set(0.02, y, 0.35, 0.07));
  const stood = lit(walker, true), rode = lit(walker, false), alone = lit(lamp());
  const legs = { near: share(stood, alone, 0.055, 1), far: share(stood, alone, 0.22, 4), astride: share(rode, alone, 0.055, 1) };

  plane.material = skin;
  const body = share(lit(plain), lit(plain, false, true), 2, 0);
  plane.material = pale;

  // The procession.
  const red = lamp('dothur'), none = lamp('dothur');
  none.light = { ...none.light, frieze: 0 };
  const shown = (a: Lit, b: Lit, places: [number, number][]): Shown => {
    const all = places.map(([x, y]) => share(a, b, x, y));
    return { dark: all.filter((v) => v < 0.75).length / all.length, least: Math.min(...all), most: Math.max(...all) };
  };
  const grid = (x: number, from: number, to: number, step: number, keep: (x: number, y: number) => boolean = () => true): [number, number][] => {
    const all: [number, number][] = [];
    for (let i = -x; i <= x; i += step) for (let j = from; j <= to; j += step) if (keep(i, j)) all.push([i, j]);
    return all;
  };
  look(3);
  const [men, empty] = [lit(red), lit(none)];
  const people = grid(3, 0.05, 1.75, 0.04), over = grid(3, 4, 4.8, 0.05);
  const high = shown(men, empty, over);
  u.uTime.value += 1.5;
  const later = lit(red);
  const moved = people.filter(([x, y]) => Math.abs(share(later, empty, x, y) - share(men, empty, x, y)) > 0.2).length / people.length;
  u.uTime.value -= 1.5;
  const wallShown = shown(men, empty, people);
  const without = shown(lit(plain), lit({ ...plain, light: { ...plain.light, frieze: 0 } }), people);
  // Its lines, and what they draw as the oil runs out.
  const drawn = (on: Lit, off: Lit): { more: number; hue: number } => { // the brightest twentieth of what is drawn there: how much greener than the bare wall, and its own hue, in degrees
    const lines = people.map(([x, y]) => ({ more: on(x, y)[1] - off(x, y)[1], is: on(x, y) })).sort((a, b) => b.more - a.more).slice(0, Math.ceil(people.length / 20));
    const mean = (of: (one: (typeof lines)[number]) => number): number => lines.reduce((sum, one) => sum + of(one), 0) / lines.length;
    const colour = new THREE.Color(mean((one) => one.is[0]), mean((one) => one.is[1]), mean((one) => one.is[2]));
    return { more: mean((one) => one.more), hue: colour.getHSL({ h: 0, s: 0, l: 0 }).h * 360 };
  };
  const things = lamp('dothur');
  const turnedTo = (places: number): Lit => {
    things.turned = places;
    return lit(things);
  };
  const [half, all] = [turnedTo(LANTERN_FRIEZE.places / 2), turnedTo(LANTERN_FRIEZE.places)];
  const other = (a: Lit): number => people.filter(([x, y]) => Math.abs(share(a, empty, x, y) - share(men, empty, x, y)) > 0.1).length / people.length;
  const turnedInto = { half: other(half), all: other(all) };
  const paleDrawn = drawn(men, empty);
  plane.material = black;
  const bareBlack = lit(none), [blackDrawn, thingsDrawn] = [drawn(lit(red), bareBlack), drawn(turnedTo(LANTERN_FRIEZE.places), bareBlack)];
  plane.material = pale;
  look(0);
  const floor = shown(lit(red), lit(none), grid(4.5, -4.5, 4.5, 0.06, (x, y) => Math.hypot(x, y) > 1.6 && Math.hypot(x, y) < 4.5));

  // How it runs out, by its corners: clear of the shadows of its own brass. (Seen from high enough to have the whole of a wide one.)
  plane.material = pale;
  plane.scale.setScalar(2);
  const fading = (oil: LanternOilId): number[] => {
    const s = lamp(oil);
    s.light = { ...s.light, frieze: 0 };
    u.uLanternRange.value = s.light.range;
    const on = lit(s, false, true);
    const round = (d: number): number => {
      let sum = 0;
      for (let i = 0; i < 96; i++) {
        const a = i * Math.PI / 48 + 0.02;
        sum += on(d * Math.cos(a), d * Math.sin(a))[1];
      }
      return sum / 96;
    };
    const by = round(1);
    return OUT.map((k) => round(k * LANTERN_OILS[oil].reach) / by);
  };
  const sees = (half: number): void => {
    Object.assign(camera, { left: -half, right: half, top: half, bottom: -half });
    camera.updateProjectionMatrix();
  };
  sees(WIDE); // (twice as wide)
  const fades = { sanctuary: fading('sanctuary'), petrol: fading('petrol'), dothur: fading('dothur') };
  sees(WIDE / 2);
  plane.scale.setScalar(1);
  u.uLanternRange.value = LANTERN.range;

  // Over a cold sky.
  const cold = (): void => void u.uAmbient.value.set(0.1, 0.13, 0.24);
  cold();
  u.uLanternColor.value.setScalar(0);
  const [sr, sg, sb] = draw()(0.4, 1);
  const [br, bg, bb] = lit(plain)(0.4, 1);
  dark();
  const [lr, lg, lb] = lit(plain)(0.4, 1);
  const luma = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;

  const errors = renderer.info.programs?.filter((p) => (p as unknown as { diagnostics?: { runnable: boolean } }).diagnostics?.runnable === false) ?? [];
  if (errors.length) throw new Error('a program of the world could not be made');
  renderer.dispose();
  return {
    round: { asIs, turned }, under: { at: UNDER, keeps }, through, legs, body,
    march: {
      wall: wallShown, high: 1 - high.least + high.most - 1, floor, moves: moved, without: without.dark + without.most - without.least,
      lines: { pale: paleDrawn.more, black: blackDrawn.more }, turned: turnedInto, hue: { men: blackDrawn.hue, things: thingsDrawn.hue },
    },
    fades,
    over: { sum: (sr + lr) / (sb + lb), laid: br / bb, bright: luma(br, bg, bb) / luma(sr + lr, sg + lg, sb + lb) },
  };
}
