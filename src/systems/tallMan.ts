/**
 * The tall man (2026-12-28, made 2027-01-02; docs/OUTSIDENESS.md 5.4): where he stands now and when he is gone. He is one man, and there is never more than one of him. He stands where
 * a horror has fallen, until he has been spoken with there, in every land where his courtesy can be had; by the white stone on Meadow Hill, always, from the first word with him on; and,
 * once the Oath is taken, at one inner corner of each waking town, a pace behind whoever steps in. Beside the throne he is the Court's own (finale.ts).
 *
 * Nobody sees him come. He is set down and taken away where no eye is, the camera's or the investigator's, or outside the picture, and never while a scene has the screen, somebody is
 * hunted or the thing in the sky comes. What tells of him is what stops: the frogs and the crickets leave off about him (`hisHush`). The first time of all he speaks first, to one's
 * back. When all has been said he is gone as soon as one looks elsewhere; and if one will not, he walks off behind something himself. He is spoken with like anybody (npcs.ts, answers.ts),
 * and what he says is put together in tallManSays.ts. Nothing of where he stands is saved: it follows from what has been done. He draws nothing from the game's chances. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, wrapAngle, yawOf, type V3, type XZ } from '../core/geom';
import { HE_SPOKE } from '../data/outsideKeys';
import { HIS_BODY, HIS_COMING, HIS_CORNER, HIS_EAR, HIS_GOING, HIS_MANNERS } from '../data/tallManTuning';
import { SIM } from '../data/tuning';
import { hasLineOfSight } from '../world/colliders';
import { bodyFits, cornerIn, fallSpots, hillSpot, landAt, walksTo, waysOut, type HisSpot } from '../world/tallManAt';
import { inWindow, moveDef } from './actions';
import { engagedFights } from './bossFight';
import { hunted } from './checkpoints';
import { WAKING_REALMS } from './claimLands';
import { hitCentre } from './combat';
import type { Game } from './components';
import { ended } from './endings';
import { claimed, signed } from './outsideness';
import { unseen } from './placeFolk';
import { hostId } from './seats';
import { courtesyOpen, justStruck, lastFallen, sentFor, speaksFirst, takesIt } from './tallManSays';

const DT = 1 / SIM.hz;
const BEYOND = [2.4, 4, 6, 9, 12, 16, 20]; // metres beyond a way out at which he looks for a place out of sight: to the side first, else straight on
const WIDE = 2.4; // the widest picture anybody has, by its height: what is outside that is outside every one

/** Where he is wanted. */
interface Post {
  key: string; // which of his places it is: while it stays the same he stays where he is
  who: string; // by which of his lists he speaks there
  spots: readonly HisSpot[]; // where he may stand, the best first
}

interface Him {
  e: Entity | null;
  who: string;
  post: string;
  spot: HisSpot | null;
  since: number; // the frame he was set down on
  done: number; // seconds since he had nothing more to say there and was looked at still
  walk: { by: XZ[]; pace: number } | null; // the turns of his way still before him
  closer: { to: XZ; pace: number } | null; // he comes a step nearer, and does not turn from whoever it is
  hush: number; // how quiet it is about him, 0..1
  fell: Map<string, { frame: number; at: V3 }>; // the horrors seen to fall in this sitting, by their spawns
  visit: string | null; // where he has come only to say that a step is due
  corner: { land: string; since: number } | null; // one has stepped into the angle
  armed: boolean; // and has been away from it since he was last there
  hit: boolean;
  spoken: boolean; // he has been spoken with since he was set down
}

const men = new WeakMap<Game, Him>();
const himOf = (g: Game): Him => {
  let h = men.get(g);
  if (!h) men.set(g, (h = { e: null, who: '', post: '', spot: null, since: 0, done: 0, walk: null, closer: null, hush: 0, fell: new Map(), visit: null, corner: null, armed: true, hit: false, spoken: false }));
  return h;
};

/** How far the frogs and the crickets have left off about him, 0 to 1. */
export const hisHush = (g: Game): number => men.get(g)?.hush ?? 0;
/** His body, while he stands in the world, and whether he is walking off: for whoever draws him. */
export const tallMan = (g: Game): { e: Entity; who: string; walks: boolean } | null => {
  const h = men.get(g);
  return h && h.e !== null ? { e: h.e, who: h.who, walks: !!h.walk } : null;
};

