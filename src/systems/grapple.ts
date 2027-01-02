/**
 * Holds (2026-12-29, docs/AFFLICTIONS.md §5): a grab that lands takes hold of the investigator, or of a companion. He is drawn to where the grabber's own hands are in its clip
 * (data/gripPaths.ts, read off its model) and kept there, off the ground if that is where they have him; it worries at him, back and forth in the stretch of the blow that
 * data/grips.ts names, and hurts him twice more. Any press of a blow, the guard, a parry or the dodge wrenches at the grip, and the dodge kept down does so slowly: enough of
 * them and he is out of it, and a lesser or a greater foe reels open; a horror only has to recover. Not broken, he is thrown or let fall at its end. Nobody else's blow lands on
 * him while he is held (combat.ts), nor until he may act again. Whoever staggers or kills the grabber frees him. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, yawOf, type XZ } from '../core/geom';
import type { InputFrame } from '../core/input';
import { GRIP_PATHS } from '../data/gripPaths';
import { gripAt } from '../data/gripPath';
import { GRIPS, HOLD, type Grip, type GripRank } from '../data/grips';
import type { HitDef } from '../data/moves';
import { ESCAPE } from '../data/tuning';
import { resolveCapsule } from '../world/colliders';
import { startMove } from './actions';
import { statureOf } from './afflictions';
import { strike, type Blow } from './combat';
import { hoverOf, isAbsent, type Actor, type Game, type Hold, type Pilot, type Transform } from './components';
import { hadHold } from './grabTurns';
import { createBuffer } from './inputBuffer';
import { dismissMount } from './mounts';
import { pilotOf } from './seats';

export type HoldOut = 'torn' | 'freed' | 'flung' | 'dropped';

export const rankOf = (g: Game, id: Entity): GripRank => statureOf(g, id);

/** Whether `by` can take hold of `target` with the blow it strikes now: a hand at the controls, on their own feet and in nobody's hold. */
export function mayHold(g: Game, by: Entity, target: Entity): boolean {
  const move = g.ecs.c.actor.get(by)?.move;
  const p = pilotOf(g, target);
  if (!p || !move || !GRIPS[move] || g.ecs.c.phantom.has(by) || g.cutscene) return false;
  return !p.held && !p.falling && !p.fogPass && !p.gatePass && !p.helm;
}

/** The blow as the first hurt of a hold, or as a later one: its share of the harm and of what it carries. */
export function shareOf(blow: Blow, share: number): Blow {
  return { ...blow, damage: blow.damage * share, ...(blow.carries && { carries: { ...blow.carries, load: blow.carries.load * share } }) };
}

export const firstShare = (g: Game, by: Entity): number => HOLD.rank[rankOf(g, by)].hurts[0][1];

/** The blow has landed on them: they are held. */
export function seize(g: Game, by: Entity, target: Entity): void {
  const { actor, transform, shove, mover } = g.ecs.c;
  const [aa, ta, p] = [actor.get(by)!, actor.get(target)!, pilotOf(g, target)!];
  const move = aa.move!;
  if (p === g.player) dismissMount(g);
  startMove(ta, 'held');
  shove.delete(target);
  Object.assign(mover.get(target)!, { vx: 0, vz: 0, face: null });
  Object.assign(p, { buffer: createBuffer(), dodgeHeld: -1, sprinting: false, runLatched: false, blockHeld: false, blockRaised: false, listening: null, kneeling: null, knock: null, escape: 0 });
  p.held = {
    pose: { style: GRIPS[move].style, t: 0, wrench: 0, hurt: 0, lift: 0, bow: GRIPS[move].bows },
    by, move, rank: rankOf(g, by), made: 0, pressed: -Infinity, kept: 0, hurts: 1, worry: 0, gap: distXZ(transform.get(by)!.pos, transform.get(target)!.pos), from: { ...transform.get(target)!.pos },
  };
  g.events.emit('HeldFast', { entity: target, by, style: GRIPS[move].style });
}

