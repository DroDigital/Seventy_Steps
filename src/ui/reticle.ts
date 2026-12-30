/**
 * The mark on the foe locked on to (docs/HUD.md; 2026-12-29): four strokes about a point, the sides of a small diamond. They close on it as it takes hold. What the revolver can do from here is read off it:
 * the strokes stand apart as the bullet loses its force with the distance, and the point is hollow while the cylinder is empty. While the foe stands open to a riposte they join into a diamond of gold
 * that closes with the time left, by the clock of the slivers that hang in the world (render/stanceFx.ts). Behind the camera, or with a menu open, there is none.
 */

import type { Camera } from 'three';
import { RETICLE } from '../data/hudTuning';
import type { Game } from '../systems/components';
import { falloff } from '../systems/gun';
import { aimPoint } from '../systems/lockOn';
import { distXZ } from '../core/geom';
import { el, setStyle } from './hudKit';
import { layerSize, onPicture } from './onPicture';
import { opening } from './openings';
import { reducedMotion } from './menuFx';

/** The sides of the diamond, each by the way it stands off from the middle. */
const SIDES: readonly (readonly [x: number, y: number])[] = [[1, -1], [1, 1], [-1, 1], [-1, -1]];

export interface Reticle {
  /** Where it stands, 0..1 across the picture and down it, or null. */
  readonly at: { x: number; y: number } | null;
  update(camera: Camera, now: number, seen: boolean): void;
}

export function createReticle(g: Game, parent: HTMLElement): Reticle {
  const it = el('', '', parent);
  it.className = 'reticle';
  const R = RETICLE.radius;
  const side = ([x, y]: readonly [number, number], long: number): string => { // from corner to corner, with `long` of it drawn about its middle
    const [ax, ay, bx, by] = [0, y * R, x * R, 0];
    const cut = (1 - long) / 2;
    const at = (k: number): string => `${(ax + (bx - ax) * k).toFixed(2)} ${(ay + (by - ay) * k).toFixed(2)}`;
    return `M${at(cut)}L${at(1 - cut)}`;
  };
  it.innerHTML = `<svg width="64" height="64" viewBox="-32 -32 64 64" fill="none" aria-hidden="true"><g class="four">${SIDES.map((s) => `<g class="side"><path class="under" d="${side(s, 0.56)}"/><path class="over" d="${side(s, 0.56)}"/></g>`).join('')}</g><path class="whole" d="M0 ${-R}L${R} 0L0 ${R}L${-R} 0Z"/><circle class="point" r="2.1"/></svg>`;
  const sides = [...it.querySelectorAll<SVGElement>('.side')];
  const whole = it.querySelector<SVGElement>('.whole')!;
  let held: number | null = null;
  let since = 0;
  let at: { x: number; y: number } | null = null;
  const flag = (name: string, on: boolean): void => {
    if ((it.dataset[name] === '1') !== on) it.dataset[name] = on ? '1' : '0';
  };
  const move = (e: SVGElement, to: string): void => {
    if (e.style.transform !== to) e.style.transform = to;
  };
  return {
    get at() {
      return at;
    },
    update(camera, now, seen) {
      const id = g.lock.target;
      const aim = seen && id !== null ? aimPoint(g, id) : null;
      const spot = aim && onPicture(aim, camera);
      at = spot?.ahead ? { x: spot.x, y: spot.y } : null;
      setStyle(it, 'display', at ? 'block' : 'none');
      if (!at || !aim || id === null) return void (id === null && (held = null));
      if (held !== id) [held, since] = [id, now];
      const { w, h } = layerSize();
      setStyle(it, 'transform', `translate(${(at.x * w).toFixed(1)}px,${(at.y * h).toFixed(1)}px)`);
      const taken = reducedMotion() ? 1 : Math.min(1, (now - since) / RETICLE.takes);
      const ease = 1 - (1 - taken) ** 3;
      const me = g.ecs.c.transform.get(g.player.id)!.pos;
      const spread = Math.round(((1 - falloff(distXZ(aim, me), g.player.gun)) * RETICLE.spread + (1 - ease) * RETICLE.from) * 4) / 4;
      sides.forEach((s, i) => move(s, `translate(${(SIDES[i][0] * spread * 0.707).toFixed(2)}px,${(SIDES[i][1] * spread * 0.707).toFixed(2)}px)`));
      setStyle(it, 'opacity', ease.toFixed(2));
      const left = opening(g, id);
      flag('open', left > 0);
      if (left > 0) move(whole, `scale(${(RETICLE.open.shut + (RETICLE.open.wide - RETICLE.open.shut) * left).toFixed(3)})`);
      flag('empty', g.player.ammo === 0);
    },
  };
}