/** Hears what falls, and what is shot. Call once per game with an open world. */
export function registerTallMan(g: Game): void {
  const h = himOf(g);
  g.events.on('Vanquished', ({ entity }) => {
    const [id, at] = [g.ecs.c.origin.get(entity), g.ecs.c.transform.get(entity)?.pos];
    if (!id?.startsWith('boss:') || !at) return;
    h.fell.set(id, { frame: g.frame, at: { ...at } });
    h.visit = sentFor(g) ? id : null;
  });
  const meets = (from: V3, to: V3, by: number): void => {
    const at = h.e === null ? undefined : g.ecs.c.transform.get(h.e)?.pos;
    if (!at) return;
    const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
    const k = Math.min(1, Math.max(0, ((at.x - from.x) * dx + (at.z - from.z) * dz) / (dx * dx + dz * dz || 1)));
    const y = from.y + dy * k - at.y;
    if (Math.hypot(from.x + dx * k - at.x, from.z + dz * k - at.z) < HIS_BODY.radius + by && y > -0.2 && y < HIS_BODY.height + by) h.hit = true;
  };
  g.events.on('Shot', ({ shooter, from, to }) => {
    if (shooter === g.player.id) meets(from, to, 0.05);
  });
  g.events.on('Signed', ({ n }) => { // (the name is for one's ear: if the way there is clear, he comes nearer for it)
    if (n !== 2 || h.e === null || g.player.listening !== h.e) return;
    const [at, me] = [g.ecs.c.transform.get(h.e)!.pos, g.ecs.c.transform.get(g.player.id)!.pos];
    const d = distXZ(at, me);
    const to = { x: me.x + ((at.x - me.x) / (d || 1)) * HIS_EAR.stands, z: me.z + ((at.z - me.z) / (d || 1)) * HIS_EAR.stands };
    if (d > HIS_EAR.stands + 0.1 && walksTo(g.world, at, to)) h.closer = { to, pace: 0 };
  });
  g.events.on('BoltLanded', ({ at, radius }) => meets(at, at, radius));
}

/** Whether a place is outside the picture, however wide that is. */
function outOfPicture(g: Game, at: XZ): boolean {
  const c = g.camera;
  const [dx, dz] = [at.x - c.pos.x, at.z - c.pos.z];
  const d = Math.hypot(dx, dz);
  if (d < 1.2) return false; // (about the lens itself nothing is outside it for certain)
  const half = Math.atan(Math.tan((c.fov * Math.PI) / 360) * WIDE);
  return Math.abs(wrapAngle(yawOf(dx, dz) - c.yaw)) > half + HIS_COMING.edge + Math.atan(HIS_BODY.radius / d);
}

/** Whether nobody would see what happens there. */
const hidden = (g: Game, at: XZ): boolean => outOfPicture(g, at) || unseen(g, { x: at.x, y: g.world.ground(at.x, at.z), z: at.z }, HIS_BODY.height);

/** Whether he can come and go at all now: nothing has the screen, nobody is hunted, and the investigator is himself. */
function calm(g: Game): boolean {
  const p = g.player;
  return !g.cutscene && !p.falling && !p.rising && !p.fogPass && !p.gatePass && !g.overworld!.claiming && (g.ecs.c.health.get(hostId(g))?.hp ?? 0) > 0 && !engagedFights(g).length && !hunted(g);
}

