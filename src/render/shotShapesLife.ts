/**
 * The shots of the living and the half-living (round 69; data/shotForms.ts): what the sea throws, what slimes and wriggles, and the
 * eyes, faces and skulls. Each is in its own frame, flying toward +z, about two units long. Render only: geometry.
 */

import * as THREE from 'three';
import { around, ball, BODY, BREATHE, DARK, FLAP, gem, HOT, PALE, part, ring, rock, rod, slab, SNAKE, solid } from './shotKit';

const sphere = (r: number): THREE.SphereGeometry => new THREE.SphereGeometry(r, 7, 5);

/** The fallback for a creature with no shot of its own: a cut stone with a bright heart. */
export const shard = (): THREE.BufferGeometry => solid([gem(1, BODY, [0, 0, 0], [0.42, 0.42, 1.35]), ball(0.26, HOT)]);

/** The fallback for spit: a glob with a bead behind it. */
export const glob = (): THREE.BufferGeometry => solid([ball(0.8, BODY, [0, 0, 0.1], [0.9, 0.9, 1.1], BREATHE), ball(0.22, HOT, [0.25, 0.35, 0.4]), ball(0.26, BODY, [0, 0, -1.05])]);

/** Dagon's silver fish: a spindle with a forked tail that beats, fins and an eye. */
export const fish = (): THREE.BufferGeometry =>
  solid([
    ball(1, BODY, [0, 0, 0.15], [0.5, 0.58, 1.1]),
    slab(0.1, 0.55, 0.85, PALE, [0, 0.62, -0.2], [-0.35, 0, 0]),
    ...[-1, 1].map((s) => slab(0.8, 0.1, 0.5, PALE, [s * 0.52, -0.18, 0.2], [0, 0, s * 0.45])),
    slab(0.1, 0.95, 0.5, BODY, [0, 0.38, -1.3], [0.55, 0, 0], SNAKE),
    slab(0.1, 0.95, 0.5, BODY, [0, -0.38, -1.3], [-0.55, 0, 0], SNAKE),
    ...[-1, 1].map((s) => ball(0.14, HOT, [s * 0.3, 0.16, 0.72])),
  ]);

/** The triton's conch: whorls that dwindle to a point, a flared lip, and the spiral banded. */
export const conch = (): THREE.BufferGeometry =>
  solid([
    ball(0.72, BODY, [0, 0, -0.25], [1, 1, 1.15]),
    ball(0.52, PALE, [0.1, 0.08, 0.5]),
    ball(0.36, BODY, [-0.06, 0.12, 0.98]),
    ball(0.22, PALE, [0, 0.1, 1.34]),
    ring(0.52, 0.14, PALE, [0, -0.08, -0.85], [0.35, 0, 0]),
    ball(0.2, HOT, [0, -0.05, -0.82]),
    ...[0, 1, 2].map((i) => gem(0.2, PALE, [Math.cos(i * 2.1) * 0.7, Math.sin(i * 2.1) * 0.7, -0.15 + i * 0.1])),
  ]);

/** Mother Hydra's gout of sea-water (2026-12-07): a heavy head of it with foam on its brow, drawn out behind into a tail and three drops. */
export const gout = (): THREE.BufferGeometry =>
  solid([
    ball(0.6, BODY, [0, 0, 0.3], [1, 0.92, 1.25], BREATHE),
    ball(0.34, PALE, [0, 0.18, 0.78], [1.2, 0.7, 1]),
    ball(0.4, BODY, [0, -0.04, -0.45], [0.8, 0.75, 1.5], BREATHE),
    ball(0.2, PALE, [0.12, 0.05, -1.05]),
    ball(0.14, HOT, [-0.16, -0.08, -1.4]),
    ball(0.1, PALE, [0.05, 0.1, -1.7]),
  ]);

/** The winged hybrid's retch (2026-12-07, Phase 10; invented, fitting: the buzzard's defence, "foetid darkness"): carrion thrown up, a dark
 * wet clot with a splinter of bone in it and a black feather stuck to it, and its slime strung out behind in drops. */
