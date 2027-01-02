/**
 * The shared behaviour state machine (spec §3C; the hunt reworked in playtest round 8). Every
 * creature runs it; its archetype params give it a temperament. A foe's states:
 * - hidden: lying in ambush or burrowed; strikes when a hostile comes within `reveal`.
 * - idle: keeps its post, now and then looking about, or in the open world makes its rounds about
 *   it (roam.ts); what it glimpses or hears stirs it (perception.ts builds its awareness: at once up
 *   close, over a moment farther off).
 * - alert: stirred but not yet sure: it turns to where it saw or heard something and closes in on
 *   it at a stalk; once sure it hunts, and if nothing more comes it settles back.
 * - engage: hunts its quarry (tactics.ts), rousing its kind as it begins (one that `rears` rises
 *   to its height first); struck, any creature turns on whoever struck it.
 * - search: its quarry gone from sight and hearing, it goes to where it last knew it and looks
 *   about there; finding nothing, it goes home.
 * - return: walks home, keeping its wounds (only the investigator resting or dying makes a foe
 *   whole: death.ts); what it sees plainly on the way, within its leash, it turns on again.
 * Allies and bosses keep their own ways. An ally trails the player once met (follow) and turns on
 * what it notices. A boss is bound to its arena instead of a leash (bossArena.ts): it wakes as the
 * investigator steps into its ring, holds them while they stay near it, backs off only a little
 * and never past its rim.
 */

import type { Entity } from '../core/ecs';
import { story, t } from '../core/i18n';
import { distXZ, yawOf, type XZ } from '../core/geom';
import { AI, BOSS, SIM } from '../data/tuning';
import { arenaOf, inRing, within } from './bossArena';
import { isAbsent, isSheltered, type Actor, type ArenaCircle, type Brain, type Game, type Mover, type Transform } from './components';
import { callPack, hears, noiseOf, perceive, sight, tracks } from './perception';
import { stupefied, sureShare } from './lanternLight';
import { shunsLight } from './lightShy';
import { roam } from './roam';
import { assignTokens, fight, walk } from './tactics';
import { parted } from './endings';
import { keepsHisPeace } from './guide';
import { targetsOf } from './targets';
import { awaitsIntroduction } from './npcIntroduction';
import { catchUp, followPace, followPoint, recordTrail } from './allyTrail';
import { springs } from './ambush';
import { careMind } from './careFoes';
import { gazeOf } from './claimStill';
import { letsBy } from './careLedger';
import { letsHimBe } from './beasts';
import { foundByLight } from './bothRoads';
import { atTheEdge } from './edgeOfLight';
import { isPilot } from './seats';

export { chooseAttack } from './tactics';

const LOSE_FRAMES = 120; // frames without perceiving the target before an ally gives up
const FOLLOW = [2.5, 4] as const; // allies: stop within, walk beyond (metres from the player)

/** A boss's quarry: the investigator while they are within its ring (awake: anywhere on its floor, and its margin past it); nothing beyond. */
function arenaSight(g: Game, id: Entity, br: Brain, arena: ArenaCircle, seen: Entity | null): Entity | null {
  const c = g.ecs.c;
  const pp = c.transform.get(g.player.id)?.pos;
  const awake = br.state === 'engage'; // (asleep it wakes at its ring; awake it follows them over the whole floor of its court, and its margin past it)
  const at = (p: XZ): boolean => (awake ? within(arena, p, BOSS.margin) : inRing(arena, p));
  const inPlay = (e: Entity | null): boolean => e !== null && at(c.transform.get(e)!.pos);
  if (inPlay(seen)) return seen;
  return pp && at(pp) && targetsOf(g, id).includes(g.player.id) ? g.player.id : null;
}

/** Home again: it faces as it was set and gathers itself, but its wounds stay. */
function settle(g: Game, id: Entity, br: Brain, m: Mover): void {
  br.state = 'idle';
  const h = g.ecs.c.home.get(id);
  if (h) m.face = h.yaw;
  const po = g.ecs.c.poise.get(id)!;
  po.value = po.max;
}

