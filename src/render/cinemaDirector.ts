/**
 * Which scene plays when (playtest round 20): a horror's arrival, the first time it turns on the
 * investigator (remembered in the save: it is not shown again after a death); each of its changes of phase, by a scene of that change's own
 * (data/cutscenesPhase.ts, 2026-12-25), which cannot be skipped until it has once been seen to its end; its fall, slowed; the
 * wake of a new game; an ending's, and then its card. Nothing plays in the arena test or while
 * another scene has the screen, except an ending, which waits its turn. Its size, from its body,
 * chooses how the camera treats it (data/cutscenes.ts), unless it has an arrival or a fall of its own (data/cutscenesBoss.ts, data/cutscenesMore.ts, data/cutscenesFall.ts). A horror that speaks
 * (data/speechBosses.ts) says its line as it arrives and its last as it falls, the words low on the
 * screen, the last shot held until it is said; one without a fight script speaks on first sight and
 * falls with its last words as a notice.
 */

import type { Entity } from '../core/ecs';
import { yawOf } from '../core/geom';
import { story } from '../core/i18n';
import { EPITHETS } from '../data/bossCards';
import { arrival, fall, scaleOf, WAKE, type Scene } from '../data/cutscenes';
import { ENDING_SCENES } from '../data/cutscenesEndings';
import { bespokeFall } from '../data/cutscenesFall';
import { arrivalOf } from '../data/cutscenesMore';
import { phaseScene } from '../data/cutscenesPhase';
import { bossLine, spokenFor, type Moment } from '../data/speechLines';
import { signPlace } from '../systems/checkpoints';
import { COURT_SIGN, UMR } from '../systems/endings';
import type { Game } from '../systems/components';
import type { Cinema } from './cinema';
import { sceneLength } from './cinemaPlan';

const BEGINS = { arrive: 0.9, fall: 0.6 }; // seconds into a horror's scene that it begins to speak (the bars are in by then)
const LINGER = 0.5; // seconds the scene holds on once the line is said
const FADE_IN = 0.7; // seconds a caption takes to come up; it is held from then

/** A new game's investigator begins on one knee before the Elder Sign they wake at, the camera behind them; the wake's beat lets them rise. */
export function wakeKneeling(g: Game): void {
  const s = g.overworld && signPlace(g.overworld.sign);
  const t = g.ecs.c.transform.get(g.player.id);
  if (!s || !t) return;
  const yaw = yawOf(s.x - t.pos.x, s.z - t.pos.z);
  t.yaw = t.prevYaw = yaw;
  Object.assign(g.camera, { yaw, prevYaw: yaw });
  g.player.kneeling = { x: s.x, z: s.z };
}

/** `scene` with the horror's line laid over it, if it says one: its recording, its words low on the screen, and the last shot held on until they are said. */
export function speaking(scene: Scene, id: string | undefined, moment: Moment): Scene {
  const line = id ? bossLine(id, moment) : undefined;
  if (!line) return scene;
  const at = BEGINS[moment];
  const said = spokenFor(line.speaker, line.text);
  const short = at + said + LINGER - sceneLength(scene);
  const last = scene.shots[scene.shots.length - 1];
  return {
    ...scene,
    shots: short > 0 ? [...scene.shots.slice(0, -1), { ...last, dur: last.dur + short }] : scene.shots,
    beats: [...scene.beats, { at, caption: line.text, hold: Math.max(1.2, said - FADE_IN), voice: { by: line.speaker, text: line.text } }],
  };
}

export interface Director {
  /** A new game's wake, as the veil lifts on it. */
  wake(): void;
}

