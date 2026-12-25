/**
 * A horror's change of phase, as its own body does it (docs/FX_FIDELITY.md; render only): the cues of data/bossPhaseFx.ts, each let go on
 * the frame its `phase` clip marks and at the point of its body it belongs to, in place of the one burst of light every horror had
 * (render/attackFx.ts, for those not brought over yet).
 */

import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { PHASE_FX, type PhaseCue } from '../data/bossPhaseFx';
import { DROP, FX_WATER, TRAIL, VOICE } from '../data/fxMatter';
import type { Game } from '../systems/components';
import { attackLook } from './attackLook';
import type { BodyTrails } from './bodyTrails';
import { flashLight } from './flashLights';
import { fromBody } from './fromBody';
import type { FxSheets } from './fxSheets';
import type { BodyPoints } from './models/bodyPoints';
import { markReader } from './models/modelMarks';
import type { Particles } from './particles';
import { addRipple } from './seaRipples';
import { rand, surfaceAt, waterTone, type WaterForms } from './waterForms';

export interface BossPhaseFx {
  update(time: number): void;
}

const ACT = 420; // frames from a phase's beginning within which a mark is its change's: the longest act is shorter
const HZ = 60;
const CURTAIN = { every: 0.13, life: 1.5, goes: 3.4, lets: 2.4 } as const; // seconds between two sheets of water let go of by a limb, and that one lasts; m/s its foot goes at, m/s² its head comes after

