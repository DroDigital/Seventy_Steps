/** A blow is seen to land where it is counted (render/blowLands.ts): in the stop it makes, his weapon comes to the foe and waits in them, and not in the air on its way there. */

import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { createActorViews } from '../src/render/actorViews';
import { landing, newLanding } from '../src/render/blowLands';
import { FEEL } from '../src/render/feel';
import type { Figure } from '../src/render/figures';
import { startMove } from '../src/systems/actions';
import { stepGame } from '../src/systems/game';
import { stepAt } from '../src/systems/travel';
import { place, scriptedGame } from './helpers';

const { shake } = FEEL;
beforeAll(() => void (FEEL.shake = 0)); // (he is shaken where he stands in a stop: not what is measured here)
afterAll(() => void (FEEL.shake = shake));

/** Metres from what he has in his right hand to a body's side: its edges looked at every 3 cm. */
const edges = new Map<THREE.BufferGeometry, THREE.Vector3[]>();
function gapOf(f: Figure, at: { x: number; y: number; z: number }, body: { radius: number; height: number }): number {
  f.root.updateMatrixWorld(true);
  const [mesh] = Object.values(f.arms!).filter((m) => m.visible) as THREE.Mesh[];
  let points = edges.get(mesh.geometry);
  if (!points) {
    const p = mesh.geometry.attributes.position, index = mesh.geometry.index, [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
    const corner = (k: number): number => index?.getX(k) ?? k;
    edges.set(mesh.geometry, (points = []));
    for (let k = 0; k < (index ?? p).count; k++) {
      a.fromBufferAttribute(p, corner(k));
      b.fromBufferAttribute(p, corner(k % 3 === 2 ? k - 2 : k + 1));
      const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.03));
      if (n > 1 || k % 4 === 0) for (let i = 0; i < n; i++) points.push(a.clone().lerp(b, i / n));
    }
  }
  const v = new THREE.Vector3();
  return Math.min(...points.map((q) => {
    v.copy(q).applyMatrix4(mesh.matrixWorld);
    return Math.hypot(v.x - at.x, v.y - THREE.MathUtils.clamp(v.y, at.y + body.radius, at.y + body.height - body.radius), v.z - at.z) - body.radius;
  }));
}

/** He strikes one who stands `far` metres before him, drawn sixty times a second: at each picture the simulation's frame of the blow, whether it is stopped there, and how far his weapon is from them. */
function strike(weapon: (typeof WEAPON_IDS)[number], move: string, far: number) {
  const { g, player, dummy, deepOne } = scriptedGame();
  for (const id of [...g.ecs.c.model.keys()]) if (id !== player) g.ecs.c.model.delete(id);
  place(g, player, 0, 0, 0);
  place(g, dummy, 0, far, Math.PI);
  place(g, deepOne, 40, 40, 0);
  const a = g.ecs.c.actor.get(player)!;
  g.player.weapon = weapon;
  a.moves = armedMoves(weapon);
  const views = createActorViews(new THREE.Scene(), g);
  let time = 0;
  const step = () => (stepGame(g, emptyInput()), views.update(0, (time += 1 / SIM.hz)));
  for (let i = 0; i < 12; i++) step();
  startMove(a, move);
  const f = new Map(views.figures()).get(player)!, body = g.ecs.c.body.get(dummy)!, last = a.moves[move].hit!.window[1];
  const seen: { frame: number; struck: boolean; stopped: boolean; gap: number; boots: THREE.Vector3[] }[] = [];
  for (let i = 0; i < 90 && a.move === move && a.frame <= last; i++) {
    step();
    const { frame, hitstop, hits } = a;
    if (a.move !== move || frame < a.moves[move].hit!.window[0] - 1) continue;
    const gap = gapOf(f, g.ecs.c.transform.get(dummy)!.pos, body);
    seen.push({ frame, struck: hits.size > 0, stopped: hitstop > 0 || a.frozen, gap, boots: [f.footR, f.footL].map((b) => b.getWorldPosition(new THREE.Vector3())) });
  }
  return seen;
}

describe('a blow that lands', () => {
  it.each(WEAPON_IDS)('is at the foe within two pictures of being counted, with the %s, and stays there while it stops them both', (weapon) => {
    for (const [move, def] of Object.entries(armedMoves(weapon))) {
      if (!def.hit) continue;
      for (const far of [1.5, 1.9]) {
        const seen = strike(weapon, move, far), at = seen.findIndex((s) => s.struck), name = `${weapon}.${move} at ${far} m`;
        if (at < 0) continue; // (a thrust from so near is past them before it counts)
        const nearest = Math.min(...seen.map((s) => s.gap));
        const stop = seen.slice(at).filter((s) => s.stopped);
        expect(stop.length, `${name}: stops`).toBeGreaterThan(def.hit.hitstop - 1);
        const there = stop.findIndex((s) => s.gap < Math.max(0.02, nearest + 0.06));
        expect(there, `${name}: is not at the foe in the stop (${stop.map((s) => s.gap.toFixed(2)).join(' ')}; at its nearest ${nearest.toFixed(2)})`).toBeGreaterThanOrEqual(0);
        expect(there, `${name}: late`).toBeLessThanOrEqual(2);
        for (const s of stop.slice(there)) expect(s.gap, `${name}: leaves the foe while it is stopped`).toBeLessThan(Math.max(0.05, nearest + 0.1));
      }
    }
  });

  it('draws no frame of a blow twice as fast, or backwards, and is where the simulation is again by the end of its window', () => {
    for (const weapon of WEAPON_IDS) {
      for (const [move, def] of Object.entries(armedMoves(weapon))) {
        if (!def.hit) continue;
        const { g, player, dummy, deepOne } = scriptedGame();
        place(g, player, 0, 0, 0);
        place(g, dummy, 0, 1.8, Math.PI);
        place(g, deepOne, 40, 40, 0);
        const a = g.ecs.c.actor.get(player)!, l = newLanding();
        g.player.weapon = weapon;
        a.moves = armedMoves(weapon);
        startMove(a, move);
        let was = 0;
        for (let i = 1; i < 90; i++) {
          stepGame(g, emptyInput());
          if (a.move !== move) break;
          const now = landing(l, g, player, weapon, a, def, a.frame, i / SIM.hz);
          expect(now - was, `${weapon}.${move} @${a.frame}`).toBeGreaterThanOrEqual(0);
          expect(now - was, `${weapon}.${move} @${a.frame}`).toBeLessThan(1 + 1e-6);
          expect(now - a.frame, `${weapon}.${move} @${a.frame}: ahead`).toBeLessThanOrEqual(a.frame > def.hit.window[1] ? 0 : 5);
          was = now;
        }
      }
    }
  });

  it('keeps the boot he stands on where it is meanwhile', () => {
    for (const weapon of WEAPON_IDS) {
      for (const [move, def] of Object.entries(armedMoves(weapon))) {
        if (!def.hit) continue;
        const stop = strike(weapon, move, 1.9).filter((s) => s.stopped);
        for (let i = 1; i < stop.length; i++) {
          const slid = stop[i].boots.map((b, k) => Math.hypot(b.x - stop[i - 1].boots[k].x, b.z - stop[i - 1].boots[k].z));
          const rest = i === 1 ? stepAt(def.motion!, stop[0].frame) : 0; // (the simulation takes him to the end of the step it counts the blow in)
          expect(Math.min(...slid), `${weapon}.${move}, ${i} pictures into the stop`).toBeLessThan(rest + 0.01);
        }
      }
    }
  });
});
