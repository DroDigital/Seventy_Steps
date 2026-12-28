/**
 * The breaking of things as it is seen (docs/IMPACT.md §5). A blow short of breaking a thing starts its boards where it landed, and they stay
 * so; the last one lets it come apart as it was put together (comeApart.ts), its pieces falling in the one physics of what has fallen
 * (fallingPieces.ts), drawn with its own texture, tint and light (pieceMesh.ts). They lie a minute, are kicked about and struck, and sink
 * away, the oldest first and unseen where that can be. What was broken before, by the save, does not stand there: only the stumps of a fence
 * and the stones of a cross. The rules are systems/breakables.ts's; this hears `Cracked` and `Broke`, and never tells them anything.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { BREAKS } from '../../data/breakables';
import { PUSH, type WeaponPush } from '../../data/impact';
import type { Game } from '../../systems/components';
import { inWindow, moveDef } from '../../systems/actions';
import { hitCentre } from '../../systems/combat';
import { breakableOf, breakDef, type Breakable } from '../../world/breakables';
import { toBoxFrame, type OrientedBoxCollider } from '../../world/colliders';
import type { BloodPools } from '../bloodPools';
import type { Rgb } from '../palette';
import type { Particles } from '../particles';
import type { PhysicsHost } from '../physics/host';
import { chips, ownDice, ruin, tintOf } from './breakDust';
import { comeApart, type Blow, type Piece } from './comeApart';
import { boxOf, trisOf } from './cut';
import { cornersOf, drawnThing, hearThings, hideThing, isUnder, tellThings, type ThingPart } from './drawnThings';
import type { FallingPieces, Push } from './fallingPieces';
import { layPieces, type PieceMeshes, type Turn } from './pieceMesh';

export const RUIN = {
  lie: 60, // seconds the pieces lie where they came to rest
  many: 14, // ruins lying about at once from which the oldest goes before its time
  sink: 0.09, // metres a second they go down by, one after the other...
  depth: 0.34, // ...until they are this far under
  stagger: 2.4, // seconds from the first piece's going to the last's
  unseen: 32, // metres from the eye beyond which they are simply gone
  far: 90, // metres from the eye beyond which a thing breaks unseen
  start: 0.075, // metres the boards nearest a blow are driven in by, when it takes all but the last of what the thing takes...
  tilt: 0.3, // ...the radians they are turned by...
  lean: 0.12, // ...a post leans over by from its foot...
  about: 0.3, // ...and the metres from it at which that is a third
} as const;

/** A thing whose own faces are not what is shown of it. */
interface Lot {
  b: Breakable;
  pieces: Piece[];
  blow: Blow; // the first one: what it parts along
  mids: V3[];
  turns: Turn[]; // each piece's, as the blows have left it
  standing?: PieceMeshes; // its boards, started, or what stays of it
}

/** A thing in pieces on the ground. */
interface Ruin {
  b: Breakable;
  pieces: Piece[];
  drawn: PieceMeshes;
  falls?: FallingPieces;
  lain?: { p: V3; q: Turn }[]; // where each lay when it began to go
  born: number;
  going?: number; // since when
  still?: boolean; // it lay still, and is drawn so
  struck?: string; // his blow that went through it last
}

const STILL: Turn = { x: 0, y: 0, z: 0, w: 1 };

/** Metres from a place in a thing's own frame to a piece of it: a third as far as its middle, the rest as its nearest edge; and how high it stands, if it is a post. */
function toPiece(p: Piece, at: readonly number[]): { gap: number; tall: number } {
  const b = boxOf(p.parts.flatMap((q) => q.tris));
  const edge = Math.hypot(...[0, 1, 2].map((a) => Math.max(0, b.min[a] - at[a], at[a] - b.max[a])));
  const mid = Math.hypot(at[0] - b.mid[0], (at[1] - b.mid[1]) * 0.8, at[2] - b.mid[2]);
  return { gap: edge * 0.65 + mid * 0.35, tall: b.size[1] > 2 * Math.max(b.size[0], b.size[2]) ? b.size[1] : 0 };
}

export interface BreakView {
  update(time: number, camera: THREE.Camera): void;
  /** How many things lie in pieces, and how many pieces (the measuring tools ask). */
  readonly lying: { ruins: number; pieces: number };
}

