/**
 * The blood of what he strikes on the investigator's weapon and clothes (docs/IMPACT.md §3; numbers: data/stains.ts; look: shaders/figureStain.ts).
 * Each weapon keeps its own. It dries and is wiped away as he goes; water he wades in, rain and a rest at a sign wash it off. The Gore
 * setting turns it off with the rest. Render only, and in no save.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { isWet } from '../data/gore';
import { STAINS } from '../data/stains';
import type { Game } from '../systems/components';
import { isPilot, pilotOf } from '../systems/seats';
import { seaTimeOf } from '../systems/waterFall';
import { inDungeon } from '../world/terrain';
import { LANDS } from './audio/impact';
import { GORE_SETTING, type Blood } from './blood';
import type { Figure } from './figures';
import type { Rgb } from './palette';
import { waterOver } from './wading';

/** Lets a material of his show it. */
export function takesStains(m: THREE.ShaderMaterial): void {
  m.defines.FIGURE_STAIN = '';
  m.uniforms.uStain = { value: new THREE.Vector4() };
  m.uniforms.uStainOn = { value: new THREE.Vector4() };
}

/** How muddy somebody's boots are, 0..1 (he has walked in his sleep: wakingView.ts). Water, rain and a rest take it off as they take the rest. */
const mud = new WeakMap<Figure, number>();
export const muddy = (f: Figure, much: number): void => void mud.set(f, much);

/** One thing's: its colour, how much of it (0..1), and when the last came on it. */
export interface Stain {
  color: [number, number, number];
  amount: number;
  at: number;
}

export const newStain = (): Stain => ({ color: [0, 0, 0], amount: 0, at: -Infinity });

/** More of it, `by` of the whole, in `color`: mixed with what is there by how much of each there is. */
export function stain(s: Stain, color: Rgb, by: number, time: number): void {
  if (by <= 0) return;
  const k = by / (s.amount + by);
  for (let i = 0; i < 3; i++) s.color[i] += (color[i] - s.color[i]) * k;
  s.amount = Math.min(1, s.amount + by);
  s.at = time;
}

/** What goes of it in `dt`: `wet` the share of him that is under water, `rain` how hard it falls on him; a weapon is wiped too. */
export function wash(s: Stain, dt: number, wet: number, rain: number, weapon: boolean): void {
  s.amount = Math.max(0, s.amount - dt * (wet / STAINS.wade + rain / STAINS.rain + (weapon ? 1 / STAINS.shed : 0)));
}

export interface Stains {
  /** After the figures are posed. */
  update(time: number): void;
}

