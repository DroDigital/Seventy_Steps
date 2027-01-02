/**
 * The gates between the realms are walked through (round 60: asked, "all traversable portals (except boss fogs) should
 * be accessible via straightforward pedestrian movement and feature more ambitious, visually compelling animations"): a
 * free investigator who steps into a gate's veil, between its jambs, is drawn on into it a few steps, the walk no longer
 * theirs, and comes through at its twin (checkpoints.ts `passGate`). The veil falls over the walk (ui/journeys.ts), and
 * they are seen through the gate's window to walk on into the land beyond (render/stepThrough.ts). E does nothing at a gate, and no prompt offers it (round 60,
 * asked: "remove the option and indicator for pressing E to move through portals, except boss fogs"): nearing one says where it
 * leads (`gateNear`, the HUD's line). One riding is kept in the saddle through it (`mountPortal.ts`): the pace they
 * had is the pace they come out at, for a moment, and longer if the stick stays taken. A boss fight still holds every
 * gate shut, and the demo's edge still turns them back, each said as they step in: they are held at its veil; and a fight that takes hold while they walk on into it
 * draws them back out to there (2026-12-30: they went on to the end, saw the far land come, and stood on the near side after all). A gate into a realm whose horrors are beyond
 * them holds them at its veil at the first step in and says so, with what is nearer their strength; who presses on for a few seconds, or
 * comes back to it, goes through, and whoever has been in that realm is not held again (2026-12-27, asked: "players frequently enter
 * high-level regions and perish": the university's gates open on the far realms from the first hour). Pure: no Three.js.
 */

import { distXZ, wrapAngle, type XZ } from '../core/geom';
import { story, t as say } from '../core/i18n';
import { GUIDE, SIM } from '../data/tuning';
import { worldLayout, type GatePlace } from '../world/placements';
import { regionAt, yawOfDir } from '../world/worldMap';
import { planGap } from '../world/storeys';
import { gateBarred, gateBeyondDemo, gatePlace, passGate } from './checkpoints';
import type { Game } from './components';
import { warn } from './guidance';
import { landGrade, type Grade } from './threat';
import { cyclesFor } from './mountGait';
import { clearPortalRide, notePortalRide } from './mountPortal';

/** A gate's veil, and the walk into it. */
export const GATE_WALK = {
  opening: 1.45, // metres either side of its middle that the veil spans (the jambs stand at 1.9, half a metre thick)
  touch: 0.6, // metres from the veil's plane at which a step into it is taken
  depth: { walks: 2.1, rides: 3.4 }, // metres on beyond it they go, at the least: as far as the far land needs to have all of them
  pace: { walks: 1.6, rides: 2.4 }, // metres a second, once under way: they go on so to the last, for they are seen to walk on in that land (2026-12-30: they slowed to a stop just past the veil)
  came: { walks: 5, rides: 7 }, // ...and who comes faster than that, up to so fast, comes down to it...
  slows: 0.4, // ...in so many seconds
  turns: 9, // how soon they face the way they go (a second)
  frames: 102, // the walk takes at least this long (1.7 s): the veil's fall is made to it
  back: 4, // metres a second at which a fight that takes hold on the way draws them back out of it, on the whole
  told: 120, // frames between two sayings that the gate is shut (a body pressed to it would hear it every step)
  notice: 9, // metres from a gate within which the HUD says where it leads
};

/** Where `p` stands about gate `t`: how far in front of its veil (the side it faces, where those coming through stand), and how far across its opening. */
export function aboutGate(t: Pick<GatePlace, 'x' | 'z' | 'face'>, p: XZ): { ahead: number; across: number } {
  const yaw = yawOfDir(t.face);
  const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  const [dx, dz] = [p.x - t.x, p.z - t.z];
  return { ahead: dx * fx + dz * fz, across: dx * fz - dz * fx };
}

/** The gate whose veil a step from `a` to `b` goes into: between its jambs, from beyond its touch to within it, from either side. */
export function gateStepped(a: XZ, b: XZ): GatePlace | null {
  for (const t of worldLayout().gates) {
    if (Math.abs(t.x - b.x) > 8 || Math.abs(t.z - b.z) > 8) continue;
    const [was, now] = [aboutGate(t, a), aboutGate(t, b)];
    if (Math.abs(now.across) <= GATE_WALK.opening && Math.abs(now.ahead) <= GATE_WALK.touch && Math.abs(was.ahead) > GATE_WALK.touch) return t;
  }
  return null;
}

