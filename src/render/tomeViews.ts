/**
 * Where a tome lies, a book hangs open over its lectern (2026-11-29; asked: "the tomes you can find in some boss rooms or secrets should get
 * ... an animated 3d model"; round 89 had left the tomes the static lectern of `figures.ts`). One is built when the investigator first comes
 * within reach of it, and it bobs, breathes and turns its own leaves (render/tomeStand.ts, tomeKit.ts), glyphs lifting off its pages when
 * they are near. Taking it up opens its page and removes the thing from the world at once, as it always has; the book stays where it hung,
 * its leaves riffling, for as long as the page is read, and when the page is put away it claps shut, turns the Sign on its front board to
 * the reader, lifts, spins and is dithered out with its lectern. Render only: it reads the world and the one event.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { TOME_SHUT } from '../data/tomeSounds';
import { isTome, TOME, TOME_LOOK } from '../data/tomeTuning';
import type { Game } from '../systems/components';
import type { GameAudio } from './audio/gameAudio';
import { createHalos } from './halos';
import type { Particles } from './particles';
import { bookPose } from './tomeKit';
import { animate, buildBook, disposeBook, pageAt, pose, type Book } from './tomeStand';

export interface TomeFx {
  audio: GameAudio;
  particles: Particles;
}

export interface TomeViews {
  /**
   * `time`: render seconds (it stands still while the world does); `reading`: a page is open; `eye`: where the investigator is. The world stands
   * still while a page is read (main.ts), so a book goes on by the wall's clock then: a held one riffles and burns brighter behind its page
   * (Codex's review of PR #333: by `time` alone it hung frozen until the page was put away). Its glyphs, which are the world's particles, wait.
   */
  update(time: number, reading: boolean, eye: { x: number; z: number }): void;
  /** For a script and the debug hooks: how many books hang, are held for a page, and are shutting. */
  readonly counts: { standing: number; held: number; closing: number };
}

interface Closing {
  book: Book;
  t: number;
  burst: boolean;
}

const at = { x: 0, y: 0, z: 0 };
const RANGE = 20;

/** A glyph lifting off the open pages: violet, going to the void's green as it fades. */
function glyph(fx: TomeFx, b: Book, rnd: () => number, fast = false): void {
  pageAt(b, (rnd() - 0.5) * 1.6, (rnd() - 0.5) * 1.4, at);
  const eye = rnd() < 0.12;
  fx.particles.spawn({ x: at.x, y: at.y, z: at.z, vx: (rnd() - 0.5) * 0.12, vy: (fast ? 0.5 : 0.22) + 0.25 * rnd(), vz: (rnd() - 0.5) * 0.12, life: 1.5 + 1.1 * rnd(), size: 0.07 + 0.05 * rnd(), grow: 1.5, color: TOME_LOOK.rune, colorEnd: TOME_LOOK.runeEnd, alpha: 0.9, glow: true, shape: eye ? 'eye' : 'rune', spin: (rnd() - 0.5) * 1.2, hold: 0.35, drag: 0.5 });
}

/** What a book throws as it claps shut: glyphs flung outward, sparks, and a ring of the haunt's violet. */
function burst(fx: TomeFx, b: Book, rnd: () => number): void {
  pageAt(b, 0, 0, at);
  const [x, y, z] = [at.x, at.y, at.z];
  for (let i = 0; i < TOME.close.burst; i++) {
    const [a, up, v] = [rnd() * Math.PI * 2, rnd() * 1.4 - 0.2, 0.7 + 1.5 * rnd()];
    const rune = i % 3 === 0;
    fx.particles.spawn({ x, y, z, vx: Math.cos(a) * v, vy: up, vz: Math.sin(a) * v, life: 0.7 + 0.9 * rnd(), size: rune ? 0.1 + 0.06 * rnd() : 0.04 + 0.03 * rnd(), color: rune ? TOME_LOOK.rune : TOME_LOOK.gilt, colorEnd: rune ? TOME_LOOK.runeEnd : TOME_LOOK.glow, alpha: 1, glow: true, shape: rune ? 'rune' : 'spark', drag: 1.6, gravity: rune ? 0 : 0.4, spin: (rnd() - 0.5) * 3 });
  }
  fx.particles.spawn({ x, y, z, life: 0.6, size: 0.3, grow: 6, color: TOME_LOOK.glow, alpha: 0.7, glow: true, shape: 'ring', thick: 0.1 });
}