/** Whoever `by` has hold of now, if anyone. */
export const heldBy = (g: Game, by: Entity): Pilot | undefined => (g.coop ? [g.coop.host, g.coop.seat] : [g.player]).find((p) => p.held?.by === by);

/** What the hand does while they are held: each press wrenches at the grip, and so, slowly, does the dodge kept down. */
export function struggle(g: Game, p: Pilot, input: InputFrame): void {
  const h = p.held!;
  const { light, heavy, dodge, block, parry } = input.pressed;
  const pressed = (light || heavy || dodge || block || parry) && g.frame - h.pressed >= HOLD.apart;
  h.kept = input.held.dodge && !pressed ? h.kept + 1 : 0;
  if (!pressed && h.kept < HOLD.kept) return;
  [h.pressed, h.kept] = [g.frame, 0];
  h.made++;
  h.pose.wrench = 1;
  g.events.emit('Wrenched', { entity: p.id, by: h.by, share: Math.min(1, h.made / HOLD.rank[h.rank].wrenches) });
}

/** How far the grip is worked loose, 0 to 1. */
export const loosened = (h: Hold): number => Math.min(1, h.made / HOLD.rank[h.rank].wrenches);

/** The hands that hold whoever `p` is let go of them, `how`. */
export function letGo(g: Game, p: Pilot, how: HoldOut): void {
  const h = p.held!;
  const { actor, brain, transform } = g.ecs.c;
  const [aa, ta] = [actor.get(h.by), actor.get(p.id)!];
  p.held = null;
  hadHold(g, p, h.by);
  if (aa) {
    aa.worry = undefined; // (its blow runs on to its end from where it is, and lands on nobody else by the way)
    for (const other of g.coop ? [g.coop.host, g.coop.seat] : []) aa.hits.add(other.id);
  }
  if (ta.move !== 'held') return; // struck dead in it, or already set down elsewhere
  const lifted = h.pose.lift > 0.25;
  const lay = h.pose.style === 'pinned';
  const spent = lay && how === 'dropped'; // (it is done with him and he lies on his back: over, and up from there)
  startMove(ta, spent ? 'flung' : how === 'flung' || how === 'dropped' ? how : lay ? 'kickoff' : lifted ? 'dropped' : 'tear');
  if (spent) ta.frame = HOLD.lies;
  ta.dir = { x: 0, z: 0 };
  p.buffer = createBuffer();
  p.escape = g.frame + (ta.moves[ta.move!]?.release ?? 0) - ta.frame + ESCAPE.after; // (nothing lands on them before they can do something about it)
  if (how === 'torn' && aa && h.rank !== 'horror' && aa.moves.stagger) {
    startMove(aa, 'stagger');
    const br = brain.get(h.by);
    if (br) br.cooldown = Math.max(br.cooldown, HOLD.spent);
  }
  g.events.emit('LetGo', { entity: p.id, by: h.by, how, at: { ...transform.get(p.id)!.pos } });
}

const round = (x: number): number => x * x * (3 - 2 * x);

/** The grabber's blow goes on to where it worries what it holds, and there back and forth; a chain runs on to its next blow in time for the hurt it does. */
function worry(h: Hold, target: Entity, aa: Actor): void {
  const { hurts } = HOLD.rank[h.rank];
  const then = aa.moves[h.move]?.then;
  const next = then && GRIPS[then] && aa.moves[then]?.hit;
  if (next && h.pose.t >= hurts[1][0] - next.window[0]) {
    startMove(aa, then);
    aa.hits.add(target); // (the hold's own hurts are what it does to them)
    [h.move, h.worry] = [then, 0];
    return;
  }
  const [from, to] = GRIPS[h.move].worry;
  if (!aa.worry) {
    if (aa.frame < from) return;
    aa.worry = { was: aa.frame, now: aa.frame };
  }
  h.worry++;
  aa.worry.was = aa.worry.now;
  aa.worry.now = from + (to - from) * (0.5 - 0.5 * Math.cos(h.worry / HOLD.slow(to - from)));
  aa.frame = Math.floor(aa.worry.now);
}