export function createBreakView(scene: THREE.Scene, game: Game, physics: PhysicsHost, particles: Particles, marks: BloodPools): BreakView {
  const lots = new Map<string, Lot>();
  const ruins: Ruin[] = [];
  const news: { broke: boolean; prop: string; at: V3; dir: V3; force: number }[] = [];
  let falling: typeof import('./fallingPieces') | undefined;
  void physics.ready.then(() => (physics.fallen ? import('./fallingPieces') : undefined)).then((m) => (falling = m)).catch((err) => console.warn('What breaks will not fall', err));
  let now = 0;

  const show = (m: PieceMeshes): PieceMeshes => {
    for (const mesh of m.meshes) scene.add(mesh);
    return m;
  };
  const hide = (m: PieceMeshes | undefined): void => {
    if (!m) return;
    for (const mesh of m.meshes) scene.remove(mesh);
    m.dispose();
  };
  const forget = (key: string): void => {
    hide(lots.get(key)?.standing);
    lots.delete(key);
  };

  /** A place and a way in the world as the thing's own. */
  const ownBlow = (b: Breakable, at: V3, dir: V3): Blow => {
    const p = toBoxFrame({ x: b.x, z: b.z, yaw: b.yaw } as OrientedBoxCollider, at.x, at.z);
    const d = toBoxFrame({ x: 0, z: 0, yaw: b.yaw } as OrientedBoxCollider, dir.x, dir.z);
    return { at: [p.x, at.y - b.y, p.z], dir: [d.x, dir.y, d.z] };
  };

  /** Pieces of a thing, drawn and lit and casting as its own faces were. */
  const lay = (pieces: readonly Piece[], drawn: readonly ThingPart[], b: Breakable): PieceMeshes => {
    const casts = drawn.some((p) => p.mat === 'shadow');
    return show(layPieces(pieces, drawn.map((p) => p.mesh), b, b.yaw, (of) => casts && !/^(glass|liquid)/.test(drawn[of].mat)));
  };

  /** Cuts a thing up along where it was first struck; its pieces stand as they were built. */
  function cut(b: Breakable, drawn: readonly ThingPart[], blow: Blow): Lot {
    const parts = drawn.flatMap((p, of) => (isUnder(p) ? [] : [{ of, mat: p.mat, tris: trisOf(p.mesh.geometry, b, b.yaw, cornersOf(p)) }]));
    const pieces = comeApart(parts, b, blow, ownDice(b.key, 5));
    const lot: Lot = { b, pieces, blow, mids: [], turns: pieces.map(() => STILL) };
    lots.set(b.key, lot);
    return lot;
  }

  /** Starts the boards about a blow: they are driven in, sprung and turned a little, the more the nearer. `share`: of all the thing takes. */
  function start(lot: Lot, from: readonly ThingPart[], at: V3, dir: V3, share: number): void {
    const { b, pieces } = lot;
    const drawn = lot.standing ?? lay(pieces, from, b);
    if (!lot.mids.length) lot.mids = drawn.middles.map((m) => ({ ...m }));
    const own = ownBlow(b, at, dir).at;
    pieces.forEach((p, i) => {
      if (p.stays) return;
      const m = lot.mids[i];
      const { gap, tall } = toPiece(p, own);
      const w = Math.exp(-((gap / (RUIN.about + Math.min(b.hx, b.hz) * 0.5)) ** 2)) * (0.5 + 0.5 * share);
      const dice = (k: number): number => ownDice(`${b.key}${i}`, k) - 0.5;
      const by = RUIN.start * w;
      const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dice(4), dice(5) * 0.7, dice(6)).normalize(), RUIN.tilt * w * (0.6 + dice(7)));
      if (tall > 0.5) { // (what is driven in or stands leans over from its foot, the way it was struck)
        const lean = RUIN.lean * w * (0.8 + dice(8) * 0.6);
        turned.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dir.z, 0, -dir.x).normalize(), lean));
        m.x += dir.x * lean * tall * 0.5;
        m.z += dir.z * lean * tall * 0.5;
      }
      m.x += dir.x * by + dice(1) * by * 0.7;
      m.y += Math.min(0, dir.y) * by * 0.5 + dice(2) * by * 0.6;
      m.z += dir.z * by + dice(3) * by * 0.7;
      const q = turned.multiply(new THREE.Quaternion(lot.turns[i].x, lot.turns[i].y, lot.turns[i].z, lot.turns[i].w));
      lot.turns[i] = { x: q.x, y: q.y, z: q.z, w: q.w };
      drawn.pose(i, m, lot.turns[i]);
    });
    drawn.flush();
    lot.standing = drawn;
    hideThing(from);
  }

  /** What stays of a broken thing, by itself: a fence's stumps, a cross's stones. */
  function leave(lot: Lot, from: readonly ThingPart[]): void {
    const stays = lot.pieces.filter((p) => p.stays);
    hide(lot.standing);
    lot.standing = stays.length ? lay(stays, from, lot.b) : undefined;
  }

  /** A thing's faces came into the scene, or left it: it is shown as the game has it. */
  function stood(key: string): void {
    const parts = drawnThing(key);
    if (!parts.length) {
      forget(key);
      return;
    }
    const breaks = game.overworld?.breaks;
    if (!breaks) return;
    const started = breaks.started.get(key);
    if (!started && !breaks.broken.has(key)) return;
    const b = breakableOf(key);
    if (!b) return;
    forget(key);
    if (started) {
      const dir = { x: Math.sin(started.yaw), y: -0.15, z: Math.cos(started.yaw) };
      const at = { x: b.x - dir.x * Math.min(b.hx, b.hz), y: b.y + started.y, z: b.z - dir.z * Math.min(b.hx, b.hz) };
      start(cut(b, parts, ownBlow(b, at, dir)), parts, at, dir, started.hurt / breakDef(b).takes);
      return;
    }
    if (b.form === 'fence' || b.form === 'cross') leave(cut(b, parts, { at: [0, b.h * 0.6, b.hz], dir: [0, 0, -1] }), parts);
    hideThing(parts);
  }

  function liquidOf(parts: readonly ThingPart[]): Rgb | null {
    const p = parts.find((q) => q.mat === 'liquid');
    const c = p?.mesh.geometry.getAttribute('color');
    const i = p ? cornersOf(p)[0] : 0;
    return c ? [c.getX(i) * 0.7, c.getY(i) * 0.7, c.getZ(i) * 0.7] : null;
  }

  function struck({ broke, prop, at, dir, force }: (typeof news)[number], eye: THREE.Vector3): void {
    const parts = drawnThing(prop);
    const b = breakableOf(prop);
    if (!parts.length || !b) return;
    const seen = Math.hypot(b.x - eye.x, b.z - eye.z) < RUIN.far;
    if (!seen) {
      stood(prop);
      return;
    }
    const lot = lots.get(prop) ?? cut(b, parts, ownBlow(b, at, dir));
    const tint = tintOf(parts);
    if (!broke) {
      start(lot, parts, at, dir, (game.overworld?.breaks.started.get(prop)?.hurt ?? 1) / breakDef(b).takes);
      if (force > 0) chips(particles, b, tint, { at, dir, force }, 5 + Math.round(force * 8)); // (a fire throws none)
      return;
    }
    const loose = lot.pieces.flatMap((p, i) => (p.stays ? [] : [i]));
    const pieces = loose.map((i) => lot.pieces[i]);
    const lying = lay(pieces, parts, b);
    const r: Ruin = { b, pieces, drawn: lying, born: now };
    const heart = { x: b.x, y: b.y + b.h / 2, z: b.z };
    if (physics.fallen && falling) {
      r.falls = falling.letFall(physics.fallen, pieces, loose.map((i, k) => lot.mids[i] ?? lying.middles[k]), loose.map((i) => lot.turns[i]), b.yaw, heart, { at, dir, push: force * BREAKS.most }, breakDef(b).stuff, breakDef(b).kg, (x, z) => game.world.ground(x, z));
      write(r);
    } else {
      r.going = now; // (no physics here: it is gone in its own dust)
    }
    ruins.push(r);
    hideThing(parts);
    leave(lot, parts);
    if (!lot.standing) lots.delete(prop);
    ruin(particles, marks, b, tint, { at, dir, force }, liquidOf(parts), now);
  }

  const write = (r: Ruin): void => {
    for (let i = 0; i < r.pieces.length; i++) {
      const { p, q } = r.falls!.at(i);
      r.drawn.pose(i, p, q);
    }
    r.drawn.flush();
  };

  function gone(r: Ruin): void {
    r.falls?.remove();
    hide(r.drawn);
    ruins.splice(ruins.indexOf(r), 1);
  }

  /** The last of them: down through the floor one after another, or simply gone where nobody looks. */
  function goAway(r: Ruin, eye: THREE.Vector3, look: THREE.Vector3): void {
    const [dx, dz] = [r.b.x - eye.x, r.b.z - eye.z];
    if (Math.hypot(dx, dz) > RUIN.unseen || dx * look.x + dz * look.z < -3) {
      gone(r);
      return;
    }
    if (r.falls && r.going === undefined) {
      const lain = r.pieces.map((_, i) => r.falls!.at(i)).map(({ p, q }) => ({ p: { ...p }, q: { ...q } })); // (as they lie, kept when their bodies are gone)
      r.falls.remove();
      r.falls = undefined;
      r.lain = lain;
    }
    r.going ??= now;
    const t = now - r.going;
    const n = r.pieces.length;
    let left = false;
    for (let i = 0; i < n; i++) {
      const down = Math.max(0, t - (RUIN.stagger * i) / n) * RUIN.sink * (r.lain ? 1 : 4);
      left ||= down < RUIN.depth;
      const at = r.lain?.[i] ?? { p: r.drawn.middles[i], q: STILL };
      r.drawn.pose(i, { x: at.p.x, y: at.p.y - Math.min(down, RUIN.depth) * (r.lain ? 1 : 4), z: at.p.z }, at.q);
    }
    r.drawn.flush();
    if (!left) gone(r);
  }

  /** His own blows go through what lies on the ground too. */
  function swept(): void {
    if (!ruins.length) return;
    const { actor, transform } = game.ecs.c;
    const a = actor.get(game.player.id);
    const tr = transform.get(game.player.id);
    const hit = a && moveDef(a)?.hit;
    if (!a || !tr || !hit || !inWindow(hit.window, a.frame)) return;
    const k = (a.frame - hit.window[0]) / Math.max(1, hit.window[1] - hit.window[0]);
    const at = hitCentre(tr.pos, tr.yaw, hit, k);
    const next = hitCentre(tr.pos, tr.yaw, hit, k + 0.1);
    const long = Math.hypot(next.x - at.x, next.z - at.z) || 1;
    const weapon = (game.player.weapon in PUSH ? game.player.weapon : 'cane') as WeaponPush;
    const push: Push = { at: { x: at.x, y: Math.min(at.y, tr.pos.y + 0.7), z: at.z }, dir: { x: (next.x - at.x) / long, y: 0.2, z: (next.z - at.z) / long }, push: PUSH[weapon][a.move!.startsWith('heavy') ? 1 : 0] };
    for (const r of ruins) {
      if (!r.falls || r.struck === `${a.move}${a.frame >> 3}` || Math.hypot(r.b.x - at.x, r.b.z - at.z) > 5) continue;
      r.struck = `${a.move}${a.frame >> 3}`;
      r.falls.strike(push, hit.radius + 0.25);
    }
  }

  /** Whoever walks into what lies there kicks it about. */
  function trodden(): void {
    if (!ruins.some((r) => r.falls)) return;
    const { actor, transform, body, dead } = game.ecs.c;
    for (const id of actor.keys()) {
      const [t, b] = [transform.get(id), body.get(id)];
      if (!t || !b || dead.has(id) || Math.hypot(t.pos.x - t.prev.x, t.pos.z - t.prev.z) < 0.004) continue; // (he who stands still moves nothing)
      for (const r of ruins) if (r.falls && Math.hypot(r.b.x - t.pos.x, r.b.z - t.pos.z) < 5 + b.radius) r.falls.meet(t.pos, b.radius);
    }
  }

  const strike = (at: V3, dir: V3, push: number, radius: number): void => {
    for (const r of ruins) if (r.falls && Math.hypot(r.b.x - at.x, r.b.z - at.z) < 5 + radius) r.falls.strike({ at, dir, push }, radius);
  };
  game.events.on('Cracked', (e) => void news.push({ broke: false, ...e }));
  game.events.on('Broke', (e) => void news.push({ broke: true, ...e }));
  game.events.on('Shot', ({ from, to }) => {
    const d = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) || 1;
    strike(to, { x: (to.x - from.x) / d, y: 0.1, z: (to.z - from.z) / d }, PUSH.revolver[0], 0.35);
  });
  game.events.on('Erupted', ({ at, radius }) => strike(at, { x: 0, y: 1, z: 0 }, 40, radius + 0.5));
  physics.onClear(() => {
    for (const r of [...ruins]) gone(r);
  });
  hearThings(stood);

  const [eye, look] = [new THREE.Vector3(), new THREE.Vector3()];
  return {
    get lying() { return { ruins: ruins.length, pieces: ruins.reduce((n, r) => n + r.pieces.length, 0) }; },
    update(time, camera) {
      now = time;
      camera.getWorldPosition(eye);
      camera.getWorldDirection(look);
      for (const n of news.splice(0)) struck(n, eye);
      tellThings();
      swept();
      trodden();
      for (const r of [...ruins]) {
        const early = ruins.length > RUIN.many && r === ruins[0];
        if (r.going !== undefined || now - r.born > RUIN.lie || early) {
          goAway(r, eye, look);
          continue;
        }
        const awake = r.falls?.awake() ?? false;
        if (awake || !r.still) write(r);
        r.still = !awake;
      }
    },
  };
}
