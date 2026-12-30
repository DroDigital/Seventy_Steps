/**
 * Signs over the heads of those who have something for the investigator (round 39): a small five-branched star, as the Elder Signs are cut, faint and slowly breathing, pale violet for someone who will
 * ask a quest of them and bone-white, with a lit heart, for someone a quest under way waits on (systems/questMarks.ts). They show in plain sight within sixty paces, fainter with distance, and give way as
 * the investigator comes near enough to talk. 2026-12-29: a dark line under the star's own, so that it is seen over snow; and with *Reduced motion* it hangs still.
 */

import type { Camera } from 'three';
import type { Game } from '../systems/components';
import { npcEntity } from '../systems/npcs';
import { questMarks, type Mark } from '../systems/questMarks';
import { hasLineOfSight } from '../world/colliders';
import { el, setStyle } from './hudKit';
import { layerSize, onPicture } from './onPicture';

const RANGE = 60; // paces
const NEAR = 4; // closer than this, the talk's own prompt is enough
const LIFT = 0.55; // above the head
const EVERY = 30; // frames between two looks at who has something to say

const STAR = [0, 1, 2, 3, 4].map((i) => { // the pentagram, drawn in one stroke
  const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
  return `${(8 * Math.cos(a)).toFixed(2)},${(8 * Math.sin(a)).toFixed(2)}`;
}).join(' ');

export interface QuestMarks {
  update(camera: Camera, seen: boolean): void;
}

export function createQuestMarks(g: Game, parent: HTMLElement): QuestMarks {
  const signs = new Map<string, { root: HTMLElement; mark: Mark }>();
  let marks = new Map<string, Mark>();
  let at = -Infinity;

  const make = (mark: Mark): { root: HTMLElement; mark: Mark } => {
    const root = el('', '', parent);
    root.className = 'asks';
    root.dataset.mark = mark;
    const heart = mark === 'answer' ? '<circle r="2"/>' : '';
    root.innerHTML = `<svg width="28" height="28" viewBox="-14 -14 28 28" fill="none" stroke-linejoin="round" aria-hidden="true"><polygon class="under" points="${STAR}"/><polygon class="over" points="${STAR}"/>${heart}</svg>`;
    return { root, mark };
  };

  return {
    update(camera, seen) {
      if (g.frame - at >= EVERY) [marks, at] = [questMarks(g), g.frame];
      const c = g.ecs.c;
      const me = c.transform.get(g.player.id)!.pos;
      const eye = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
      const { w, h } = layerSize();
      const there = new Set<string>();
      for (const [id, mark] of seen ? marks : []) {
        const e = npcEntity(g, id);
        const p = e === undefined ? undefined : c.transform.get(e)?.pos;
        if (e === undefined || !p || c.health.get(e)?.hp === 0) continue;
        const d = Math.hypot(p.x - me.x, p.z - me.z);
        if (d > RANGE || d < NEAR) continue;
        const top = { x: p.x, y: p.y + (c.body.get(e)?.height ?? 1.8) + LIFT, z: p.z };
        const spot = onPicture(top, camera);
        if (!spot.ahead || Math.abs(spot.x - 0.5) > 0.53 || Math.abs(spot.y - 0.5) > 0.53) continue;
        if (!hasLineOfSight(g.world, eye, { ...top, y: top.y - 0.5 })) continue;
        let s = signs.get(id);
        if (!s || s.mark !== mark) {
          s?.root.remove();
          signs.set(id, (s = make(mark)));
        }
        const fade = Math.min(1, (RANGE - d) / 25, (d - NEAR) / 3);
        setStyle(s.root, 'transform', `translate(${Math.round(spot.x * w)}px,${Math.round(spot.y * h)}px)`);
        setStyle(s.root, 'opacity', (0.85 * fade).toFixed(2));
        setStyle(s.root, 'display', 'block');
        there.add(id);
      }
      for (const [id, s] of signs) if (!there.has(id)) setStyle(s.root, 'display', 'none');
    },
  };
}
