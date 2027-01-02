/**
 * What matter does where a blow, a shot or a change of phase meets the world with it (docs/FX_FIDELITY.md, "The matters"; render only): the
 * crown that stands about a hand as it comes down, the ring a body heaves up round itself, the ground that bursts, the splash of a shot, what
 * is drawn in to a caster's hand. One kit for a horror's blows (render/bodyFx.ts), its casts (render/castFx.ts), its change of phase
 * (render/bossPhaseFx.ts), every shot (render/shotFx.ts) and the ordinary enemies' (render/foeBody.ts). Each is thrown in the matters it is
 * given (data/matterKinds.ts), and the place gives its own with them: where it is wet the water stands up, and on dry ground its dust or
 * soil does. Sizes are told by the body's height.
 */

import type { V3 } from '../core/geom';
import { CAST, CROWN, DROP, FX_WATER, GATHERED, LUMP, RING, SPLASH, WHOLE } from '../data/fxMatter';
import { HORROR_FX } from '../data/horrorFx';
import { THROWN, type Thrown } from '../data/landings';
import { kindOf, MATTER_SPECS, type Matter, type MatterSpec } from '../data/matterKinds';
import type { Game } from '../systems/components';
import { groundAt } from '../world/groundKind';
import type { AttackLook } from './attackLook';
import type { TrailTone } from './bodyTrails';
import { flashLight } from './flashLights';
import { flameColour, hueOf } from './flameRamp';
import type { FxChips } from './fxChips';
import { signature } from './fxForms';
import type { FxSheets, SheetSpec } from './fxSheets';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import { addRipple } from './seaRipples';
import { waterOver } from '../systems/wet';

export const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const tau = Math.PI * 2;

/** The surface under (x, z), asked from height `y`: the water's where there is any over the ground, else the ground's. */
export function surfaceAt(g: Game, x: number, z: number, y?: number): { y: number; wet: boolean } {
  const floor = g.world.ground(x, z, y);
  const water = waterOver(g, x, z, y);
  return water !== null && floor < water - 0.05 ? { y: water, wet: true } : { y: floor, wet: false };
}

/** A matter in the light of who throws it. */
export interface MatterTone extends TrailTone { of: Matter; spec: MatterSpec; kind: number; glow: number }
/** What a thing is made of: its matters, the first the most of it, and the look of whoever's it is. */
export interface Stuff { look: AttackLook; tones: readonly MatterTone[] }

const tones = new Map<string, MatterTone>();
/** The deep of a light: what a sign written in it is in its shade. */
const deepOf = (c: Rgb): Rgb => {
  const most = Math.max(...c, 0.01);
  return c.map((v) => v * (v / most) ** 1.6) as unknown as Rgb;
};
/** `of`, with as much of the light `line` in it as its kind takes. */
export function matterTone(of: Matter, line: Rgb): MatterTone {
  const key = `${of}:${line.join()}`;
  let t = tones.get(key);
  if (!t) {
    const spec = MATTER_SPECS[of];
    const hue = of === 'flame' ? hueOf(line) : undefined; // (fire is the colours of fire, and a witch-light those of its own: render/flameRamp.ts)
    if (hue) tones.set(key, (t = plainTone(of, flameColour(hue, 0.5), flameColour(hue, 0.86))));
    else tones.set(key, (t = { of, spec, body: mixRgb(spec.body, spec.glow >= 1 ? deepOf(line) : line, spec.dye[0]), foam: mixRgb(spec.bright, line, spec.dye[1]), kind: kindOf(of), glow: spec.glow }));
  }
  return t;
}
/** `of` in colours of its own, whoever throws it. */
export const plainTone = (of: Matter, body: Rgb, bright: Rgb, glow = MATTER_SPECS[of].glow): MatterTone => ({ of, spec: MATTER_SPECS[of], body, foam: bright, kind: kindOf(of), glow });
/** The colours of the water a creature throws: the sea's, with a little of its own light in its foam. */
export const waterTone = (look: AttackLook): MatterTone => matterTone('water', look.line);

