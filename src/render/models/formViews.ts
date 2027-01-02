/**
 * What a form (the bodiless plan, formRibbons.ts) has beside its ribbons, each frame it is drawn (render/models/modelViews.ts asks):
 * its light, a halo at each anchor its file names (where a face would be, its fingertips); its matter, mist shed from its hems while
 * it is near enough to be seen, within one budget for every form, and all of it unravelled into mist as it dies; and the gap a blow
 * parts in its veils, written where a body keeps its wounds (shaders/formRibbon.ts reads them), opening at once and closing again.
 * Nothing is cut and nothing bleeds: steel goes through it. Numbers in data/formTuning.ts. Read-only on the simulation.
 */

import type { Entity } from '../../core/ecs';
import { FORM_FX } from '../../data/formTuning';
import type { Game } from '../../systems/components';
import type { Look } from '../creatureLook';
import type { Particles } from '../particles';
import { SKIN_WOUNDS } from '../shaders/skin';
import { formOf } from './formRibbons';
import { createBlowReader, type BlowKind } from './modelBlows';
import type { CreatureModel } from './modelFormat';
import { partNear, restOf, restWay } from './modelParts';
import { pointOn } from './modelPose';

type Halo = (x: number, y: number, z: number, radius: number, rgb: ArrayLike<number>, gain: number, look: Look, out: number) => void;
const PARTED: Readonly<Record<BlowKind, number>> = { cut: 1, stab: 0.6, crush: 0.8, shot: 0.4, burn: 0.8 }; // how wide a gap each kind of blow parts, of the widest

export interface FormDraw {
  id: Entity; model: CreatureModel; mats: Float32Array; scale: number; rows: Float32Array; o: number;
  time: number; dt: number; eye: { x: number; y: number; z: number }; look: Look; out: number; dissolve: number;
  gaps?: boolean; // false: a body's veils (formRibbons.ts hasVeils), whose row keeps the body's own wounds, not a form's gaps
}
export interface FormViews {
  begin(): void;
  draw(d: FormDraw): void;
  forget(live: ReadonlySet<Entity>): void;
}

interface Gap { at: number; width: number; px: number; py: number; pz: number; dx: number; dy: number; dz: number }
interface FormBody { gaps: Gap[]; next: number; blows: { points: number[]; dx: number; dy: number; dz: number; width: number }[]; burst: boolean }

const rgbOf = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255];
const P = { x: 0, y: 0, z: 0 };
const Q = { x: 0, y: 0, z: 0 };

