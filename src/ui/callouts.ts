/**
 * What a blow did, said where it happened (docs/HUD.md; 2026-12-29): a parry, a riposte, a wind-up broken off, a guard broken. The word stands by the foe for a moment, rises a little and is gone. It was a line of
 * the notices', which said it a second late when another stood there, and in the middle of the screen when it had happened at its edge.
 */

import type { Camera } from 'three';
import type { Entity } from '../core/ecs';
import { t } from '../core/i18n';
import { CALLOUT } from '../data/hudTuning';
import type { Key } from '../data/lang';
import type { Game, HitOutcome } from '../systems/components';
import { el, setStyle } from './hudKit';
import { reducedMotion } from './menuFx';
import { layerSize, onPicture, underCorners } from './onPicture';

/** By how a blow was met: the word when the investigator struck it, and when they were struck; at whom it is said, and whether it is to their good. */
const WORDS: Partial<Record<HitOutcome, { dealt?: Key; taken?: Key }>> = {
  parried: { taken: 'hud.parry' },
  riposte: { dealt: 'hud.riposte' },
  interrupted: { dealt: 'hud.interrupted' },
  guardBreak: { dealt: 'hud.guardBroken', taken: 'hud.guardBroken' },
};

export interface Callouts {
  update(camera: Camera, now: number, seen: boolean): void;
}

/** Where a word's middle stands on a layer `w` by `h`: at its foe, but inside the picture, out of the corners the vitals and the compass have, and under any word that was there before it. */
export function calloutSpot(x: number, y: number, w: number, h: number, before: readonly { x: number; y: number }[]): { x: number; y: number } {
  const at = { x: Math.min(0.9, Math.max(0.1, x)) * w, y: Math.min(0.8, Math.max(0.12, y)) * h };
  const free = CALLOUT.line / 2 + CALLOUT.rises;
  at.y = underCorners(at.x, CALLOUT.half, at.y - free, w) + free;
  for (const other of [...before].sort((a, b) => a.y - b.y)) {
    const over = Math.abs(other.x - at.x) < CALLOUT.half * 2 && Math.abs(other.y - at.y) < CALLOUT.line;
    if (over) at.y = other.y + CALLOUT.line;
  }
  return at;
}

export function createCallouts(g: Game, parent: HTMLElement): Callouts {
  const me = g.player.id;
  const words = Array.from({ length: CALLOUT.most }, () => {
    const it = el('', '', parent);
    it.className = 'callout';
    return { it, by: null as Entity | null, at: -Infinity, down: 0, spot: { x: 0, y: 0, z: 0 } }; // (`down`: how far another word has moved it, kept so that it does not leap back)
  });
  let next = 0;
  g.events.on('Hit', (e) => {
    const w = WORDS[e.outcome];
    const key = e.attacker === me ? w?.dealt : e.target === me ? w?.taken : undefined;
    if (!key) return;
    const own = e.outcome === 'guardBreak' && e.target === me; // the investigator's own guard: said at them, and to their harm
    const it = words[(next = (next + 1) % words.length)];
    it.it.textContent = t(key);
    it.it.dataset.tone = own ? 'ill' : e.outcome === 'interrupted' ? 'plain' : 'good';
    [it.by, it.at, it.down] = [e.attacker === me ? e.target : own ? me : e.attacker, performance.now(), 0];
  });
  return {
    update(camera, now, seen) {
      const { w, h } = layerSize();
      const said: { x: number; y: number }[] = [];
      for (const it of [...words].sort((a, b) => a.at - b.at)) {
        const age = (now - it.at) / 1000;
        const p = it.by === null ? undefined : g.ecs.c.transform.get(it.by)?.pos;
        if (p && it.by !== null) it.spot = { x: p.x, y: p.y + Math.min(CALLOUT.highest, (g.ecs.c.body.get(it.by)?.height ?? 1.8) * CALLOUT.at), z: p.z }; // (one that has fallen leaves its place)
        const on = seen && age < CALLOUT.lasts ? onPicture(it.spot, camera) : null;
        setStyle(it.it, 'display', on?.ahead ? 'block' : 'none');
        if (!on?.ahead) continue;
        const k = Math.max(0, age / CALLOUT.lasts);
        const alone = calloutSpot(on.x, on.y, w, h, []);
        it.down = Math.max(it.down, calloutSpot(on.x, on.y, w, h, said).y - alone.y);
        const [x, y] = [alone.x, alone.y + it.down];
        said.push({ x, y });
        const still = reducedMotion();
        const pop = still ? 1 : 1 + 0.22 * Math.max(0, 1 - age / 0.14);
        setStyle(it.it, 'transform', `translate(${x.toFixed(1)}px,${(y - (still ? 0 : CALLOUT.rises * (1 - (1 - k) ** 2))).toFixed(1)}px) translate(-50%,-50%) scale(${pop.toFixed(3)})`);
        setStyle(it.it, 'opacity', Math.min(1, age / 0.06, (1 - k) / 0.4).toFixed(2));
      }
    },
  };
}
