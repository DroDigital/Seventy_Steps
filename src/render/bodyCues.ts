/**
 * What a horror's body does to the world in an act of its own, let go as it does it (docs/FX_FIDELITY.md; render only): the player of the
 * cues of data/bodyCues.ts, each at the point of the body it belongs to, in what the horror is made of (data/horrorFx.ts) or what its tale
 * names there. Whose act it is and when a cue of it comes is told by render/bossPhaseFx.ts (a change of phase),
 * render/bossArrivalFx.ts (an arrival) and render/bossFallFx.ts (its fall).
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { MIDDLE, type BodyCue } from '../data/bodyCues';
import { TRAIL, VOICE } from '../data/fxMatter';
import type { Matter } from '../data/matterKinds';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { attackLook } from './attackLook';
import type { BodyTrails } from './bodyTrails';
import { flashLight } from './flashLights';
import { groundTone, matterTone, rand, spanOf, stuffOf, surfaceAt, waterTone, type MatterForms, type MatterTone, type Stuff } from './matterForms';
import type { BodyPoints } from './models/bodyPoints';
import { addRipple } from './seaRipples';

export type ActClock = () => number | undefined;

export interface BodyCues {
  /** What a cue does on its mark. `clock`: the seconds its act has gone, where that is not the picture's clock (a fall its scene slows: render/deathClock.ts), and nothing once it is over. */
  begin(id: Entity, cue: BodyCue, time: number, clock?: ActClock): void;
  /** What goes on for a while, for the time since the last picture. */
  update(time: number): void;
}

/** One act of a body and the cues of it, each let go once: which of its marks have gone by, and the last frame of it looked at. */
export class ActCues<C extends BodyCue> {
  private readonly heard = new Map<string, number>();
  private told = -1;
  constructor(private readonly cues: readonly C[], private readonly begin: (cue: C) => void) {}
  /** Its clip has just passed the mark `name`. */
  mark(name: string): void {
    const nth = this.heard.get(name) ?? 0;
    this.heard.set(name, nth + 1);
    for (const cue of this.cues) if ('on' in cue && cue.on === name && (cue.nth ?? nth) === nth) this.begin(cue);
  }
  /** It is at `frame` now. */
  at(frame: number): void {
    for (const cue of this.cues) if ('frame' in cue && this.told < cue.frame && frame >= cue.frame) this.begin(cue);
    this.told = Math.max(this.told, frame);
  }
}

const HZ = 60;
const CURTAIN = { every: 0.13, life: 1.5, goes: 3.4, lets: 2.4 } as const; // seconds between two sheets of it let go of by a limb, and that one lasts; m/s its foot goes at, m/s² its head comes after
const FRONT = 14; // m/s a sound's front goes at

