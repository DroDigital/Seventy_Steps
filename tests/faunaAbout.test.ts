/**
 * 2027-01-02: who of the small lives is about (render/fauna.ts): they are found and peopled a little at a time as the investigator comes from one chunk into the next, never in one piece,
 * and the same ones whether slowly or at once; they mind the companion as they do him (render/walkers.ts); and the first of a company that a shot sends off cries, once.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { XZ } from '../src/core/geom';
import { CRITTERS } from '../src/data/fauna';
import { REGIONS } from '../src/data/regions';
import { FAUNA } from '../src/data/tuning';
import type { Life } from '../src/render/critterLife';
import { createFauna, type Fauna } from '../src/render/fauna';
import { loadLifeModels } from '../src/render/models/lifeLoad';
import { joinCompanion } from '../src/systems/coop';
import type { Game } from '../src/systems/components';
import { createWorldGame } from '../src/systems/game';
import { herdsIn, type Herd } from '../src/world/herds';
import { surface } from '../src/world/terrain';
import { chunkOf, regionRect } from '../src/world/worldMap';

const LIFE = join(import.meta.dirname, '..', 'public', 'creatures', 'life');
const DT = 1 / 60;

beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(join(LIFE, url.split('/').pop()!)))));
  await loadLifeModels();
  vi.unstubAllGlobals();
}, 120_000);
afterEach(() => void vi.restoreAllMocks());

interface Land { g: Game; fauna: Fauna; cries: { at: XZ; who: string }[]; go(at: XZ, id?: number): void; pass(seconds: number, each?: () => void): void; frame(): void }

/** The open world about a place, with its small lives, and nothing else of it. */
function land(): Land {
  const g = createWorldGame();
  const cries: Land['cries'] = [];
  const fauna = createFauna(new THREE.Scene(), g, (_voice, at, who) => void cries.push({ at: { x: at.x, z: at.z }, who }));
  const camera = new THREE.PerspectiveCamera();
  let time = 0;
  const go = (at: XZ, id = g.player.id): void => void Object.assign(g.ecs.c.transform.get(id)!.pos, { x: at.x, y: surface(at.x, at.z), z: at.z });
  const frame = (): void => {
    const p = g.ecs.c.transform.get(g.player.id)!.pos;
    camera.position.set(p.x, p.y + 2, p.z);
    fauna.update(camera, (time += DT), false);
  };
  return { g, fauna, cries, go, frame, pass: (seconds, each = () => {}) => { for (let t = 0; t < seconds; t += DT) { frame(); each(); } } };
}
/** The companies of a kind in a realm. */
function companies(id: string, critter: string): Herd[] {
  const r = regionRect(REGIONS.find((q) => q.id === id)!);
  const out: Herd[] = [];
  for (let cx = chunkOf(r.x0); cx < chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz < chunkOf(r.z1); cz++) out.push(...herdsIn(cx, cz).filter((h) => h.rule.critter === critter));
  return out;
}
const of = (fauna: Fauna, herd: Herd): Life[] => fauna.lives().filter((l) => l.company?.herd === herd);
const off = (a: XZ, b: XZ): number => Math.hypot(a.x - b.x, a.z - b.z);

const nests = (fauna: Fauna): string[] => fauna.lives().filter((l) => !l.rover && !l.drinker).map((l) => `${l.nest.critter} ${l.nest.seed}`).sort();
/** Time that goes on by `ms` at each look at the clock: a step of a sliced job takes so long. */
const slow = (ms: number): void => {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (now += ms));
};