/** Where he would be found from here; null for nowhere. */
function due(g: Game, h: Him, me: V3): Post | null {
  const ow = g.overworld!;
  if (!claimed(g) || ended(g) || justStruck(g)) return null;
  const land = landAt(me) ?? '';
  const all: Post[] = [];
  const open = courtesyOpen(g, land);
  const spawn = open ? lastFallen(g, land) : h.visit && sentFor(g) ? h.visit : undefined;
  if (spawn) {
    const fell = h.fell.get(spawn);
    if (!fell || g.frame - fell.frame >= HIS_COMING.after) {
      const spots = fallSpots(g.world, spawn);
      all.push({ key: spawn, who: 'tall_man_here', spots: fell ? spots.filter((s) => distXZ(s, fell.at) >= HIS_COMING.body) : spots });
    }
  }
  if (land === 'arkham' && ow.told.has(HE_SPOKE)) {
    const hill = hillSpot(g.world);
    if (hill) all.push({ key: 'hill', who: 'tall_man', spots: [hill] });
  }
  const angle = h.corner && behind(g, h, me);
  if (angle) all.push(angle);
  const reach = (p: Post): number => Math.min(...p.spots.map((s) => distXZ(s, me)), Infinity);
  const stays = (p: Post): boolean => reach(p) < (p.key === h.post ? HIS_COMING.gone : HIS_COMING.near);
  return all.filter(stays).sort((a, b) => reach(a) - reach(b))[0] ?? null;
}

/** At the corner: he is behind whoever has stepped in, as near as he can be and not be seen to come. */
function behind(g: Game, h: Him, me: V3): Post {
  const key = `corner:${h.corner!.land}`;
  const c = cornerIn(g.world, h.corner!.land)!;
  if (h.post === key && h.spot) return { key, who: 'tall_man_corner', spots: [h.spot] };
  const spots: (HisSpot & { off: number })[] = [];
  const most = (g.frame - h.corner!.since) * DT > HIS_CORNER.patience ? HIS_CORNER.far : HIS_CORNER.near;
  for (let d: number = HIS_CORNER.pace; d <= most; d += 0.35) {
    for (let i = -5; i <= 5; i++) {
      const a = c.yaw + i * 0.18;
      const p = { x: me.x + Math.sin(a) * d, z: me.z + Math.cos(a) * d };
      if (!bodyFits(g.world, p, 0.5) || !walksTo(g.world, me, p)) continue;
      spots.push({ ...p, yaw: yawOf(me.x - p.x, me.z - p.z), off: d + Math.abs(i) * 0.12 });
    }
  }
  return { key, who: 'tall_man_corner', spots: spots.sort((a, b) => a.off - b.off) };
}

/** One step: whether somebody stands in the angle of this town's. */
function cornered(g: Game, h: Him, me: V3): void {
  const land = landAt(me) ?? '';
  if (!signed(g, 1) || !WAKING_REALMS.includes(land) || __DEMO__ || g.demo) return void (h.corner = null);
  const c = cornerIn(g.world, land);
  const d = c ? distXZ(c, me) : Infinity;
  if (d > HIS_CORNER.leaves) [h.corner, h.armed] = [null, true];
  else if (!h.corner && h.armed && d < HIS_CORNER.into) [h.corner, h.armed] = [{ land, since: g.frame }, false];
}

function setDown(g: Game, h: Him, post: Post, spot: HisSpot): void {
  const c = g.ecs.c;
  const e = g.ecs.spawn();
  const pos = { x: spot.x, y: g.world.ground(spot.x, spot.z), z: spot.z };
  c.transform.set(e, { pos, prev: { ...pos }, yaw: spot.yaw, prevYaw: spot.yaw });
  c.body.set(e, { radius: HIS_BODY.radius, height: HIS_BODY.height, aimHeight: HIS_BODY.aim, fixed: true });
  c.model.set(e, 'npc:tall_man');
  c.npc.set(e, post.who);
  Object.assign(h, { e, who: post.who, post: post.key, spot, since: g.frame, done: 0, walk: null, closer: null, spoken: false });
  g.events.emit('TallMan', { here: true, at: { ...pos } });
}

function takeAway(g: Game, h: Him, why: string): void {
  if (h.e !== null) g.ecs.despawn(h.e);
  if (h.post.startsWith('corner:')) h.corner = null;
  Object.assign(h, { e: null, who: '', post: '', spot: null, done: 0, walk: null, closer: null });
  g.events.emit('TallMan', { here: false, why });
}