/** An ally or a boss: the ways they had before the hunt was reworked. */
function steady(g: Game, id: Entity, br: Brain, a: Actor, m: Mover, tr: Transform, arena: ArenaCircle | undefined): void {
  if (parted(g, g.ecs.c.fight.get(id)?.id)) return keepsHisPeace(g, id, br, m, tr); // the Guide, once he has yielded (endings.ts): he hunts no more, and his fight, fog and all, is let go of at once (fightSystem)
  const p = br.def.params;
  const ally = br.def.archetype === 'ally';
  if (ally && awaitsIntroduction(g, id)) {
    // A speaking ally is first met at their post, before following or fighting can carry them away.
    br.target = null;
    settle(g, id, br, m);
    return;
  }
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const anchor: XZ = ally ? me : g.ecs.c.home.get(id) ?? tr.pos;
  const perceived = perceive(g, id, br.target, p);
  const seen = arena ? arenaSight(g, id, br, arena, perceived) : perceived;
  br.lost = seen === null ? br.lost + 1 : 0;
  if (br.evadeIn) br.evadeIn--;
  if (seen !== null) br.target = seen;
  const target = br.target;
  const tp = target === null ? undefined : g.ecs.c.transform.get(target)?.pos;
  if (br.state === 'engage' && tp) m.face = yawOf(tp.x - tr.pos.x, tp.z - tr.pos.z); // also steers wind-ups
  if (a.move !== null) return;
  if (br.cooldown > 0 && !stupefied(g, id)) br.cooldown--;
  if (br.state === 'hidden') {
    if (springs(g, id, br, p.reveal, seen, tp, tr.pos)) [br.state, br.cooldown] = ['engage', 0];
  } else if (br.state === 'idle' || br.state === 'follow' || br.state === 'alert' || br.state === 'search') {
    if (seen !== null) br.state = 'engage';
    else if (p.hide === 'ambush' || p.hide === 'burrow') br.state = 'hidden';
    else if (ally && (br.state === 'follow' || distXZ(tr.pos, anchor) <= p.aggro)) {
      br.state = 'follow'; // an ally waits where it stands until the investigator comes within sight
      if (!br.joined) announce(g, id, br);
      if (catchUp(g, id, br)) return; // (round 123: left behind, one that steps through the dream is at their back again)
      if (distXZ(tr.pos, anchor) > FOLLOW[1]) walk(m, tr.pos, followPoint(g, tr.pos, me), followPace(tr.pos, me, br.speed)); // (round 123: along the way they went where it cannot see them plainly, hurrying when behind: allyTrail.ts)
      else if (distXZ(tr.pos, anchor) < FOLLOW[0]) m.face = null;
    }
  } else if (br.state === 'engage') {
    if (ally && catchUp(g, id, br, true)) return void ([br.state, br.target] = ['follow', null]); // (round 123: a fight left far behind is let go of)
    const lose = arena ? BOSS.grace : LOSE_FRAMES;
    if (target === null || !tp || br.lost > lose || (!ally && !arena && distXZ(tr.pos, anchor) > p.leash)) {
      [br.state, br.target] = [ally ? 'follow' : 'return', null];
      return;
    }
    fight(g, id, br, m, target, arena);
  } else if (distXZ(tr.pos, anchor) > 0.3 && p.mobile) walk(m, tr.pos, anchor, br.speed);
  else settle(g, id, br, m);
}

/** An ally falls in beside the investigator: said once, so a glowing thing that never strikes them is known for a friend (round 19: the Light-Being from Algol was taken for a foe that would not fight). */
function announce(g: Game, id: Entity, br: Brain): void {
  br.joined = true;
  g.events.emit('Notice', { text: t('n.allySide', { name: story(g.ecs.c.combatant.get(id)?.name ?? '') }), mark: 'hand' });
}

/**
 * Whether a boss that joins another may come out: that one has fallen below the share, or is gone. A developer showcase creature
 * (systems/developerCommands.ts) is joined to showcase creatures alone, and a real boss to real ones: a Brown Jenkin shown beside a
 * living Keziah is not held back by her, nor a real one let out by a showcase Keziah wounded for the look of it. With no master of its
 * own kind about, a showcase joiner is let out at once.
 */
function mayJoin(g: Game, id: Entity, j: { with: string; below: number }): boolean {
  const showcase = !!g.ecs.c.combatant.get(id)?.showcase;
  for (const [e, f] of g.ecs.c.fight) {
    if (f.id !== j.with || !!g.ecs.c.combatant.get(e)?.showcase !== showcase) continue;
    const h = g.ecs.c.health.get(e);
    return !h || g.ecs.c.dead.has(e) || h.hp / h.max < j.below;
  }
  return true;
}

