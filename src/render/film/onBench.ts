/**
 * The investigator asleep on the bench of the reading room, and waking there (2027-01-02; setReading.ts `bench`). Nobody falls asleep laid out as on a tomb: the one arm has slipped over the bench's
 * edge and hangs toward the lantern, the skirt of his coat thrown open beside it; the other hand lies heavy on his body, and the head has rolled a little toward the light. Then the lids
 * flutter and come open, and the eyes go to the window before the head does. Everything is a function of the time. Render only.
 */

import type { Actor } from './filmCast';
import { alive } from './filmLife';
import { during } from './filmMotion';
import { bend, legOf, lids, lie } from './filmPoses';
import { hold, spot, way } from './filmReach';

/** The bench as his coat meets it, metres: how high its cushion is under him, half as wide as it is, and how far a skirt hangs down its side. (He lies along x, his head at -x.) */
const PAD = { top: 0.475, half: 0.345, drop: 0.43 };
const NEARER = 0.085; // metres from its middle toward the lantern: that shoulder is at the edge, and the arm went over it
const EYES = 0.13; // metres over where his head turns
/** The lids, seconds after they first stir: up a little, almost to again, and then open. */
const FLUTTER = [[0, 0.16, 0.42], [0.18, 0.3, -0.3], [0.33, 0.58, 0.88]] as const;

/** He lies on the bench, asleep; `rolled`: how far the head lies over to his right, toward the lantern, radians. */
export function onBench(a: Actor, time: number, rolled: number): void {
  a.place.position.set(0.02, 0, NEARER);
  a.place.rotation.set(0, Math.PI / 2, 0);
  const f = lie(a, time, PAD.top, 0, true);
  a.couch = { at: [0, 0], across: [0, 1], half: PAD.half, drop: PAD.drop, open: 1 };
  bend(f.head, [0.15, -rolled, -0.3 * rolled]);
  const [hip, knee] = legOf(f, 'L'); // the knee on the far side has come up a little, and leans on the other leg
  bend(hip, [-0.3, 0.16, 0.05]);
  bend(knee, [0.5]);
  a.hands.R.shape('loose');
  a.hands.L.shape('rests');
  const ribs = f.chest ?? f.torso;
  hold(a, 'R', { at: [-0.465, 0.178, 0.478], palm: [-0.5, 0.1, -1], along: [0.12, -1, 0.04], elbow: [-1, -0.1, 0.1], firm: 4 }); // (over the edge at the elbow, and straight down from it, the fingers' ends almost on the floor)
  hold(a, 'L', { at: spot(ribs, 0.02, -0.06, 0.135), palm: way(ribs, 0, 0, -1), along: way(ribs, -1, -0.12, 0) });
}

/** ...and how far he has woken, `since` the lids first stirred; `looks`: how far the eyes, and after them the head, have gone to the window on his other side, 0 to 1. */
export function wakes(a: Actor, time: number, since: number, looks: number): void {
  const { f } = a;
  const open = FLUTTER.reduce((sum, [from, to, by]) => sum + by * during(since, from, to), 0);
  lids(a, 1 - Math.min(1, open));
  a.looks = spot(f.head, 1.4 * during(looks, 0, 0.35), EYES + 0.3 * open, 3).toArray(); // (up at what is over him, and from there as far to his left as eyes go)
  f.head.rotation.y += 0.34 * during(looks, 0.2, 1);
  alive(a, time, 1, { head: 0.3, hands: 0.5, breath: 1 + 0.5 * open });
}
