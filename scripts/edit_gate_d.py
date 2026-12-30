import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:200])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
R='/home/user/Seventy_Steps/'
D=R+'src/render/deep/'
sub(D+'between.ts', [
(""" * this side of it blows away, the land beyond in its window all the while (2026-12-29, asked: "the portals should still have the cool lookthrough effect"):
 * we draw back from it until all of it is seen, drift before it, and as soon as that land is made go through, and come to rest where it is seen from. The
 * way down into the dream is a stair. Pure: no canvas (tests/deepBetween.test.ts).
""",""" * this side of it blows away, the land beyond in its window all the while (2026-12-29, asked: "the portals should still have the cool lookthrough effect"):
 * the lantern goes on ahead into it, a small light there; we draw back from the gate until all of it is seen, drift before it, and as soon as that land is
 * made go through, and come to rest where it is seen from, before that light. The way down into the dream is a stair. Pure: no canvas (tests/deepBetween.test.ts).
"""),
("""import { type Eye, eyeBetween, eyeSeeing, type Pane, raysOf, round, seenFrom } from './gate';
""","""import { type Eye, eyeBetween, eyeSeeing, mixed, type Pane, pointSeen, raysOf, seenFrom, throughTo, turned } from './gate';
"""),
("""const RECEDES = [0.04, 1.05] as const;
const FAR = 0.62;
""","""const RECEDES = [0.04, 1.05] as const;
const FAR = 0.78;
"""),
("""/** Where that is, until it is told: on the far side of the gate, as high as the eye is behind one who has come out of it. */
const RESTS = [0, 2.3, 2.8] as const;
const MIDDLE: Three = [0, GATE_MIDDLE, 0];
""","""/** Where that is, until it is told: on the far side of the gate, as high as the eye is behind one who has come out of it. */
const RESTS: Eye = { at: [0, 2.3, 2.8], turn: Math.PI, tilt: -0.12, roll: 0, focal: 0.77 };
const MIDDLE: Three = [0, GATE_MIDDLE, 0];
/** The lantern has gone through before us: it is seen beyond the window once it is some way off (from when, and until when), and goes on into that land, in so many seconds, from so near its gate to where it will hang (metres aside, up, and out), rising and falling a little with each step. How far off it is as large as it burns before the investigator, and the least that is seen of it. */
const AHEAD = { seen: [0.45, 1.3], walks: 3.4, from: 1.2, to: [0.3, 1.05, 7.2] as Three, step: [0.035, 11], own: 4.5, least: 0.42 } as const;
"""),
("""  let rested: Point = { x: 0, y: 0 }; // where the flame was, as the other place began to come
""","""  let rested: Point = { x: 0, y: 0 }; // where the flame was, as the other place began to come
  let lamp: Three = [0, 1, 0]; // the lantern gone through before us, in the gate's room; and where it was as that began
  let waited: Three = lamp;
"""),
("""    const most = mostOf(figure, h);
    if (o < 0 || now.calm) {
      const was = seenFrom(stands, MIDDLE, w, h);
""","""    const [most, focal] = [mostOf(figure, h), stands.focal * h];
    const rests = beyond ?? throughTo(RESTS, front);
    if (o < 0 || now.calm) {
      const was = seenFrom(stands, MIDDLE, w, h);
"""),
("""        const wide = (lost ? most : stands.focal / (was.deep * GATE_PIXELS)) ** (1 - k) * (most * FAR) ** k * (1 / FAR) ** (k * out(part));
""","""        const wide = (lost ? most : focal / (was.deep * GATE_PIXELS)) ** (1 - k) * (most * FAR) ** k * (1 / FAR) ** (k * out(part));
"""),
("""      const [aside, left, drifts] = [round(straight, stands.turn), now.calm ? 0 : 1 - smooth(0, TURNS, waits), now.calm ? 0 : smooth(DRIFT.from[0], DRIFT.from[1], waits)];
      eye = eyeSeeing(MIDDLE, { ...between(was, middle(near), k), deep: stands.focal / (near * GATE_PIXELS) }, {
""","""      const [aside, left, drifts] = [turned(straight, stands.turn), now.calm ? 0 : 1 - smooth(0, TURNS, waits), now.calm ? 0 : smooth(DRIFT.from[0], DRIFT.from[1], waits)];
      eye = eyeSeeing(MIDDLE, { ...between(was, middle(near), k), deep: focal / (near * GATE_PIXELS) }, {
"""),
("""    } else eye = eyeBetween(stood, beyond ?? { at: [RESTS[0], RESTS[1], -front * RESTS[2]], turn: front > 0 ? 0 : Math.PI, tilt: -0.12, roll: 0, focal: stands.focal }, goes(ends / THROUGH));
""","""    } else eye = eyeBetween(stood, rests, goes(ends / THROUGH));

    // the lantern, on its way into the land beyond; and at last where the investigator will be seen to stand with it
    const far = clamp(Math.max(0, s) / AHEAD.walks);
    const [walked, step] = [1 - (1 - far) ** 2, now.calm ? 0 : AHEAD.step[0] * (1 - far) * Math.sin(waits * AHEAD.step[1])];
    if (o < 0) lamp = [-front * AHEAD.to[0], AHEAD.to[1] + step, -front * (now.calm ? AHEAD.to[2] : AHEAD.from + (AHEAD.to[2] - AHEAD.from) * walked)];
    else if (!now.calm) lamp = mixed(waited, pointSeen(rests, { x: to.x, y: to.y, deep: AHEAD.own }, w, h), goes(ends / THROUGH));
"""),
("""    mouth(told, seen) {
      if (o >= 0) beyond = told;
      else if (s < 0) [stands, pane] = [told, seen ?? pane];
    },
""","""    mouth(told, seen) {
      if (o >= 0) beyond = throughTo(told, front);
      else if (s < 0) [stands, pane] = [told, seen ?? pane];
    },
"""),
("""  /** The eye that the gate is seen by in the world by now, and how its window is; and once the other place comes, where it is seen from there. */
""","""  /** The eye that the gate is seen by in the world by now, and how its window is; and once the other place comes, where that is seen from, in the room of the gate one comes out of. */
"""),
("""      [stood, rested] = [eye, root()];
""","""      [stood, rested, waited] = [eye, root(), lamp];
"""),
("""      const [bow, there] = [Math.sin(Math.PI * k) * 9, b.way === 'dream' ? THERE.down : b.way === 'gate' ? THERE.through : THERE.by];
""","""      const [bow, there] = [Math.sin(Math.PI * k) * 9, b.way === 'dream' ? THERE.down : THERE.by];
"""),
("""        gate: smooth(0.24, 0.5, ends),
""","""        gate: smooth(AHEAD.seen[0], AHEAD.seen[1], waits),
"""),
("""      now.flame = [flame.x, flame.y, burns * crosses * flicker * (1 + swells) * (1 - smooth(0.8, 1.2, ends)), well * (1 + 0.5 * swells)];
""","""      now.flame = [flame.x, flame.y, burns * crosses * flicker * (1 + swells) * (1 - smooth(0.8, 1.2, ends)), well * (1 + 0.5 * swells)];
      if (b.way === 'gate' && !(now.calm && o >= CROSSES)) { // (beyond the window, and small there: the lights come from the threshold all the same)
        const { x, y, deep } = seenFrom(eye, lamp, w, h);
        const size = deep > 0.3 ? AHEAD.own / deep : 0;
        now.flame = [x, y, size ? now.flame[2] * clamp(0.35 + size) : 0, Math.max(AHEAD.least, size) * (1 + 0.5 * swells)];
      }
"""),
("""export const THERE = { by: [0.12, 0.36], down: [0.3, 0.56], through: [0.24, 0.56] } as const;
""","""export const THERE = { by: [0.12, 0.36], down: [0.3, 0.56] } as const;
"""),
])
s=open(D+'between.ts').read()
# the doc of THERE speaks of the stair only
open(D+'between.ts','w').write(s)
# ---- runner
sub(D+'runner.ts', [
("""import { type Begun, createBetween } from './between';
""","""import { type Begun, createBetween } from './between';
import type { Eye, Pane, PaneLight } from './gate';
"""),
("""  | { readonly gate: Opening } // the opening of the gate that is walked into
  | { readonly mouth: Two; readonly metre: number; readonly wide: number } // where that gate is seen by now (its middle), how large a metre of it (the picture's pixels), and how wide against its own width
""","""  | { readonly gate: Opening; readonly lit: PaneLight } // the opening of the gate that is walked into, and what its window is lit by
  | { readonly mouth: Eye; readonly pane: Pane | null } // the eye that gate is seen by now, and how its window is; and where the other place is seen from, once that comes (between.ts)
"""),
("""    } else if ('gate' in m) picture.gate(m.gate);
""","""    } else if ('gate' in m) picture.gate(m.gate, m.lit);
"""),
("""    else if ('mouth' in m) journey.mouth(m.mouth, m.metre, m.wide);
""","""    else if ('mouth' in m) journey.mouth(m.mouth, m.pane);
"""),
])
# ---- picture
sub(D+'picture.ts', [
("""import { alongEdge, type Outline } from './figures';
import type { Moment } from './moment';
""","""import { alongEdge, type Outline } from './figures';
import type { PaneLight } from './gate';
import type { Moment } from './moment';
import { PANE } from './pane';
"""),
("""  /** The gate that is gone through, and the picture of the land beyond it (null: none, or not yet). */
  gate(opening: Opening): void;
""","""  /** The gate that is gone through, what its window is lit by, and the picture of the land beyond it (null: none, or not yet). */
  gate(opening: Opening, lit: PaneLight): void;
"""),
("""  let steps: ReturnType<typeof ask> | null = null; // and the stair's
""","""  let steps: ReturnType<typeof ask> | null = null; // and the stair's, and the gate's window
  let pane: ReturnType<typeof ask> | null = null;
"""),
("""  const field = new Float32Array(4);
""","""  const field = new Float32Array(4);
  let glass: PaneLight | null = null; // what the gate's window is lit by
"""),
("""  let sheets: { points: Sheet; hull: Sheet; light: Sheet; small: Sheet; smaller: Sheet } | null = null;
""","""  let sheets: { points: Sheet; hull: Sheet; light: Sheet; window: Sheet; small: Sheet; smaller: Sheet } | null = null;
"""),
("""      sheets = { points: sheet(w, h), hull: sheet(w, h), light: sheet(w, h), small: sheet(sw, sh), smaller: sheet(sw, sh) };
""","""      sheets = { points: sheet(w, h), hull: sheet(w, h), light: sheet(w, h), window: sheet(w, h), small: sheet(sw, sh), smaller: sheet(sw, sh) };
"""),
("""    gate(o) {
      gl.activeTexture(gl.TEXTURE0);
""","""    gate(o, lit) {
      glass = lit;
      (pane ??= ask(gl, QUAD, PANE)).now(); // (waited for, here: the window must be there by the time the world's own goes)
      gl.activeTexture(gl.TEXTURE0);
"""),
("""      const { points, hull, light, small, smaller } = sheets;
""","""      const { points, hull, light, window, small, smaller } = sheets;
"""),
("""      into(null);
      at = use(last.now(), m);
      read(0, light, at.light);
""","""      // the gate's window, as it is in the world, and the light it throws into the water
      const door = pane && glass ? m.door : null;
      if (door) {
        into(window);
        at = use(pane!.now(), m);
        read(0, edge, at.tOutline);
        read(1, land, at.tView);
        gl.uniform4fv(at.uOutline, field);
        seen = landed ? Math.min(1, seen + 0.12) : 0;
        const { time, turn, wake, flare, touch, body: who } = door.pane;
        for (const [name, v] of Object.entries({ uTime: time, uTurn: turn, uWake: wake, uFlare: flare, uTouch: touch, uBurst: 0, uSeen: seen, front: door.front, skin_: door.skin, past: door.past, ember: door.ember })) gl.uniform1f(at[name] ?? null, v);
        for (const [name, v] of Object.entries({ uSky: glass!.sky, uLamp: glass!.lamp, uMist: glass!.mist, uEdge: glass!.edge, uBody: who, stands: door.at })) gl.uniform3f(at[name] ?? null, ...v);
        gl.uniform4f(at.rim, ...door.rim);
        gl.uniformMatrix3fv(at.rays, false, door.rays);
        fill();
      }
      into(null);
      at = use(last.now(), m);
      read(0, light, at.light);
"""),
("""      gl.uniform4f(at.door, ...m.door);
      gl.uniform4f(at.tint, ...m.tint);
      if (m.door[3] > 0) {
        read(1, edge, at.edge);
        read(2, land, at.land);
        gl.uniform4fv(at.field, field);
        seen = landed ? Math.min(1, seen + 0.12) : 0;
        gl.uniform1f(at.landed, seen);
        gl.uniform1f(at.flare, m.flare);
        gl.uniform1f(at.wide, m.wide);
        gl.uniform4f(at.rim, ...m.rim);
      }
      fill();
      if (!body) [skin, body, steps] = [ask(gl, SKIN, SKIN_LIGHT), ask(gl, BODY, POINT), ask(gl, QUAD, STEPS)];
""","""      gl.uniform1f(at.door, door?.shown ?? 0);
      gl.uniform4f(at.tint, ...m.tint);
      read(1, window, at.pane);
      fill();
      if (!body) [skin, body, steps] = [ask(gl, SKIN, SKIN_LIGHT), ask(gl, BODY, POINT), ask(gl, QUAD, STEPS)];
      pane ??= ask(gl, QUAD, PANE);
"""),
(""" * soft glow of them at a quarter of the size; all brought together; and the last pass over the ground. The water's own programs are made
 * first, so that there is a picture at once, and the thing's behind the first frames.
""",""" * soft glow of them at a quarter of the size; all brought together; the window of a gate that is gone through (pane.ts); and the last pass over the
 * ground. The water's own programs are made first, so that there is a picture at once, and the thing's behind the first frames.
"""),
])
# ---- water: the last pass only lays the window in
s=open(D+'water.ts').read()
a=s.index("/** Where the gate's light comes from, in its own pixels about its middle; and its rays")
b=s.index("void main(){\n  ivec2 px=ivec2(gl_FragCoord.xy); ivec2 at=")
s=s[:a]+s[b:]
a=s.index("/** The picture of the land beyond a gate (public/gates), as tall as this")
b=s.index("export const LAST = ")
s=s[:a]+s[b:]
for x,y in [
("""import { FAR_VIEW, PORTAL } from '../../data/portalTuning';
import { TONE_GLSL } from '../shaders/tone';
import { GATE_MIDDLE, GATE_PIXELS, STAIR } from './figures';
""","""import { STAIR } from './figures';
"""),
("""uniform sampler2D light, land, edge; uniform float rows, gain, dusk, sunk, t, landed, flare, wide; uniform vec4 flame, door, tint, field, rim; uniform vec3 glow;
${RAMP}
${HASH}
${TONE_GLSL}
""","""uniform sampler2D light, pane; uniform float rows, gain, dusk, sunk, door; uniform vec4 flame, tint; uniform vec3 glow;
${RAMP}
"""),
("""  vec4 l=texelFetch(light,px,0);
  vec3 ground=""","""  vec4 l=texelFetch(light,px,0), gate=door>0.?texelFetch(pane,px,0):vec4(0.);   // (a gate's window where its alpha is 1; about it, in red, the light it throws into the water)
  if(gate.a>.5) l.r*=mix(1.,l.a,door);                                             // (nothing that drifts in the water is seen before the land beyond)
  vec3 ground="""),
("""  if(door.w>0.){
    vec2 in_=inside((p-door.xy)/door.z/vec2(wide,1.)); float open=smoothstep(-.5,.5,in_.x*door.z*${F(GATE_PIXELS)})*min(1.,door.w);
    c+=burn(tint.rgb,floor(door.w*(1.+.9*flare)*beyond(p,in_.x,in_.y)*gain*26.+d)/26.);
    if(open>0.) ground=mix(ground,there(p,in_.x,in_.y)*min(1.,door.w),open*(1.-l.a*min(1.,v*2.)));
  }
""","""  if(gate.a>.5) ground=mix(ground,gate.rgb*255.,door); else if(door>0.) c+=burn(tint.rgb,floor(door*gate.r*gain*26.+d)/26.);
"""),
(""" * Between two places (between.ts) two things burn in a colour of their own, and are laid by the last pass itself: the lantern's flame, and the light in
 * a far gate's arch.
""",""" * Between two places (between.ts) two things are of a colour of their own, and are laid by the last pass itself: the lantern's flame, and the window of
 * a gate that is gone through (pane.ts), with the light it throws.
"""),
]:
    assert s.count(x)==1,(s.count(x),x[:100])
    s=s.replace(x,y)