/** A boss that joins another waits hidden (in the walls) until it may come out, then hunts at once (round 17). True while it waits. */
function waitsToJoin(g: Game, id: Entity, br: Brain): boolean {
  const joins = g.ecs.c.fight.get(id)?.script.joins;
  if (!joins || br.state === 'engage') return false;
  if (!mayJoin(g, id, joins) || isSheltered(g)) return (br.state = 'hidden'), true; // (nor while the investigator is sheltered: in a talk, or at peace on arriving, round 88)
  [br.state, br.cooldown, br.target] = ['engage', BOSS.wake, g.player.id]; // it gathers itself before its first blow, as one woken does (round 60)
  g.events.emit('Notice', { text: t('n.joinsFight', { name: story(g.ecs.c.combatant.get(id)?.name ?? '') }), mark: 'horror' });
  return false;
}

/** The investigator is sheltered (a dialogue is open and the world goes on through the talk, or they are at peace on arriving: round 88): a foe that was on them lets go, and goes home as if it had never seen them. A talk is no fight, nor is an arrival. */
function letGo(br: Brain): void {
  br.target = null;
  br.aware = 0;
  if (br.state === 'engage' || br.state === 'alert' || br.state === 'search') br.state = 'return';
}

/** A foe: its senses, its awareness, and what it does about them. */
function hunt(g: Game, id: Entity, br: Brain, a: Actor, m: Mover, tr: Transform, noise: number): void {
  const c = g.ecs.c;
  const p = br.def.params;
  const post = c.home.get(id);
  const anchor: XZ = post ?? tr.pos;
  const dt = 1 / SIM.hz;
  if (br.evadeIn) br.evadeIn--;
  let [quarry, clarity]: [Entity | null, number] = [null, 0];
  const beast = letsHimBe(g, id, br, m, tr); // (a beast, to whoever has his name from the tall man: beasts.ts, 2027-01-02)
  if (beast === 'looks') return;
  const passes = br.state !== 'engage' && (!!beast || letsBy(g, id, tr.pos)); // (whoever was given somebody lifts no head as the investigator goes by, until his next rest: careLedger.ts, 2026-12-29)
  if (br.state === 'engage' && br.target !== null && tracks(g, id, br.target, p, noise)) [quarry, clarity] = [br.target, 1];
  else if (!passes) for (const f of targetsOf(g, id)) {
    const s = sight(g, id, f, p);
    if (s > clarity) [quarry, clarity] = [f, s];
  }
  const pp = c.transform.get(g.player.id)?.pos;
  const heard = !passes && quarry === null && pp !== undefined && noise > 0 && targetsOf(g, id).includes(g.player.id) && hears(g, id, pp, noise);
  if (quarry !== null || heard) {
    const at = quarry !== null ? c.transform.get(quarry)!.pos : pp!;
    [br.target, br.last, br.lost] = [quarry ?? g.player.id, { x: at.x, z: at.z }, 0];
    br.aware = clarity >= 1 ? 1 : Math.min(1, Math.max(br.aware ?? 0, heard ? 0.5 : 0) + ((heard ? 0.5 : clarity * sureShare(g, quarry!)) * dt) / AI.notice);
  } else {
    br.lost++;
    if (br.state !== 'engage') br.aware = Math.max(0, (br.aware ?? 0) - dt / AI.forget);
  }
  const tp = br.target === null ? undefined : c.transform.get(br.target)?.pos;
  if (br.state === 'engage' && tp) m.face = yawOf(tp.x - tr.pos.x, tp.z - tr.pos.z); // also steers wind-ups
  if (a.move !== null) return;
  if (br.cooldown > 0 && !stupefied(g, id)) br.cooldown--; // (2026-12-28: in the light of the oil of Dothur it stares, and is slower to strike again)
  if (shunsLight(g, id, br, m, tr, distXZ(tr.pos, anchor) <= p.leash)) return; // (2026-12-28: what fears the light keeps out of the sanctuary oil's: lightShy.ts)
  if (br.state === 'hidden') {
    if (springs(g, id, br, p.reveal, quarry, tp, tr.pos)) [br.state, br.cooldown] = ['engage', 0]; // (round 127: one lying in wait springs at its own reach: ambush.ts)
    return;
  }
  const home = distXZ(tr.pos, anchor);
  const rounds = g.overworld && post && p.mobile && p.hide === 'none' ? p.roam : 0; // how far it strays on its rounds
  if (br.state !== 'engage' && (br.aware ?? 0) >= 1 && br.target !== null && (br.state !== 'return' || home < p.leash * 0.8)) {
    if (p.rears && br.state !== 'search') { // (not again when it finds what it had lost)
      br.rearing = p.rears;
      g.events.emit('BodyAct', { entity: id, act: 'sight' });
    }
    br.state = 'engage';
    if (tp) foundByLight(g, br.target, distXZ(tr.pos, tp), p.aggro);
    callPack(g, id, br.target);
    if (shunsLight(g, id, br, m, tr, home <= p.leash)) return; // (2026-12-29: and it does not open with a blow into that light as it takes notice)
  }
  if (br.state === 'engage') {
    if (br.target === null || !tp || home > p.leash) return void Object.assign(br, { state: 'return', target: null, aware: 0 });
    if (br.lost > AI.lose * SIM.hz) return void Object.assign(br, { state: 'search', searching: Math.round(AI.search * SIM.hz), aware: 0.5 });
    if (br.rearing) return void br.rearing--; // it stands, risen to its height, its face to them
    if (atTheEdge(g, id, br, m, tr)) return; // (it has come into the light of whoever is looked out for: edgeOfLight.ts, 2027-01-02)
    fight(g, id, br, m, br.target, undefined);
  } else if (br.state === 'search' || br.state === 'alert') {
    const last = br.last ?? anchor;
    const searching = br.state === 'search' && (br.searching = (br.searching ?? 0) - 1) > 0;
    if (br.state === 'search' ? !searching : (br.aware ?? 0) <= 0) return void Object.assign(br, { state: 'return', target: null, aware: 0 });
    if (distXZ(tr.pos, last) > 1.5 && p.mobile) walk(m, tr.pos, last, br.speed * (br.state === 'search' ? 0.8 : AI.stalk));
    else if (br.state === 'search' && (br.searching ?? 0) % 50 === 0) m.face = g.rng() * Math.PI * 2; // it looks about
    else if (br.state === 'alert') m.face = yawOf(last.x - tr.pos.x, last.z - tr.pos.z);
  } else if (br.state === 'return' || (home > 0.3 && !rounds)) {
    if (home > 0.3 && p.mobile) walk(m, tr.pos, anchor, br.speed);
    else settle(g, id, br, m);
  } else if ((br.aware ?? 0) > 0) br.state = 'alert';
  else if (rounds) roam(g, br, m, tr, anchor, rounds);
  else if ((br.lookIn = (br.lookIn ?? 0) - 1) <= 0) { // idle at its post: now and then it looks about
    const [lo, hi] = AI.lookEvery;
    br.lookIn = Math.round((lo + (hi - lo) * g.rng()) * SIM.hz);
    if (p.mobile && p.hide === 'none') m.face = (post?.yaw ?? tr.yaw) + (g.rng() - 0.5) * 2.4;
  }
}