export function createBossPhaseFx(g: Game, fx: Particles, points: BodyPoints, trails: BodyTrails, sheets: FxSheets, water: WaterForms): BossPhaseFx {
  const c = g.ecs.c;
  const marked = markReader();
  const changes = new Map<Entity, { phase: number; heard: Map<string, number> }>(); // which of its marks have gone by, in the change it is in
  let going: { id: Entity; cue: PhaseCue; from: number; last: number; laid: number }[] = []; // what goes on for a while

  const ahead = (id: Entity): V3 => {
    const yaw = c.transform.get(id)?.yaw ?? 0;
    return { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
  };
  /** Breath and spray given at `at`, along `way`. */
  function breathe(at: V3, way: V3, many: number, speed: number, height: number, id: Entity): void {
    const tone = waterTone(attackLook(g, id));
    for (let i = 0; i < many; i++) {
      const v = speed * rand(0.4, 1.1);
      const mist = i % 2 === 0;
      fx.spawn({
        ...at, vx: (way.x + rand(-0.3, 0.3)) * v, vy: (way.y + rand(-0.25, 0.3)) * v, vz: (way.z + rand(-0.3, 0.3)) * v, life: rand(0.5, 1), size: mist ? rand(0.035, 0.06) * height : rand(...DROP) * height, grow: mist ? 2.2 : 0.6,
        color: mist ? FX_WATER.mist : tone.foam, alpha: mist ? 0.42 : 1, shape: mist ? 'puff' : undefined, thick: Math.random(), drag: 1.2, gravity: mist ? 0.6 : 6,
      });
    }
  }

  /** What a cue does on its mark; one that goes on is taken up in `going`. */
  function begin(id: Entity, cue: PhaseCue, height: number, time: number): void {
    const p = c.transform.get(id)?.pos;
    if (!p) return;
    const look = attackLook(g, id);
    const { y, wet } = surfaceAt(g, p.x, p.z);
    switch (cue.do) {
      case 'run':
      case 'shed':
        going.push({ id, cue, from: time, last: time, laid: 0 });
        break;
      case 'heave':
        water.ring(p.x, p.z, cue.from * height, cue.to * height, height, cue.hard, look, time);
        break;
      case 'breath': {
        const at = points.point(id, cue.at);
        const way = ahead(id);
        if (!at) break;
        if (!cue.sides) breathe(at, { ...way, y: 0.1 }, cue.many, cue.speed, height, id);
        else for (const s of [1, -1]) {
          const side = { x: way.z * s, y: 0.15, z: -way.x * s };
          breathe({ x: at.x + side.x * 0.09 * height, y: at.y, z: at.z + side.z * 0.09 * height }, side, cue.many / 2, cue.speed, height, id);
        }
        break;
      }
      case 'front': {
        if (!wet) break;
        const tone = waterTone(look);
        const life = (cue.reach * height) / 14;
        sheets.throw({ at: { x: p.x, y, z: p.z }, from: 0.18 * height, to: cue.reach * height, up: VOICE.front.up * height, life, lean: VOICE.front.lean, even: true, fingers: 0.7, ...tone });
        sheets.throw({ at: { x: p.x, y, z: p.z }, from: 0.15 * height, to: cue.reach * height, up: 0.14 * height, life: life * 1.3, flat: true, even: true, solid: 0.8, ...tone });
        addRipple(p.x, p.z, time, 1);
        break;
      }
      case 'glow': {
        const at = points.point(id, cue.at);
        if (at) flashLight(at, look.line, cue.strength, cue.range * height, cue.seconds);
        break;
      }
    }
  }

  /** What goes on, for the time since the last picture. */
  function run(on: (typeof going)[number], height: number, dt: number, time: number): void {
    const { id, cue } = on;
    const p = c.transform.get(id)?.pos;
    if (!p) return;
    const tone = waterTone(attackLook(g, id));
    if (cue.do === 'run') {
      const n = cue.many * dt * HZ;
      for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) {
        const at = points.point(id, cue.from[Math.floor(Math.random() * cue.from.length)]!);
        if (!at) return;
        const [ox, oz] = [at.x - p.x, at.z - p.z];
        const o = Math.hypot(ox, oz) || 1;
        const v = (cue.out ?? 0.6) * rand(0.4, 1.2);
        const r = 0.05 * height;
        water.drop({ x: at.x + rand(-r, r), y: at.y + rand(-r, r), z: at.z + rand(-r, r) }, { x: (ox / o) * v + rand(-0.6, 0.6), y: v * rand(0, 0.9), z: (oz / o) * v + rand(-0.6, 0.6) }, rand(...DROP) * height * 1.25, tone);
      }
      return;
    }
    if (cue.do !== 'shed' || time - on.from < on.laid * CURTAIN.every) return;
    on.laid++;
    cue.from.forEach(([a, b], i) => {
      const [tip, base] = [points.point(id, a), points.point(id, b)];
      if (!tip || !base) return;
      const floor = surfaceAt(g, tip.x, tip.z).y;
      for (const at of [base, tip]) { // a curtain that hangs from the length of the limb: its foot falls away from it, and it lets go after
        trails.lay(`${id}:shed${i}:${on.laid}`, { tip: at, base: at, tipGoes: { x: 0, y: -CURTAIN.goes, z: 0 }, baseGoes: { x: 0, y: 0, z: 0 }, tipFalls: 9.8, baseFalls: CURTAIN.lets, life: CURTAIN.life, whole: 0.9, floor }, tone, TRAIL.step * height * 0.6, 0, time);
      }
    });
  }

  return {
    update(time) {
      for (const m of marked(time)) {
        const cues = PHASE_FX[m.owner];
        const fight = c.fight.get(m.id);
        const height = points.height(m.id);
        if (!cues || !height || !fight || fight.phase === 0 || fight.phasedAt === undefined || fight.frames - fight.phasedAt > ACT || !fromBody(g, m.id)) continue;
        let change = changes.get(m.id);
        if (!change || change.phase !== fight.phase) changes.set(m.id, (change = { phase: fight.phase, heard: new Map() }));
        const nth = change.heard.get(m.name) ?? 0;
        change.heard.set(m.name, nth + 1);
        for (const cue of cues) if (cue.on === m.name && (cue.nth ?? nth) === nth) begin(m.id, cue, height, time);
      }
      for (const id of changes.keys()) if (!c.fight.has(id)) changes.delete(id);
      going = going.filter((r) => (r.cue.do === 'run' || r.cue.do === 'shed') && time - r.from < r.cue.frames / HZ && !c.dead.has(r.id));
      for (const r of going) {
        const height = points.height(r.id);
        if (height) run(r, height, Math.min(0.1, time - r.last), time);
        r.last = time;
      }
    },
  };
}