export function createBodyCues(g: Game, points: BodyPoints, trails: BodyTrails, forms: MatterForms): BodyCues {
  const c = g.ecs.c;
  /** What goes on for a while: since when and until when it has gone, by its act's clock, or else by the picture's. */
  interface Going { id: Entity; cue: BodyCue; from: number; last: number; laid: number; dying: boolean; clock?: ActClock }
  let going: Going[] = [];

  /** The point of body `id` called `name`: an anchor, a bone's joint, or its middle. */
  const pointOf = (id: Entity, name: string): V3 | undefined => {
    if (name !== MIDDLE) return points.point(id, name);
    const p = c.transform.get(id)?.pos;
    return p && { x: p.x, y: p.y + (points.height(id) ?? 2) * 0.5, z: p.z };
  };
  const ahead = (id: Entity): V3 => {
    const yaw = c.transform.get(id)?.yaw ?? 0;
    return { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
  };
  /** What a cue is made of: what it names, or what the horror is; `wet`: it stands in water, and what is thrown up round it is that. */
  function stuffFor(id: Entity, of: readonly Matter[] | undefined): Stuff {
    const look = attackLook(g, id);
    return of ? { look, tones: of.map((m) => matterTone(m, look.line)) } : stuffOf(creatureOf(g, id)?.id, look);
  }

  /** What a cue does on its mark; one that goes on is taken up in `going`. */
  function begin(id: Entity, cue: BodyCue, height: number, time: number, clock?: ActClock): void {
    const p = c.transform.get(id)?.pos;
    if (!p) return;
    const span = spanOf(height);
    const stuff = stuffFor(id, cue.of);
    const { look } = stuff;
    const { y, wet } = surfaceAt(g, p.x, p.z, p.y);
    const foot = { x: p.x, y, z: p.z };
    switch (cue.do) {
      case 'run':
      case 'shed':
      case 'draw': {
        const from = clock?.() ?? time;
        going.push({ id, cue, from, last: from, laid: 0, dying: c.dead.has(id), clock });
        break;
      }
      case 'heave':
        forms.ring(p.x, p.z, cue.from * span, cue.to * span, height, cue.hard, stuff, time, p.y);
        break;
      case 'fall': { // something of it comes down there
        const at = pointOf(id, cue.at);
        if (at) forms.crown(at.x, at.z, height, cue.hard, stuff, time, at.y);
        break;
      }
      case 'stand': { // it stands up round it, and stays a while
        const tone = stuff.tones[0];
        forms.stand(tone, { at: foot, from: (cue.from * span) / tone.spec.wall.out, to: (cue.to * span) / tone.spec.wall.out, up: cue.up * span, life: cue.seconds, lean: cue.to < cue.from ? -0.15 : undefined });
        forms.lie(stuff.tones[stuff.tones.length - 1], { at: foot, from: cue.from * span, to: Math.max(cue.from, cue.to) * span * 1.4, up: 0.3 * span, life: cue.seconds });
        break;
      }
      case 'break': { // it bursts there, off the body
        const at = pointOf(id, cue.at);
        if (!at) break;
        const off = { x: at.x - p.x, y: 0, z: at.z - p.z };
        const aloft = at.y - y > cue.size * span * 0.6; // (nothing stands on the air: what bursts up there is all pieces)
        stuff.tones.forEach((tone, i) => {
          if (!aloft) forms.stand(tone, { at: { ...at, y: at.y - cue.size * span * 0.4 }, from: 0.03 * span, to: (cue.size * span) / Math.max(1, tone.spec.wall.out), up: cue.size * span * (i ? 0.8 : 1.1), life: 0.6 });
          for (let n = 0; n < (cue.many ?? 16) * (i ? 0.5 : 1) * (aloft ? 1.6 : 1) * tone.spec.bits.many; n++) {
            const a = rand(0, Math.PI * 2);
            const v = rand(1, 4.5) * (0.5 + cue.size * 1.5) * tone.spec.bits.speed;
            forms.drop(at, { x: Math.sin(a) * v + off.x, y: rand(0.4, 1.2) * v, z: Math.cos(a) * v + off.z }, forms.bitOf(tone, span), tone);
          }
        });
        flashLight(at, look.line, 0.4 + Math.max(...stuff.tones.map((t) => t.glow)) * 0.6, span * 0.8, 0.25);
        break;
      }
      case 'breath': {
        const at = pointOf(id, cue.at);
        const way = ahead(id);
        if (!at) break;
        if (!cue.sides) forms.breath(at, { ...way, y: 0.1 }, cue.many, cue.speed, height, stuff);
        else for (const s of [1, -1]) {
          const side = { x: way.z * s, y: 0.15, z: -way.x * s };
          forms.breath({ x: at.x + side.x * 0.09 * height, y: at.y, z: at.z + side.z * 0.09 * height }, side, cue.many / 2, cue.speed, height, stuff);
        }
        break;
      }
      case 'front': { // a sound goes out: over the water in walls of it, over dry ground in ribs of the air
        const reach = Math.max(cue.reach * span, wet ? 0 : 6);
        const life = reach / FRONT;
        if (!wet) {
          forms.front(cue.of ? stuff.tones[0] : matterTone('sound', look.mind), foot, 0.12 * span, reach, VOICE.rib.up * span, life);
          forms.lie(groundTone(g, p.x, y, p.z).tone, { at: foot, from: 0.12 * span, to: reach * 0.7, up: 0.14 * span, life: life * 1.3, even: true, solid: 0.7 });
          break;
        }
        const tone = waterTone(look);
        forms.stand(tone, { at: foot, from: 0.18 * height, to: cue.reach * height, up: VOICE.front.up * height, life, lean: VOICE.front.lean, even: true, fingers: 0.7 });
        forms.lie(tone, { at: foot, from: 0.15 * height, to: cue.reach * height, up: 0.14 * height, life: life * 1.3, even: true, solid: 0.8 });
        addRipple(p.x, p.z, time, 1);
        break;
      }
      case 'glow': {
        const at = pointOf(id, cue.at);
        if (at) flashLight(at, look.line, cue.strength, cue.range * span, cue.seconds);
        break;
      }
    }
  }

  /** What goes on, for the `dt` seconds of its act since the last picture, to `at` by its clock. */
  function run(on: Going, height: number, dt: number, at: number, time: number): void {
    const { id, cue } = on;
    const p = c.transform.get(id)?.pos;
    if (!p) return;
    const span = spanOf(height);
    const stuff = stuffFor(id, cue.of);
    if (cue.do === 'draw') {
      const to = pointOf(id, cue.at);
      if (to) forms.gather(to, cue.range * span, Math.min(1, ((at - on.from) * HZ) / cue.frames), stuff, id);
      return;
    }
    if (cue.do === 'run') {
      const n = cue.many * dt * HZ;
      for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) {
        const off = pointOf(id, cue.from[Math.floor(Math.random() * cue.from.length)]!);
        if (!off) return;
        const [ox, oz] = [off.x - p.x, off.z - p.z];
        const o = Math.hypot(ox, oz) || 1;
        const v = (cue.out ?? 0.6) * rand(0.4, 1.2);
        const r = 0.05 * height;
        const tone: MatterTone = stuff.tones[Math.random() < 0.3 ? stuff.tones.length - 1 : 0];
        forms.drop({ x: off.x + rand(-r, r), y: off.y + rand(-r, r), z: off.z + rand(-r, r) }, { x: (ox / o) * v + rand(-0.6, 0.6), y: v * rand(0, 0.9), z: (oz / o) * v + rand(-0.6, 0.6) }, forms.bitOf(tone, span) * 1.25, tone);
      }
      return;
    }
    if (cue.do !== 'shed' || at - on.from < on.laid * CURTAIN.every) return;
    on.laid++;
    const tone = stuff.tones[on.laid % 3 === 0 ? stuff.tones.length - 1 : 0];
    const falls = Math.sign(tone.spec.track.falls || 1); // (what rises goes up off it)
    cue.from.forEach(([a, b], i) => {
      const [tip, base] = [pointOf(id, a), pointOf(id, b)];
      if (!tip || !base) return;
      const floor = falls < 0 ? tip.y - 60 : surfaceAt(g, tip.x, tip.z, tip.y).y;
      const pace = Math.min(1, 0.35 + height / 14);
      for (const end of [base, tip]) { // a curtain that hangs from the length of the limb: its foot falls away from it, and it lets go after
        trails.lay(`${id}:shed${i}:${on.laid}`, { tip: end, base: end, tipGoes: { x: 0, y: -CURTAIN.goes * pace * falls, z: 0 }, baseGoes: { x: 0, y: 0, z: 0 }, tipFalls: falls < 0 ? -1.5 : 9.8 * pace, baseFalls: CURTAIN.lets * pace * falls, life: CURTAIN.life * tone.spec.track.lasts, whole: 0.9, floor }, { ...tone, near: height < 4 }, TRAIL.step * height * 0.6, 0, time);
      }
    });
  }

  return {
    begin(id, cue, time, clock) {
      const height = points.height(id);
      if (height) begin(id, cue, height, time, clock);
    },
    update(time) {
      going = going.filter((r) => {
        const at = r.clock ? r.clock() : time;
        if (at === undefined || !('frames' in r.cue) || at - r.from >= r.cue.frames / HZ || (!r.dying && c.dead.has(r.id))) return false; // (what it was at ends with it; its fall is its own)
        const height = points.height(r.id);
        if (height) run(r, height, Math.min(0.1, at - r.last), at, time);
        r.last = at;
        return true;
      });
    },
  };
}