const AT = { x: 0, y: 0, z: 0 };

/** Where the grabber's hands are in the frame of its body, metres; where its model is not known, before its breast. */
function handsAt(g: Game, h: Hold, aa: Actor): typeof AT {
  const body = g.ecs.c.body.get(h.by)!;
  const kept = GRIP_PATHS[body.hurt ?? ''];
  const path = kept?.moves[h.move];
  if (!path) return Object.assign(AT, { x: 0, y: Math.min(1.3, body.height * 0.7), z: body.radius + 0.45 });
  const scale = body.height / kept.height;
  const hit = aa.moves[h.move].hit!;
  gripAt(path, gripFrom(h.move, hit), aa.worry?.now ?? aa.frame, AT);
  [AT.x, AT.y, AT.z] = [AT.x * scale, AT.y * scale, AT.z * scale];
  return AT;
}

/** The frame a grip's stored path begins at. */
export const gripFrom = (move: string, hit: HitDef): number => (GRIPS[move].chained ? 0 : hit.window[0]);

const toward = (now: number, to: number, share: number): number => now + (to - now) * share;

/** Puts them where its hands are (what clings to them comes to them instead), facing it, over the first frames and then steadily. */
function place(g: Game, p: Pilot, h: Hold, aa: Actor): void {
  const { transform, body, brain } = g.ecs.c;
  const [bt, tr] = [transform.get(h.by)!, transform.get(p.id)!];
  const grip: Grip = GRIPS[h.move];
  const at = HOLD.at[grip.style];
  const yaw = body.get(h.by)!.post ?? bt.yaw;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const hands = handsAt(g, h, aa);
  const [side, ahead] = grip.off ?? [0, at.ahead];
  const [x, z] = [hands.x + side, hands.z + ahead];
  const k = h.pose.t > HOLD.draw ? HOLD.keeps : 1 - (1 - round(h.pose.t / HOLD.draw)) / Math.max(1e-6, 1 - round((h.pose.t - 1) / HOLD.draw)); // (all the way there by the last frame of `draw`, wherever the hands go meanwhile)
  const height = grip.height ?? at.height;
  if (grip.style === 'clung') {
    const to = { x: tr.pos.x - x * cos - z * sin, z: tr.pos.z + x * sin - z * cos };
    [bt.pos.x, bt.pos.z] = [toward(bt.pos.x, to.x, k), toward(bt.pos.z, to.z, k)];
    lift(aa, toward(aa.risen?.now ?? 0, height - hands.y + tr.pos.y - bt.pos.y, k));
  } else {
    const up = (grip.rise ?? 0) * round(Math.min(1, h.pose.t / HOLD.rises));
    if (grip.rise) lift(aa, up);
    const to = { x: bt.pos.x + x * cos + z * sin, z: bt.pos.z - x * sin + z * cos };
    keepOff(bt.pos, to);
    const was = { ...tr.pos };
    [tr.pos.x, tr.pos.z] = [toward(tr.pos.x, to.x, k), toward(tr.pos.z, to.z, k)];
    const b = body.get(p.id)!;
    resolveCapsule(g.world, tr.pos, b.radius, b.height, false);
    const floor = g.world.ground(tr.pos.x, tr.pos.z, was.y);
    if (Math.abs(floor - was.y) > HOLD.ledge) [tr.pos.x, tr.pos.z] = [was.x, was.z]; // (never held out over a drop)
    else tr.pos.y = floor;
    const over = bt.pos.y + hoverOf(brain.get(h.by)) + hands.y + up - tr.pos.y - height;
    const hangs = !GROUNDED.has(grip.style) && (grip.style === 'borne' || over > HOLD.hangs) ? Math.max(grip.style === 'borne' ? HOLD.steady : 0, over) : 0;
    h.pose.lift = toward(h.pose.lift, hangs, Math.min(k, HOLD.lifts));
  }
  tr.yaw = turned(tr, yawOf(bt.pos.x - tr.pos.x, bt.pos.z - tr.pos.z), k);
}