export function createFormViews(g: Game, halo: Halo, fx?: Particles): FormViews {
  const bodies = new Map<Entity, FormBody>();
  const reader = createBlowReader(g);
  const colours = new Map<string, [number, number, number]>();
  let budget = 0;
  const bodyOf = (id: Entity): FormBody => {
    let b = bodies.get(id);
    if (!b) bodies.set(id, (b = { gaps: [], next: 0, blows: [], burst: false }));
    return b;
  };
  g.events.on('Hit', (e) => {
    const b = bodies.get(e.target); // (only a form drawn is known here)
    if (!b || e.outcome === 'dodged' || e.lingering) return;
    const blow = reader.read(e.attacker, e.target, e.outcome, e.damage, e.limb);
    if (blow) b.blows.push({ points: blow.points, dx: blow.dx, dy: blow.dy, dz: blow.dz, width: PARTED[blow.kind] });
  });

  const matterOf = (kind: string | undefined) => ({ ...FORM_FX.mist, accent: undefined, glow: false, ...(kind ? FORM_FX.kinds[kind] : undefined) }); // the mist, or the form's own kind of it
  const mist = (x: number, y: number, z: number, d: FormDraw, burst: number): void => {
    const m = matterOf(formOf(d.model).layers.matter?.kind);
    const r = (a: number, b: number): number => a + (b - a) * Math.random();
    fx!.spawn({
      x: x + r(-0.04, 0.04), y: y + r(-0.04, 0.04), z: z + r(-0.04, 0.04),
      vx: r(-0.12, 0.12) * (1 + burst), vy: r(0.02, 0.14) * (1 + burst), vz: r(-0.12, 0.12) * (1 + burst),
      life: r(m.life[0], m.life[1]) * (1 + 0.4 * burst), size: r(m.size[0], m.size[1]) * d.scale, grow: m.grow, color: [...(m.accent && Math.random() < 0.25 ? m.accent : m.colour)] as [number, number, number],
      alpha: m.alpha * d.look.opacity, drag: 0.6, gravity: -0.03, drift: 1, ...(m.glow && { glow: true }),
    });
  };

  return {
    begin() { budget = FORM_FX.mist.most; },
    draw(d) {
      const laid = formOf(d.model);
      const b = bodyOf(d.id);
      const gone = d.dissolve;
      for (const light of laid.layers.light ?? []) { // its light: where a face would be, and its fingertips
        const anchor = d.model.anchors.find((n) => n.name === light.anchor);
        if (!anchor || gone > 0.6) continue;
        let rgb = colours.get(light.colour);
        if (!rgb) colours.set(light.colour, (rgb = rgbOf(light.colour)));
        pointOn(d.mats, 0, anchor.bone, anchor.at, P);
        halo(P.x, P.y, P.z, FORM_FX.light.spread * light.size * d.scale, rgb, FORM_FX.light.gain * (1 - gone), d.look, d.out);
      }
      for (const blow of b.blows.splice(0)) { // a blow parts its veils where its path crossed them, as the rest pose has that spot
        let hit = null as ReturnType<typeof partNear>;
        for (let i = 0; i < blow.points.length; i += 3) {
          const near = partNear(d.model, d.mats, d.scale, blow.points[i], blow.points[i + 1], blow.points[i + 2]);
          if (near && (!hit || near.gap < hit.gap)) hit = near;
        }
        if (!hit) continue;
        restOf(d.mats, hit.bone, hit.nx, hit.ny, hit.nz, P);
        restWay(d.mats, hit.bone, blow.dx, blow.dy, blow.dz, Q);
        b.gaps[b.next++ % SKIN_WOUNDS.most] = { at: d.time, width: FORM_FX.part.width * blow.width, px: P.x, py: P.y, pz: P.z, dx: Q.x, dy: Q.y, dz: Q.z };
      }
      for (let i = 0; i < (d.gaps === false ? 0 : SKIN_WOUNDS.most); i++) { // each gap as open as it is now: at once, then closing
        const gap = b.gaps[i];
        const o = d.o + (SKIN_WOUNDS.at + i * 2) * 4;
        const age = gap ? d.time - gap.at : Infinity;
        const open = age < FORM_FX.part.open ? age / FORM_FX.part.open : Math.exp(-(age - FORM_FX.part.open) / (FORM_FX.part.close / 3));
        if (!gap || open < 0.02) { d.rows.fill(0, o, o + 8); continue; }
        d.rows.set([gap.px, gap.py, gap.pz, gap.width * open, gap.dx, gap.dy, gap.dz, 9], o);
      }
      if (!fx) return;
      const [bx, by, bz] = [d.rows[d.o + 12], d.rows[d.o + 13], d.rows[d.o + 14]]; // (where it stands: modelViews.ts writes it)
      const near = Math.hypot(bx - d.eye.x, bz - d.eye.z) < FORM_FX.mist.reach;
      const matter = matterOf(laid.layers.matter?.kind);
      if (gone > 0 && !b.burst && laid.tips.length) { // it dies: all of it goes up as mist (but veils that shed none)
        b.burst = true;
        for (let k = 0; k < matter.death; k++) {
          const tip = laid.tips[k % laid.tips.length];
          pointOn(d.mats, 0, tip.bone, tip.at, Q);
          const t = Math.random();
          mist(Q.x + (bx - Q.x) * t * 0.6, Q.y + (by + d.model.height * 0.6 - Q.y) * t, Q.z + (bz - Q.z) * t * 0.6, d, 1);
        }
      }
      if (!near) return;
      const chance = matter.rate * d.dt * (1 + 3 * gone);
      for (const tip of laid.tips) {
        if (budget <= 0 || Math.random() > chance) continue;
        budget--;
        pointOn(d.mats, 0, tip.bone, tip.at, Q);
        mist(Q.x, Q.y, Q.z, d, 0);
      }
    },
    forget(live) {
      for (const id of bodies.keys()) if (!live.has(id)) bodies.delete(id);
    },
  };
}
