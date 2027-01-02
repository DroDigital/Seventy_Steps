/**
 * In their midst (2027-01-02; docs/OUTSIDENESS.md 8.3, V; which, and when: systems/midst.ts): "circle on circle they reached, and two or three leaders out of the ranks were licking his face
 * and purring to him consolingly". Dark; two green eyes, and they are those of the small black one, which sits on his breast; ten; a hundred; and the night comes up behind them, each pair
 * where it was. The lens goes up over the rings of them, he sits up, and they go home, one after another, over the wall where there is one. Fourteen seconds the first time and three and a
 * half after that, a key ends it from its first second, and whoever ends it has them go home before his eyes all the same. Where there is no cat there is what somebody left (traces.ts).
 * Read-only on the simulation, but that he is on his knee again when he has sat up. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { shot, type Scene as Film } from '../../data/cutscenes';
import { KITTEN, KITTEN_COAT } from '../../data/kitten';
import { CAT_COATS, LIFE_MODELS, LIFE_VIVID, type CatCoat } from '../../data/lifeModels';
import type { Game } from '../../systems/components';
import { midstNow, type Midst } from '../../systems/midst';
import { hostId } from '../../systems/seats';
import { createMidstDark, type Eyes } from '../../ui/midstDark';
import { raycast } from '../../world/colliders';
import type { Cinema } from '../cinema';
import type { Frame } from '../cinemaPlan';
import { coated } from '../models/lifeCoats';
import { createLentKind, type LentKind } from '../models/lentBodies';
import { neckOf, type Neck } from '../models/lifeGaze';
import { lifeModel, loadLifeModels } from '../models/lifeLoad';
import { createLifeShine } from '../models/lifeShine';
import { bandless, grownBody } from './companyBody';
import { footAt, ledgesNear, Sight, type Ledge } from './footing';
import { setLying } from './lying';
import { createTraces } from './traces';
import { Walker } from './walker';

/** The circles: how far from him, and how many sit in it. */
const RINGS: readonly (readonly [r: number, n: number])[] = [[1.25, 7], [1.95, 12], [2.7, 17], [3.5, 21], [4.4, 26]];
const MOST = 96;
const COATS = Object.keys(CAT_COATS) as CatCoat[];
const COARSE = 6; // whole within two metres of the lens, at a tenth of its faces past five: eighty-seven of them, each drawn whole into the picture and every shadow, were fourteen million triangles
const BREAST = 0.36; // metres over the ground the small one sits at
const GONE = [17, 25] as const; // metres from him over which the night takes one that is walking off

/** What happens when, seconds: of the long one, and of the short. */
interface Times { all: number; two: number; ten: number; hundred: number; night: readonly [number, number]; down: number; up: readonly [number, number]; knee: readonly [number, number]; home: readonly [number, number] }
const LONG: Times = { all: 14.4, two: 0.9, ten: 2, hundred: 3.1, night: [4, 5.7], down: 9, up: [8.7, 11.1], knee: [12.3, 13.5], home: [10.3, 13.9] };
const SHORT: Times = { all: 3.6, two: -1, ten: -1, hundred: -1, night: [0.35, 1], down: 0.6, up: [0.5, 1.9], knee: [2.1, 3], home: [0.7, 2.8] };
const TRACE: Times = { all: 6.4, two: 99, ten: 99, hundred: 99, night: [1.5, 2.9], down: 0, up: [2.7, 4.7], knee: [5.1, 6], home: [0, 0] };
const TRACE_SHORT: Times = { ...TRACE, all: 3.6, night: [0.4, 1.1], up: [0.6, 1.9], knee: [2.1, 3] };

const clamp = (x: number): number => Math.max(0, Math.min(1, x));
const smooth = (x: number): number => clamp(x) ** 2 * (3 - 2 * clamp(x));
const over = ([a, b]: readonly [number, number], t: number): number => smooth((t - a) / (b - a));

const MILD = { ...LIFE_MODELS.cat!.shine!, power: 0.5, own: 0.16 }; // (a hundred pairs of them in the mist: they look on, and nothing more)

interface Cat { w: Walker; ring: number; at: V3; opens: number; goes: number; mind: 'sits' | 'licks' | 'breast' | 'wall' | 'off'; wall: Ledge | null; next: number; unseen: number }

