/**
 * A blow from out of sight (docs/HUD.md; 2026-12-29): while a foe that is off the picture winds one up at the investigator, a faint crescent stands about the middle of the picture on the side it comes from, and is
 * gone the moment the blow has fallen. Three at most, those that fall first; never one for a foe that can be seen, whose own body tells it. Subtle, and quick to go: what the author asked of every
 * sign of a blow (round 60).
 */

import type { Camera } from 'three';
import type { Entity } from '../core/ecs';
import { THREAT } from '../data/hudTuning';
import { isAbsent, type Game } from '../systems/components';
import { viewAngle } from '../systems/lockOn';
import { el, setStyle } from './hudKit';
import { onPicture } from './onPicture';
import { woundUp } from './openings';

interface Coming {
  id: Entity;
  way: number; // radians from ahead, to the right
  come: number; // 0..1
}

/** The blows being wound up at the investigator by what is off the picture, the one that falls first, first. */
export function unseenBlows(g: Game, camera: Camera): Coming[] {
  const c = g.ecs.c;
  const out: Coming[] = [];
  const view = { x: camera.position.x, z: camera.position.z, yaw: g.camera.yaw };
  for (const [id, br] of c.brain) {
    if (br.state !== 'engage' || br.target !== g.player.id || c.dead.has(id)) continue;
    const come = woundUp(g, id);
    const at = come === null ? undefined : c.transform.get(id)?.pos;
    if (come === null || !at || isAbsent(g, id)) continue;
    const high = c.body.get(id)?.height ?? 1.8;
    const spot = onPicture({ x: at.x, y: at.y + high * 0.6, z: at.z }, camera);
    const edge = THREAT.edge;
    if (spot.ahead && spot.x > edge && spot.x < 1 - edge && spot.y > -0.25 && spot.y < 1.25) continue; // it is seen
    const me = c.transform.get(g.player.id)!.pos;
    out.push({ id, way: viewAngle({ ...view, x: me.x, z: me.z }, at), come });
  }
  return out.sort((a, b) => b.come - a.come).slice(0, THREAT.most);
}

export interface ThreatMarks {
  /** Where the first of them comes from, -1..1 across the picture and down it, or null: the eye in the dial looks there. */
  readonly from: { x: number; y: number } | null;
  update(camera: Camera, now: number, seen: boolean): void;
}

export function createThreatMarks(g: Game, parent: HTMLElement): ThreatMarks {
  const { radius: R, half, thick } = THREAT;
  const at = (r: number, a: number): string => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
  // a crescent: its outer edge a part of the circle, its inner one flatter, so that it thins to nothing at both ends
  const d = `M${at(R, -half)}A${R} ${R} 0 0 1 ${at(R, half)}A${(R * 1.32).toFixed(1)} ${(R * 1.32).toFixed(1)} 0 0 0 ${at(R, -half)}Z`;
  const root = el('', '', parent);
  root.className = 'threats';
  const box = R + thick + 12;
  const marks = Array.from({ length: THREAT.most }, () => {
    const it = el('', '', root);
    it.className = 'threat';
    it.innerHTML = `<svg width="${box * 2}" height="${box * 2}" viewBox="${-box} ${-box} ${box * 2} ${box * 2}" aria-hidden="true"><path d="${d}"/></svg>`;
    return { it, id: null as Entity | null, lit: 0 };
  });
  let from: { x: number; y: number } | null = null;
  let last = 0;
  return {
    get from() {
      return from;
    },
    update(camera, now, seen) {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const coming = seen ? unseenBlows(g, camera) : [];
      from = coming.length ? { x: Math.sin(coming[0].way), y: -Math.cos(coming[0].way) } : null;
      for (const m of marks) if (m.id !== null && !coming.some((b) => b.id === m.id) && m.lit <= 0) m.id = null;
      for (const b of coming) {
        const m = marks.find((x) => x.id === b.id) ?? marks.find((x) => x.id === null);
        if (!m) continue;
        m.id = b.id;
        m.lit = Math.min(THREAT.faint + (THREAT.full - THREAT.faint) * b.come, m.lit + dt / THREAT.comes);
        setStyle(m.it, 'transform', `rotate(${b.way.toFixed(3)}rad)`);
      }
      for (const m of marks) {
        if (!coming.some((b) => b.id === m.id)) m.lit = Math.max(0, m.lit - dt / THREAT.goes);
        setStyle(m.it, 'display', m.lit > 0 ? 'block' : 'none');
        if (m.lit > 0) setStyle(m.it, 'opacity', m.lit.toFixed(2));
      }
    },
  };
}