export const carrion = (): THREE.BufferGeometry =>
  solid([
    ball(0.7, DARK, [0, 0, 0.2], [1.1, 0.85, 1.2], BREATHE),
    ball(0.4, BODY, [0.32, 0.18, 0.5], [1, 0.8, 1], BREATHE),
    gem(0.24, PALE, [-0.28, 0.32, 0.45], [0.5, 0.5, 1.6], [0.4, 0.9, 0]),
    slab(0.05, 0.55, 0.2, DARK, [-0.42, 0.22, -0.05], [0.3, 0, 0.7], FLAP),
    ball(0.26, BODY, [0, -0.06, -0.72], [0.9, 0.8, 1.3], BREATHE),
    ball(0.13, BODY, [0.08, 0.04, -1.18]),
    ball(0.12, HOT, [0.18, 0.12, 0.72]),
  ]);

/** The Thousand Young's retch (2026-12-08, Phase 11; invented, fitting): a black rubbery gout of ichor, a fold of it lapped over its head,
 * one wet glint, strung out behind in thick drops. */
export const ichor = (): THREE.BufferGeometry =>
  solid([
    ball(0.75, DARK, [0, 0, 0.2], [1.05, 0.8, 1.25], BREATHE),
    ball(0.38, BODY, [-0.25, 0.3, 0.45], [1.2, 0.6, 1], BREATHE),
    ball(0.12, HOT, [0.22, 0.28, 0.72]),
    ball(0.36, DARK, [0.05, -0.05, -0.6], [0.8, 0.75, 1.4], BREATHE),
    ball(0.2, BODY, [-0.05, 0.02, -1.1]),
    ball(0.12, DARK, [0.06, -0.04, -1.45]),
  ]);

/** Three bubbles of brine that cling, each with its glint. */
export const bubbles = (): THREE.BufferGeometry =>
  solid([
    ball(0.75, PALE, [0, 0, 0], [1, 1, 1], BREATHE),
    ball(0.5, BODY, [0.8, 0.45, 0.1], [1, 1, 1], BREATHE),
    ball(0.42, BODY, [-0.6, 0.6, -0.15], [1, 1, 1], BREATHE),
    ball(0.17, HOT, [0.28, 0.42, 0.5]),
    ball(0.12, HOT, [0.95, 0.7, 0.36]),
    ball(0.1, HOT, [-0.45, 0.86, 0.1]),
  ]);

/** Tsathoggua's spawn: a black blob that puts out and draws in its stubs, with one bright bubble of ichor in it. */
export const ooze = (): THREE.BufferGeometry =>
  solid([
    ball(1, BODY, [0, 0, 0], [1.05, 0.8, 1], BREATHE),
    ...([[0.85, 0.1, 0.2], [-0.8, 0.15, -0.1], [0.1, 0.75, 0.4], [-0.1, -0.5, -0.7]] as const).map((p) => ball(0.38, PALE, p, [1, 1, 1], BREATHE)),
    ball(0.2, HOT, [0.2, 0.3, 0.72]),
    ball(0.3, DARK, [-0.3, 0.4, 0.62], [1, 1, 0.5]),
  ]);

/** The toad-god's glob: broad and black with two eyes on its brow and a wide mouth. */
export const eyeglob = (): THREE.BufferGeometry =>
  solid([
    ball(1, BODY, [0, 0, 0], [1.1, 0.8, 1], BREATHE),
    ...[-1, 1].flatMap((s) => [ball(0.34, PALE, [s * 0.42, 0.55, 0.35]), ball(0.15, HOT, [s * 0.42, 0.6, 0.64])]),
    slab(1.1, 0.1, 0.25, DARK, [0, -0.05, 0.9]),
  ]);