export function brainSystem(g: Game): void {
  const { brain, actor, mover, transform, health } = g.ecs.c;
  const noise = noiseOf(g);
  assignTokens(g);
  recordTrail(g); // (round 123: the way the investigator went, for an ally to walk)
  for (const [id, br] of brain) {
    const a = actor.get(id)!;
    const m = mover.get(id)!;
    const tr = transform.get(id)!;
    m.vx = 0;
    m.vz = 0;
    if (careMind(g, id, br, a, m, tr)) continue; // (one of those who come for somebody in the investigator's care: careFoes.ts, 2026-12-29)
    const gaze = g.ecs.c.fight.has(id) || a.move !== null ? null : gazeOf(g, id, tr.yaw);
    if (gaze !== null) { // the thing in the night sky comes up: whatever lives here stands, and looks to the southeast (claimStill.ts, 2027-01-02)
      letGo(br);
      m.face = gaze;
      continue;
    }
    if (isSheltered(g) && isPilot(g, br.target)) letGo(br); // (nothing reaches the investigator while they are sheltered: targets.ts)
    if (g.cutscene && (isPilot(g, br.target) || g.ecs.c.fight.get(id)?.engaged)) continue; // (a horror stands through a scene whoever it is after)
    if (isAbsent(g, id) || a.frozen || (health.get(id)?.hp ?? 0) <= 0 || waitsToJoin(g, id, br)) continue;
    const arena = arenaOf(g, id);
    if (arena || br.def.archetype === 'ally') steady(g, id, br, a, m, tr, arena);
    else hunt(g, id, br, a, m, tr, noise);
  }
}
