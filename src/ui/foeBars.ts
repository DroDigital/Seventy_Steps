/**
 * The plates over common foes: a name and a thin line of life above the head of each that is hunting the investigator, wounded or locked on to, within reach and in plain sight, nearest first. A horror's
 * stands at the foot of the screen (ui/bossHud.ts), and so would its decoys' (they have none here, which would give them away). Beside the bar, what a run of blows adds up to (round 14, ui/damageTally.ts);
 * the investigator's allies wear theirs too, marked and in the sea's colour, so that none is taken for a foe (round 19); and none lies over another (round 32, ui/plateLayout.ts).
 *
 * To the left of the bar stand the signs of what the investigator has brought on it, or begun to (ui/ailSigns.ts).
 *
 * 2026-12-29 (docs/HUD.md): the names were 10.5 px; the one locked on is told from the rest, and shows under its bar how far its poise is worn; and while a foe stands open to a riposte its bar is gold.
 */

import type { Camera } from 'three';
import type { Entity } from '../core/ecs';
import { story } from '../core/i18n';
import { FOE_BARS } from '../data/tuning';
import { isAbsent, isConcealed, isUnseen, type Game } from '../systems/components';
import { isPilot } from '../systems/seats';
import { hasLineOfSight } from '../world/colliders';
import { ailStates, createAilMarks } from './ailSigns';
import { createTally, markKeen } from './damageTally';
import { BRIGHT } from './hudCss';
import { el, percent, setStyle, setText } from './hudKit';
import { layerSize, onPicture, underCorners } from './onPicture';
import { opening } from './openings';
import { layoutPlates, PLATE_HEIGHT, plateWidth, signsWidth, type PlateIn } from './plateLayout';

const SIGN = 17; // pixels: the small signs of what afflicts it
const OVER = 6; // the plate's foot stands this many pixels under the point over the head it hangs from

export interface FoeBars {
  update(camera: Camera, now: number, seen: boolean): void;
}