open(D+'water.ts','w').write(s)
open(D+'pane.ts','w').write('''/**
 * The window of the gate that is gone through, as it hangs in the water between the two places (2026-12-29; docs/VEIL.md): the same window as in the world
 * (../shaders/gateWindow.ts), seen by an eye of its own (gate.ts), so that it goes on from where it was walked into, with the land beyond it clear and deep all the
 * while; its rim an ember that takes light from the threshold up both sides as that land is made; and we go through it. Drawn into a sheet of its own: in the opening
 * its colour as it is shown, and 1; about it, in red, how much light it throws into the water. GLSL only; picture.ts draws it.
 */

import { WINDOW_GLSL } from '../shaders/gateWindow';
import { TONE_GLSL } from '../shaders/tone';
import { GATE_MIDDLE } from './figures';

export const PANE = `#version 300 es
precision highp float; precision highp int;
#define texture2D texture
in vec2 uv; out vec4 o;
uniform float t, rows, front, skin_, past, ember;
uniform vec3 stands;  // the eye, in the gate's own room
uniform mat3 rays;    // what turns a place in the picture into the way it looks there
uniform vec4 rim;     // how much of the edge has taken light; and a beat that runs up it: where, how strong, how long
${WINDOW_GLSL}
${TONE_GLSL}
void main() {
  vec3 look = rays * vec3(gl_FragCoord.x, rows - gl_FragCoord.y, 1.0);
  o = vec4(0.0);
  if (look.z * front > -1e-3) { // (away from it)
    if (past <= 0.0) return;
    look.z = -1e-3 * front;
  }
  float deep = -stands.z / look.z;
  vec2 p = stands.xy + look.xy * deep;
  if (past > 0.0) { // we are through: there is only the land
    o = vec4(toneMap(windowAt(p, normalize(look), front, 9.0, 0.0, 0.0, 0.0, past)), 1.0);
    return;
  }
  float d = inside(p), lick = lickAt(p);
  float at = texture2D(tOutline, (p - uOutline.xy) * uOutline.zw).g, beat = (at - rim.y) / rim.w;
  float lit = smoothstep(0.02, -0.02, at - rim.x * 1.04 + 0.02) * (0.85 + 0.15 * sin(at * 61.0 + uTime * 2.0));
  float kindled = ember + (1.0 - ember) * lit + rim.z * exp(-beat * beat);
  if (d + lick >= 0.015) {
    o = vec4(toneMap(windowAt(p, normalize(look), front, d, lick, kindled, skin_, 0.0)), 1.0);
    return;
  }
  vec2 q = p - vec2(0.0, ${GATE_MIDDLE.toFixed(3)});
  float far = length(q * vec2(1.0, 0.82)), round_ = atan(q.y, q.x);
  float shaft = pow(0.5 + 0.5 * sin(round_ * 11.0 - uTime * 0.35) * sin(round_ * 7.0 + uTime * 0.27 + 1.0), 2.0);
  float metre = 1.0 / (length(rays[0]) * deep); // how large one is there (pixels)
  o.r = (1.0 + 0.9 * min(uFlare, 1.0)) * (0.34 * exp(-far / 2.5) * (0.35 + 0.9 * shaft) + 0.06 * exp(-far / 7.4)) + kindled * 0.34 * exp(min(d + lick, 0.0) * metre / 4.5);
}`;
''')