/** The way he goes off by, from one turn of it to the next: behind a wall, a stone or a tree near by, if he can walk straight to it; else out by the way one came in, and aside behind what it goes through. */
export function wayOff(g: Game, from: V3, me: V3, spawn: string): XZ[] | null {
  const w = g.world;
  const gone = (p: XZ): boolean => unseen(g, { ...p, y: w.ground(p.x, p.z) }, HIS_BODY.height);
  let best: { to: XZ; off: number } | null = null;
  for (let d = 3; d <= HIS_GOING.most; d += 1.1) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const to = { x: from.x + Math.sin(a) * d, z: from.z + Math.cos(a) * d };
      const near = distXZ(to, me);
      const off = d + Math.max(0, 6 - near) * 2;
      if ((best && off >= best.off) || near < 2.5 || !bodyFits(w, to, 0.5) || !gone(to) || !walksTo(w, from, to)) continue;
      best = { to, off };
    }
  }
  if (best) return [best.to];
  const ways = [...waysOut(spawn)].sort((a, b) => distXZ(a.at, from) - distXZ(b.at, from));
  for (const { at, out } of ways) {
    const on = (m: number, aside: number): XZ => ({ x: at.x + out.x * m + out.z * aside, z: at.z + out.z * m - out.x * aside });
    const before = on(-1.6, 0);
    if (!walksTo(w, from, before)) continue;
    for (const m of BEYOND) {
      if (!walksTo(w, before, on(m, 0))) break;
      for (const aside of [3, -3, 4.5, -4.5, 6, -6]) if (walksTo(w, on(m, 0), on(m, aside)) && gone(on(m, aside))) return [before, on(m, 0), on(m, aside)];
      if (gone(on(m, 0))) return [before, on(m, 0)];
    }
  }
  return null;
}

/** He walks, and comes to a stand where he was going. */
function walks(g: Game, h: Him): void {
  const tr = g.ecs.c.transform.get(h.e!)!;
  const w = h.walk!;
  const to = w.by[0]!;
  const left = distXZ(tr.pos, to);
  const rest = w.by.length > 1 ? left + 1 : left; // (he does not stop at a turn)
  w.pace = Math.min(HIS_GOING.pace, w.pace + HIS_GOING.eases * DT, Math.sqrt(2 * HIS_GOING.eases * Math.max(0, rest)) + 0.05);
  const by = Math.min(left, w.pace * DT);
  const [ux, uz] = [(to.x - tr.pos.x) / (left || 1), (to.z - tr.pos.z) / (left || 1)];
  const [x, z] = [tr.pos.x + ux * by, tr.pos.z + uz * by];
  tr.prev = { ...tr.pos };
  tr.prevYaw = tr.yaw;
  tr.pos = { x, y: g.world.ground(x, z), z };
  const turn = wrapAngle(yawOf(ux, uz) - tr.yaw);
  tr.yaw = wrapAngle(tr.yaw + Math.max(-HIS_MANNERS.slow * DT, Math.min(HIS_MANNERS.slow * DT, turn)));
  if (left > 0.03) return;
  w.by.shift();
  if (!w.by.length) h.walk = null;
}

/** The step or two to somebody's ear. He stands there then until one goes. */
function comesCloser(g: Game, h: Him): void {
  const tr = g.ecs.c.transform.get(h.e!)!;
  const { to } = h.closer!;
  const left = distXZ(tr.pos, to);
  if (g.player.listening !== h.e || left < 0.01) return void (h.closer = null);
  h.closer!.pace = Math.min(HIS_EAR.pace, h.closer!.pace + HIS_EAR.eases * DT, Math.sqrt(2 * HIS_EAR.eases * left) + 0.02);
  const by = Math.min(1, (h.closer!.pace * DT) / left);
  const [x, z] = [tr.pos.x + (to.x - tr.pos.x) * by, tr.pos.z + (to.z - tr.pos.z) * by];
  tr.pos = { x, y: g.world.ground(x, z), z };
}

/** Whether a blow of the investigator's, or of whoever plays beside him, meets him in this step. */
function blows(g: Game, at: V3): boolean {
  for (const id of new Set([g.player.id, hostId(g)])) {
    const [a, tr] = [g.ecs.c.actor.get(id), g.ecs.c.transform.get(id)];
    const hit = a && moveDef(a)?.hit;
    if (!a || !tr || !hit || a.frozen || !inWindow(hit.window, a.frame)) continue;
    const c = hitCentre(tr.pos, tr.yaw, hit, (a.frame - hit.window[0] + 1) / (hit.window[1] - hit.window[0]));
    if (Math.hypot(c.x - at.x, c.z - at.z) < hit.radius + HIS_BODY.radius && c.y > at.y - hit.radius && c.y < at.y + HIS_BODY.height + hit.radius) return true;
  }
  return false;
}