export function createFoeBars(g: Game, parent: HTMLElement): FoeBars {
  const slots = Array.from({ length: FOE_BARS.max }, () => {
    const root = el('', '', parent);
    root.className = 'plate';
    const part = (cls: string, into: HTMLElement = root, tag = 'div'): HTMLElement => {
      const e = document.createElement(tag);
      e.className = cls;
      into.append(e);
      return e;
    };
    const name = part('name');
    const life = part('life');
    const [ghost, fill] = [part('ghost', life, 'i'), part('fill', life, 'i')];
    const worn = part('', part('worn'), 'i');
    return { root, name, ghost, fill, worn, sum: part('sum'), ails: createAilMarks(root, SIGN) };
  });
  const tally = createTally(g);

  /** An ally at the investigator's side: following them, or fighting for them. */
  const ally = (id: Entity): boolean => {
    const br = g.ecs.c.brain.get(id);
    return br?.def.archetype === 'ally' && (br.state === 'follow' || br.state === 'engage');
  };

  function shown(id: Entity): boolean {
    const c = g.ecs.c;
    const cb = c.combatant.get(id);
    if (cb && ally(id)) return !isAbsent(g, id) && !isUnseen(g, id) && c.actor.get(id)?.move !== 'death';
    if (!cb || cb.faction !== 'enemy' || c.fight.has(id) || c.phantom.get(id)?.decoy) return false;
    if (isAbsent(g, id) || isConcealed(g, id) || isUnseen(g, id) || c.actor.get(id)?.move === 'death') return false;
    const br = c.brain.get(id);
    if (br?.def.params.hide === 'invisible' && g.lock.target !== id) return false;
    const h = c.health.get(id);
    return !!h && (h.hp < h.max || g.lock.target === id || g.coop?.lock.target === id || (br?.state === 'engage' && isPilot(g, br.target))); // (a companion's foes too: local co-op)
  }

  /** The plates there is a reason and a place for, the foe locked on first, then the nearest. */
  function wanted(camera: Camera): { plates: PlateIn[]; names: Map<Entity, string> } {
    const c = g.ecs.c;
    const me = c.transform.get(g.player.id)!.pos;
    const picks: [number, Entity][] = [];
    for (const id of c.combatant.keys()) {
      const p = c.transform.get(id)?.pos;
      if (!p || id === g.player.id) continue;
      const d = Math.hypot(p.x - me.x, p.z - me.z);
      if (d <= FOE_BARS.range && shown(id)) picks.push([d, id]);
    }
    picks.sort((a, b) => (a[1] === g.lock.target ? -1 : b[1] === g.lock.target ? 1 : a[0] - b[0]));
    const { w, h } = layerSize();
    const eye = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const names = new Map<Entity, string>();
    const plates: PlateIn[] = [];
    for (const [, id] of picks) {
      if (plates.length >= slots.length) break;
      const p = c.transform.get(id)!.pos;
      const top = { x: p.x, y: p.y + (c.body.get(id)?.height ?? 1.8) + FOE_BARS.height, z: p.z };
      const at = onPicture(top, camera);
      if (!at.ahead || Math.abs(at.x - 0.5) > 0.55 || Math.abs(at.y - 0.5) > 0.55) continue;
      if (!hasLineOfSight(g.world, eye, { ...top, y: top.y - 0.4 })) continue;
      const name = story(c.combatant.get(id)!.name); // in the language chosen (1.5.0)
      names.set(id, ally(id) ? `✦ ${name}` : name);
      const [x, y, width] = [Math.round(at.x * w), Math.round(at.y * h) + OVER - PLATE_HEIGHT, plateWidth(names.get(id)!)];
      const least = underCorners(x, width / 2, -Infinity, w);
      const keep = id === g.lock.target;
      if (least - y > FOE_BARS.strays && !keep) continue; // (behind the vitals or the compass: so far from its head it would be another's)
      plates.push({ id, x, y: Math.max(y, least), width, keep, least, signs: signsWidth(ailStates(g, id).length, SIGN) });
    }
    return { plates, names };
  }

  const flag = (e: HTMLElement, name: string, on: boolean): void => {
    if ((e.dataset[name] === '1') !== on) e.dataset[name] = on ? '1' : '0';
  };

  return {
    update(camera, now, seen) {
      const { plates, names } = seen ? wanted(camera) : { plates: [], names: new Map<Entity, string>() };
      let n = 0;
      for (const at of layoutPlates(plates)) {
        const s = slots[n++];
        const c = g.ecs.c;
        const [h, poise] = [c.health.get(at.id)!, c.poise.get(at.id)];
        const held = at.id === g.lock.target;
        const left = opening(g, at.id);
        setText(s.name, names.get(at.id)!);
        flag(s.root, 'ally', ally(at.id));
        flag(s.root, 'held', held);
        flag(s.root, 'open', left > 0);
        setStyle(s.fill, 'width', percent(h.hp, h.max));
        setStyle(s.ghost, 'width', percent(tally.chip(at.id, h.hp / h.max, now), 1));
        const worn = left > 0 ? left : held && poise ? 1 - poise.value / (poise.max || 1) : 0;
        setStyle(s.worn, 'width', percent(worn > 0.03 ? worn : 0, 1));
        const [sum, shows] = tally.total(at.id, now);
        setText(s.sum, sum);
        setStyle(s.sum, 'opacity', shows.toFixed(2));
        markKeen(s.sum, tally.keen(at.id, now), BRIGHT);
        s.ails.show(g, at.id);
        setStyle(s.root, 'transform', `translate(${at.x}px,${at.y}px) translateX(-50%)`);
        setStyle(s.root, 'display', 'block');
      }
      for (; n < slots.length; n++) setStyle(slots[n].root, 'display', 'none');
    },
  };
}