const stuffs = new Map<string, Stuff>();
/** What horror `id`'s blows are made of (data/horrorFx.ts), in the light of `look`. */
export function stuffOf(id: string | undefined, look: AttackLook): Stuff {
  const key = `${id}:${look.line.join()}`;
  let s = stuffs.get(key);
  if (!s) stuffs.set(key, (s = { look, tones: ((id && HORROR_FX[id]?.of) || (['dust'] as const)).map((m) => matterTone(m, look.line)) }));
  return s;
}

/** What the ground at (x, y, z) gives: its dust as it is thrown, and its clods. */
export function groundTone(g: Game, x: number, y: number, z: number): { tone: MatterTone; of: Thrown } {
  const kind = groundAt(g, x, y, z);
  const of = kind === 'water' ? THROWN.mud : THROWN[kind];
  const soil = of.clod[0] < 0.3 && of.share >= 0.9; // (loose ground comes up in jets, stone and sand in billows)
  return { tone: soil ? plainTone('earth', of.clod, scaleRgb(of.dust, 1.05)) : plainTone('dust', scaleRgb(of.dust, 0.78), scaleRgb(of.dust, 1.3)), of };
}

/** What a blow's effects are sized by: a body no taller than a man strikes as large as one a little taller, to be read at the same distance. */
export const spanOf = (height: number): number => (height >= WHOLE.from ? height : WHOLE.least + (height * (WHOLE.from - WHOLE.least)) / WHOLE.from);

export interface MatterForms {
  /** One drop, lump, flake or spark of `tone` let go at `at`, going `v`: what falls comes to rest at `floor` (default: the surface under it). */
  drop(at: V3, v: V3, size: number, tone: TrailTone, floor?: number): void;
  /** A size for one, thrown by a body `span` metres tall. */
  bitOf(tone: MatterTone, span: number): number;
  /** A wall of `tone` stood up, its `out`, `up`, `life` and the rest against water's (data/matterKinds.ts). */
  stand(tone: MatterTone, s: Omit<SheetSpec, 'body' | 'foam'>): void;
  /** ...and laid out over the ground: nothing of one that lies nowhere. */
  lie(tone: MatterTone, s: Omit<SheetSpec, 'body' | 'foam' | 'flat'>): void;
  /** Where something a body `height` tall sets down, `hard` (0..1) comes down on the surface at (x, z). */
  crown(x: number, z: number, height: number, hard: number, stuff: Stuff, time: number, from?: number): void;
  /** A body heaves up in the midst of it: a ring from `from` metres out to `to`. */
  ring(x: number, z: number, from: number, to: number, height: number, hard: number, stuff: Stuff, time: number, under?: number): void;
  /** The ground at `at` bursts, `radius` metres of it; `power` 0..1: how much of it is drawn. */
  burst(at: V3, radius: number, stuff: Stuff, power: number, time: number, lit?: boolean): void;
  /** Something `size` metres across that flew along `way` breaks: on the ground it stands up round it, on a wall or a body it is thrown back off it; `loud` 0..1. */
  splash(at: V3, way: V3, size: number, stuff: Stuff, on: 'ground' | 'wall' | 'body', loud: number, time: number): void;
  /** What lies where it fell, `radius` metres of it, a few seconds: nothing over water. */
  leave(at: V3, radius: number, stuff: Stuff, seconds?: number): void;
  /** A low wall of `tone` that runs out as a timed front does: from `from` metres to `to` in `life` seconds, `up` metres high. */
  front(tone: MatterTone, at: V3, from: number, to: number, up: number, life: number): void;
  /** Breath given at `at`, along `way`, by a body `height` tall: `many` puffs and pieces of it. */
  breath(at: V3, way: V3, many: number, speed: number, height: number, stuff: Stuff): void;
  /** What a caster draws in to `at`, from `range` metres round it, `t` (0..1) of the way to letting it go. */
  gather(at: V3, range: number, t: number, stuff: Stuff, key?: number): void;
}