export interface MidstView {
  /** Who shows a scene: said once, by main.ts. Without it nothing is shown. */
  films(cinema: Pick<Cinema, 'play'>): void;
  update(camera: THREE.Camera, time: number, seen: boolean): void;
  /** Whether it has the lens now. */
  readonly on: () => boolean;
  /** How many are about, and the dark over the picture (the tools). */
  readonly cats: () => number;
  readonly dark: () => HTMLCanvasElement | null;
}

export function createMidst(scene: THREE.Scene, g: Game, purrs: (seconds: number) => void): MidstView {
  const sight = new Sight(g);
  const kinds = new Map<string, { lent: LentKind; neck: Neck }>();
  const shine = createLifeShine(scene, MOST);
  const dark = createMidstDark();
  const traces = createTraces(scene, g);
  let cinema: Pick<Cinema, 'play'> | null = null;
  let cats: Cat[] = [];
  let known = 0;
  let film: { m: Midst; t: number; times: Times; o: V3; yaw: number; side: number; free: number } | null = null;
  let last = -1;
  const eye = new THREE.Vector3();

  const kindOf = (coat: CatCoat | 'small'): { lent: LentKind; neck: Neck } => {
    let k = kinds.get(coat);
    if (!k) {
      const cat = lifeModel('cat')!;
      const small = coat === 'small';
      const fur = small ? bandless(coated(cat, KITTEN_COAT, 'company'), KITTEN_COAT.colour) : coated(cat, CAT_COATS[coat], coat);
      const model = grownBody(fur, lifeModel('cat_company')!, KITTEN[4], `midst:${coat}`);
      k = { lent: createLentKind(scene, model, small ? 1 : Math.ceil(MOST / COATS.length) + 2, { tone: { key: `company:${small ? 'black4' : coat}`, share: LIFE_MODELS.cat!.tone, vivid: LIFE_VIVID }, coarse: small ? 1 : COARSE }), neck: neckOf(model) };
      kinds.set(coat, k);
    }
    return k;
  };

  const ahead = (o: V3, yaw: number, f: number, r: number): { x: number; z: number } => ({ x: o.x + Math.sin(yaw) * f + Math.cos(yaw) * r, z: o.z + Math.cos(yaw) * f - Math.sin(yaw) * r });
  const face = (c: Cat): V3 => ({ x: c.w.x + Math.sin(c.w.yaw) * 0.2, y: c.w.y + c.w.tall * 0.84, z: c.w.z + Math.cos(c.w.yaw) * 0.2 });

  /** They sit about him, circle on circle, wherever there is room to. */
  const gather = (o: V3, yaw: number, times: Times, side: number): void => {
    cats = [];
    const head = ahead(o, yaw, -0.72, 0);
    const mid = ahead(o, yaw, -0.25, 0);
    const add = (coat: CatCoat | 'small', size: number, at: { x: number; y: number; z: number }, to: { x: number; z: number }, ring: number, mind: Cat['mind']): void => {
      const i = cats.length;
      const { lent, neck } = kindOf(coat);
      const w = new Walker(g, lent, neck, { ...KITTEN[4], size: coat === 'small' ? KITTEN[4].size : size }, lent.raise((i * 0.618034) % 1));
      w.put(at, Math.atan2(to.x - at.x, to.z - at.z) + (hash2(i, 3, 0x91) - 0.5) * 0.3);
      w.stay('sit');
      w.eyes = { x: head.x, y: o.y + 0.2, z: head.z };
      const h = hash2(i, 5, 0x37);
      const opens = ring < 0 ? times.two : ring === 0 ? times.ten + h * 0.7 : times.hundred + ((ring - 1) / RINGS.length) * 0.7 + h * 0.5;
      cats.push({ w, ring, at, opens, goes: 0, mind, wall: null, next: 0, unseen: 0 });
    };
    const breast = ahead(o, yaw, -0.36, 0);
    add('small', 1, { ...breast, y: o.y + BREAST }, head, -1, 'breast');
    const small = cats[0]!;
    const perch = ahead(o, yaw, -0.3, 0);
    small.w.on = { ledge: { pts: [{ ...breast, y: o.y + BREAST }, { ...perch, y: o.y + BREAST }], of: null as never }, at: 0 };
    for (const [n, [f, r]] of ([[-0.62, -0.46], [-1.0, -0.42], [-1.24, 0.06]] as const).entries()) { // two or three leaders out of the ranks, at his face: on the far side of it, so that it is seen
      const p = ahead(o, yaw, f, r * side);
      if (footAt(g, p.x, p.z, 0.05) !== null) add(COATS[(n * 2 + 1) % COATS.length]!, 1.14 - n * 0.03, { ...p, y: g.world.ground(p.x, p.z) }, head, 0, 'licks');
    }
    RINGS.forEach(([r, n], ring) => {
      for (let i = 0; i < n && cats.length < MOST; i++) {
        const a = ((i + 0.5 * (ring % 2) + (hash2(i, ring, 0x77) - 0.5) * 0.34) / n) * Math.PI * 2;
        const d = r + (hash2(i, ring, 0x79) - 0.5) * 0.3;
        const p = { x: mid.x + Math.sin(a) * d * 1.12, z: mid.z + Math.cos(a) * d };
        const y = footAt(g, p.x, p.z, 0.16);
        if (y === null || Math.abs(y - o.y) > 1.3) continue;
        const [f, s] = [(p.x - o.x) * Math.sin(yaw) + (p.z - o.z) * Math.cos(yaw), ((p.x - o.x) * Math.cos(yaw) - (p.z - o.z) * Math.sin(yaw)) * side];
        if (s > 0.2 && s < 2.5 && Math.abs(f + 0.66 + 0.15 * s) < 0.42) continue; // (nobody sits between the lens and his face)
        add(COATS[Math.floor(hash2(i * 7 + ring, 11, 0x7b) * COATS.length)]!, 0.94 + 0.2 * hash2(i, ring, 0x7d), { ...p, y }, head, ring, 'sits');
      }
    });
    const [from, till] = times.home;
    const order = [...cats].sort((a, b) => b.ring + 1.6 * hash2(Math.round(b.at.x * 100), 1, 5) - (a.ring + 1.6 * hash2(Math.round(a.at.x * 100), 1, 5))); // (those at the rim first, more or less; the small one last of all)
    order.forEach((c, i) => (c.goes = from + ((till - from) * i) / order.length));
    small.goes = till + 0.4;
  };

  const walls: Ledge[] = [];
  /** One more step of one of them, `t` seconds into it (past its end: Infinity). */
  const live = (c: Cat, t: number, dt: number, times: Times | null): boolean => {
    const { w } = c;
    const me = g.ecs.c.transform.get(hostId(g))!.pos;
    if (c.mind === 'licks' && !w.busy && !w.moving) {
      c.next -= dt;
      if (c.next <= 0) [c.next] = [0.15 + 0.5 * hash2(Math.round(t * 60), c.ring, w.body.seed * 1e4)], w.act('give'); // (its head goes down to his face, and comes up, and goes down)
    }
    if (c.mind === 'breast' && times && t >= times.down) {
      const p = ahead(film?.o ?? me, film?.yaw ?? 0, 0.15, film ? -film.side * 0.75 : 0.75);
      w.leap({ ...p, y: g.world.ground(p.x, p.z) }, 0.1);
      c.mind = 'sits';
    }
    if (c.mind !== 'wall' && c.mind !== 'off' && t >= c.goes && !w.busy && !w.on) {
      c.wall = walls.length && hash2(Math.round(c.at.x * 50), 9, 0x21) < 0.8 ? walls.reduce((a, b) => (off(b, w) < off(a, w) ? b : a)) : null;
      c.mind = c.wall ? 'wall' : 'off';
      c.next = 0;
      w.eyes = null;
    }
    const out = Math.atan2(w.x - me.x, w.z - me.z);
    const d = Math.hypot(w.x - me.x, w.z - me.z);
    if (c.mind === 'wall' && c.wall && !w.busy) {
      c.next += dt;
      const { pts } = c.wall;
      if (w.on) { // along it a little, and down on the other side
        if (!w.moving) {
          w.leap({ x: w.x + Math.sin(out) * 0.8, y: g.world.ground(w.x + Math.sin(out) * 0.8, w.z + Math.cos(out) * 0.8), z: w.z + Math.cos(out) * 0.8 }, 0.06);
          [c.mind, c.next] = ['off', 0];
        }
      } else {
        const p = pts.reduce((a, b) => (Math.hypot(b.x - w.x, b.z - w.z) < Math.hypot(a.x - w.x, a.z - w.z) ? b : a));
        if (Math.hypot(p.x - w.x, p.z - w.z) < 1 && p.y - w.y < 1.7) {
          w.mount(c.wall);
        } else if (c.next > 7 || w.stuck > 0.7) [c.mind, c.next] = ['off', 0];
        else if (!w.moving) w.go(p.x, p.z, w.build.pace * 1.7, 0.85);
      }
    } else if (c.mind === 'off' && !w.busy && !w.on) {
      c.next -= dt;
      if (c.next <= 0 || !w.moving || w.stuck > 0.6) {
        const a = out + (hash2(Math.round(w.x * 20), Math.round(w.z * 20), 3) - 0.5) * (w.stuck > 0.6 ? 2.6 : 0.5);
        [c.next, w.stuck] = [2.5, 0];
        w.go(w.x + Math.sin(a) * 9, w.z + Math.cos(a) * 9, d > 7 ? w.build.run * 0.62 : w.build.pace * 1.6, 0.3);
      }
    }
    w.seen = 1 - smooth((d - GONE[0]) / (GONE[1] - GONE[0]));
    if (c.mind === 'off' || c.mind === 'wall') {
      c.unseen = sight.sees(w.x, w.y, w.z, w.tall) ? 0 : c.unseen + dt;
      if (w.seen <= 0 || (c.unseen > 0.5 && d > 5)) return false;
    }
    w.step(dt);
    return true;
  };
  const off = (l: Ledge, w: Walker): number => Math.min(...l.pts.map((p) => Math.hypot(p.x - w.x, p.z - w.z)));

  /** Where the lens stands: low beside him in the dark, near as they lick his face, and up over the circles of them. */
  const lens = (t: number): Frame => {
    const f = film!;
    f.t = t;
    const { o, yaw, times, side, free } = f;
    const long = times === LONG;
    const head = ahead(o, yaw, -0.6, 0);
    const mid = ahead(o, yaw, -0.2, 0);
    const near = long ? over([5.4, 7], t) * (1 - over([7.2, 9.6], t)) : 0;
    const high = long ? over([7.2, 10.2], t) : 0.25 + 0.3 * clamp(t / times.all);
    const a = yaw + side * (1.95 + 0.4 * clamp(t / times.all));
    const dist = Math.min(free, 3.5 - 1.5 * near + 1.3 * high);
    const up = 1.15 - 0.35 * near + 2.1 * high;
    const look = { x: mid.x + (head.x - mid.x) * near, y: o.y + 0.5 - 0.22 * near - 0.2 * high, z: mid.z + (head.z - mid.z) * near };
    const pos = { x: mid.x + Math.sin(a) * dist, y: 0, z: mid.z + Math.cos(a) * dist };
    pos.y = Math.max(o.y, g.world.ground(pos.x, pos.z)) + up;
    return { pos, look, fov: 52 - 9 * near + 6 * high, roll: 0 };
  };

  const end = (): void => {
    if (!film) return;
    film = null;
    setLying(null);
    g.player.kneeling = null;
    dark.hide();
  };

  const begin = (m: Midst): void => {
    const tr = g.ecs.c.transform.get(hostId(g))!;
    const o = { ...tr.pos };
    const times = m.trace ? (m.first ? TRACE : TRACE_SHORT) : m.first ? LONG : SHORT;
    // the side of him on which the lens has the more room
    const from = { x: o.x, y: o.y + 1.3, z: o.z };
    const room = (s: number): number => Math.min(...[1.95, 2.35].map((b) => 7 * raycast(g.world, from, { x: o.x + Math.sin(tr.yaw + s * b) * 7, y: o.y + 2.2, z: o.z + Math.cos(tr.yaw + s * b) * 7 })));
    const crowd = (s: number): number => [...g.ecs.c.npc.keys()].filter((e) => {
      const p = g.ecs.c.transform.get(e)!.pos;
      return Math.hypot(p.x - o.x - Math.sin(tr.yaw + s * 2.1) * 2.6, p.z - o.z - Math.cos(tr.yaw + s * 2.1) * 2.6) < 2.6;
    }).length * 4; // (somebody who stands there stands before the lens)
    const [l, r] = [room(1) - crowd(1), room(-1) - crowd(-1)];
    film = { m, t: 0, times, o, yaw: tr.yaw, side: l >= r ? 1 : -1, free: Math.max(1.6, Math.max(l, r) - 0.4) };
    walls.splice(0, walls.length, ...(m.trace ? [] : ledgesNear(g, o, 15)));
    if (m.trace) traces.lay(m.trace, o, tr.yaw, film.side);
    else gather(o, tr.yaw, times, film.side);
    setLying(0);
    g.player.kneeling = { x: o.x + Math.sin(tr.yaw) * 2, z: o.z + Math.cos(tr.yaw) * 2 };
    if (!m.trace) purrs(times.all + 1);
    dark.show(1, []);
    const scenery: Film = { id: 'midst', sim: 'slow', slow: 1, bare: true, blend: [0, m.first ? 1.3 : 0.9], shots: [shot({ dur: times.all, on: 'player' })], beats: [] };
    void cinema!.play(scenery, { lens }).then(end);
  };

  /** The dark, and the eyes in it, each where its cat is on the picture now. */
  const at = new THREE.Vector3();
  const night = (camera: THREE.Camera): void => {
    const { t, times } = film!;
    const black = 1 - over(times.night, t);
    if (black <= 0) return dark.hide();
    const eyes: Eyes[] = [];
    for (const c of cats) {
      const f = face(c);
      at.set(f.x, f.y, f.z).applyMatrix4(camera.matrixWorldInverse);
      const far = -at.z;
      if (far < 0.3) continue;
      const turned = Math.cos(c.w.yaw - Math.atan2(eye.x - f.x, eye.z - f.z));
      at.applyMatrix4(camera.projectionMatrix);
      if (Math.abs(at.x) > 1 || Math.abs(at.y) > 1) continue;
      const open = clamp((t - c.opens) / 0.16) * (Math.sin(t * 1.3 + c.w.body.seed * 50) > 0.985 ? 0.1 : 1);
      const scale = 300 / far; // pixels to a metre, near enough, of the coarse picture
      eyes.push({ x: at.x / 2 + 0.5, y: 0.5 - at.y / 2, apart: 0.07 * scale * c.w.build.size * Math.max(0.35, turned), size: Math.min(4, 0.022 * scale), bright: open * clamp(turned * 1.9 + 0.3) * Math.min(1, black * 1.5) * (c.ring < 0 ? 1 : 0.82) });
    }
    dark.show(black, eyes);
  };

  const ready = (): boolean => {
    if (lifeModel('cat') && lifeModel('cat_company')) return true;
    if (lifeModel('cat')) void loadLifeModels(['cat_company']);
    return false;
  };

  return {
    films: (c) => void (cinema = c),
    on: () => !!film,
    cats: () => cats.length,
    dark: dark.canvas,
    update(camera, time, seen) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const m = midstNow(g);
      if (m && m.n !== known && cinema && !film && (m.trace || ready())) {
        known = m.n;
        begin(m);
      }
      sight.look(camera); // (before the traces ask what is seen: they took themselves up again in their first frame)
      traces.update(time, sight, seen);
      if (!film && !cats.length && !kinds.size) return;
      eye.setFromMatrixPosition(camera.matrixWorld);
      if (film) {
        const { t, times } = film;
        setLying(over(times.up, t) + over(times.knee, t));
        night(camera);
      }
      const t = film ? film.t : Infinity;
      if (dt > 0) cats = cats.filter((c) => live(c, t, dt, film?.times ?? null));
      for (const { lent } of kinds.values()) lent.begin(eye);
      shine.begin(eye);
      if (seen) for (const { w } of cats) {
        w.draw(dt, time);
        shine.put(w.kind, MILD, w.build.size, w.seen, w.body.seed, time);
      }
      for (const { lent } of kinds.values()) lent.finish();
      shine.end();
    },
  };
}