/** A rope of the bhole's slime (2026-12-21, Phase 16b): "bleached, viscous", one sagging lump drawing the next out after it in threads. */
export const slime = (): THREE.BufferGeometry =>
  solid([
    ball(0.62, PALE, [0, 0, 0.55], [1.05, 0.8, 1.1], BREATHE),
    rod(0.2, 0.32, 0.7, BODY, [0, -0.04, -0.05], [0, 0, 0], SNAKE),
    ball(0.4, PALE, [0.05, -0.08, -0.5], [0.9, 0.8, 1.25], SNAKE),
    rod(0.07, 0.2, 0.6, BODY, [0.02, -0.06, -1], [0, 0, 0], SNAKE),
    ball(0.22, PALE, [0, 0, -1.4], [0.9, 0.9, 1.2], SNAKE),
    ball(0.14, HOT, [-0.25, 0.28, 0.85]),
    ball(0.16, BODY, [0.42, -0.35, 0.3]),
  ]);

/** A wamp's clod of the graveyard (2026-12-21, Phase 16b; invented, fitting): black wet earth slumping apart, a finger bone standing out of it. */
export const muck = (): THREE.BufferGeometry =>
  solid([
    rock(0.72, DARK, [0, 0, 0.2], [1.1, 0.78, 1.15], 67, 0.3),
    ball(0.42, BODY, [-0.3, 0.2, 0.4], [1.1, 0.6, 1], BREATHE),
    rod(0.07, 0.05, 0.75, PALE, [0.4, 0.42, 0.35], [-0.7, 0.5, 0]),
    ball(0.1, PALE, [0.58, 0.68, 0.62]),
    rock(0.3, DARK, [0.1, -0.2, -0.75], [0.9, 0.8, 1.2], 71),
    ball(0.15, BODY, [-0.1, 0.05, -1.2]),
    ball(0.08, HOT, [0.2, 0.3, 0.85]),
  ]);

/** Yig's snake: a diamond-backed body, head first, a forked tongue's worth of fang, the tail lashing. */
export const viper = (): THREE.BufferGeometry => {
  const spine = [[1.2, 0.42], [0.82, 0.3], [0.5, 0.34], [0.16, 0.36], [-0.16, 0.34], [-0.5, 0.3], [-0.82, 0.22], [-1.15, 0.12]] as const;
  return solid([
    ...spine.map(([z, r], i) => ball(r, i === 0 ? BODY : i % 2 ? DARK : BODY, [0, 0, z], i === 0 ? [0.9, 0.7, 1.3] : [1, 0.9, 1.25], SNAKE)),
    ...[-1, 1].flatMap((s) => [ball(0.09, HOT, [s * 0.22, 0.18, 1.28]), slab(0.06, 0.3, 0.06, PALE, [s * 0.12, -0.24, 1.5])]),
  ]);
};

/** The serpent-man's fang: curved, with a bead of venom at its tip and the gland at its root. */
export const fang = (): THREE.BufferGeometry => {
  const R = 1.9;
  const bits = [0, 1, 2, 3, 4].map((k) => {
    const [a, b] = [k * 0.27, (k + 1) * 0.27];
    const m = (a + b) / 2;
    return rod(0.3 - k * 0.055, 0.3 - (k + 1) * 0.055, R * 0.27 * 1.1, PALE, [0, -(1 - Math.cos(m)) * R + 0.6, Math.sin(m) * R - 1.1], [m, 0, 0]);
  });
  const tip = 5 * 0.27;
  return solid([...bits, ball(0.5, BODY, [0, 0.6, -1.15]), ball(0.17, HOT, [0, -(1 - Math.cos(tip)) * R + 0.6 - 0.05, Math.sin(tip) * R - 1.1 + 0.08])]);
};

/** Spat venom: a heavy teardrop with its glint, shedding two beads. */
export const venom = (): THREE.BufferGeometry =>
  solid([ball(0.72, BODY, [0, 0, 0.1], [0.9, 0.9, 1.15], BREATHE), ball(0.2, HOT, [0.25, 0.38, 0.45]), ball(0.3, BODY, [0, 0, -0.85]), ball(0.17, BODY, [0, 0.05, -1.3])]);

