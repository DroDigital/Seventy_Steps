/**
 * The acts made for one person alone, and when anybody's figure is built (2026-12-28; render/personActs/, render/actorViews.ts): whoever is far
 * off is not built, but for the nearest of all; whoever has an act of their own is at it as soon as they are; their hands meet what they strike;
 * nothing of them jumps from one frame to the next, and nothing of them is ever quite still.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PEOPLE_VIEW } from '../src/data/peopleTuning';
import { SIM } from '../src/data/tuning';
import { createActorViews } from '../src/render/actorViews';
import { buildFigure, type Figure } from '../src/render/figures';
import { personAct } from '../src/render/personActs';
import { knucklesOf, turnOf } from '../src/render/personActs/limbs';
import { roundOf } from '../src/render/personActs/ed';
import { createWorldGame } from '../src/systems/game';
import { npcLife } from '../src/systems/npcLife';
import { folkSystem, standing } from '../src/systems/placeFolk';
import { personSpot } from '../src/world/personAt';
import { goTo } from './worldHelpers';

const DT = 1 / SIM.hz;
const JOINTS = ['body', 'torso', 'head', 'armR', 'armL', 'elbowR', 'elbowL', 'handR', 'handL', 'legR', 'legL', 'kneeR', 'kneeL', 'footR', 'footL'] as const;
const turns = (f: Figure): THREE.Quaternion[] => JOINTS.map((j) => f[j].quaternion.clone());

/** The investigator `d` metres behind Ed, the views made, and a way to let time go by. */
function atTheDoor(d = 2.1) {
  const g = createWorldGame();
  const spot = personSpot('ed')!;
  goTo(g, spot.x - Math.sin(spot.yaw) * d, spot.z - Math.cos(spot.yaw) * d, spot.yaw);
  folkSystem(g, 'arkham');
  const e = [...standing(g)].find(([, id]) => id === 'ed')![0];
  const views = createActorViews(new THREE.Scene(), g);
  const figure = (): Figure | undefined => [...views.figures()].find(([id]) => id === e)?.[1];
  let time = 0;
  const live = (seconds: number, each?: (f: Figure, t: number) => void): void => {
    for (let i = 0; i < Math.round(seconds * SIM.hz); i++) {
      g.frame++;
      npcLife(g, DT);
      views.update(1, (time += DT));
      if (each) each(figure()!, time);
    }
  };
  live(0.1);
  return { g, e, views, figure, live };
}

describe('the figures of the people', () => {
  it('are built as one comes near, and let go behind one; the nearest is there from the start', () => {
    const g = createWorldGame();
    const views = createActorViews(new THREE.Scene(), g);
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const far = (e: number): number => Math.hypot(g.ecs.c.transform.get(e)!.pos.x - g.ecs.c.transform.get(g.player.id)!.pos.x, g.ecs.c.transform.get(e)!.pos.z - g.ecs.c.transform.get(g.player.id)!.pos.z);
    const built = (): number[] => [...views.figures()].map(([e]) => e).filter((e) => g.ecs.c.npc.has(e));
    const seen = [...g.ecs.c.npc.keys()].filter((e) => g.ecs.c.model.has(e));
    views.update(1, 0.1);
    const nearest = seen.reduce((a, b) => (far(b) < far(a) ? b : a));
    expect(built()).toContain(nearest);
    for (const e of built()) if (e !== nearest) expect(far(e)).toBeLessThan(PEOPLE_VIEW.built);
    expect(built().length).toBeLessThan(seen.length / 2);
    const other = seen.reduce((a, b) => (far(b) > far(a) ? b : a));
    const at = g.ecs.c.transform.get(other)!.pos;
    [me.x, me.z] = [at.x + PEOPLE_VIEW.built + 25, at.z];
    views.update(1, 0.2);
    expect(built().includes(nearest), 'the one left behind').toBe(false);
    me.x = at.x + PEOPLE_VIEW.built - 5;
    views.update(1, 0.3);
    expect(built()).toContain(other);
  });
});

