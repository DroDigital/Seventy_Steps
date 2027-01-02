/**
 * How Dr. Armitage asks it of him (2027-01-01, of "many movements in the intro are robotlike": he turned as one block, and his hand with him). Nobody who turns to something moves all of it at once: the
 * eyes and the head are there first, the shoulders come after them and the hips last, and his weight goes over to the foot that is nearer; then the hand, slower than all of them, is held out open
 * to the one who sleeps; it is there as he says "after them", and sinks a little of its own weight. Then he looks back at the one he asks. Seconds from when his head begins to turn. Render only.
 */

import type { V3 } from '../../data/film';
import type { Actor } from './filmCast';
import { alive } from './filmLife';
import { during, track } from './filmMotion';
import { gaze, hang, lookAt, stand, type Look } from './filmPoses';
import { gesture, hold, spot, way } from './filmReach';

/** Where he stands, and where the eyes of the one he asks are and the head of the one who sleeps. */
const AT = { x: -2.3, z: -5.55 } as const;
const EYES: V3 = [AT.x, 1.7, AT.z];
const [HIS, ASLEEP] = [[-0.86, 1.62, -4.32], [-3.5, 0.98, -5.12]] as const;
/** Where his face goes when his eyes are on the sleeper: no neck turns as far as they, and it ran against its end and stood still before it went on (2027-01-02). An old man's head takes a second for it. */
const FACE: V3 = [-2.98, 0.96, -4.42];
const LOOKS: readonly Look[] = [[-9, -0.06, ...HIS], [1.08, 1.3, ...FACE], [2.44, 9, -0.86, 1.66, -4.32]]; // (he is back with him before the next scene begins to come up)
const SHOULDERS: readonly Look[] = [[-9, 0.04, ...HIS], [1.24, 1.7, ...ASLEEP], [2.98, 9, ...HIS]];
/** The hips: how far round they are; and how much of his weight is on his right foot. */
const HIPS = track([[0.14, 0.84], [1.42, 0.3], [1.85, 0.3], [3.2, 0.46]]);
const LEANS = track([[0.05, -0.2], [1.15, -1.1], [1.8, -1.1], [3.1, -0.8]]);
/** What he says without a word as he looks at him again: the head comes forward and a little to one side, and stays so. */
const PLEADS = track([[1.9, 0], [2.75, 1], [3.8, 0.85]]);

/** The way of his right hand, by his breast: across his coat from where it hung, out over the table's edge, and a little down. */
const OUT = gesture([
  [0.22, [-0.26, -0.03, 0.15], [0.75, 0.2, -0.5], [0.03, -0.86, 0.5]],
  [0.72, [-0.28, 0.1, 0.28], [0.62, 0.72, -0.1], [-0.2, -0.16, 0.96]],
  [1.26, [-0.4, 0.15, 0.36], [0.3, 1, 0.12], [-0.66, 0.16, 0.73]],
  [1.72, [-0.395, 0.122, 0.35], [0.28, 1, 0.16], [-0.66, 0.06, 0.75]],
  [2.9, [-0.36, 0.06, 0.34], [0.36, 1, 0.1], [-0.58, 0, 0.81]],
]);

export function asks(a: Actor, time: number, s: number): void {
  a.place.position.set(AT.x, 0, AT.z);
  a.place.rotation.set(0, HIPS(s)[0], 0);
  stand(a, time, { weight: LEANS(s)[0], clear: 0.7, seed: 2 });
  hang(a, 'L', { out: 0.245, back: 0.03, turn: 0.42, bent: 0.34 }); // (as his hip comes out on this side, the hand hangs before it, and not in his coat)
  hang(a, 'R', { out: 0.175, back: 0.05, turn: 0.38, bent: 0.3 });
  lookAt(a, ...gaze(LOOKS, s, EYES), 0.95, gaze(SHOULDERS, s, EYES));
  const pleads = PLEADS(s)[0];
  a.f.head.rotation.x += 0.07 * pleads;
  a.f.head.rotation.z += 0.115 * pleads;
  alive(a, time, 2);
  const breast = a.f.torso;
  const { at, palm, along } = OUT(s);
  a.hands.R.shape('loose', 'open', 0.85 * during(s, 0.5, 1.3) - 0.25 * during(s, 1.4, 2.6));
  hold(a, 'R', { at: spot(breast, ...at), palm: way(breast, ...palm), along: way(breast, ...along) }, during(s, 0.16, 0.66));
}

/** And where the one who is asked looks meanwhile: at him, at what he points to, and at him again. */
const LISTENS: readonly Look[] = [[-9, 0.34, ...EYES], [1.0, 1.7, ...ASLEEP], [2.3, 9, ...EYES]];
export const listens = (s: number, at: V3): V3 => gaze(LISTENS, s, at) as V3;
