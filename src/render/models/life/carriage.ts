/**
 * A walk carried through the whole body (docs/BOSS_MOTION.md): the pelvis turned with the leg that leads and the chest against it, the
 * hip dropped on the side whose foot is in the air, the weight brought over the foot that stands, the rise and the fall of each step
 * with the trunk that nods into it and the shoulders that come after, and the arms swung against the legs, bent as they come forward
 * and let out as they go back. A run has more of all this than a walk (`RUN`). A loop has some of it already (`gait.ts` measures how
 * much): only what it lacks of what its creature should have is added, so a walk that was carried well is left as it was. A beast's
 * hips go with its hind legs and its shoulders with its forelegs, and at a gallop its back gathers and stretches.
 *
 * Every part is a wave of its own that goes round with the loop: how wide and from where is kept, and goes over little by little as the
 * walk becomes a run. Pure numbers, no Three.js.
 */

import type { MotionCarriage } from '../../../data/motion/motionTypes';
import { RUN, SWUNG } from '../../../data/motion/motionTuning';
import { near, smooth } from './drift';
import type { Gait, Swing } from './gait';
import { add, type Posture } from './posture';
import type { Rig } from './rig';

const DEG = Math.PI / 180;

/** What is wanting of `want`, where a loop has `own` of it already: and where it was made to go the other way about (Zkauba, who walks as something told how men walk), that is left to it. */
const wanting = (want: number, own: number): number => (own >= 0 ? Math.max(0, want - own) : want * smooth(1 + own / Math.max(1e-6, want)));

/** How much of its own a loop has of a wave that is widest `late` (radians of the loop) after what it is measured from. */
const owns = (s: Swing, late: number): number => s.cos * Math.cos(late) + s.sin * Math.sin(late);

/** One wave: `x` its share that is widest as the loop begins, `y` a quarter of it after; `times` it goes round in a loop. */
interface Round { x: number; y: number; times: 1 | 2 }

export interface Carriage {
  hips: Round;
  list: Round;
  chest: Round;
  arch: Round;
  sway: Round;
  bob: Round;
  arms: { swing: Round; bend: Round }[];
  live: boolean;
}

export function createCarriage(arms: number): Carriage {
  const round = (times: 1 | 2 = 1): Round => ({ x: 0, y: 0, times });
  return { hips: round(), list: round(), chest: round(), arch: round(), sway: round(), bob: round(2), arms: Array.from({ length: arms }, () => ({ swing: round(), bend: round() })), live: false };
}

/** The wave `r` where the loop is at `phase`, `after` radians of it behind. */
const at = (r: Round, phase: number, after = 0): number => {
  const a = 2 * Math.PI * r.times * phase - after;
  return r.x * Math.cos(a) + r.y * Math.sin(a);
};

/**
 * `phase`: how far through the loop; `amount`: how much of all this (its stride against its clip's, less as it goes sidelong); `run`: how far
 * the walk has become a run, 0 to 1; `height`: the model's; `root`: the time its size takes.
 */
export function layCarriage(p: Posture, rig: Rig, c: MotionCarriage, w: Carriage, gait: Gait, phase: number, amount: number, run: number, height: number, dt: number, root: number): void {
  const beast = rig.legs.some((l) => l.fore && l.side); // (an old man's cane is no foreleg)
  const come = w.live ? near(SWUNG.over * root, dt) : 1;
  w.live = true;
  const more = (by: number): number => 1 + (by - 1) * run;
  /** Brings a wave to be `wide`, and widest `late` radians after the phase `from`. */
  const bring = (r: Round, wide: number, from: number, late: number): void => {
    const a = 2 * Math.PI * r.times * from + late;
    r.x += (wide * Math.cos(a) - r.x) * come;
    r.y += (wide * Math.sin(a) - r.y) * come;
  };
  bring(w.hips, wanting(c.hips * more(RUN.hips) * DEG, -gait.hips.cos), gait.left, Math.PI);
  bring(w.list, wanting(c.list * more(RUN.list) * DEG, gait.list.sin), gait.left, 0.3 + Math.PI / 2);
  bring(w.chest, wanting(c.chest * more(RUN.chest) * DEG, (beast ? -1 : 1) * gait.chest.cos), gait.fore, beast ? Math.PI : 0);
  bring(w.arch, c.arch && gait.gathers >= 0 ? wanting(c.arch * DEG, gait.arch.cos) : 0, Math.max(0, gait.gathers), 0);
  bring(w.sway, wanting(c.sway * more(RUN.sway) * height, gait.sway.sin), gait.left, 0.4 + Math.PI / 2);
  bring(w.bob, wanting(c.bob * more(RUN.bob) * height, -gait.bob.cos), gait.low, Math.PI);
  rig.arms.forEach((arm, k) => { // (the left arm is furthest back as the left foot lands, and most bent a little after it is furthest ahead)
    const behind = SWUNG.arms + (arm.side > 0 ? 0 : Math.PI);
    const bent = behind + Math.PI + SWUNG.elbow;
    bring(w.arms[k].swing, wanting(c.arms * more(RUN.arms) * arm.swing * DEG, owns(gait.arms[k], behind)), gait.left, behind);
    bring(w.arms[k].bend, wanting(c.elbow * more(RUN.elbow) * arm.swing * DEG, owns(gait.elbows[k], bent)), gait.left, bent);
  });
  if (amount <= 0) return;

  const [hips, list, chest, arch] = [at(w.hips, phase) * amount, at(w.list, phase) * amount, at(w.chest, phase) * amount, at(w.arch, phase) * amount];
  add(p.hips, -0.55 * arch, hips, list); // (the back gathered as its hind feet come up under it, and thrown out as they drive)
  add(p.chest, 0.45 * arch, chest, (beast ? 0.4 : -0.45) * list);
  add(p.head, 0, 0.12 * chest, 0.1 * list); // (the head goes level through it)
  p.move[0] += at(w.sway, phase) * amount;
  p.move[1] += at(w.bob, phase) * amount;
  if (beast) return;
  const fell = (at(w.bob, phase, SWUNG.nods) / height) * amount; // where the trunk was a moment ago: it nods as the foot takes it, and the shoulders come down after it
  add(p.chest, -SWUNG.nod * fell, 0, 0);
  const drop = at(w.bob, phase, SWUNG.nods + SWUNG.shrugs) / height * SWUNG.shrug * amount;
  rig.arms.forEach((arm, k) => {
    const { swing, bend } = w.arms[k];
    const back = at(swing, phase) * amount;
    const bends = at(bend, phase) * amount;
    add(p.shoulder, 0, 0.22 * back * arm.side, arm.side * drop, k);
    add(p.upper, back, 0, 0, k);
    add(p.fore, -bends, -arm.side * SWUNG.inward * bends, 0, k); // (and the hand comes in across the body as it comes up)
  });
}