describe('an act made for one person alone', () => {
  it('Ed knocks three and then two, on the wood and not in the air beside it', () => {
    const { views, live } = atTheDoor();
    const hits: { t: number; off: number }[] = [];
    live(60, (f, t) => {
      for (const s of views.struck) hits.push({ t, off: f.root.localToWorld(knucklesOf(f, 'L')).distanceTo(s.at) });
    });
    const groups: number[] = [];
    hits.forEach((h, i) => (i && h.t - hits[i - 1]!.t < 0.8 ? groups[groups.length - 1]!++ : groups.push(1)));
    expect(groups.length).toBeGreaterThanOrEqual(4);
    expect(groups.slice(0, 4)).toEqual([3, 2, 3, 2]);
    for (const h of hits) expect(h.off, `at ${h.t.toFixed(1)} s, metres from the wood`).toBeLessThan(0.07);
  });

  it('is never still, and nothing of it jumps, whether he is at the door, turns, holds up a sheet or goes back', () => {
    const { g, e, figure, live } = atTheDoor();
    let was = turns(figure()!);
    let old = was;
    let frames = 0;
    let [most, where] = [0, ''];
    let least = Infinity;
    const watch = (f: Figure, t: number): void => {
      const now = turns(f);
      now.forEach((q, i) => {
        expect(Number.isFinite(q.x + q.y + q.z + q.w), JOINTS[i]).toBe(true);
        const by = q.angleTo(was[i]!);
        if (by > most) [most, where] = [by, `${JOINTS[i]} at ${t.toFixed(2)} s`];
      });
      was = now;
      if (++frames % 30 === 0) {
        least = Math.min(least, Math.max(...now.map((q, i) => q.angleTo(old[i]!))));
        old = now;
      }
    };
    const t0 = roundOf(0).end;
    live(t0 + 6, watch);
    g.player.listening = e;
    g.events.emit('Said', { speaker: 'npc:ed', text: '' });
    let high = 0;
    const sheet = new THREE.Vector3();
    live(4, (now, t) => {
      watch(now, t);
      high = Math.max(high, now.root.getObjectByName('own-sheet')!.getWorldPosition(sheet).y - now.root.position.y);
    });
    const f = figure()!;
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const feet = f.root.position;
    expect(Math.hypot(sheet.x - me.x, sheet.z - me.z), 'held toward him').toBeLessThan(Math.hypot(feet.x - me.x, feet.z - me.z) - 0.5);
    expect(high, 'a little too high').toBeGreaterThan(1.3);
    g.events.emit('Said', { speaker: 'npc:ed', text: '' });
    live(1.1, watch);
    f.root.getObjectByName('own-sheet')!.getWorldPosition(sheet);
    expect(sheet.y - feet.y, 'down again, to be written on').toBeLessThan(1.15);
    live(3, watch);
    g.player.listening = null;
    live(8, watch);
    expect(most, `radians in one frame: ${where}`).toBeLessThan(0.3);
    expect(least, 'radians in half a second, the most that any part of him moved').toBeGreaterThan(0.01);
  });

  it('keeps his soles on the ground and his palm toward what it is at', () => {
    const { live } = atTheDoor();
    const palm = new THREE.Vector3();
    live(26, (f, t) => {
      f.root.updateMatrixWorld(true);
      for (const foot of [f.footR, f.footL]) {
        const y = foot.getWorldPosition(palm).y - f.root.position.y;
        expect(y, `an ankle's height at ${t.toFixed(2)} s`).toBeGreaterThan(-0.05);
        expect(y, `an ankle's height at ${t.toFixed(2)} s`).toBeLessThan(0.3);
      }
      const r = roundOf(0);
      if (t > r.listen + 1 && t < r.back - 0.3) { // his hand flat on the door as he listens: its palm looks away from him, at the wood
        palm.set(-0.768, 0, 0.64).applyQuaternion(turnOf(f, f.handL));
        expect(palm.z, `the palm at ${t.toFixed(2)} s`).toBeGreaterThan(0.6);
      }
    });
  });

  it('has him sit against the door, and next to still, in his second standing', () => {
    const f = buildFigure('npc:ed');
    const act = personAct('ed', f)!;
    const home = f.root.rotation.y;
    for (let i = 0; i < 120; i++) act.pose({ time: i / 60, dt: DT, k: 1, n: 1, spoken: false, lines: 0, since: 99, me: null, foe: null, home, at: () => new THREE.Vector3(), ground: undefined });
    for (const q of turns(f)) expect(Number.isFinite(q.x + q.y + q.z + q.w)).toBe(true);
    expect(f.body.position.y).toBeLessThan(0.3);
    expect(act.struck ?? []).toHaveLength(0);
  });
});