/** A hand from Yeb: palm and four fingers that flex, a thumb, a bright claw on each. */
export const hand = (): THREE.BufferGeometry =>
  solid([
    slab(0.95, 0.3, 0.8, BODY, [0, 0, -0.3]),
    rod(0.2, 0.3, 0.5, DARK, [0, 0, -0.85]),
    ...[-0.36, -0.12, 0.12, 0.36].flatMap((x) => [
      rod(0.1, 0.09, 0.6, BODY, [x, 0, 0.4], [0, 0, 0], FLAP),
      rod(0.09, 0.06, 0.5, BODY, [x, -0.14, 0.88], [0.55, 0, 0], FLAP),
      gem(0.1, HOT, [x, -0.33, 1.12], [1, 1, 1.6]),
    ]),
    rod(0.12, 0.09, 0.55, BODY, [0.62, 0.04, -0.05], [0, 0.7, 0]),
  ]);

/** The Mi-Go's puffball: a pink sac with pale knobs, each tipped with a spore. */
export const pod = (): THREE.BufferGeometry =>
  solid([
    ball(0.85, BODY, [0, 0, 0], [1, 0.95, 1.05], BREATHE),
    ...around(6, (a, i) => ball(0.28, PALE, [Math.cos(a) * 0.78, Math.sin(a) * 0.78, i % 2 ? 0.45 : -0.45])),
    ...around(6, (a, i) => ball(0.1, HOT, [Math.cos(a) * 1.02, Math.sin(a) * 1.02, i % 2 ? 0.52 : -0.52])),
    ball(0.3, DARK, [0, 0, 0.8], [1, 1, 0.5]),
  ]);

/** An eye that stares where it flies: white, iris, pupil, a glint, and the nerve and veins trailing. */
export const eyeball = (): THREE.BufferGeometry =>
  solid([
    ball(0.85, PALE),
    ball(0.5, BODY, [0, 0, 0.6], [1, 1, 0.5]),
    ball(0.25, DARK, [0, 0, 0.84], [1, 1, 0.4]),
    ball(0.09, HOT, [0.15, 0.18, 0.95]),
    rod(0.14, 0.09, 1.0, DARK, [0, 0, -1.2], [0, 0, 0], SNAKE),
    rod(0.07, 0.04, 0.8, BODY, [0.22, 0.14, -1.0], [0.1, 0.35, 0], SNAKE),
    rod(0.07, 0.04, 0.8, BODY, [-0.2, -0.16, -1.0], [-0.1, -0.35, 0], SNAKE),
  ]);

/** The Haunter's eye: three lobes about a burning heart, ringed in black. */
export const trilobe = (): THREE.BufferGeometry =>
  solid([
    ...around(3, (a) => part(sphere(1), BODY, { at: [Math.cos(a + 1.57) * 0.62, Math.sin(a + 1.57) * 0.62, 0], sc: [0.34, 0.85, 0.34], rot: [0, 0, a] })),
    ball(0.42, HOT),
    ring(0.98, 0.08, DARK, [0, 0, -0.12]),
    ring(0.98, 0.05, HOT, [0, 0, 0.12], [0, 0, 0.5]),
  ]);

/** The High Priest's yellow mask: a long oval of silk, two dark eyes lit from behind, a slit of a mouth, tatters hanging. */
export const mask = (): THREE.BufferGeometry =>
  solid([
    ball(1, BODY, [0, 0, 0], [0.8, 1, 0.38]),
    ...[-1, 1].flatMap((s) => [ball(0.22, DARK, [s * 0.3, 0.22, 0.34], [1, 1.25, 0.5]), ball(0.07, HOT, [s * 0.3, 0.22, 0.43])]),
    slab(0.5, 0.08, 0.1, DARK, [0, -0.42, 0.34]),
    slab(0.1, 0.5, 0.2, DARK, [0, -0.05, 0.37]),
    ...[-0.3, 0, 0.3].map((x) => slab(0.1, 0.55, 0.06, PALE, [x, -1.1, 0], [0, 0, 0], FLAP)),
  ]);

