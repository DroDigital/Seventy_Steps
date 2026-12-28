/**
 * The window of somebody shut in (2026-12-27; data/shutIns.ts, docs/SIDE_QUESTS.md): curtains drawn across it and a lamp beyond them. Nobody is
 * seen there. The author's word on it: "you cant see the people in any way only maybe very vaint sillouhettes". So what is drawn is the cloth, its
 * folds and the light in it, and now and then a dimness in that light with no edge to it, as broad and as bent as they are (`Dim`), which goes to
 * and fro when nobody is by, stands still when somebody comes up to the door, and draws a little nearer the cloth while they speak
 * (render/shutInLife.ts says how near).
 *
 * Their pane is a lit window like any other (paneLife.ts) told apart by its seed, which is 2 and more where a window's own is under 1; and in place of
 * a colour its corners carry the shape of the dimness. Pure numbers and GLSL.
 */

import { SHUT_INS, type Dim } from '../data/shutIns';
import type { Rgb } from './palette';

/** Which of the shut in `id` is, or -1. */
export const shutInNumber = (id: string): number => SHUT_INS.findIndex((s) => s.id === id);

/** The seed of their window: whose it is, and which side of the door it is on (1: the right hand of one who faces the house). */
export const shutSeed = (n: number, side: -1 | 1): number => 2 + n * 2 + (side > 0 ? 1 : 0);
export const isShut = (seed: number): boolean => seed >= 1.5;

const BREADTH = { slight: 0.86, plain: 1, broad: 1.2 } as const;
/** The shape of their dimness as three numbers: how broad (0: none is ever seen), how bent, and what stands over the head (under a half a knot of hair, over it a hat). */
export const dimShape = (d: Dim): Rgb => [d.away ? 0 : BREADTH[d.build ?? 'plain'], d.stoop ?? 0, d.crown === 'hat' ? 1 : d.crown === 'knot' ? 0.4 : 0];

export const SHUT_PANE = {
  w: 0.7, h: 1.05, // metres: the glass, as any window's of a house (houseMesh.ts)
  far: 0.13, near: 0.4, // the share of the cloth's light the dimness takes: with nobody by, and at its most, while they speak
  blur: [0.12, 0.052], // metres over which its edge is lost: far off, and at its nearest
  stand: -0.045, // metres from the window's middle toward the door at which they stand to speak: a little before the lamp's light, or there would be nothing at all to tell
} as const;

/** Where the dimness is with nobody by, metres along the window from its middle, at `t` seconds: it goes to and fro, and out of sight at either end. The GLSL below has the same. */
export const paces = (n: number, t: number): number => 0.52 * Math.sin(t * 0.19 + n * 2.1) + 0.26 * Math.sin(t * 0.071 + n * 4.7);

export const SHUT_PANE_GLSL = /* glsl */ `
uniform vec4 uShutIn; // the one of the shut in whom the investigator is before (-1: none): which, where they stand along the glass, how near it (0..1), and their voice
// Somebody shut in (render/shutPane.ts): drawn curtains, a lamp beyond them, and at most a dimness in the light.
vec3 shutPane(float seed, vec2 uv, vec3 shape, float t) {
  float whose = floor(seed + 0.5) - 2.0; // (a whole number, whatever a hair the interpolation is off by)
  float n = floor(whose * 0.5 + 0.1);
  float side = whose - 2.0 * n > 0.5 ? 1.0 : -1.0;
  vec2 at = (uv - 0.5) * vec2(${SHUT_PANE.w.toFixed(3)}, ${SHUT_PANE.h.toFixed(3)});
  // The cloth: two curtains gathered on a rod, the one drawn a hand over the other; the folds are deep at the rod and lie easier toward the hem, and stir a little in the draught of an old house.
  float lap = 0.035 * (hash12(vec2(n, 3.0)) - 0.5) + 0.004 * sin(at.y * 9.0 + n);
  float half1 = at.x < lap ? 0.0 : 1.0;
  float drop = clamp(0.5 - at.y / ${SHUT_PANE.h.toFixed(3)}, 0.0, 1.0);
  float x = at.x * mix(1.0, 0.94, drop) + 0.0035 * drop * sin(t * 0.5 + n * 1.3 + at.x * 14.0);
  float run = x * (62.0 + 11.0 * half1) + n * 5.1 + half1 * 2.7;
  float fold = sin(run + 1.1 * sin(run * 0.37 + n) + 0.5 * drop * sin(at.y * 4.0 + n * 2.0));
  float fine = sin(run * 2.3 + 1.7 * sin(run * 0.6));
  float cloth = 0.8 + 0.2 * fold * mix(1.0, 0.72, drop) + 0.05 * fine;
  float meet = (at.x - lap) / 0.013;
  cloth *= 1.0 - 0.34 * exp(-meet * meet); // twice as thick where they meet
  cloth *= 1.0 - 0.42 * smoothstep(0.455, 0.5, 0.5 - drop) - 0.22 * smoothstep(0.462, 0.474, drop - 0.5) * (1.0 - smoothstep(0.49, 0.5, drop - 0.5)); // gathered at the rod, and turned up at the hem
  // The lamp beyond it: on a table away from the door, lower than the middle of the window; it wavers as a flame does.
  float waver = 0.97 + 0.02 * sin(t * 5.3 + n * 3.0) + 0.015 * sin(t * 11.7 + n) + 0.02 * sin(t * 0.9 + n * 7.0);
  vec2 lamp = (at - vec2(side * 0.12, -0.17)) / vec2(0.5, 0.62);
  float light = waver / (1.0 + 1.35 * dot(lamp, lamp));
  // The dimness: a head and shoulders with no edge.
  bool by = abs(uShutIn.x - n) < 0.5;
  float near = by ? uShutIn.z : 0.0;
  float stands = by ? uShutIn.y : 0.52 * sin(t * 0.19 + n * 2.1) + 0.26 * sin(t * 0.071 + n * 4.7);
  vec2 q = (at - vec2(stands, -0.05 + 0.005 * sin(t * 1.1 + n))) / mix(1.32, 1.12, near);
  float toward = -side; // they face the door
  vec2 head = q - vec2(toward * 0.11 * shape.y, 0.17 - 0.09 * shape.y - (by ? 0.007 * uShutIn.w : 0.0));
  float d = (length(head / vec2(0.09, 0.12)) - 1.0) * 0.1;
  d = min(d, (length((q - vec2(-toward * 0.03 * shape.y, -0.4 + 0.05 * shape.y)) / vec2(0.235 * max(shape.x, 0.1), 0.42)) - 1.0) * 0.22);
  if (shape.z > 0.1) d = min(d, (length((head - vec2(0.0, shape.z > 0.7 ? 0.13 : 0.125)) / (shape.z > 0.7 ? vec2(0.1, 0.085) : vec2(0.045, 0.04))) - 1.0) * 0.06);
  float blur = mix(${SHUT_PANE.blur[0].toFixed(3)}, ${SHUT_PANE.blur[1].toFixed(3)}, near);
  float dim = (1.0 - smoothstep(-blur, blur, d)) * mix(${SHUT_PANE.far.toFixed(3)}, ${SHUT_PANE.near.toFixed(3)}, near) * step(0.1, shape.x);
  light *= 1.0 - dim;
  // What the cloth is dyed: straw, an old gold, or a red gone brown.
  vec3 dye = mix(vec3(1.0, 0.8, 0.5), vec3(1.0, 0.62, 0.32), hash12(vec2(n, 8.0)));
  return mix(dye * dye * 0.5, dye, light) * light * cloth;
}
`;