const told = new WeakMap<Game, number>(); // when a shut gate was last said to be shut

/** Metres gone `t` seconds into the walk, by one who came at `came` (m/s) and comes to `pace`. */
function gone(t: number, came: number, pace: number): number {
  const u = Math.min(t, GATE_WALK.slows);
  return pace * t + (came - pace) * (u - (u * u) / (2 * GATE_WALK.slows));
}

/**
 * The ground under a point of whoever walks into a gate, or of what carries them: past the pane it is that of the land beyond, for that is where they are seen to
 * be (render/stepThrough.ts), laid on from the gate's own threshold. The world's own, where nobody walks into one.
 */
export function groundWalked(g: Game, x: number, z: number, y = g.ecs.c.transform.get(g.player.id)?.pos.y): number {
  const pass = g.player.gatePass;
  const gate = pass && gatePlace(pass.gate);
  const twin = gate && gatePlace(gate.to);
  if (!gate || !twin) return g.world.ground(x, z, y);
  const side = aboutGate(gate, pass.from).ahead < 0 ? -1 : 1;
  const at = aboutGate(gate, { x, z });
  const [out, across] = [-side * at.ahead, -side * at.across];
  if (out <= 0) return g.world.ground(x, z, y);
  const yaw = yawOfDir(twin.face);
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return gate.y + g.world.ground(twin.x + s * out + c * across, twin.z + c * out - s * across, twin.y) - twin.y;
}

/** Sets the investigator walking on into `gate`'s veil, toward its middle. */
export function enterGate(g: Game, gate: GatePlace): void {
  notePortalRide(g); // one riding is kept: the veil's walk has the body, and the pace comes through with them (mountPortal.ts)
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const at = aboutGate(gate, me);
  const [side, yaw] = [Math.sign(at.ahead) || 1, yawOfDir(gate.face)];
  const [fx, fz, rx, rz] = [Math.sin(yaw), Math.cos(yaw), Math.cos(yaw), -Math.sin(yaw)];
  const how = g.player.mount.active ? 'rides' : 'walks';
  const [depth, pace] = [GATE_WALK.depth[how], GATE_WALK.pace[how]];
  const m = g.ecs.c.mover.get(g.player.id);
  const came = Math.min(GATE_WALK.came[how], Math.max(pace * 0.6, how === 'rides' ? g.player.mount.speed : m ? Math.hypot(m.vx, m.vz) : pace));
  const across = at.across * 0.5; // drawn toward its middle as they go
  const from = { x: me.x, z: me.z };
  const least = { x: gate.x + rx * across - fx * side * depth, z: gate.z + rz * across - fz * side * depth };
  const far = distXZ(from, least);
  const frames = Math.max(GATE_WALK.frames, Math.round((GATE_WALK.slows + Math.max(0, far - gone(GATE_WALK.slows, came, pace)) / pace) * SIM.hz));
  const goes = gone(frames / SIM.hz, came, pace) / far;
  const to = { x: from.x + (least.x - from.x) * goes, z: from.z + (least.z - from.z) * goes };
  g.player.gatePass = { gate: gate.id, from, to, frame: 0, frames, came };
  g.player.kneeling = null;
  g.events.emit('GateEntering', { gate: gate.id, x: gate.x, z: gate.z, frames });
}

/** Where `gate` leads, for a notice: the region beyond it, or, where its twin stands in the same region, the twin's name. */
export function leadsTo(gate: GatePlace): string {
  const twin = gatePlace(gate.to);
  if (!twin) return '';
  const [there, here] = [regionAt(twin.x, twin.z), regionAt(gate.x, gate.z)];
  return there && here && there.id !== here.id ? there.name : twin.name;
}

/** How the realm a gate leads to stands to the investigator (systems/threat.ts; 2026-11-28: nearing a gate, and the map's card of it, say so): null for a gate within one realm. */
export function gateGrade(g: Game, id: string): Grade | null {
  const gate = gatePlace(id);
  const twin = gate && gatePlace(gate.to);
  const [here, there] = [gate && regionAt(gate.x, gate.z)?.id, twin && regionAt(twin.x, twin.z)?.id];
  return there && there !== here ? landGrade(g, there) : null;
}