export function createStains(g: Game, blood: Pick<Blood, 'kindOf' | 'colourOf'>, figures: () => Iterable<readonly [Entity, Figure]>): Stains {
  const worn = new Map<Entity, { clothes: Stain; weapons: Map<string, Stain> }>();
  const spans = new Map<THREE.BufferGeometry, readonly [number, number]>();
  let last = -1;
  const of = (id: Entity): { clothes: Stain; weapons: Map<string, Stain> } => {
    let w = worn.get(id);
    if (!w) worn.set(id, (w = { clothes: newStain(), weapons: new Map() }));
    return w;
  };

  g.events.on('Hit', (e) => {
    const pilot = pilotOf(g, e.attacker);
    if (!GORE_SETTING.on || !pilot || isPilot(g, e.target) || e.lingering || e.damage <= 0 || !LANDS.includes(e.outcome)) return;
    const kind = blood.kindOf(e.target);
    if (!isWet(kind)) return;
    const [from, to] = [g.ecs.c.transform.get(e.attacker), g.ecs.c.transform.get(e.target)];
    if (!from || !to) return;
    const time = seaTimeOf(g); // (the picture's clock, which it dries by: the frames stand still through a cutscene)
    const far = Math.hypot(to.pos.x - from.pos.x, to.pos.z - from.pos.z) - (g.ecs.c.body.get(e.target)?.radius ?? 0.4);
    const move = g.ecs.c.actor.get(e.attacker)?.move ?? '';
    const kill = e.outcome === 'kill';
    const mine = of(e.attacker);
    const color = blood.colourOf(kind);
    if (move === 'shoot') {
      if (far < STAINS.shot.reach) stain(mine.clothes, color, STAINS.shot.clothes, time);
      return;
    }
    const heavy = move.startsWith('heavy');
    const { weapon, clothes } = STAINS;
    let blade = mine.weapons.get(pilot.weapon);
    if (!blade) mine.weapons.set(pilot.weapon, (blade = newStain()));
    stain(blade, color, (heavy ? weapon.heavy : weapon.light) + (kill ? weapon.kill : 0), time);
    stain(mine.clothes, color, ((heavy ? clothes.heavy : clothes.light) + (kill ? clothes.kill : 0)) * Math.max(0, 1 - far / clothes.reach), time);
  });
  g.events.on('Rested', () => {
    worn.clear();
    for (const [, f] of figures()) mud.delete(f);
  });
  g.events.on('Respawned', ({ entity }) => void worn.delete(entity));
  g.events.on('Companion', ({ entity, change }) => void (change === 'returned' && worn.delete(entity))); // (who bled out comes back whole: systems/coopLife.ts)

  const lay = (m: THREE.Material | THREE.Material[], s: Stain | undefined, low: number, along: number, time: number, boots = 0): void => {
    const u = (m as THREE.ShaderMaterial).uniforms;
    if (!u?.uStain) return;
    (u.uStain.value as THREE.Vector4).set(s?.color[0] ?? 0, s?.color[1] ?? 0, s?.color[2] ?? 0, s && GORE_SETTING.on ? s.amount : 0);
    (u.uStainOn.value as THREE.Vector4).set(low, along, s ? Math.min(1, Math.max(0, time - s.at) / STAINS.dries) : 0, boots);
  };
  const span = (geo: THREE.BufferGeometry): readonly [number, number] => {
    let s = spans.get(geo);
    if (!s) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      const { min, max } = geo.boundingBox!;
      spans.set(geo, (s = [min.y, (max.y - min.y) * STAINS.along]));
    }
    return s;
  };

  const bootsOf = (g: Game, f: Figure, dt: number, falls: number): number => {
    const much = mud.get(f) ?? 0;
    if (much <= 0) return 0;
    const { x, y, z } = f.root.position;
    const over = waterOver(g, x, z);
    const left = much - dt * ((over !== null && over - y > 0.1 ? 1 / STAINS.wade : 0) + (inDungeon(x, z) ? 0 : falls / STAINS.rain));
    mud.set(f, left);
    return Math.max(0, left);
  };

  return {
    update(time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const w = g.overworld?.weather;
      const falls = w && (w.kind === 'rain' || w.kind === 'storm') ? w.amount : 0;
      for (const [id, f] of figures()) {
        const mine = worn.get(id);
        if (!f.arms || !isPilot(g, id)) continue;
        if (mine) {
          const { x, y, z } = f.root.position;
          const over = waterOver(g, x, z);
          const deep = over === null ? 0 : Math.min(1, Math.max(0, over - y) / 1.1);
          const rain = inDungeon(x, z) ? 0 : falls;
          wash(mine.clothes, dt, deep, rain, false);
          for (const s of mine.weapons.values()) wash(s, dt, deep, rain, true);
        }
        for (const [name, o] of Object.entries(f.arms)) {
          if (name === 'cane') continue; // (the cane whole: its blade is in it)
          const s = mine?.weapons.get(name.replace('_drawn', ''));
          o.traverse((m) => m instanceof THREE.Mesh && lay(m.material as THREE.Material, s, ...span(m.geometry as THREE.BufferGeometry), time));
        }
        if (f.skin) lay(f.skin.mesh.material as THREE.Material, mine?.clothes, 0, 0, time, bootsOf(g, f, dt, falls));
      }
    },
  };
}