/** Every step: he comes, stands, and goes. */
export function tallManSystem(g: Game): void {
  if (!g.overworld) return;
  const h = himOf(g);
  const c = g.ecs.c;
  const me = c.transform.get(hostId(g))!.pos;
  if (h.e !== null && !c.transform.has(h.e)) Object.assign(h, { e: null, who: '', post: '', spot: null, walk: null, closer: null }); // (the world was made anew)
  if (g.cutscene || g.sheltered) for (const f of h.fell.values()) if (g.frame - f.frame < HIS_COMING.after) f.frame = Math.max(f.frame, g.frame - HIS_COMING.after / 2); // (the scene of its fall has the screen: he waits for the end of it, and a breath longer)
  cornered(g, h, me);
  const tr = h.e === null ? undefined : c.transform.get(h.e)!;
  const near = tr ? distXZ(tr.pos, me) : Infinity;
  h.hush += Math.max(-DT / HIS_MANNERS.back, Math.min(DT / HIS_MANNERS.fades, (near < HIS_MANNERS.hush ? 1 : 0) - h.hush));
  if (tr) {
    if (!h.walk) [tr.prev, tr.prevYaw] = [{ ...tr.pos }, tr.yaw];
    if (!justStruck(g) && (h.hit || blows(g, tr.pos))) {
      takesIt(g);
      if (g.player.listening === h.e) g.player.listening = null;
      h.done = Math.max(h.done, HIS_GOING.waits - HIS_GOING.struck);
    }
    h.hit = false;
    if (g.player.listening === h.e) h.spoken = true;
    if (h.walk) walks(g, h);
    else if (h.closer) comesCloser(g, h);
    firstWord(g, h, tr.pos, me);
  }
  if (g.frame % HIS_COMING.looks) return;
  look(g, h, me);
}

/** The first thing he ever says: to one's back, in the quiet, when he has stood there a moment. */
function firstWord(g: Game, h: Him, at: V3, me: V3): void {
  if (h.who !== 'tall_man_here' || g.sheltered || g.player.listening !== null || (g.frame - h.since) * DT < HIS_MANNERS.before || h.hush < 1 || distXZ(at, me) > HIS_MANNERS.hush) return;
  if (!calm(g) || !hasLineOfSight(g.world, { x: me.x, y: me.y + 1.6, z: me.z }, { x: at.x, y: at.y + 1.7, z: at.z })) return;
  speaksFirst(g, landAt(at) ?? '');
}

/** A few times a second: whether he is where he should be. */
function look(g: Game, h: Him, me: V3): void {
  const c = g.ecs.c;
  const post = due(g, h, me);
  if (h.e !== null) {
    if (post?.key === h.post && !(h.spoken && h.who === 'tall_man_corner' && g.player.listening !== h.e && !g.sheltered)) { // (at a corner he is gone when one looks round)
      h.done = 0;
      return;
    }
    if (g.player.listening === h.e || g.sheltered) return;
    c.npc.delete(h.e); // (he has said all that he had to say here)
    const at = c.transform.get(h.e)!.pos;
    if (hidden(g, at)) return takeAway(g, h, justStruck(g) ? 'struck' : 'said');
    h.done += HIS_COMING.looks * DT;
    if (h.walk || h.done < HIS_GOING.waits) return;
    const by = wayOff(g, at, me, h.post);
    if (by) h.walk = { by, pace: 0 };
    h.done = 0;
    return;
  }
  if (!post || g.sheltered || !calm(g)) return;
  const apart = post.who === 'tall_man_corner' ? HIS_CORNER.pace : HIS_COMING.apart;
  const spot = post.spots.find((s) => distXZ(s, me) >= apart && hidden(g, s) && [...c.npc.keys()].every((e) => distXZ(c.transform.get(e)!.pos, s) > 2.4 + (c.body.get(e)?.radius ?? 0)));
  if (spot) setDown(g, h, post, spot);
}