const GROUNDED: ReadonlySet<string> = new Set(['pinned', 'clung', 'shoulder']);

function lift(a: Actor, now: number): void {
  a.risen = { was: a.risen?.now ?? 0, now };
}

const turned = (tr: Transform, to: number, share: number): number => tr.yaw + Math.atan2(Math.sin(to - tr.yaw), Math.cos(to - tr.yaw)) * share;

/** Never so near the middle of what has him that he would stand in it. */
function keepOff(by: XZ, at: XZ): void {
  const [dx, dz] = [at.x - by.x, at.z - by.z];
  const d = Math.hypot(dx, dz);
  if (d >= HOLD.least || d < 1e-4) return;
  [at.x, at.z] = [by.x + (dx / d) * HOLD.least, by.z + (dz / d) * HOLD.least];
}

function step(g: Game, p: Pilot): void {
  const h = p.held!;
  const { actor, health } = g.ecs.c;
  const [aa, ta] = [actor.get(h.by), actor.get(p.id)!];
  if (ta.move !== 'held' || g.cutscene) {
    if (ta.move === 'held') Object.assign(ta, { move: null, frame: 0 });
    return letGo(g, p, 'freed');
  }
  if (!aa || isAbsent(g, h.by) || aa.move !== h.move || (health.get(h.by)?.hp ?? 0) <= 0) return letGo(g, p, 'freed');
  const between = (): number => distXZ(g.ecs.c.transform.get(h.by)!.pos, g.ecs.c.transform.get(p.id)!.pos);
  if (between() - h.gap > HOLD.parts) return letGo(g, p, 'freed'); // (a journey, a gate, or the companion set down beside the host: nothing reaches so far)
  if (ta.frozen || aa.frozen) {
    if (aa.worry) aa.worry.was = aa.worry.now;
    return;
  }
  const { wrenches, hurts, over } = HOLD.rank[h.rank];
  h.pose.t++;
  h.pose.hurt++;
  h.pose.wrench = Math.max(0, h.pose.wrench - HOLD.ebbs);
  worry(h, p.id, aa);
  place(g, p, h, aa);
  h.gap = between();
  if (h.made >= wrenches) return letGo(g, p, 'torn');
  if (h.hurts < hurts.length && h.pose.t >= hurts[h.hurts][0]) {
    const hit = aa.moves[h.move].hit!;
    strike(g, h.by, p.id, { ...shareOf({ ...hit, parryable: false, interrupts: false }, hurts[h.hurts++][1]), poise: 0, guard: 0, hitstop: HOLD.hitstop, unblockable: true, held: true });
    h.pose.hurt = 0;
    if ((actor.get(p.id)!.move as string | null) !== 'held') return letGo(g, p, 'freed'); // (it was the last of him)
  }
  if (h.pose.t >= over) letGo(g, p, GRIPS[h.move].end);
}

/** After the bodies have moved (game.ts): the holds go on, and what rose with one it held comes down again. */
export function grappleSystem(g: Game): void {
  const { actor } = g.ecs.c;
  for (const p of g.coop ? [g.coop.host, g.coop.seat] : [g.player]) if (p.held) step(g, p);
  const holding = new Set((g.coop ? [g.coop.host, g.coop.seat] : [g.player]).map((p) => p.held?.by));
  for (const [id, a] of actor) {
    if (holding.has(id)) continue;
    a.worry = undefined;
    if (!a.risen) continue;
    const now = Math.max(0, a.risen.now - HOLD.sinks);
    a.risen = now > 0 || a.risen.now > 0 ? { was: a.risen.now, now } : undefined;
  }
}
