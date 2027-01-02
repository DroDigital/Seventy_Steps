/**
 * What the rest of the picture does while the thing in the night sky is there (docs/OUTSIDENESS.md 4): the land's own look goes over into gold, into gold and carmine, into
 * carmine, into indigo, and back (data/claimCourse.ts `CLAIM_LOOKS`). So the palette always holds the colours that are in the sky, and everything in the picture stands in the
 * same light. Whatever answers it reads `CLAIM_NOW`: the look (realmLook.ts), the mist (volumetricFog.ts), the light that falls on the land (nightFx.ts), the clouds before that (overcast.ts).
 */
import { CLAIM_LOOKS, type ClaimNow } from '../data/claimCourse';
import { easeLook, type Look } from '../data/looks';
import type { Vec3 } from '../data/tuning';

/** How it stands this frame; null when it is not there. Written by render/claimSky.ts. */
export const CLAIM_NOW: { state: ClaimNow | null } = { state: null };

/** Whatever a land has of its own, led through what those looks have of it, as far as each of them is laid. */
function led<T>(land: T, looks: readonly number[], of: (look: Look) => T, ease: (from: T, to: T, k: number) => T): T {
  let now = land;
  CLAIM_LOOKS.forEach((next, i) => {
    const share = looks[i]!;
    if (share > 0) now = share < 1 ? ease(now, of(next), share) : of(next);
  });
  const back = looks[CLAIM_LOOKS.length]!;
  return back <= 0 ? now : back < 1 ? ease(now, land, back) : land;
}

/** The look of a land with it over it. Its lamps and panes, its leaves, its snow and its lens stay as they are: that light is its own. */
export function claimLook(land: Look, looks: readonly number[]): Look {
  const now = led(land, looks, (look) => look, easeLook);
  return now === land ? land : { ...now, lamp: land.lamp, pane: land.pane, leaf: land.leaf, fill: land.fill, lens: land.lens, glow: land.glow };
}

/** How far the colours of the sky are its own now, and none of them an anomaly's: near one of those the grade would make the deep blue inside its limbs a vivid purple (shaders/post.ts `isolate`). */
export function claimOwn(): number {
  const s = CLAIM_NOW.state;
  return s ? Math.min(1, s.looks.slice(0, CLAIM_LOOKS.length).reduce((sum, k) => sum + k, 0)) * (1 - s.looks[CLAIM_LOOKS.length]!) : 0;
}

const toward = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** ...and the colour of its mist... */
export const claimMist = (mist: Vec3, looks: readonly number[]): Vec3 => led(mist, looks, (look) => look.mist, toward);
/** ...and of the light in it on the side of whatever shines through it: the moon's as a rule (`FOG_RIM`), and while it is there, its own. */
export const claimRim = (rim: Vec3, looks: readonly number[]): Vec3 => led(rim, looks, (look) => look.moonColor, toward);