export function createDirector(g: Game, cinema: Cinema, opens: (endingId: string) => void): Director {
  const memory = new Set<string>(); // the arrivals and changes of phase shown, where no save keeps them (the arena)
  const height = (e: Entity): number => cinema.heightOf(e); // as it is drawn: the size its scenes are chosen by
  const alive = (): boolean => g.ecs.c.actor.get(g.player.id)?.move !== 'death';
  const rosterId = (e: Entity): string | undefined => g.ecs.c.fight.get(e)?.id ?? g.ecs.c.dread.get(e)?.id;
  /** What has been shown of a horror: in the save, but for one called up by a developer, or in the arena. */
  const seenBy = (e: Entity): Set<string> => (g.ecs.c.combatant.get(e)?.showcase ? memory : g.overworld?.watched ?? memory);
  const notice = (id: string | undefined, moment: Moment): void => {
    const line = id ? bossLine(id, moment) : undefined;
    if (!line || !alive()) return;
    g.events.emit('Said', { speaker: line.speaker, text: line.text });
    g.events.emit('Notice', { text: story(line.text).toUpperCase() });
  };
  /** Whether a scene is worth playing about this horror: one seen and heard, that stands as itself in the fight. */
  const worth = (e: Entity): boolean => {
    const f = g.ecs.c.fight.get(e);
    return !!f && !f.script.unseen && !f.script.joins && !g.ecs.c.unseen.has(e) && alive();
  };

  g.events.on('BossEngaged', ({ entity, name }) => {
    const f = g.ecs.c.fight.get(entity);
    const seen = seenBy(entity);
    if (!f || !worth(entity) || seen.has(f.id) || cinema.active) return;
    seen.add(f.id);
    const [shown, epithet] = [story(name), EPITHETS[f.id] && story(EPITHETS[f.id])]; // the title in the language chosen (1.5.0)
    void cinema.play(speaking(arrivalOf(f.id, shown, epithet) ?? arrival(scaleOf(height(entity)), shown, epithet), f.id, 'arrive'), { target: entity }); // the great horrors of the story each come their own way (round 34)
  });
  g.events.on('BossPhase', ({ entity, phase }) => {
    const f = g.ecs.c.fight.get(entity);
    const scene = f && phase > 0 ? phaseScene(f.id, phase) : undefined;
    if (!f || !scene || !alive()) return;
    const seen = seenBy(entity);
    const key = `${f.id}@${phase}`;
    if (seen.has(key) && f.frames <= 1) return; // a fight taken up again where its wounds left it: that change is behind it, and has been shown
    void cinema.play({ ...scene, firm: !seen.has(key) }, { target: entity }).then(() => void seen.add(key)); // (counted once it has been seen through: one cut off by leaving the game is shown whole again)
  });
  g.events.on('FirstSight', ({ entity }) => {
    if (!g.ecs.c.fight.has(entity) && !cinema.active) notice(rosterId(entity), 'arrive'); // the Voice in the Tomb has words, but no phase script to send BossEngaged
  });
  g.events.on('Vanquished', ({ entity, aside }) => {
    if (aside) return; // (nobody falls, and he says his last words himself, in the talk: systems/guide.ts)
    const id = rosterId(entity);
    if (cinema.active) return;
    if (worth(entity)) return void cinema.play(speaking((id && bespokeFall(id)) || fall(scaleOf(height(entity))), id, 'fall'), { target: entity }); // the great horrors fall each their own way too
    notice(id, 'fall'); // no scene to lay it over: it is heard, and its words shown as a notice
  });
  g.events.on('Ending', ({ id }) => {
    const scene = ENDING_SCENES[id];
    const guide = !__DEMO__ && id === 'silver_key' ? [...g.ecs.c.fight].find(([, f]) => f.id === UMR)?.[0] : undefined; // its camera is on the Guide the investigator goes through the Gate with (round 55)
    const cast = id === 'seal' || id === 'herald' ? { sign: COURT_SIGN } : guide === undefined ? {} : { target: guide };
    void (scene ? cinema.play(scene, cast) : Promise.resolve()).then(() => opens(id));
  });

  return { wake: () => void cinema.play(WAKE) };
}
