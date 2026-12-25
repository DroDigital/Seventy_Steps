/**
 * A horror's change of phase, as its own body does it (docs/FX_FIDELITY.md; render only): the cues of data/bossPhaseFx.ts, each let go on
 * the mark of its `phase` clip, or the frame, and at the point of its body it belongs to, in what the horror is made of (data/horrorFx.ts) or what its
 * tale names there, in place of the one burst of light every horror had (render/attackFx.ts, still, for one drawn as its picture).
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { PHASE_FX, type PhaseCue } from '../data/bossPhaseFx';
import { TRAIL, VOICE } from '../data/fxMatter';
import type { Matter } from '../data/matterKinds';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { actBegins } from '../systems/fightPhase';
import { attackLook } from './attackLook';
import type { BodyTrails } from './bodyTrails';
import { flashLight } from './flashLights';
import { fromBody } from './fromBody';
import { groundTone, matterTone, rand, spanOf, stuffOf, surfaceAt, waterTone, type MatterForms, type MatterTone, type Stuff } from './matterForms';
import type { BodyPoints } from './models/bodyPoints';
import { markReader } from './models/modelMarks';
import { addRipple } from './seaRipples';

export interface BossPhaseFx {
  update(time: number): void;
}

const ACT = 420; // frames from a phase's beginning within which a mark is its change's: the longest act is shorter
const HZ = 60;
const CURTAIN = { every: 0.13, life: 1.5, goes: 3.4, lets: 2.4 } as const; // seconds between two sheets of it let go of by a limb, and that one lasts; m/s its foot goes at, m/s² its head comes after
const FRONT = 14; // m/s a sound's front goes at

export function createBossPhaseFx(g: Game, points: BodyPoints, trails: BodyTrails, forms: MatterForms): BossPhaseFx {
  const c = g.ecs.c;
  const marked = markReader();
  interface Change { phase: number; heard: Map<string, number>; told: number } // (`heard`: which of its marks have gone by; `told`: the last frame of it looked at)
  const changes = new Map<Entity, Change>();
  let going: { id: Entity; cue: PhaseCue; from: number; last: number; laid: number }[] = []; // what goes on for a while

  /** The change of phase body `id` is in now, if it is in one, and what is told of it. */
  function changing(id: Entity): { owner: string; cues: readonly PhaseCue[]; change: Change; frame: number; height: number } | undefined {
    const fight = c.fight.get(id);
    if (!fight || fight.phase === 0 || fight.phasedAt === undefined || fight.frames - fight.phasedAt > ACT) return undefined;
    const owner = creatureOf(g, id)?.id;
    const all = owner && PHASE_FX[owner];
    const height = points.height(id);
    if (!owner || !all || !height || !fromBody(g, id)) return undefined;
    let change = changes.get(id);
    if (!change || change.phase !== fight.phase) changes.set(id, (change = { phase: fight.phase, heard: new Map(), told: -1 }));
    const from = fight.stood?.frames === fight.phasedAt ? fight.phasedAt : actBegins(fight); // (a change of body is its opening move's; any other begins once such a move is over)
    return { owner, cues: all.filter((q) => (q.into ?? 1) === fight.phase), change, frame: fight.frames - from, height };
  }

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
  function begin(id: Entity, cue: PhaseCue, height: number, time: number): void {
    const p = c.transform.get(id)?.pos;
    if (!p) return;
    const span = spanOf(height);
    const stuff = stuffFor(id, cue.of);
    const { look } = stuff;
    const { y, wet } = surfaceAt(g, p.x, p.z);
    const foot = { x: p.x, y, z: p.z };
    switch (cue.do) {
      case 'run':
      case 'shed':
      case 'draw':
        going.push({ id, cue, from: time, last: time, laid: 0 });
        break;
      case 'heave':
        forms.ring(p.x, p.z, cue.from * span, cue.to * span, height, cue.hard, stuff, time);
        break;
      case 'fall': { // something of it comes down there
        const at = points.point(id, cue.at);
        if (at) forms.crown(at.x, at.z, height, cue.hard, stuff, time);
        break;
      }
      case 'stand': { // it stands up round it, and stays a while
        const tone = stuff.tones[0];
        forms.stand(tone, { at: foot, from: (cue.from * span) / tone.spec.wall.out, to: (cue.to * span) / tone.spec.wall.out, up: cue.up * span, life: cue.seconds, lean: cue.to < cue.from ? -0.15 : undefined });
        forms.lie(stuff.tones[stuff.tones.length - 1], { at: foot, from: cue.from * span, to: Math.max(cue.from, cue.to) * span * 1.4, up: 0.3 * span, life: cue.seconds });
        break;
      }
      case 'break': { // it bursts there, off the body
        const at = points.point(id, cue.at);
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
        const at = points.point(id, cue.at);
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
        const at = points.point(id, cue.at);
        if (at) flashLight(at, look.line, cue.strength, cue.range * span, cue.seconds);
        break;
      }
    }
  }

  /** What goes on, for the time since the last picture. */
  function run(on: (typeof going)[number], height: number, dt: number, time: number): void {
    const { id, cue } = on;
    const p = c.transform.get(id)?.pos;
    if (!p) return;
    const span = spanOf(height);
    const stuff = stuffFor(id, cue.of);
    if (cue.do === 'draw') {
      const at = points.point(id, cue.at);
      if (at) forms.gather(at, cue.range * span, Math.min(1, ((time - on.from) * HZ) / cue.frames), stuff, id);
      return;
    }
    if (cue.do === 'run') {
      const n = cue.many * dt * HZ;
      for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) {
        const at = points.point(id, cue.from[Math.floor(Math.random() * cue.from.length)]!);
        if (!at) return;
        const [ox, oz] = [at.x - p.x, at.z - p.z];
        const o = Math.hypot(ox, oz) || 1;
        const v = (cue.out ?? 0.6) * rand(0.4, 1.2);
        const r = 0.05 * height;
        const tone: MatterTone = stuff.tones[Math.random() < 0.3 ? stuff.tones.length - 1 : 0];
        forms.drop({ x: at.x + rand(-r, r), y: at.y + rand(-r, r), z: at.z + rand(-r, r) }, { x: (ox / o) * v + rand(-0.6, 0.6), y: v * rand(0, 0.9), z: (oz / o) * v + rand(-0.6, 0.6) }, forms.bitOf(tone, span) * 1.25, tone);
      }
      return;
    }
    if (cue.do !== 'shed' || time - on.from < on.laid * CURTAIN.every) return;
    on.laid++;
    const tone = stuff.tones[on.laid % 3 === 0 ? stuff.tones.length - 1 : 0];
    const falls = Math.sign(tone.spec.track.falls || 1); // (what rises goes up off it)
    cue.from.forEach(([a, b], i) => {
      const [tip, base] = [points.point(id, a), points.point(id, b)];
      if (!tip || !base) return;
      const floor = falls < 0 ? tip.y - 60 : surfaceAt(g, tip.x, tip.z).y;
      const pace = Math.min(1, 0.35 + height / 14);
      for (const at of [base, tip]) { // a curtain that hangs from the length of the limb: its foot falls away from it, and it lets go after
        trails.lay(`${id}:shed${i}:${on.laid}`, { tip: at, base: at, tipGoes: { x: 0, y: -CURTAIN.goes * pace * falls, z: 0 }, baseGoes: { x: 0, y: 0, z: 0 }, tipFalls: falls < 0 ? -1.5 : 9.8 * pace, baseFalls: CURTAIN.lets * pace * falls, life: CURTAIN.life * tone.spec.track.lasts, whole: 0.9, floor }, { ...tone, near: height < 4 }, TRAIL.step * height * 0.6, 0, time);
      }
    });
  }

  return {
    update(time) {
      for (const m of marked(time)) {
        const at = changing(m.id);
        if (!at || at.owner !== m.owner) continue;
        const nth = at.change.heard.get(m.name) ?? 0;
        at.change.heard.set(m.name, nth + 1);
        for (const cue of at.cues) if ('on' in cue && cue.on === m.name && (cue.nth ?? nth) === nth) begin(m.id, cue, at.height, time);
      }
      for (const id of c.fight.keys()) { // those that come on a frame of it
        const at = changing(id);
        if (!at) continue;
        const { change, frame } = at;
        for (const cue of at.cues) if ('frame' in cue && change.told < cue.frame && frame >= cue.frame) begin(id, cue, at.height, time);
        change.told = Math.max(change.told, frame);
      }
      for (const id of changes.keys()) if (!c.fight.has(id)) changes.delete(id);
      going = going.filter((r) => 'frames' in r.cue && time - r.from < r.cue.frames / HZ && !c.dead.has(r.id));
      for (const r of going) {
        const height = points.height(r.id);
        if (height) run(r, height, Math.min(0.1, time - r.last), time);
        r.last = time;
      }
    },
  };
}
