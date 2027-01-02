/**
 * The small black one that comes to him of itself, and grows (2027-01-02; docs/OUTSIDENESS.md 8.3 to 8.5; when it comes and what for: systems/company.ts). It is never seen to begin: it
 * comes out from behind something, or was simply there when he looked round, and it is gone in the same way. He goes faster than it does, so it does not run beside him as a dog would: it
 * is ahead, on the wall, and looks round for him; he passes it, and a while later it is ahead again. Where he stands it sits down near him and has its own affairs. At the last step others
 * come behind it. It is in nobody's way: it makes room for his feet, and it knows when a fight is no place for it. Render only.
 */

import * as THREE from 'three';
import { wrapAngle, type V3 } from '../../core/geom';
import { CLAIM } from '../../data/claimScene';
import { COMPANY_DEFS } from '../../data/companyStirs';
import { KITTEN, KITTEN_COAT, type Grown, type KittenBuild } from '../../data/kitten';
import { CAT_COATS, LIFE_MODELS, LIFE_VIVID, type CatCoat } from '../../data/lifeModels';
import { holdsStill } from '../../systems/claimStill';
import { grownTo, visitNow, type Visit } from '../../systems/company';
import type { Game } from '../../systems/components';
import { hostId } from '../../systems/seats';
import { strikeAt } from '../../systems/stance';
import { CLAIM_STILL } from '../claimQuiet';
import { coated } from '../models/lifeCoats';
import { bareAt } from '../../world/bareGround';
import { createLentKind, type LentKind } from '../models/lentBodies';
import { neckOf, type Neck } from '../models/lifeGaze';
import { lifeModel, loadLifeModels } from '../models/lifeLoad';
import { createLifeShine } from '../models/lifeShine';
import { bandless, grownBody } from './companyBody';
import { footAt, hidden, ledgesNear, Sight, type Ledge } from './footing';
import { Walker } from './walker';

interface Kind { lent: LentKind; neck: Neck; build: KittenBuild }

const CLIPS = 'cat_company';
const EYES_UP = 1.55;
/** The others that come behind it at the last step, no two of a coat (data/lifeModels.ts). */
const OTHERS: readonly (readonly [CatCoat, number])[] = [['grey', 1.02], ['yellow', 1.1], ['white', 0.96], ['striped', 1.06]];
const LOST = 42; // metres from him past which it is not there any more, whoever looks
const STOPS = [0.5, 2.1] as const; // seconds after everything has gone still at which the first and the last of them turn to the thing in the night sky

/** What one of them is about. */
type Mind = 'along' | 'errand' | 'wait' | 'leaves';

interface Mate {
  w: Walker;
  mind: Mind;
  since: number; // seconds it has been at that
  unseen: number; // seconds nobody has seen it
  done: number; // how far it is with its errand
  next: number; // seconds to its next notion
  look: number; // ...and till it looks for a wall again
  goes: boolean; // whether he walked, when it had its last
  lane: number; // on which side of him it goes: 1 his left, where the lantern is, or -1
  seat: { x: number; z: number } | null; // where it makes itself at home, while he stands
  ledge: Ledge | null; // the wall it is making for
  last: Ledge | null; // ...and the one it was on
  exit: V3 | null;
  hurry: boolean; // it is off, and not at its leisure
  calm: number; // seconds it has held still for the thing in the night sky; 0: it does not
}

/** What it has brought, on the ground before him or in its mouth (carried.ts draws it). */
export interface Brought { thing: 'rat' | 'button'; at: V3; yaw: number; held: boolean }

export interface KittenView {
  /** Once a drawn frame, `seen`: whether the lens sees out of doors. */
  update(camera: THREE.Camera, time: number, seen: boolean): void;
  /** Where it is now, for the sounds and the tools; null where there is none. */
  now(): { x: number; y: number; z: number; mind: Mind; doing: string; brought: Brought | null } | null;
  /** How large the first of them is, of a cat; what lies there that it has brought, when it is gone itself; and it says that it is there. */
  grown(): number;
  left(): Brought | null;
  says(): void;
  /** Those that are about, for the tools. */
  readonly mates: () => readonly { w: Walker; mind: string }[];
}