/** The gate close enough for the HUD to say where it leads, and where, if a free investigator is near one (nothing while one is walking into a veil or fallen). */
export function gateNear(g: Game): { id: string; leads: string } | null {
  const p = g.player;
  if (!g.overworld || g.cutscene || p.gatePass || p.fogPass || p.falling || (g.ecs.c.health.get(p.id)?.hp ?? 0) <= 0) return null;
  const at = g.ecs.c.transform.get(p.id)!.pos;
  let best: GatePlace | null = null;
  let bestD = GATE_WALK.notice;
  for (const t of worldLayout().gates) {
    const d = planGap(g.world, t, at);
    if (d < bestD) [best, bestD] = [t, d];
  }
  return best ? { id: best.id, leads: leadsTo(best) } : null;
}

const warned = new WeakMap<Game, Map<string, number>>(); // when each gate last warned that what lies beyond it is past the investigator

/**
 * Whether `gate` holds them to say that the realm beyond is past their strength: from the first step in until `GUIDE.hold`, and again only once
 * the warning has grown old. A realm they have come into so, and been told of there (`deep:<region>`: journey.ts), they know: its gates hold them no more.
 */
function gateWarns(g: Game, gate: GatePlace): boolean {
  const twin = gatePlace(gate.to);
  const beyond = twin && regionAt(twin.x, twin.z)?.id;
  if (!beyond || gateGrade(g, gate.id) !== 'beyond' || g.overworld!.told.has(`deep:${beyond}`)) return false;
  const at = warned.get(g) ?? new Map<string, number>();
  warned.set(g, at);
  const since = g.frame - (at.get(gate.id) ?? -Infinity);
  if (since >= GUIDE.hold && since < GUIDE.gate * SIM.hz) return false;
  if (since >= GUIDE.hold) {
    at.set(gate.id, g.frame);
    warn(g, say('threat.gate', { realm: story(leadsTo(gate)) }), beyond);
  }
  holdAt(g);
  return true;
}

/** The step just taken into a veil is taken back, as a boss's fog takes one (fogGates.ts `fogBlockSystem`); a mount stands. */
function holdAt(g: Game): void {
  const [tr, m] = [g.ecs.c.transform.get(g.player.id)!, g.ecs.c.mover.get(g.player.id)];
  [tr.pos.x, tr.pos.z] = [tr.prev.x, tr.prev.z];
  tr.pos.y = g.world.ground(tr.pos.x, tr.pos.z, tr.pos.y);
  if (m) m.vx = m.vz = 0;
  g.player.mount.speed = 0;
}

/** One step, after movement: a free investigator on foot who has just stepped into a gate's veil is drawn on into it; one held from it is told why. */
export function gateStepSystem(g: Game): void {
  const p = g.player;
  if (!g.overworld || g.cutscene || p.gatePass || p.fogPass || p.falling || p.held) return; // (dragged across a veil is no step into it)
  const c = g.ecs.c;
  if (c.actor.get(p.id)?.move === 'death' || (c.health.get(p.id)?.hp ?? 0) <= 0) return;
  const tr = c.transform.get(p.id)!;
  const gate = gateStepped(tr.prev, tr.pos);
  if (!gate) return;
  if (!gateBarred(g) && !gateBeyondDemo(g, gate.id)) return gateWarns(g, gate) ? undefined : enterGate(g, gate);
  holdAt(g); // (2026-12-29: a shut gate was walked through as if it were air, out at its back; its window shows another land, and nobody is let into that)
  if (g.frame - (told.get(g) ?? -Infinity) < GATE_WALK.told) return;
  told.set(g, g.frame);
  passGate(g, gate.id); // refused, and it says why: a fight holds it, or the demo ends there
}

type Pass = NonNullable<Game['player']['gatePass']>;

/** A fight has taken hold: from here they go back out the way they came, to before its touch (within that a step on would be no step into it), and it is said why. */
function turnBack(g: Game, pass: Pass): NonNullable<Pass['back']> {
  passGate(g, pass.gate); // refused, and it says so
  told.set(g, g.frame);
  clearPortalRide(g);
  const gate = gatePlace(pass.gate)!;
  const [{ ahead }, yaw, me] = [aboutGate(gate, pass.from), yawOfDir(gate.face), g.ecs.c.transform.get(g.player.id)!.pos];
  const more = Math.max(0, GATE_WALK.touch + 0.05 - Math.abs(ahead)) * (Math.sign(ahead) || 1);
  const to = { x: pass.from.x + Math.sin(yaw) * more, z: pass.from.z + Math.cos(yaw) * more };
  return { from: { x: me.x, z: me.z }, to, frame: 0, frames: Math.max(12, Math.round((distXZ(me, to) / GATE_WALK.back) * SIM.hz)) };
}