describe('the small lives about the investigator', () => {
  const herd = companies('vermont', 'deer')[0]!;
  const by = (d: number, aside = 0): XZ => ({ x: herd.x + Math.sin(aside) * d, z: herd.z + Math.cos(aside) * d });

  it('are found a little at a time, the nearest first, and are the same as if they were found at once', () => {
    slow(0);
    const whole = land();
    whole.go(by(30));
    whole.frame();
    const all = nests(whole.fauna);
    expect(all.length).toBeGreaterThan(herd.nests.length);
    slow(0.5); // (two or three steps of it to a frame)
    const w = land();
    w.go(by(30));
    w.frame();
    const own = [chunkOf(by(30).x), chunkOf(by(30).z)];
    expect(w.fauna.lives().every((l) => chunkOf(l.nest.x) === own[0] && chunkOf(l.nest.z) === own[1]), 'his own chunk first').toBe(true);
    let [frames, most, was] = [0, 0, w.fauna.lives().length];
    while (nests(w.fauna).length < all.length && frames < 20_000) {
      w.frame();
      frames++;
      const near = w.fauna.lives().length;
      most = Math.max(most, near - was);
      was = near;
    }
    expect(nests(w.fauna)).toEqual(all);
    expect(frames, 'not in the first frame, nor in a few').toBeGreaterThan(8);
    expect(most, 'never all of them in one').toBeLessThan(all.length);
  });

  it('what he leaves behind is let go at once, and what he comes to before the last of it was found is found all the same', () => {
    slow(0);
    const there = land();
    there.go(by(30));
    there.frame();
    const all = nests(there.fauna);
    slow(0.5);
    const w = land();
    w.go(by(700));
    for (let k = 0; k < 40; k++) w.frame();
    w.go(by(30));
    w.frame();
    const near = (l: Life): boolean => Math.abs(chunkOf(l.nest.x) - chunkOf(by(30).x)) <= 2 && Math.abs(chunkOf(l.nest.z) - chunkOf(by(30).z)) <= 2;
    expect(w.fauna.lives().filter((l) => !l.rover && !l.drinker).every(near)).toBe(true);
    for (let k = 0; k < 20_000 && nests(w.fauna).length < all.length; k++) w.frame();
    expect(nests(w.fauna)).toEqual(all);
  });

  it('those that are found before his eyes show over a moment, and are not there from one frame to the next', () => {
    slow(0);
    const w = land();
    w.go(by(30));
    w.frame();
    expect(of(w.fauna, herd).length).toBe(herd.nests.length);
    expect(of(w.fauna, herd).every((l) => l.seen < 0.1)).toBe(true);
    w.pass(2);
    expect(of(w.fauna, herd).every((l) => l.seen === 1)).toBe(true);
    expect(w.fauna.lives().filter((l) => !l.waiting && l.mode !== 'gone' && !l.def.glow && l.seen < 1).length, 'every kind of them').toBe(0);
  });

  it('mind whoever came with him as they mind him', () => {
    slow(0);
    const w = land();
    w.go(by(26));
    w.pass(6);
    expect(of(w.fauna, herd).some((l) => l.mode === 'flee' || l.act === 'alert'), 'he stands still, far enough off').toBe(false);
    joinCompanion(w.g);
    const mate = w.g.coop!.seat.id;
    let [up, went] = [0, 0];
    let d = 24;
    w.go(by(d, 2), mate);
    w.pass(14, () => {
      d = Math.max(3, d - 1.6 * DT); // (they walk up to them from the other side)
      w.go(by(d, 2), mate);
      const all = of(w.fauna, herd);
      if (!up && all.some((l) => l.act === 'alert' || l.act === 'stamp')) up = d;
      if (!went && all.every((l) => l.mode === 'flee')) went = d;
    });
    expect(up, 'their heads go up').toBeGreaterThan(went);
    expect(went, 'and they are off').toBeGreaterThan(CRITTERS.deer.startle - 4);
  });

  it('do not mind one who is struck down, or away', () => {
    slow(0);
    const w = land();
    w.go(by(26));
    joinCompanion(w.g);
    w.g.coop!.downed = 99;
    w.go(by(2, 2), w.g.coop!.seat.id);
    w.pass(5);
    expect(of(w.fauna, herd).some((l) => l.mode === 'flee' || l.act === 'alert')).toBe(false);
  });

  it('a shot sends a company off with one cry, of the one that was nearest to it', () => {
    slow(0);
    let heard = 0;
    for (const h of companies('pnakotus', 'kangaroo')) {
      const w = land();
      const at = { x: h.x + 30, z: h.z };
      w.go(at);
      w.pass(3);
      const all = of(w.fauna, h);
      const first = all.reduce((a, b) => (off(b, at) < off(a, at) ? b : a));
      if (off(first, at) > FAUNA.shot || !all.every((l) => l.mode === 'rest' || l.mode === 'move')) continue;
      w.cries.length = 0;
      const from = { ...at, y: surface(at.x, at.z) + 1.4 };
      w.g.events.emit('Shot', { shooter: w.g.player.id, from, to: { ...from, x: from.x - 40 }, target: null });
      expect(all.every((l) => l.mode === 'flee')).toBe(true);
      expect(w.cries.length, 'one is heard').toBe(1);
      expect(first.company!.first).toBe(first);
      const others = w.fauna.lives().filter((l) => l.mode === 'flee' && (l.company ? l.company.first === l : true)); // (who else was within reach of it: no two cry at once)
      expect(Math.min(...others.map((l) => off(w.cries[0]!.at, l)))).toBeLessThan(1e-6);
      heard++;
    }
    expect(heard).toBeGreaterThan(2);
  });
});