const STEEP = 0.7; // the most a sheet is laid over with the ground

export function createMatterForms(g: Game, fx: Particles, sheets: FxSheets, chips: FxChips): MatterForms {
  const isMatter = (t: TrailTone): t is MatterTone => 'spec' in t;
  /** How the ground round `at` rises, over `r` metres of it: none where what is thrown stands on water or in the air. */
  const slopeAt = (at: V3, r: number): readonly [number, number] => {
    const s = surfaceAt(g, at.x, at.z, at.y);
    if (s.wet || Math.abs(at.y - s.y) > 0.3) return [0, 0];
    const d = Math.max(0.5, Math.min(6, r * 0.7));
    const steep = (a: number, b: number): number => Math.max(-STEEP, Math.min(STEEP, (a - b) / (2 * d)));
    return [steep(g.world.ground(at.x + d, at.z, at.y), g.world.ground(at.x - d, at.z, at.y)), steep(g.world.ground(at.x, at.z + d, at.y), g.world.ground(at.x, at.z - d, at.y))];
  };
  const forms: MatterForms = {
    drop(at, v, size, tone, floor) {
      const rests = floor ?? surfaceAt(g, at.x, at.z, at.y).y;
      if (!isMatter(tone) || tone.of === 'water') {
        fx.spawn({
          x: at.x, y: at.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, life: rand(0.6, 1.15), size, grow: 0.5, color: Math.random() < 0.6 ? tone.foam : mixRgb(tone.body, tone.foam, 0.55), gravity: 9.8, drag: 0.35, hold: 0.7,
          floor: rests, bounce: 0.05,
        });
        return;
      }
      const b = tone.spec.bits;
      const life = rand(...b.life);
      if (b.chip) {
        const pale = Math.random();
        chips.throw({ shape: b.chip, at, go: v, size, life, falls: b.falls, drag: b.drag, floor: rests, body: mixRgb(tone.body, tone.foam, b.shine ? pale * 0.6 : pale * pale * 0.8), glow: tone.glow > 0.2 ? tone.glow * 0.7 : 0, shine: b.shine });
        return;
      }
      const soft = b.mote === 'puff' || b.mote === 'wisp';
      fx.spawn({
        x: at.x, y: at.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, life, size, grow: soft ? 2.4 : 0.5, color: tone.of === 'shadow' ? tone.body : tone.foam, colorEnd: tone.body, glow: tone.glow >= 0.3, gravity: b.falls, drag: b.drag,
        shape: b.mote, thick: Math.random(), alpha: soft ? 0.6 : 1, hold: soft ? 0.2 : 0.5, spin: soft ? rand(-1, 1) : 0, rot: rand(0, tau), stretch: 0.1, ...(b.falls > 2 && { floor: rests }),
      });
    },
    bitOf(tone, span) {
      const size = rand(...(tone.of === 'water' ? DROP : tone.spec.bits.size)) * span;
      const { chip, mote } = tone.spec.bits;
      const M = chip || mote === 'disc' ? LUMP.whole[chip ?? 'speck'] : Infinity;
      return size <= M ? size : M + (size - M) * LUMP.past;
    },

    stand(tone, s) {
      const w = tone.spec.wall;
      sheets.throw({ ...s, to: s.to * w.out, up: s.up * w.up, life: s.life * w.life, lean: s.lean ?? w.lean, fingers: s.fingers ?? w.fingers, solid: (s.solid ?? 1) * w.solid, hang: w.hang, slope: slopeAt(s.at, s.to), body: tone.body, foam: tone.foam, kind: tone.kind, glow: tone.glow });
    },
    lie(tone, s) {
      const f = tone.spec.flat;
      if (f) sheets.throw({ ...s, flat: true, slope: slopeAt(s.at, s.to), to: s.to * f.out, up: s.up * f.wide, life: s.life * f.life, solid: (s.solid ?? 1) * f.solid, body: tone.body, foam: tone.foam, kind: tone.kind, glow: tone.glow });
    },

    leave(at, radius, { tones: of }, seconds = CAST.leaves) {
      const { y, wet } = surfaceAt(g, at.x, at.z, at.y);
      if (wet) return;
      for (const tone of of) forms.lie(tone, { at: { x: at.x, y, z: at.z }, from: radius * 0.8, to: radius, up: radius, life: seconds });
    },
    front(tone, at, from, to, up, life) {
      const w = tone.spec.wall;
      sheets.throw({ at, from, to, up: up * w.up, life, even: true, lean: w.lean, fingers: Math.min(0.75, w.fingers), solid: w.solid, hang: w.hang, slope: slopeAt(at, to), body: tone.body, foam: tone.foam, kind: tone.kind, glow: tone.glow });
    },
    breath(at, way, many, speed, height, { tones: of }) {
      const span = spanOf(height);
      const wet = of[0].of === 'water';
      const air = of[0].of === 'shadow' ? of[0].body : wet ? FX_WATER.mist : mixRgb(FX_WATER.mist, of[0].foam, 0.4);
      for (let i = 0; i < many; i++) {
        const v = speed * rand(0.4, 1.1);
        const go = { x: (way.x + rand(-0.28, 0.28)) * v, y: (way.y + rand(-0.25, 0.28)) * v, z: (way.z + rand(-0.28, 0.28)) * v };
        const from = { x: at.x + rand(-0.03, 0.03) * span, y: at.y + rand(-0.02, 0.02) * span, z: at.z + rand(-0.03, 0.03) * span };
        const tone = of[i % 6 === 5 ? of.length - 1 : 0];
        if (i % 2 === 0) fx.spawn({ ...from, vx: go.x, vy: go.y, vz: go.z, life: rand(0.5, 0.95), size: rand(0.035, 0.06) * span, grow: 2.2, color: air, alpha: of[0].of === 'shadow' ? 0.7 : 0.42, shape: 'puff', thick: Math.random(), drag: 1.15, gravity: 0.6 });
        else if (wet && tone.of === 'water') fx.spawn({ ...from, vx: go.x, vy: go.y, vz: go.z, life: rand(0.5, 0.95), size: rand(...DROP) * span, grow: 0.6, color: tone.foam, drag: 1.15, gravity: 5.5 });
        else forms.drop(from, go, forms.bitOf(tone, span), tone);
      }
    },

    crown(x, z, height, hard, { look, tones: of }, time, from) {
      const { y, wet } = surfaceAt(g, x, z, from);
      const span = spanOf(height);
      const at = { x, y: y + 0.02, z };
      const one = (tone: MatterTone, k: number, within: boolean): void => {
        if (within) {
          forms.stand(tone, { at, from: CROWN.from * span, to: CROWN.to * span * (0.8 + 0.2 * k), up: CROWN.up * span * k, life: CROWN.life });
          if (k > 0.6) forms.stand(tone, { at, from: CROWN.from * span * 0.5, to: CROWN.to * span * 0.55, up: CROWN.up * span * k * 0.62, life: CROWN.life * 0.8, lean: tone.spec.wall.lean * 0.7 }); // a second within it, lower
          forms.lie(tone, { at, from: CROWN.to * span * 0.4, to: CROWN.foam.to * span, up: CROWN.foam.wide * span, life: CROWN.foam.life });
        }
        const speed = Math.sqrt(2 * 9.8 * CROWN.up * span * k) * tone.spec.bits.speed; // as a thing that high is thrown
        for (let i = 0; i < CROWN.drops * k * tone.spec.bits.many; i++) {
          const a = rand(0, tau);
          const out = rand(0.25, 0.75) * speed;
          const r = CROWN.from * span * rand(0.6, 1.4);
          forms.drop({ x: x + Math.sin(a) * r, y: y + 0.1, z: z + Math.cos(a) * r }, { x: Math.sin(a) * out, y: speed * rand(0.5, 1.2), z: Math.cos(a) * out }, forms.bitOf(tone, span), tone, y);
        }
      };
      const power = 0.35 + 0.65 * hard;
      if (wet) {
        one(waterTone(look), power, true);
        addRipple(x, z, time, 0.7 + 0.9 * hard);
      } else {
        const { tone, of: place } = groundTone(g, x, y, z);
        const of_ = of[0].of === 'dust' ? 1 : CROWN.place; // (one that breaks the stone throws more of it than one that only lands there)
        one(tone, power * of_ * Math.min(1, 0.5 + place.alpha), true);
      }
      of.forEach((tone, i) => {
        if (tone.of === 'dust' || (wet && tone.of === 'water')) return; // (the place has given it)
        one(tone, power * (i ? CROWN.second : 1) * (tone.of === 'water' ? CROWN.dry : 1), tone.of !== 'water');
      });
      if (wet && look.motif === 'tide') signature(fx, look, 'land', at, CROWN.from * span * hard); // a few of what is the horror's own (Dagon's: bubbles) in its foam
      flashLight({ x, y: y + 0.12 * span, z }, look.line, (0.5 + 0.35 * hard) * lightOf(of, wet), 0.54 * span, 0.3);
    },

    ring(x, z, from, to, height, hard, { look, tones: of }, time, under) {
      const { y, wet } = surfaceAt(g, x, z, under);
      const span = spanOf(height);
      const at = { x, y: y + 0.02, z };
      const one = (tone: MatterTone, k: number, within: boolean): void => {
        if (within) {
          const reach = to / Math.max(1, tone.spec.wall.out); // (it ends where the blow does, whatever it is made of)
          forms.stand(tone, { at, from, to: reach, up: RING.up * span * k, life: RING.life, lean: tone.spec.wall.lean + 0.15 });
          forms.stand(tone, { at, from: from * 0.8, to: reach * 0.82, up: RING.up * span * k * 0.6, life: RING.life * 0.85, lean: tone.spec.wall.lean * 0.9, after: 0.05 });
          forms.lie(tone, { at, from: to * 0.7, to: to * 1.5, up: RING.foam.wide * span, life: RING.foam.life });
        }
        const speed = Math.sqrt(2 * 9.8 * RING.up * span * k) * tone.spec.bits.speed;
        for (let i = 0; i < RING.drops * k * tone.spec.bits.many; i++) {
          const a = rand(0, tau);
          const out = rand(0.15, 0.5) * speed;
          const r = rand(from, to * 0.8);
          forms.drop({ x: x + Math.sin(a) * r, y: y + 0.1, z: z + Math.cos(a) * r }, { x: Math.sin(a) * out, y: speed * rand(0.5, 1.15), z: Math.cos(a) * out }, forms.bitOf(tone, span), tone, y);
        }
      };
      if (wet) {
        one(waterTone(look), hard, true);
        addRipple(x, z, time, 1.4 * hard);
      } else one(groundTone(g, x, y, z).tone, hard * (of[0].of === 'dust' ? 1 : CROWN.place), true);
      of.forEach((tone, i) => {
        if (tone.of === 'dust' || (wet && tone.of === 'water')) return;
        one(tone, hard * (i ? CROWN.second : 1) * (tone.of === 'water' ? CROWN.dry : 1), tone.of !== 'water');
      });
      flashLight({ x, y: y + 0.15 * span, z }, look.line, 0.7 * hard * lightOf(of, wet), to * 2, 0.35);
    },

    burst(at, radius, { look, tones: of }, power, time, lit = true) {
      const { y, wet } = surfaceAt(g, at.x, at.z, at.y);
      const foot = { x: at.x, y: Math.max(at.y, y) + 0.02, z: at.z };
      const B = SPLASH.burst;
      const high = Math.min(B.up[1], Math.max(B.up[0], radius * B.up[2]));
      const all = wet ? [waterTone(look), ...of.filter((t) => t.of !== 'water' && t.of !== 'dust')] : of.some((t) => t.of === 'dust' || t.of === 'earth') ? of : [...of, groundTone(g, at.x, foot.y, at.z).tone];
      all.forEach((tone, i) => {
        const k = (i ? 0.62 : 1) * (0.55 + 0.45 * power);
        const reach = radius / Math.max(1, tone.spec.wall.out);
        forms.stand(tone, { at: foot, from: radius * 0.3, to: reach, up: high * k, life: B.life, after: i * 0.03 });
        if (power > 0.5) forms.stand(tone, { at: foot, from: radius * 0.08, to: reach * 0.42, up: high * k * 1.5, life: B.life * 0.9, lean: tone.spec.wall.lean * 0.4, after: i * 0.03 });
        if (i < 2) forms.lie(tone, { at: foot, from: radius * 0.4, to: radius * 1.25, up: 0.4 + radius * 0.4, life: B.life * 1.6 });
        const speed = Math.sqrt(2 * 9.8 * high * 1.2) * tone.spec.bits.speed;
        for (let n = 0; n < (B.bits[0] + radius * B.bits[1]) * k * power * tone.spec.bits.many; n++) {
          const a = rand(0, tau);
          const r = Math.sqrt(Math.random()) * radius * 0.7;
          const out = rand(0.1, 0.5) * speed;
          forms.drop({ x: foot.x + Math.sin(a) * r, y: foot.y + 0.1, z: foot.z + Math.cos(a) * r }, { x: Math.sin(a) * out, y: speed * rand(0.55, 1.2), z: Math.cos(a) * out }, forms.bitOf(tone, 2.2 + radius * 1.6), tone, y);
        }
      });
      if (wet) addRipple(at.x, at.z, time, Math.min(1.6, 0.4 + radius * 0.3) * power);
      if (lit) flashLight({ x: foot.x, y: foot.y + high * 0.5, z: foot.z }, look.line, Math.min(1.4, 0.5 + radius * 0.22) * lightOf(of, wet), 3 + radius * 2.4, 0.28);
    },

    splash(at, way, size, { look, tones: of }, on, loud, time) {
      const S = SPLASH.shot;
      const { y, wet } = surfaceAt(g, at.x, at.z, at.y);
      const flat = Math.hypot(way.x, way.z) || 1;
      const [dx, dz] = [way.x / flat, way.z / flat];
      const wide = S.wide[0] + size * S.wide[1];
      const up = (S.up[0] + size * S.up[1]) * (0.7 + 0.5 * loud);
      const low = on === 'ground' || at.y - y < 0.25;
      const place = low ? (wet ? waterTone(look) : groundTone(g, at.x, y, at.z).tone) : undefined;
      const all = place && !of.some((t) => t.of === place.of) ? [...of, place] : of;
      all.forEach((tone, i) => {
        const k = tone === place ? S.place : i ? 0.65 : 1;
        if (low) {
          const foot = { x: at.x, y: y + 0.02, z: at.z };
          forms.stand(tone, { at: foot, from: wide * 0.2, to: wide / Math.max(1, tone.spec.wall.out * 0.8), up: up * k, life: S.life });
          if (loud > 0.5) forms.stand(tone, { at: foot, from: wide * 0.08, to: wide * 0.42, up: up * k * 1.35, life: S.life * 0.85, lean: tone.spec.wall.lean * 0.4 });
          if (tone !== place) forms.lie(tone, { at: foot, from: wide * 0.3, to: wide * 1.35, up: wide * 0.8, life: S.life * 2 });
        } else { // off a wall or a body: thrown back the way it came, all round where it struck
          forms.stand(tone, { at: { x: at.x - dx * 0.08, y: at.y - up * 0.35, z: at.z - dz * 0.08 }, from: 0.05, to: wide * 0.75, up: up * k, life: S.life * 0.8, yaw: Math.atan2(-dx, -dz), arc: 1.5, lean: tone.spec.wall.lean + 0.4 });
        }
        const many = (S.bits[0] + size * S.bits[1]) * k * (0.4 + 0.6 * loud) * tone.spec.bits.many;
        for (let n = 0; n < many; n++) {
          const a = rand(0, tau);
          const v = rand(0.8, 2.6) * (0.7 + size) * tone.spec.bits.speed;
          const on_ = low ? 0.9 : -1.6; // (off the ground it goes on the way it went; off a wall it comes back)
          forms.drop({ x: at.x, y: Math.max(at.y, y + 0.08), z: at.z }, { x: Math.sin(a) * v + dx * on_ * rand(0.3, 1.6), y: rand(1.2, 3.6) * (0.6 + 0.5 * size) * (0.6 + 0.4 * tone.spec.bits.speed), z: Math.cos(a) * v + dz * on_ * rand(0.3, 1.6) }, forms.bitOf(tone, S.span + size * 3), tone, y);
        }
      });
      if (low && wet) addRipple(at.x, at.z, time, 0.25 + 0.5 * size);
    },

    gather(at, range, t, { look, tones: of }, key) {
      const n = 1 + Math.round(t * GATHERED.most);
      for (let i = 0; i < n; i++) {
        const tone = of[i % 3 === 2 ? of.length - 1 : 0];
        const [a, r, h] = [rand(0, tau), range * rand(0.6, 1.1), rand(-0.35, 0.8) * range * 0.6];
        const life = rand(...GATHERED.life);
        const { chip, mote } = tone.spec.bits;
        if (chip && tone.of !== 'dust') { // a piece of it, going in to there
          const size = Math.min(LUMP.whole[chip], rand(...GATHERED.piece) * (1 + range * 0.5));
          if (Math.random() < GATHERED.pieces) chips.throw({ shape: chip, at: { x: at.x + Math.sin(a) * r, y: at.y + h, z: at.z + Math.cos(a) * r }, go: { x: (-Math.sin(a) * r + Math.cos(a) * r * 0.5) / life, y: -h / life, z: (-Math.cos(a) * r - Math.sin(a) * r * 0.5) / life }, size, life: life * 0.9, falls: 0, drag: 0, floor: at.y - range * 4, body: mixRgb(tone.body, tone.foam, rand(0.2, 0.9)), glow: tone.glow > 0.2 ? tone.glow * 0.7 : 0, shine: tone.spec.bits.shine });
          continue;
        }
        if (mote === 'sign' && Math.random() > GATHERED.pieces) continue; // (few, and each to be read)
        const soft = tone.spec.bits.mote === 'puff' || tone.spec.bits.mote === 'wisp' || tone.of === 'dust';
        fx.spawn({
          x: at.x + Math.sin(a) * r, y: at.y + h, z: at.z + Math.cos(a) * r, vx: (-Math.sin(a) * r + Math.cos(a) * r * 0.5) / life, vy: -h / life, vz: (-Math.cos(a) * r - Math.sin(a) * r * 0.5) / life, life,
          size: (soft || mote === 'sign' ? 0.09 : 0.035) * (1 + range * 0.6) * rand(0.7, 1.3), grow: 0.35, color: tone.of === 'shadow' ? tone.body : tone.foam, colorEnd: tone.of === 'shadow' ? tone.body : tone.foam, glow: tone.glow >= 0.25, shape: soft ? 'wisp' : mote === 'sign' ? 'sign' : tone.of === 'star' ? 'streak' : 'disc', thick: Math.random(), stretch: 0.05, alpha: 0.9, hold: 0.5,
        });
      }
      flashLight(at, look.line, (0.15 + 0.5 * t) * lightOf(of, false), 1.6 + range * 1.4, 0.08, key);
    },
  };
  return forms;
}

/** How much light a blow in these matters gives, against water's (which has to be seen at night): what burns or shines gives more, bare stone a little. */
const lightOf = (of: readonly MatterTone[], wet: boolean): number => {
  const most = Math.max(wet ? FX_WATER.glow : 0, ...of.map((t) => t.glow));
  return Math.min(1.5, 0.35 + most * 1.6 + (most >= FX_WATER.glow ? 0.39 : 0));
};