export function createTomeViews(scene: THREE.Scene, g: Game, fx: TomeFx, now: () => number = () => performance.now() / 1000): TomeViews {
  const halos = createHalos(24, 0.6); // the glow about each, soft through the mist
  const warm = buildBook('', { x: 0, y: -1e4, z: 0 }, 0, 0); // one book far below the world, never seen: its shaders are compiled with the scene's, not as the first tome comes into view
  warm.root.userData.warm = true;
  scene.add(halos.mesh, warm.root);
  const stands = new Map<Entity, Book>();
  const byName = new Map<string, Book>();
  const held: { book: Book; wait: number }[] = [];
  const closing: Closing[] = [];
  let last: number | null = null;
  let lastWall: number | null = null;
  let clock = 0; // the books' own time: the render's, and the wall's while the world stands still for a page

  g.events.on('Read', ({ name }) => {
    const b = byName.get(name);
    if (b) b.taken = true; // picked up: the thing is gone from the world this step, the book is not
  });

  /** A book that hangs: it moves, glows, and lets its glyphs go if the investigator is near. */
  const hang = (b: Book, time: number, dt: number, eye: { x: number; z: number }, reading: boolean, live: boolean): void => {
    const near = animate(b, time, dt, eye, reading);
    const p = b.root.position;
    halos.put(p.x, b.book.position.y + p.y + 0.1, p.z, 1.2 + 0.5 * b.held, TOME_LOOK.glow, TOME.halo * b.glow);
    if (!live || near > TOME.lifeReach || (b.glyph -= dt * (1 + 5 * b.held)) > 0) return; // (no glyph is let go into a world that stands still: it would hang where it was born)
    b.glyph = TOME.glyphs[0] + Math.random() * (TOME.glyphs[1] - TOME.glyphs[0]);
    glyph(fx, b, Math.random, b.held > 0.5);
  };

  return {
    counts: {
      get standing() {
        return stands.size;
      },
      get held() {
        return held.length;
      },
      get closing() {
        return closing.length;
      },
    },
    update(time, reading, eye) {
      const real = now();
      const wall = lastWall === null ? 0 : Math.min(0.1, Math.max(0, real - lastWall));
      lastWall = real;
      const moved = last === null ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const live = moved > 0;
      const dt = live || !reading ? moved : wall;
      clock += dt;
      const c = g.ecs.c;
      halos.begin();
      for (const [id, b] of stands) {
        if (c.tome.has(id)) continue;
        stands.delete(id);
        byName.delete(b.name);
        if (b.taken) held.push({ book: b, wait: 0 });
        else disposeBook(scene, b);
      }
      for (const [id, t] of c.tome) {
        const tr = c.transform.get(id);
        if (!isTome(t) || !tr) continue;
        const d = Math.hypot(tr.pos.x - eye.x, tr.pos.z - eye.z);
        let b = stands.get(id);
        if (!b) {
          if (d > TOME.reach) continue;
          b = buildBook(t.name, tr.pos, tr.yaw, ((id * 0.618) % 1) * Math.PI * 2);
          scene.add(b.root);
          stands.set(id, b);
          byName.set(t.name, b);
        }
        b.root.visible = d <= TOME.reach * 1.15;
        if (b.root.visible) hang(b, clock, dt, eye, false, live);
      }
      for (const h of held) hang(h.book, clock, dt, eye, reading, live); // (a held one riffles while its page is read)
      if (!reading) {
        for (let i = held.length - 1; i >= 0; i--) {
          if ((held[i].wait += dt) < TOME.close.hold) continue;
          const book = held.splice(i, 1)[0].book;
          const p = book.root.position;
          fx.audio.recipe('tome:shut', TOME_SHUT, { at: { x: p.x, y: p.y + TOME.hover, z: p.z }, range: RANGE, gain: 0.6, vary: 0.4 });
          closing.push({ book, t: 0, burst: false });
        }
      } else for (const h of held) h.wait = 0;
      for (let i = closing.length - 1; i >= 0; i--) {
        const k = closing[i];
        k.t += dt;
        k.book.time += dt;
        const p = bookPose(k.book.time, k.book.phase, 0, k.t);
        pose(k.book, p, true);
        const at = k.book.root.position;
        halos.put(at.x, at.y + p.y + 0.1, at.z, 1.4, TOME_LOOK.glow, TOME.halo * p.glow * (1 - p.ghost));
        if (!k.burst && k.t >= TOME.close.shut) {
          k.burst = true;
          burst(fx, k.book, Math.random);
        }
        if (k.t < TOME.close.total) continue;
        disposeBook(scene, k.book);
        closing.splice(i, 1);
      }
      halos.end();
    },
  };
}