/** The ghoul's thrown bone (2026-12-02): a thigh bone, a knuckle of two knobs at each end, a crack in the shaft and a clod of the grave's dirt on it. */
export const bone = (): THREE.BufferGeometry =>
  solid([
    rod(0.15, 0.12, 1.5, PALE),
    ...[-1, 1].flatMap((e) => [-1, 1].map((s) => ball(0.24, PALE, [s * 0.17, 0, e * 0.82], [1, 0.85, 1]))),
    ring(0.15, 0.04, DARK, [0, 0, 0.2]),
    gem(0.2, DARK, [0.08, 0.14, -0.4], [1, 0.7, 1.3]),
    ball(0.09, HOT, [0, 0.05, 0.86]),
  ]);

/** The ghast's kicked splinter (2026-12-21, Phase 16a): a long jagged shard of old bone, split along its length, its broken end bright, grit on it. */
export const splinter = (): THREE.BufferGeometry =>
  solid([
    gem(0.34, PALE, [0, 0, 0.05], [0.55, 0.42, 2.6], [0, 0, 0.3]),
    gem(0.22, PALE, [0.16, 0.08, -0.45], [0.5, 0.4, 2.1], [0.1, 0.2, -0.2]),
    slab(0.06, 0.24, 0.9, DARK, [0.02, 0.1, 0.1], [0, 0.1, 0]),
    ball(0.12, HOT, [0, 0, 0.9], [1, 0.8, 1.4]),
    gem(0.13, DARK, [-0.12, -0.1, -0.7], [1, 0.8, 1.2]),
  ]);

/** The troglodyte's skull (2026-12-02): long and low-browed, jawless, a heavy ridge over dark sockets, gnawed along its crown. */
export const cranium = (): THREE.BufferGeometry =>
  solid([
    ball(0.7, PALE, [0, 0.05, -0.15], [0.85, 0.7, 1.25]),
    slab(0.95, 0.16, 0.3, PALE, [0, 0.2, 0.7]),
    ...[-1, 1].map((s) => ball(0.2, DARK, [s * 0.24, 0, 0.78], [1, 0.9, 0.5])),
    slab(0.5, 0.22, 0.4, PALE, [0, -0.32, 0.72]),
    ...[-0.45, -0.1, 0.25].map((z) => slab(0.06, 0.08, 0.3, DARK, [0.3, 0.42, z], [0, 0, 0.5])),
  ]);

/** The Yekubians' lens: a disc of faceted glass in a rim, a bright point at its middle, four studs. */
export const lens = (): THREE.BufferGeometry =>
  solid([
    ball(1, PALE, [0, 0, 0], [1, 1, 0.22]),
    ring(1, 0.12, BODY, [0, 0, 0], [0, 0, 0], [1, 1, 1], 10),
    ball(0.3, HOT, [0, 0, 0.18]),
    ...around(4, (a) => gem(0.14, BODY, [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0])),
  ]);

/** The Shoggoth's slime-blister (2026-12-17, Phase 13b): a viscous tar bladder of fused bubbles with two greenish eye-pustules and a puckered orifice, trailing oily drops. */
export const blister = (): THREE.BufferGeometry =>
  solid([
    ball(0.84, DARK, [0, 0, 0.16], [1.06, 0.86, 1.18], BREATHE),
    ball(0.46, BODY, [0.34, 0.28, 0.42], [1.1, 0.82, 1.05], BREATHE),
    ball(0.38, DARK, [-0.42, 0.18, 0.28], [1, 0.9, 1.1], BREATHE),
    ball(0.16, PALE, [-0.14, 0.48, 0.64], [1, 0.9, 1], BREATHE),
    ball(0.08, HOT, [-0.14, 0.5, 0.78]),
    ball(0.13, PALE, [0.46, 0.36, 0.68]),
    ball(0.06, HOT, [0.48, 0.38, 0.8]),
    ring(0.24, 0.07, BODY, [0.05, -0.18, 0.92], [0.2, 0.05, 0]),
    ball(0.32, DARK, [0.02, -0.05, -0.68], [0.85, 0.78, 1.35], BREATHE),
    ball(0.18, BODY, [-0.1, 0.04, -1.16]),
    ball(0.11, DARK, [0.08, -0.06, -1.5]),
  ]);