export function createKitten(scene: THREE.Scene, g: Game, cry: (what: 'mew' | 'purr' | 'spit', at: V3, size: number) => void): KittenView {
  const sight = new Sight(g);
  const kinds = new Map<string, Kind>();
  const shine = createLifeShine(scene, 8);
  let asked = false;
  let mates: Mate[] = [];
  let visit: Visit | null = null;
  let known = -1; // the number of the last visit it came for
  let brought: Brought | null = null;
  let last = -1;
  const me = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, pace: 0, way: 0, still: 0 };

  const ready = (): boolean => {
    if (lifeModel('cat') && lifeModel(CLIPS)) return true;
    if (!asked && lifeModel('cat')) {
      asked = true;
      void loadLifeModels([CLIPS]);
    }
    return false;
  };

  const kindOf = (key: string, build: KittenBuild, coat: CatCoat | null): Kind => {
    let k = kinds.get(key);
    if (!k) {
      const cat = lifeModel('cat')!;
      const fur = coat ? coated(cat, CAT_COATS[coat], coat) : bandless(coated(cat, KITTEN_COAT, 'company'), KITTEN_COAT.colour);
      const model = grownBody(fur, lifeModel(CLIPS)!, build, key);
      k = { lent: createLentKind(scene, model, 2, { tone: { key: `company:${key}`, share: LIFE_MODELS.cat!.tone, vivid: LIFE_VIVID } }), neck: neckOf(model), build };
      kinds.set(key, k);
    }
    return k;
  };

  const raise = (k: Kind, seed: number): Mate => ({
    w: new Walker(g, k.lent, k.neck, k.build, k.lent.raise(seed)),
    mind: 'along', since: 0, unseen: 0, done: 0, next: 0, look: 0, goes: false, lane: 1, seat: null, ledge: null, last: null, exit: null, hurry: false, calm: 0,
  });

  const ahead = (): number => (me.pace > 0.6 ? me.way : Math.atan2(me.x - sight.eye.x, me.z - sight.eye.z));
  /** What it looks at when it looks at him: his face, and a third of the way from there to the lens, so that its eyes throw his lantern back where they are seen. */
  const his = (): V3 => ({ x: me.x + (sight.eye.x - me.x) * 0.34, y: me.y + EYES_UP, z: me.z + (sight.eye.z - me.z) * 0.34 });
  const gap = (w: Walker): number => Math.hypot(w.x - me.x, w.z - me.z);
  const turnTo = (w: { x: number; z: number }, p: { x: number; z: number }): number => Math.atan2(p.x - w.x, p.z - w.z);
  /** Towards him, and a little towards the lens, so that its face is seen. */
  const facing = (w: { x: number; z: number }): number => turnTo(w, me) + 0.45 * wrapAngle(turnTo(w, sight.eye) - turnTo(w, me));

  /** Comes out from somewhere he is not looking, on its way to `to`. */
  /** Whether none of the others is there. */
  const roomFor = (m: Mate, least: number) => (x: number, z: number): boolean => mates.every((o) => o === m || Math.hypot((o.seat ?? o.w).x - x, (o.seat ?? o.w).z - z) > least);

  const comeOut = (m: Mate, to: V3 | null, n: number): boolean => {
    const tall = m.w.tall;
    const at = hidden(g, sight, me, [4.5, 10], ahead(), 1.5, tall, n, to ?? me, roomFor(m, 0.9)) ?? hidden(g, sight, me, [4, 13], ahead(), Math.PI, tall, n + 0.5, to ?? me, roomFor(m, 0.9));
    if (!at) return false;
    m.w.put(at, Math.atan2((to ?? me).x - at.x, (to ?? me).z - at.z));
    [m.unseen, m.ledge, m.exit] = [0, null, null];
    return true;
  };

  const leave = (m: Mate, hurry: boolean): void => {
    [m.mind, m.since, m.hurry, m.exit, m.next, m.seat] = ['leaves', 0, hurry, null, 0, null];
  };

  /** Off, to somewhere he cannot see it: gone once nobody has seen it for a moment. */
  const going = (m: Mate, dt: number): boolean => {
    const { w } = m;
    if (m.unseen > 0.35 && !w.inAir) return false;
    const pace = m.hurry ? w.build.run : w.build.pace * 1.5;
    w.eyes = null;
    m.next -= dt;
    if (w.on) {
      if (!w.busy) down(w, me, true);
      return true;
    }
    if ((m.next <= 0 || !w.moving || w.stuck > 0.5) && !w.busy) {
      m.next = 2.5;
      const from = { x: w.x, y: w.y, z: w.z };
      const away = Math.atan2(w.x - sight.eye.x, w.z - sight.eye.z);
      m.exit = hidden(g, sight, from, [1.5, m.hurry ? 12 : 9], away, Math.PI, w.tall, m.since + w.body.seed, from);
      const e = m.exit ?? { x: w.x + Math.sin(away + Math.sin(m.since * 3)) * 6, z: w.z + Math.cos(away + Math.sin(m.since * 3)) * 6 };
      w.stuck = 0;
      w.go(e.x, e.z, m.exit ? pace : Math.max(pace, w.build.run * 0.7), 0.1);
    }
    return true;
  };

  /** Down off the wall, on his side of it or (`off`) on the other. */
  const down = (w: Walker, p: { x: number; z: number }, off = false): void => {
    for (const side of off ? [Math.PI, Math.PI * 0.75, -Math.PI * 0.75, 0] : [0, 0.7, -0.7, Math.PI]) for (const d of [0.75, 0.55, 1.05]) {
      const a = turnTo(w, p) + side;
      const [x, z] = [w.x + Math.sin(a) * d, w.z + Math.cos(a) * d];
      const y = footAt(g, x, z, 0.1);
      if (y !== null && w.y - y < 2.2) return w.leap({ x, y, z }, 0.06);
    }
  };

  /** Where it springs up on a wall: at the nearer end of it; and while he walks, before him, on its own side of him, where there is some way of it left for the two of them. */
  const entry = (l: Ledge, w: Walker, goes: boolean, way: number): number | null => {
    const last = l.pts.length - 1;
    const d = (k: number): number => Math.hypot(l.pts[k]!.x - w.x, l.pts[k]!.z - w.z);
    if (!goes) return w.endOf(l);
    const front = (k: number): number => (l.pts[k]!.x - me.x) * Math.sin(way) + (l.pts[k]!.z - me.z) * Math.cos(way);
    const hand = (x: number, z: number): number => Math.sign((x - me.x) * Math.cos(way) - (z - me.z) * Math.sin(way));
    const most = Math.max(front(0), front(last));
    let best: number | null = null;
    for (let k = 1; k < last; k++) if (front(k) > 2 && hand(l.pts[k]!.x, l.pts[k]!.z) === hand(w.x, w.z) && most - front(k) > 2.2 && (best === null || d(k) < d(best))) best = k;
    return best;
  };

  /** Walks with him for a while: ahead and on the wall, or sat where he stands. */
  const along = (m: Mate, dt: number, t: number): void => {
    const { w } = m;
    const { run, pace } = w.build;
    const far = gap(w);
    const way = ahead();
    const front = (w.x - me.x) * Math.sin(way) + (w.z - me.z) * Math.cos(way); // how far before him it is
    const side = (w.x - me.x) * Math.cos(way) - (w.z - me.z) * Math.sin(way);
    const goes = me.pace > 0.6;
    m.next -= dt;
    m.look -= dt;
    if (goes !== m.goes) [m.goes, m.next, m.seat] = [goes, 0, null]; // (he has set off, or stopped: what it had in mind was for before)
    // behind him, and he has not looked round: it is ahead again
    if (goes && front < -1.5 && m.unseen > 0.9 && m.since > 2.5) {
      const at = hidden(g, sight, me, w.build.size < 0.7 ? [4.5, 9] : [7, 13], way, 1, w.tall, t, { x: me.x + Math.sin(way) * 7, y: me.y, z: me.z + Math.cos(way) * 7 }, roomFor(m, 0.9));
      if (at) {
        w.put(at, wrapAngle(way + Math.sin(t * 7) * 0.6)); // (the way he goes, looking round for him)
        [m.next, m.ledge, m.since] = [0, null, 0];
        return;
      }
    }
    if (w.busy) return;
    if (w.on) {
      const { pts } = w.on.ledge;
      w.eyes = !w.moving || Math.sin(t * 0.9) > 0.55 ? his() : null;
      const end = Math.hypot(pts.at(-1)!.x - me.x - Math.sin(way) * 9, pts.at(-1)!.z - me.z - Math.cos(way) * 9) < Math.hypot(pts[0]!.x - me.x - Math.sin(way) * 9, pts[0]!.z - me.z - Math.cos(way) * 9) ? pts.length - 1 : 0;
      if (goes && Math.abs(w.on.at - end) > 1.1 && front > -4) { // abreast of him and a little before, at his own pace; too far ahead it stops, and looks round
        if (m.next > 0) return;
        [m.done, m.next] = [1, 0.35];
        if (front > 5) w.stay('stand');
        else w.walkOn(end, front < 1 ? run : Math.min(run, Math.max(pace, me.pace * (front < 3 ? 1.2 : 1))));
        return;
      }
      if (w.moving) return;
      if (Math.abs(w.on.at - end) > 1.1 && (goes || m.done < 1) && m.next <= 0) {
        w.walkOn(end, goes ? Math.min(run * 0.6, Math.max(pace, me.pace * 0.5)) : pace);
        [m.done, m.next] = [1, 3];
      } else if (m.next <= 0 && (front < (goes ? 2.2 : -2.5) || far > 11 || (m.done > 0 && m.next < -6))) {
        m.last = w.on.ledge;
        [m.done, m.next, m.ledge] = [0, 0.4, null];
        down(w, { x: me.x + Math.sin(way) * 4, z: me.z + Math.cos(way) * 4 });
      } else w.stay('sit', w.settled ? null : turnTo(w, me));
      return;
    }
    if (m.ledge) { // making for a wall
      const k = entry(m.ledge, w, goes, way);
      const e = m.ledge.pts[k ?? 1]!;
      const d = Math.hypot(e.x - w.x, e.z - w.z);
      if (k === null) [m.last, m.ledge, m.next] = [m.ledge, null, 0];
      else if (d < (goes ? 1.5 : 1) && e.y - w.y < 1.7) {
        w.mount(m.ledge, k);
        [m.done, m.next, m.ledge] = [0, goes ? 0 : 0.5, null];
      } else if (m.next < -4 || w.stuck > 0.6) [m.last, m.ledge, m.next] = [m.ledge, null, 0];
      else w.go(e.x, e.z, goes ? run : pace * 1.4, goes ? 1.3 : 0.85);
      return;
    }
    const looks = m.look <= 0;
    if (looks) m.look = 0.3;
    const wall = looks && m.since > 1.2 && m.done < 3 && (!goes || front > 0.5) ? ledgesNear(g, w, goes ? 8 : 6).find((l) => l !== m.last && mates.every((o) => o === m || (o.ledge !== l && o.w.on?.ledge !== l)) && entry(l, w, goes, way) !== null) : undefined;
    if (wall) {
      [m.ledge, m.next] = [wall, 0];
      return;
    }
    const wide = 1.6 + 0.45 * mates.filter((o) => o.mind !== 'leaves').indexOf(m); // (each of them in a lane of its own)
    const beside = (s: number, on: number, out: number): V3 => ({ x: me.x + Math.cos(way) * out * s + Math.sin(way) * on, y: me.y, z: me.z - Math.sin(way) * out * s + Math.cos(way) * on });
    const clear = (s: number): boolean => [[0, 1], [0.8, wide], [2, wide]].every(([on, out]) => {
      const q = beside(s, on!, out!);
      return footAt(g, q.x, q.z, 0.12) !== null;
    });
    const own = (side || 1) > 0 ? 1 : -1;
    if (goes && !clear(m.lane) && clear(-m.lane)) m.lane = -m.lane;
    const past = clear(m.lane) ? m.lane : 0; // the side it goes on: the lantern's, and the other where a wall leaves no room there
    if (goes && m.lane !== own && Math.abs(side) > 0.45 && front > -1 && front < 1.6) return w.stay('stand'); // (to the other side only behind his back, and never under his boots)
    if (goes && far < 1.15 && front > -0.6) { // out of the way of his feet: past him where there is room, and else it lets him go by
      if (!past) return w.stay('stand');
      const q = beside(past, 1.6, wide);
      return w.go(q.x, q.z, run, 0.15);
    }
    if (w.moving && m.next > 0 && w.stuck < 0.5) return;
    if (!w.moving && m.next > 0 && !(goes && front < 3)) return;
    if (w.stuck >= 0.5) w.stuck = 0;
    if (goes) {
      const lead = w.build.size < 0.7 ? 0.5 + me.pace * 0.1 : 1.1 + me.pace * 0.2; // (so near that the lantern shows it: farther on it is black in the black, and the mist stands over its head)
      if (front > (w.moving ? lead + 0.8 : lead)) { // far enough: it stands the way they go, and looks round for him
        m.next = 0.1;
        w.eyes = his();
        return w.stay(front > lead + 6 ? 'sit' : 'stand');
      }
      const q = beside(past || own, Math.max(front, -1) + 3.4, wide + 0.2); // (along its lane, past his side and not between his boots; always well before it, for it slows down for where it goes)
      m.next = 0.25;
      w.eyes = null;
      return w.go(q.x, q.z, front < lead - 1 ? run : Math.min(run, Math.max(pace * 1.3, me.pace * 1.2)), 0.3);
    }
    // he stands: it keeps him company, in its own way
    w.eyes = Math.sin(t * 0.37 + w.body.seed * 9) > -0.35 ? his() : null;
    if (far > 3.2 || far < 0.8 || (w.settled && Math.abs(side) < 0.6)) {
      const a = far > 0.3 ? Math.atan2(w.x - me.x, w.z - me.z) : way;
      const o = wrapAngle(a - way);
      const to = way + (o < 0 ? -1 : 1) * Math.max(0.95, Math.min(1.5, Math.abs(o))); // (beside him, where the lantern lights the ground it is black against: not behind the lens, nor with himself before it)
      m.next = 4 + 2 * w.body.seed;
      const places = [0, 0.3, -0.3, 0.55].flatMap((more) => [1.2, 1.05, 1.5, 2].map((d) => ({ x: me.x + Math.sin(to + more * Math.sign(o || 1)) * d, z: me.z + Math.cos(to + more * Math.sign(o || 1)) * d }))).filter((p) => footAt(g, p.x, p.z) !== null && roomFor(m, 0.55)(p.x, p.z));
      const at = places.find((p) => bareAt(p.x, p.z)) ?? places[0]; // (where no grass stands over its head, if there is such a place)
      m.seat = at ?? null;
      if (at) w.go(at.x, at.z, far > 6 ? run * 0.6 : pace * 1.25, 0.2);
      return;
    }
    const notion = (w.body.seed * 13 + m.since * 0.37) % 1;
    m.next = 5 + 6 * notion;
    if (w.settled && notion < 0.3) w.stay('lick');
    else if (w.settled && notion > 0.72) {
      const a = Math.atan2(w.x - me.x, w.z - me.z) + (notion > 0.86 ? 1 : -1);
      const at = { x: me.x + Math.sin(a) * 1.8, z: me.z + Math.cos(a) * 1.8 };
      if (!roomFor(m, 0.55)(at.x, at.z)) return;
      m.seat = at;
      w.go(at.x, at.z, pace, 0.2);
    } else w.stay('sit', facing(w));
  };

  /** The errand it came on; true while it is at it. */
  const errand = (m: Mate, v: Visit, dt: number): boolean => {
    const { w } = m;
    const { lasts } = COMPANY_DEFS[v.kind];
    const { run, pace } = w.build;
    if (w.busy && v.kind !== 'rat') return true;
    switch (v.kind) {
      case 'stare': {
        const it = (v.target !== null && g.ecs.c.transform.get(v.target)?.pos) || v.spot!;
        const a = Math.atan2(it.x - me.x, it.z - me.z);
        if (m.done === 0) {
          const lens = Math.atan2(me.x - sight.eye.x, me.z - sight.eye.z);
          const places = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6].flatMap((o) => [1.3, 1.7, 1.05].map((d) => ({ o: Math.abs(wrapAngle(a + o - lens)), x: me.x + Math.sin(a + o) * d, z: me.z + Math.cos(a + o) * d }))).filter((p) => footAt(g, p.x, p.z) !== null);
          const shows = (p: { o: number }): boolean => p.o > 0.75 && p.o < 1.7; // (beside him, in the light of the lantern: a warning nobody sees is none)
          const at = places.find((p) => shows(p) && bareAt(p.x, p.z)) ?? places.find(shows) ?? places[0];
          if (!at) return false;
          w.go(at.x, at.z, gap(w) > 5 ? run * 0.7 : pace * 1.5, 0.15);
          [m.done, m.next] = [1, 7];
        } else if (m.done === 1) {
          m.next -= dt;
          if (w.moving && m.next > 0 && w.stuck < 0.6) return true;
          w.eyes = { x: it.x, y: it.y + 0.9, z: it.z };
          w.stay('stand', Math.atan2(it.x - w.x, it.z - w.z));
          [m.done, m.next] = [2, 1.1];
        } else if (m.done === 2) {
          m.next -= dt;
          if (m.next > 0 || !w.settled) return true;
          w.act('arch');
          w.pause = 'arched';
          [m.done, m.next] = [3, lasts];
          cry('spit', w, w.build.size);
        } else {
          m.next -= dt;
          if (m.next <= 0) leave(m, true);
        }
        return true;
      }
      case 'wash': {
        const s = v.spot!;
        const a = Math.atan2(me.x - s.x, me.z - s.z);
        if (m.done === 0) {
          const at = [0.3, -0.3, 0.9, -0.9, 1.6, -1.6, 2.6].flatMap((o) => [0.55, 0.85].map((d) => ({ x: s.x + Math.sin(a + o) * d, z: s.z + Math.cos(a + o) * d }))).find((p) => footAt(g, p.x, p.z) !== null);
          if (!at) return false;
          w.go(at.x, at.z, Math.hypot(at.x - w.x, at.z - w.z) > 5 ? run * 0.65 : pace * 1.4, 0.12);
          [m.done, m.next] = [1, 9];
          return true;
        }
        m.next -= dt;
        if (m.done === 1) {
          if (w.moving && m.next > 0 && w.stuck < 0.8) return true;
          w.eyes = { x: s.x, y: s.y + 0.1, z: s.z };
          w.stay('sit', turnTo(w, s));
          [m.done, m.next] = [2, 2.4];
        } else if (m.done === 2 && m.next <= 0 && w.settled) {
          w.stay('lick');
          [m.done, m.next] = [3, lasts];
        } else if (m.done === 3) {
          const taken = v.target !== null && !g.ecs.c.transform.has(v.target);
          if (m.next <= 0 || taken) {
            w.stay('sit');
            w.eyes = his();
            [m.done, m.next] = [4, 2];
          }
        }
        return m.done < 4 || m.next > 0;
      }
      case 'rat': {
        const mouth = (): V3 => ({ x: w.x + Math.sin(w.yaw) * 0.27 * w.build.size, y: w.y + 0.3 * w.build.size, z: w.z + Math.cos(w.yaw) * 0.27 * w.build.size });
        if (m.done === 0) {
          brought = { thing: v.thing ?? 'rat', at: mouth(), yaw: w.yaw, held: true };
          [m.done, m.next] = [1, 0];
        }
        m.next -= dt;
        if (brought?.held) [brought.at, brought.yaw] = [mouth(), w.yaw + Math.PI / 2];
        if (m.done === 1) {
          const a = Math.atan2(w.x - me.x, w.z - me.z);
          if (gap(w) > 1.15 && w.stuck < 0.8) {
            if (m.next <= 0) [m.next] = [0.5], w.go(me.x + Math.sin(a) * 0.85, me.z + Math.cos(a) * 0.85, gap(w) > 4 ? pace * 1.6 : pace, 0.1);
            return true;
          }
          w.stay('stand', turnTo(w, me));
          m.done = 2;
        } else if (m.done === 2) {
          if (w.settled) w.act('give'), (m.done = 3);
        } else if (m.done === 3) {
          const put = w.kind.model.clips.get('give')!.markers.let![0]!;
          if (brought?.held && (w.doing !== 'give' || w.frame >= put)) {
            const r = (w.build.size * 0.3) + 0.03;
            const at = { x: w.x + Math.sin(w.yaw) * r, y: 0, z: w.z + Math.cos(w.yaw) * r };
            Object.assign(brought, { held: false, at: { ...at, y: g.world.ground(at.x, at.z) } });
          }
          if (w.doing !== 'give') {
            w.stay('sit');
            w.eyes = his();
            [m.done, m.next] = [4, lasts];
            cry('mew', w, w.build.size);
          }
        }
        return m.done < 4 || m.next > 0;
      }
      case 'threshold': {
        const { x, z } = v.spot!;
        const way = Math.atan2(v.way!.x, v.way!.z);
        m.next -= dt;
        if (m.done === 0) {
          w.go(x, z, Math.hypot(x - w.x, z - w.z) > 4 ? run * 0.7 : pace * 1.5, 0.08);
          [m.done, m.next] = [1, 8];
        } else if (m.done === 1) {
          if (w.moving && m.next > 0 && w.stuck < 0.8) return true;
          if (Math.hypot(x - w.x, z - w.z) > 0.6) return false; // (it did not get there)
          w.eyes = his();
          w.stay('lie', wrapAngle(way + Math.PI / 2));
          [m.done, m.next] = [2, lasts];
        } else {
          const past = (me.x - w.x) * v.way!.x + (me.z - w.z) * v.way!.z > 0.8;
          w.eyes = his();
          return m.next > 0 && !past;
        }
        return true;
      }
      default:
        return false;
    }
  };

  /** The leap at somebody's face (`leap`): out from behind his back, up on the frame of the blow, and away over whatever is there. */
  const pounce = (m: Mate, v: Visit): void => {
    const { w } = m;
    const s = v.at / 60;
    const at = v.target !== null ? strikeAt(g, v.target, me) : null;
    const { does } = COMPANY_DEFS.leap;
    if (m.done === 0 && at) {
      const from = Math.atan2(w.x - at.x, w.z - at.z);
      const d = Math.hypot(w.x - at.x, w.z - at.z);
      if (s >= does - 0.3) {
        const whose = g.ecs.c.transform.get(v.target!)!; // (its head goes before the middle of it: a thing on all fours was sat upon)
        const before = 1.1 * (g.ecs.c.body.get(v.target!)?.radius ?? 0.3);
        const face = { x: at.x + Math.sin(from) * 0.22 + Math.sin(whose.yaw) * before, y: Math.min(me.y + 1.7, faceOf(v.target!)), z: at.z + Math.cos(from) * 0.22 + Math.cos(whose.yaw) * before };
        if (d < 3.2) w.leap(face, face.y - w.y + 0.06, Math.max(0.12, does - s));
        m.done = 1;
      } else w.go(at.x + Math.sin(from) * 1.3, at.z + Math.cos(from) * 1.3, Math.min(7.5, Math.max(w.build.run, (d - 1.3) / Math.max(0.1, does - 0.3 - s))), 0.05);
    } else if (m.done === 1 && !w.inAir) {
      const off = Math.atan2(w.x - me.x, w.z - me.z);
      const to = [0.9, -0.9, 0.3, -0.3, 1.8, -1.8, 2.6].map((o) => ({ x: w.x + Math.sin(off + o) * 1.5, y: 0, z: w.z + Math.cos(off + o) * 1.5 })).find((p) => footAt(g, p.x, p.z) !== null);
      if (to) w.leap({ ...to, y: g.world.ground(to.x, to.z) }, 0.16);
      m.done = 2;
    } else if (m.done === 2 && !w.inAir) leave(m, true);
  };

  /** Everything that lives holds still for the thing in the night sky, and so does it: it stops where it is, and then it sits down with its back to whatever it was about, and looks up at it. */
  const watches = (m: Mate): void => {
    const { w } = m;
    if (w.busy) return;
    if (m.calm < STOPS[0] + (STOPS[1] - STOPS[0]) * w.body.seed) return w.stay(w.pause === 'sit' ? 'sit' : 'stand');
    w.eyes = { x: w.x + Math.sin(CLAIM.bearing) * 60, y: w.y + Math.tan(CLAIM.elevation) * 60, z: w.z + Math.cos(CLAIM.bearing) * 60 };
    w.stay('sit', CLAIM.bearing);
  };

  /** One begins: it, and at the last step those behind it. */
  const begin = (v: Visit): void => {
    known = v.n;
    const grown = Math.max(1, grownTo(g)) as Grown;
    const m = raise(kindOf(`black${grown}`, KITTEN[grown], null), (v.seed % 997) / 997);
    const { w } = m;
    brought = null;
    if (v.sign) { // it sat on the other side of the Elder Sign, as he got up
      const a = ahead(); // (beside him, where the lantern lights the ground it is black against; its side first)
      const places = [1.05, -1.05, 1.3, -1.3, 0.85, -0.85, 1.6, -1.6].flatMap((o) => [1.25, 1.1, 1.6].map((d) => ({ x: me.x + Math.sin(a + o) * d, y: 0, z: me.z + Math.cos(a + o) * d }))).filter((p) => footAt(g, p.x, p.z, 0.25) !== null);
      const at = places.find((p) => bareAt(p.x, p.z)) ?? places[0];
      if (!at) return void (known = -1);
      w.put({ ...at, y: g.world.ground(at.x, at.z) }, facing(at));
      w.eyes = his();
      [m.mind, m.next] = ['wait', 3.2];
    } else if (v.kind === 'leap') {
      const at = v.target !== null ? strikeAt(g, v.target, me) : null;
      const from = at && (hidden(g, sight, { ...at, y: me.y }, [2.5, 5.5], Math.atan2(sight.eye.x - at.x, sight.eye.z - at.z), Math.PI, w.tall, v.seed, { ...me, x: at.x, z: at.z }) ?? hidden(g, sight, { ...at, y: me.y }, [2.2, 6], 0, Math.PI, w.tall, v.seed));
      if (!at || !from) return;
      w.put(from, Math.atan2(at.x - from.x, at.z - from.z));
      w.pause = 'stand';
      m.mind = 'errand';
    } else {
      if (!comeOut(m, v.spot, v.seed)) return void (known = v.at < 600 ? -1 : v.n); // (nowhere to come from yet: it looks again)
      m.mind = v.kind === 'walk' ? 'along' : 'errand';
    }
    mates = [...mates.filter((o) => o.mind === 'leaves'), m];
    const many = v.keeps === 'many'; // (in the land of dreams there are more of them than anywhere)
    if ((grown < 4 && !many) || v.kind === 'leap' || v.kind === 'rat' || v.sign) return;
    const some = (many ? 2 : 1) + (v.seed % 3);
    for (let i = 0; i < some; i++) {
      const [coat, size] = OTHERS[(v.seed + i) % OTHERS.length]!;
      const o = raise(kindOf(coat, { ...KITTEN[4], size }, coat), ((v.seed * 7 + i * 331) % 997) / 997);
      if (comeOut(o, v.spot, v.seed + i * 17 + 3)) mates.push(o);
    }
  };

  const live = (m: Mate, v: Visit | null, dt: number, t: number): boolean => {
    const { w } = m;
    m.since += dt;
    m.unseen = sight.sees(w.x, w.y, w.z, w.tall) ? 0 : m.unseen + dt;
    if (gap(w) > LOST) return false;
    if ((!v || v.over) && m.mind !== 'leaves') leave(m, !!v?.over || visitFought());
    m.calm = CLAIM_STILL.on && m.mind !== 'leaves' && v?.kind !== 'leap' && (m.calm > 0 || holdsStill(g)) ? m.calm + dt : 0; // (not one that comes out after its own noise has stopped the song)
    if (m.mind === 'leaves') {
      if (!going(m, dt)) return false;
    } else if (v?.kind === 'leap') pounce(m, v);
    else if (m.calm > 0) watches(m);
    else if (m.mind === 'wait') {
      w.eyes = his();
      m.next -= dt;
      if (m.next <= 0 && v!.at > 60) { // (he is on his feet again)
        [m.mind, m.since, m.done] = ['along', 0, 3];
      }
    } else if (m.mind === 'errand' && m === mates.find((o) => o.mind !== 'leaves')) {
      if (!errand(m, v!, dt)) [m.mind, m.since, m.done, m.next] = m.mind === 'errand' ? ['along', 0, 0, 0] : [m.mind, m.since, m.done, m.next];
    } else along(m, dt, t);
    w.step(dt);
    return true;
  };
  /** How high somebody's face is. */
  const faceOf = (e: number): number => g.ecs.c.transform.get(e)!.pos.y + (g.ecs.c.body.get(e)?.height ?? 1.7) * 0.86;
  const visitFought = (): boolean => [...g.ecs.c.fight].some(([, f]) => f.engaged);

  return {
    mates: () => mates,
    grown: () => mates[0]?.w.build.size ?? 1,
    left: () => brought,
    says() {
      const w = mates[0]?.w;
      if (!w) return;
      w.cried = last;
      cry('mew', w, w.build.size);
    },
    now() {
      const m = mates.find((o) => o.mind !== 'leaves') ?? mates[0]; // (one that is going may still be seen while the next has come)
      return m ? { x: m.w.x, y: m.w.y, z: m.w.z, mind: m.mind, doing: m.w.doing ?? m.w.pause, brought } : null;
    },
    update(camera, time, seen) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      visit = visitNow(g);
      if (!visit && !mates.length && !brought && !kinds.size) return;
      const p = g.ecs.c.transform.get(hostId(g));
      if (!p || !g.overworld) return void (mates = []);
      if (!ready()) return;
      sight.look(camera);
      if (dt > 0) {
        const [vx, vz] = [(p.pos.x - me.x) / dt, (p.pos.z - me.z) / dt];
        const k = Math.min(1, dt * 4);
        if (Math.hypot(vx, vz) < 20) [me.vx, me.vz] = [me.vx + (vx - me.vx) * k, me.vz + (vz - me.vz) * k];
        else [me.vx, me.vz] = [0, 0];
        me.pace = Math.hypot(me.vx, me.vz);
        if (me.pace > 0.6) me.way = Math.atan2(me.vx, me.vz);
      }
      Object.assign(me, { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw });
      if (visit && visit.n !== known && COMPANY_DEFS[visit.kind].who === 'kitten' && visit.keeps !== 'penguin' && !visit.over && dt > 0) begin(visit);
      if (dt > 0) mates = mates.filter((m) => live(m, visit, dt, time));
      if (brought && !brought.held && !sight.sees(brought.at.x, brought.at.y, brought.at.z, 0.12) && Math.hypot(brought.at.x - me.x, brought.at.z - me.z) > 9) brought = null; // (it lay there as long as he could see it)
      if (brought?.held && !mates.some((m) => m.mind === 'errand')) brought = null;
      for (const k of kinds.values()) k.lent.begin(sight.eye);
      shine.begin(sight.eye);
      if (seen) for (const { w } of mates) {
        w.draw(dt, time);
        shine.put(w.kind, LIFE_MODELS.cat!.shine!, w.build.size * (w.build.head > 1.2 ? 1.3 : 1), w.seen, w.body.seed, time);
      }
      for (const k of kinds.values()) k.lent.finish();
      shine.end();
    },
  };
}