/** One step of that, facing the gate still; all of it at once where a scene has them (the horror's first sight of them: nobody sees where they stand meanwhile). */
function drawnBack(g: Game, pass: Pass): void {
  const back = (pass.back ??= turnBack(g, pass));
  const [tr, m] = [g.ecs.c.transform.get(g.player.id)!, g.ecs.c.mover.get(g.player.id)];
  back.frame = g.cutscene ? back.frames : back.frame + 1;
  const k = back.frame / back.frames;
  const share = k * k * (3 - 2 * k);
  [tr.prev.x, tr.prev.y, tr.prev.z, tr.prevYaw] = [tr.pos.x, tr.pos.y, tr.pos.z, tr.yaw];
  [tr.pos.x, tr.pos.z] = [back.from.x + (back.to.x - back.from.x) * share, back.from.z + (back.to.z - back.from.z) * share];
  tr.pos.y = groundWalked(g, tr.pos.x, tr.pos.z);
  if (g.cutscene) tr.prev = { ...tr.pos };
  if (m) {
    m.vx = m.vz = 0;
    m.face = tr.yaw;
  }
  if (k >= 1) g.player.gatePass = null;
}

/** The same where that horror's own scene has begun, which stands the whole simulation still (main.ts makes no step of it meanwhile): they are out before the gate at once. The scene was played unseen behind the veil. */
export function heldInScene(g: Game): void {
  const pass = g.player.gatePass;
  if (pass && g.cutscene && (pass.back || gateBarred(g))) drawnBack(g, pass);
}

/** One step of the walk in, before movement (which it leaves nothing to move); at its end they are through. */
export function gatePassSystem(g: Game): void {
  const p = g.player;
  const pass = p.gatePass;
  if (!pass) return;
  const c = g.ecs.c;
  const [tr, m, a] = [c.transform.get(p.id)!, c.mover.get(p.id), c.actor.get(p.id)];
  if (!a || a.move === 'death' || (c.health.get(p.id)?.hp ?? 0) <= 0) {
    p.gatePass = null;
    clearPortalRide(g); // a fall on the way through leaves no ride waiting
    return;
  }
  if (pass.back || gateBarred(g)) return drawnBack(g, pass); // (before a scene is waited for, which may take some of the simulation's steps)
  if (g.cutscene) return;
  [tr.prev.x, tr.prev.y, tr.prev.z, tr.prevYaw] = [tr.pos.x, tr.pos.y, tr.pos.z, tr.yaw]; // the step is from here: the legs read the ground going by (movement.ts leaves it)
  pass.frame++;
  const pace = GATE_WALK.pace[p.mount.active ? 'rides' : 'walks'];
  const came = pass.came ?? pace;
  const share = Math.min(1, gone(pass.frame / SIM.hz, came, pace) / gone(pass.frames / SIM.hz, came, pace));
  const [x, z] = [pass.from.x + (pass.to.x - pass.from.x) * share, pass.from.z + (pass.to.z - pass.from.z) * share];
  [tr.pos.x, tr.pos.z, tr.pos.y] = [x, z, groundWalked(g, x, z)];
  tr.yaw += wrapAngle(Math.atan2(pass.to.x - pass.from.x, pass.to.z - pass.from.z) - tr.yaw) * (1 - Math.exp(-GATE_WALK.turns / SIM.hz));
  if (m) {
    m.vx = m.vz = 0;
    m.face = tr.yaw;
  }
  if (p.mount.active) {
    const step = distXZ(tr.prev, tr.pos);
    p.mount.phase += cyclesFor(step, step * SIM.hz); // (moveMounted leaves the body to this walk: its hooves go on with the ground it covers)
  }
  if (pass.frame < pass.frames) return;
  p.gatePass = null;
  if (!passGate(g, pass.gate)) clearPortalRide(g); // a gate that does not open leaves no ride waiting on its far side
}
