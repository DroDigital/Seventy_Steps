/**
 * Draws the water and what hangs in it (water.ts, thing.ts) as it stands at a moment (moment.ts): WebGL2 on a canvas of its own, in a worker
 * (deepWorker.ts) or on the page. In order: the thing's body, its parts laid over one another as light; the seventy; the glow of both, close about them
 * and far out into the water; the snow, which takes that light; the window of a gate that is gone through (pane.ts); and the last pass, which brings all together over the
 * ground. The programs that the dark is drawn with are made first, so that there is a picture at once, and all the others behind the first frames.
 */

import { unaided } from '../unaided';
import { alongEdge, offEdge, type Outline } from './figures';
import type { PaneLight } from './gate';
import type { Moment } from './moment';
import { facesOf, type Net } from './net';
import { PANE } from './pane';
import { BEAT, BEATS, heaved, LOOP, type Poise, poiseOf } from './score';
import { LIGHT_POINTS } from './seventy';
import {
  ARM, ARM_LIGHT, ARMS, BELL, BELL_SHADE, BELLS, CLEAR_LIGHT, CUP_LIGHT, DARKS, FIBRE_SHEET, FIBRES, GATHER, GATHERS, HEART_LIGHT, IRIS, IRIS_LIGHT, LINE_LIGHT, MOTE, MOTE_LIGHT, MOTES,
  RING, THREAD, THREADS,
} from './thing';
import { type Sheet as Pictures, type Shot, SLOTS } from './walker';
import { DOWN, FARTHER, having, last, LIGHTS, NEAR, POINT, QUAD, SNOW, SOFTEN, STEPS } from './water';

/** Flakes of snow in a picture of 640 x 360: as many to the same water in any other. */
const FLAKES = 9000;
/** Screens a second past which we sink, and a flake is a streak. */
const SINKING = 0.05;
/** The light of a beat goes out through the snow: how strong the first one is and those after it, how fast it goes (halves of the picture's height a second) and how soon it is spent (1/s). */
const FRONT = { first: 2.4, after: 0.8, goes: 1.5, fades: 1.05 } as const;
/** And the same going forward (flake lengths a second). */
const ONWARD = 0.7;

/** The opening of a gate: its corners, and how far inside it every point of the box about it is (render/portalOutline.ts). */
export interface Opening {
  readonly corners: Outline;
  readonly x0: number;
  readonly y0: number;
  readonly w: number;
  readonly h: number;
  readonly cols: number;
  readonly rows: number;
  readonly data: Uint8Array;
}

export interface Picture {
  size(w: number, h: number): void;
  /** The gate that is gone through, what its window is lit by, and the picture of the land beyond it (null: none, or not yet). */
  gate(opening: Opening, lit: PaneLight): void;
  land(picture: ImageBitmap | null): void;
  /** How the pictures of whoever walks in are laid out; and one from each side, side by side, their lowest row first, for a place in their stride (those apart from it: from one side alone). */
  sheet(s: Pictures): void;
  shot(slot: Shot['slot'], pixels: Uint8Array): void;
  /** `finely`: with what hangs in the water drawn at four times the points, so that its edges are smooth (not where the machine cannot keep up: pace.ts). */
  draw(m: Moment, finely?: boolean): void;
  /** There is no graphics card to draw it. */
  readonly unaided: boolean;
  /** Lets go of the graphics card. */
  end(): void;
}

interface Program {
  readonly program: WebGLProgram;
  readonly at: Readonly<Record<string, WebGLUniformLocation | null>>;
}

interface Sheet {
  readonly texture: WebGLTexture;
  readonly frame: WebGLFramebuffer;
  readonly w: number;
  readonly h: number;
}

/** The thing's parts, each of a program of its own (thing.ts), in the order in which they are wanted: as a dark before its light comes on, the clear bell with the heart, the cup, what hangs from them, and the iris that the cup becomes. */
const PARTS = {
  shade: [BELL.both, BELL_SHADE], threads: [THREAD, LINE_LIGHT], clear: [BELL.clear, CLEAR_LIGHT], heart: [BELL.heart, HEART_LIGHT], cup: [BELL.cup, CUP_LIGHT],
  arms: [ARM, ARM_LIGHT], motes: [MOTE, MOTE_LIGHT], iris: [IRIS, IRIS_LIGHT],
} as const;
type Part = keyof typeof PARTS;
/** Those whose edges are soft of themselves: four times the points would do nothing for them. */
const SOFT: ReadonlySet<Part> = new Set<Part>(['threads', 'motes', 'iris']);
type Asked = { ready(): Program | null };
type Later = Asked & { ask(): void; now(): Program };

/** What can be done without: where a graphics card will not have it, there is water all the same. */
function spare(asked: Asked): Asked {
  let refused = false;
  return {
    ready() {
      if (refused) return null;
      try {
        return asked.ready();
      } catch (e) {
        refused = true;
        console.warn('A part of the thing in the deep is not drawn', e);
        return null;
      }
    },
  };
}

/** A program asked for but not waited for: `ready()` gives it once it is linked (where the machine can say so without being waited for), `now()` waits. */
function ask(gl: WebGL2RenderingContext, vertex: string, fragment: string): { ready(): Program | null; now(): Program } {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram()!;
  const shaders = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
    return s;
  });
  gl.bindAttribLocation(program, 0, vertex.includes('in vec4 one') ? 'one' : 'at');
  gl.linkProgram(program);
  let made: Program | null = null;
  const now = (): Program => {
    if (made) return made;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(`The deep: ${gl.getProgramInfoLog(program)} ${shaders.map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
    }
    const at: Record<string, WebGLUniformLocation | null> = {};
    for (let i = 0; i < (gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0); i++) {
      const name = gl.getActiveUniform(program, i)!.name;
      at[name] = gl.getUniformLocation(program, name);
    }
    for (const s of shaders) gl.deleteShader(s);
    return (made = { program, at });
  };
  return { now, ready: () => (made || !parallel || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) ? now() : null) };
}

/** A program that is not wanted yet: it is asked for once there is a picture up (`ask`), or as soon as it is needed. */
function later(gl: WebGL2RenderingContext, vertex: string, fragment: string): Later {
  let asked: ReturnType<typeof ask> | null = null;
  const please = (): ReturnType<typeof ask> => (asked ??= ask(gl, vertex, fragment));
  return { ask: () => void please(), now: () => please().now(), ready: () => asked?.ready() ?? null };
}

export function createPicture(canvas: HTMLCanvasElement | OffscreenCanvas): Picture | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null;
  if (!gl) return null;
  const half = !!(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'));
  const snow = ask(gl, SNOW, POINT);
  const lights = ask(gl, LIGHTS, POINT);
  const down = ask(gl, QUAD, DOWN);
  const soften = ask(gl, QUAD, SOFTEN);
  const laid = last(GATHER); // the last pass, three times over (water.ts `having`): as little as there is of it in the dark...
  const dark = ask(gl, QUAD, laid);
  const lit = later(gl, GATHERS, having('LIT', laid)); // ...where there is light, or a page...
  const between = later(gl, GATHERS, having('BETWEEN', having('LIT', laid))); // ...and what is seen between two places
  let thing: (readonly [Part, Asked])[] | null = null; // the thing's own: asked for once there is a picture up
  const rehearsed = new Set<Program>(); // those that have been drawn with, of all that are not needed at once
  let fibres: Asked | null = null; // the iris's fibres are drawn once...
  let woven: WebGLTexture | null = null; // ...onto a sheet of their own
  const farther = later(gl, QUAD, FARTHER); // the far glow's, which there is only of the thing itself
  const steps = later(gl, QUAD, STEPS); // the stair's
  const pane = later(gl, QUAD, PANE); // the gate's window

  const array = (data: AllowSharedBufferSource | number, size: number, usage: number): WebGLVertexArrayObject => {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data as BufferSource, usage);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
    return vao;
  };
  const quad = array(new Float32Array([-1, -1, 3, -1, -1, 3]), 2, gl.STATIC_DRAW);
  const seventy = array(LIGHT_POINTS * 16, 4, gl.DYNAMIC_DRAW);
  const seventyPoints = gl.getParameter(gl.ARRAY_BUFFER_BINDING) as WebGLBuffer;
  const none = gl.createVertexArray();
  /** A mesh, its corners told by their number alone (net.ts). */
  const net = (n: Net): { readonly vao: WebGLVertexArrayObject; readonly count: number } => {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const faces = facesOf(n);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: faces.length };
  };
  const bells = net({ across: BELLS.round, along: BELLS.down });
  const heart = net({ across: BELLS.round, along: BELLS.heart });
  const arms = net(ARMS);
  const ring = net(RING);
  const darks = net(DARKS);

  const plain = (texture: WebGLTexture): void => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  };
  const [edge, land, about] = [gl.createTexture()!, gl.createTexture()!, gl.createTexture()!]; // a gate's: its field and how far round its edge, the land beyond, and how far off it all about it is
  for (const texture of [edge, land, about]) {
    plain(texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
  const [field, off] = [new Float32Array(4), new Float32Array(5)];
  let glass: PaneLight | null = null; // what the gate's window is lit by
  let landed = false; // the picture of the land beyond is here
  let seen = 0; // how far it has come in (0..1)
  let them = gl.createTexture()!; // the pictures of whoever walks in: a layer to each place in the stride, side after side, and the last of them standing
  let theirs: Pictures | null = null;
  const WALK = 4; // the unit they are read from: nothing else is
  const layers = (cell: readonly [number, number], count: number): void => {
    gl.deleteTexture(them);
    them = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + WALK);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, them);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, cell[0], cell[1], count);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.CLAMP_TO_EDGE);
  };
  layers([1, 1], 1);

  let sheets: { points: Sheet; body: Sheet; window: Sheet; small: Sheet; smaller: Sheet; wide: Sheet; wider: Sheet } | null = null;
  let [w, h] = [0, 0];

  function sheet(width: number, height: number): Sheet {
    const texture = gl!.createTexture()!;
    gl!.bindTexture(gl!.TEXTURE_2D, texture);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, half ? gl!.RGBA16F : gl!.RGBA8, width, height, 0, gl!.RGBA, half ? gl!.HALF_FLOAT : gl!.UNSIGNED_BYTE, null);
    for (const k of [gl!.TEXTURE_MIN_FILTER, gl!.TEXTURE_MAG_FILTER]) gl!.texParameteri(gl!.TEXTURE_2D, k, gl!.LINEAR);
    for (const k of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, k, gl!.CLAMP_TO_EDGE);
    const frame = gl!.createFramebuffer()!;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, frame);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, texture, 0);
    return { texture, frame, w: width, h: height };
  }
  /** The body's own sheet is drawn with as many samples to a pixel as the card has for it, up to four: its edges are slow and long, and would be seen to climb. */
  const fine = (() => {
    const format = half ? gl.RGBA16F : gl.RGBA8;
    const most = (gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) as Int32Array | null)?.[0] ?? 0;
    return { format, samples: Math.min(4, most) };
  })();
  let drawnOn: { readonly frame: WebGLFramebuffer; readonly store: WebGLRenderbuffer } | null = null;
  const finer = (width: number, height: number): typeof drawnOn => {
    if (fine.samples < 2) return null;
    const [frame, store] = [gl.createFramebuffer()!, gl.createRenderbuffer()!];
    gl.bindRenderbuffer(gl.RENDERBUFFER, store);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, fine.samples, fine.format, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, store);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) return { frame, store };
    gl.deleteFramebuffer(frame);
    gl.deleteRenderbuffer(store);
    return null;
  };
  const into = (s: Sheet | null): void => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, s?.frame ?? null);
    gl.viewport(0, 0, s?.w ?? w, s?.h ?? h);
  };
  const read = (unit: number, s: Sheet | WebGLTexture, at: WebGLUniformLocation | null): void => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, 'texture' in s ? s.texture : s);
    gl.uniform1i(at, unit);
  };
  let poise: Poise | null = null; // how the thing is seen at the moment that is drawn
  /** Takes up a program and tells it what it asks for of the moment (a name it does not use is passed over). */
  const use = (p: Program, m: Moment): Program['at'] => {
    gl.useProgram(p.program);
    const { at } = p;
    gl.uniform1f(at.t, m.t % LOOP);
    gl.uniform1f(at.beats, m.beats);
    gl.uniform1f(at.beat, m.beats - Math.floor(m.beats));
    gl.uniform1f(at.course, m.beats / BEATS - Math.floor(m.beats / BEATS));
    gl.uniform1f(at.stroke, m.stroke);
    gl.uniform1f(at.heave, m.calm || m.looks ? 99 : heaved(m.beats));
    gl.uniform1f(at.shade, m.shade);
    gl.uniform1f(at.dim, m.eye[3]);
    if (poise) {
      if (at['turns[0]']) gl.uniformMatrix3fv(at['turns[0]'], false, poise.turns);
      if (at['ats[0]']) gl.uniform3fv(at['ats[0]'], poise.ats);
      if (at['faceds[0]']) gl.uniform1fv(at['faceds[0]'], poise.faceds);
      gl.uniform1f(at.faced, poise.eye);
      gl.uniform1f(at.woven_, poise.looks);
      gl.uniform1f(at.opens, poise.opens);
      gl.uniform4f(at.pupil, ...poise.pupil);
      gl.uniform2f(at.aside, ...poise.aside);
      gl.uniform1f(at.round_, poise.round);
      gl.uniform1f(at.awake, poise.awake);
      gl.uniform2f(at.heart, ...poise.heart);
      gl.uniform2f(at.glint, ...poise.glint);
    }
    gl.uniform1f(at.sunk, m.sunk);
    gl.uniform1f(at.lit, m.lit);
    gl.uniform1f(at.open, m.open);
    gl.uniform1f(at.aspect, w / h);
    gl.uniform1f(at.rows, h);
    gl.uniform3f(at.lean, ...m.lean);
    return at;
  };
  /** What the last pass is drawn with: as much as is wanted of it; and each of the others once besides, as soon as it is made, for it draws the same while there is nothing of what it has more. */
  const lays = (m: Moment, door: boolean): Program => {
    const needs = door || m.flame[2] > 0 || m.tint[3] > 0 ? between : m.lit > 0 || m.open > 0 || m.thread[1] > 0 || poise!.looks > 0 ? lit : dark;
    const learns = [lit, between].map((p) => (p === needs || needs === between ? null : p.ready())).find((p) => p && !rehearsed.has(p));
    const p = learns ?? needs.now();
    rehearsed.add(p);
    return p;
  };
  const mesh = ({ vao, count }: typeof bells, of = 1): void => {
    gl.bindVertexArray(vao);
    gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0, of);
  };
  /** The thing's parts, each drawn into the sheet that is up, as light upon light, once its program is taken up. */
  const drawPart: Record<Part, (at: Program['at']) => void> = {
    shade: () => mesh(darks, 2), // (both bells)
    clear: () => mesh(bells),
    heart: () => mesh(heart),
    cup: () => mesh(bells),
    iris(at) {
      read(6, woven!, at.fibres ?? null);
      mesh(ring);
    },
    arms: () => mesh(arms, ARMS.of),
    threads() {
      gl.bindVertexArray(none);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (THREADS.along + 1) * 2, THREADS.bundles * THREADS.each);
    },
    motes() {
      gl.bindVertexArray(none);
      gl.drawArrays(gl.POINTS, 0, MOTES.hem + MOTES.strewn);
    },
  };
  const fill = (): void => {
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const weave = (p: Program): WebGLTexture => {
    const texture = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    plain(texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); // (it goes round)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, FIBRES.round, FIBRES.out);
    const frame = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, FIBRES.round, FIBRES.out);
    gl.useProgram(p.program);
    fill();
    gl.deleteFramebuffer(frame);
    return texture;
  };
  const blur = (from: Sheet, to: Sheet, x: number, y: number, m: Moment): void => {
    into(to);
    const at = use(soften.now(), m);
    read(0, from, at.from);
    gl.uniform2f(at.step_, x, y);
    fill();
  };

  return {
    unaided: unaided(gl),
    size(width, height) {
      if (width === w && height === h) return;
      [w, h] = [width, height];
      canvas.width = w;
      canvas.height = h;
      if (sheets) {
        for (const s of Object.values(sheets)) {
          gl.deleteTexture(s.texture);
          gl.deleteFramebuffer(s.frame);
        }
      }
      if (drawnOn) {
        gl.deleteFramebuffer(drawnOn.frame);
        gl.deleteRenderbuffer(drawnOn.store);
      }
      drawnOn = finer(w, h);
      const [sw, sh] = [Math.ceil(w / 4), Math.ceil(h / 4)];
      const [ww, wh] = [Math.ceil(w / 16), Math.ceil(h / 16)];
      sheets = { points: sheet(w, h), body: sheet(w, h), window: sheet(w, h), small: sheet(sw, sh), smaller: sheet(sw, sh), wide: sheet(ww, wh), wider: sheet(ww, wh) };
    },
    gate(o, lit) {
      glass = lit;
      pane.now(); // (waited for, here: the window must be there by the time the world's own goes)
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, edge);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const along = alongEdge(o, o.corners);
      const both = new Uint8Array(along.length * 2);
      for (let i = 0; i < along.length; i++) [both[i * 2], both[i * 2 + 1]] = [o.data[i]!, along[i]!];
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, o.cols, o.rows, 0, gl.RG, gl.UNSIGNED_BYTE, both);
      const all = offEdge(o.corners);
      gl.bindTexture(gl.TEXTURE_2D, about);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, all.cells, all.cells, 0, gl.RED, gl.UNSIGNED_BYTE, all.data);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      field.set([o.x0, o.y0, 1 / o.w, 1 / o.h]);
      off.set([all.x0, all.y0, 1 / all.w, 1 / all.h, all.reach]);
    },
    land(picture) {
      [landed, seen] = [!!picture, 0];
      if (!picture) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, land);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      picture.close();
    },
    sheet(s) {
      if (!theirs || theirs.views !== s.views || theirs.cell.join() !== s.cell.join()) layers(s.cell, s.views * SLOTS + 2);
      theirs = s;
    },
    shot(slot, pixels) {
      if (!theirs) return;
      const [[wide, high], sides] = [theirs.cell, typeof slot === 'number' ? theirs.views : 1];
      const first = typeof slot === 'number' ? slot : theirs.views * SLOTS + (slot === 'stands' ? 0 : 1);
      if (pixels.length !== wide * high * sides * 4) return; // (one of a sheet that is no more)
      gl.activeTexture(gl.TEXTURE0 + WALK);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, them);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, wide * sides);
      for (let v = 0; v < sides; v++) {
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, v * wide);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, v * SLOTS + first, wide, high, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      }
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    },
    draw(m, finely = true) {
      if (!sheets || gl.isContextLost()) return;
      const { points, body, window, small, smaller, wide, wider } = sheets;
      gl.clearColor(0, 0, 0, 0);
      const weaver = woven ? null : fibres?.ready();
      if (weaver) woven = weave(weaver);
      const parts = thing?.flatMap(([part, asked]) => ((p) => (p ? [[part, p] as const] : []))(part === 'iris' && !woven ? null : asked.ready())) ?? []; // those that can be drawn with
      const there = m.rise > 0.001 && (m.lit > 0 || m.shade > 0) && m.eye[3] > 0.002;
      poise = poiseOf(m, w / h);
      const glows = there && m.lit > 0;
      const whole = glows && Math.min(poise.eye, poise.looks) < 0.999; // it has not become the eye, all of it, whose light is the iris's alone
      const shows: Record<Part, boolean> = {
        shade: there && m.lit === 0, threads: there, clear: whole && poise.eye < 0.999, heart: whole && poise.opens < 0.45, cup: whole && poise.looks < 0.999, arms: whole && poise.eye < 0.3, motes: glows, iris: glows && poise.looks > 0.01, // (each as long as there is any light of it: thing.ts)
      };
      const show = (soft: boolean): void => {
        for (const [part, p] of parts) if (shows[part] && SOFT.has(part) === soft) drawPart[part](use(p, m));
      };
      // the thing's body, or the stair: its light, and what it hides of the water behind it
      const learns = parts.find(([, p]) => !rehearsed.has(p)); // (one of them a frame)
      const many = finely && drawnOn && (whole || learns) ? drawnOn : null; // (unlit it is a soft dark, and what the eye is made of is soft: there are no edges to see)
      into(body);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      if (learns) { // drawn once where it is not seen, so that it is ready by the time it is
        if (many && !SOFT.has(learns[0])) gl.bindFramebuffer(gl.FRAMEBUFFER, many.frame);
        drawPart[learns[0]](use(learns[1], m));
        rehearsed.add(learns[1]);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, (many ?? body).frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
      show(false);
      if (many) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many.frame);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, body.frame);
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, body.frame);
      }
      const stair = m.stair[3] > 0 ? steps.ready() : null;
      if (stair) {
        gl.uniform4f(use(stair, m).stair, ...m.stair);
        fill();
      }
      show(true);
      // the seventy
      into(points);
      gl.clear(gl.COLOR_BUFFER_BIT);
      let at = use(lights.now(), m);
      gl.uniform2f(at.size, w, h);
      gl.bindVertexArray(seventy);
      gl.bindBuffer(gl.ARRAY_BUFFER, seventyPoints);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.lights);
      gl.drawArrays(gl.POINTS, 0, LIGHT_POINTS);
      gl.disable(gl.BLEND);
      // their glow, close about them and far out into the water
      into(small);
      at = use(down.now(), m);
      read(0, body, at.body);
      read(1, points, at.points);
      gl.uniform2f(at.step_, 1 / w, 1 / h);
      fill();
      blur(small, smaller, 1.2 / small.w, 0, m);
      blur(smaller, small, 0, 1.2 / small.h, m);
      if (there) {
        blur(small, wider, 2 / small.w, 0, m);
        blur(wider, wide, 0, 1.3 / wide.h, m);
        blur(wide, wider, 1.3 / wide.w, 0, m);
        blur(wider, wide, 0, 1.3 / wide.h, m);
      } else {
        into(wide);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.enable(gl.BLEND);
      if (there) {
        into(small);
        read(0, wide, use(farther.now(), m).from);
        gl.blendColor(...NEAR);
        gl.blendFunc(gl.ONE, gl.CONSTANT_COLOR);
        fill();
        gl.blendFunc(gl.ONE, gl.ONE);
      }
      // the snow, in that light
      into(points);
      at = use(snow.now(), m);
      read(0, body, at.body);
      read(1, wide, at.wide);
      const [flakes, streaks] = [Math.round((FLAKES * w * h) / (640 * 360)), m.onward[2] ? m.onward[1] > ONWARD : m.speed > SINKING];
      gl.uniform1f(at.loop_, LOOP);
      gl.uniform1f(at.speed, m.speed);
      gl.uniform1f(at.dark, 1 - Math.min(1, m.lit));
      gl.uniform1f(at.hid, m.lit > 0 || !there ? 1.35 : 2.4 * m.shade);
      gl.uniform1i(at.streaks, streaks ? 1 : 0);
      gl.uniform3f(at.onward, ...m.onward);
      const went = (m.beats < 0 ? 0 : m.beats - Math.floor(m.beats)) * BEAT;
      const strong = there && !m.calm && !m.looks && m.lit > 0 && m.beats >= 0 ? (m.beats < 1 ? FRONT.first : FRONT.after) * Math.exp(-went * FRONT.fades) * m.eye[3] : 0;
      gl.uniform4f(at.front, ...poise.heart, went * FRONT.goes, strong);
      gl.bindVertexArray(none);
      if (streaks) gl.drawArraysInstanced(gl.LINES, 0, flakes * 2, 4);
      else gl.drawArrays(gl.POINTS, 0, flakes);
      gl.disable(gl.BLEND);
      // the gate's window, as it is in the world, and the light it throws into the water
      const door = glass ? m.door : null;
      if (door) {
        into(window);
        at = use(pane.now(), m);
        read(0, edge, at.tOutline);
        read(1, land, at.tView);
        read(2, about, at.tOff);
        gl.uniform4fv(at.uOutline, field);
        gl.uniform4fv(at.off_, off, 0, 4);
        gl.uniform1f(at.reach, off[4]!);
        const { time, turn, wake, flare, touch, body: who } = door.pane;
        seen = landed ? Math.max(door.pane.seen, Math.min(1, seen + 0.12)) : 0; // (it is there as far as it is in the world)
        for (const [name, v] of Object.entries({ uTime: time, uTurn: turn, uWake: wake, uFlare: flare, uTouch: touch, uBurst: 0, uSeen: seen, gamma: glass!.gamma ?? 1,front: door.front, skin_: door.skin, past: door.past, ember: door.ember })) gl.uniform1f(at[name] ?? null, v);
        for (const [name, v] of Object.entries({ uSky: glass!.sky, uLamp: glass!.lamp, uMist: glass!.mist, uEdge: glass!.edge, uBody: who, stands: door.at })) gl.uniform3f(at[name] ?? null, ...v);
        gl.uniform4f(at.rim, ...door.rim);
        gl.uniformMatrix3fv(at.rays, false, door.rays);
        const { walk } = door;
        gl.uniform1i(at.tThem, WALK);
        gl.uniform4f(at.middle_, ...(walk?.middle ?? ([0, 0, 0] as const)), walk && theirs ? theirs.near : 0);
        gl.uniform4f(at.uWick, ...(walk?.wick ?? ([0, 0, 0, 0] as const)));
        gl.uniform4f(at.uSoles, ...(walk?.soles ?? ([0, 0, 0, 0] as const)));
        if (walk && theirs) {
          const near = Math.min(theirs.views - 1, Math.floor(door.side));
          gl.uniform4f(at.card, ...theirs.size, near * SLOTS + walk.slot, Math.min(theirs.views - 1, near + 1) * SLOTS + walk.slot);
          gl.uniform4f(at.blend_, door.side - near, walk.stands, theirs.views * SLOTS, walk.arrived);
          gl.uniform3f(at.shade_, ...walk.tint);
          gl.uniform3f(at.still_, ...walk.still);
          gl.uniform1f(at.levels, theirs.levels);
          gl.uniform3f(at.uLanternColor, ...walk.light);
          gl.uniform1f(at.uLanternRange, walk.reach[0]);
          gl.uniform1f(at.uLanternDecay, walk.reach[1]);
        }
        fill();
      }
      // all of it, over the ground
      into(null);
      at = use(lays(m, !!door), m);
      read(0, points, at.points);
      read(1, small, at.soft);
      read(2, body, at.body);
      read(3, window, at.pane);
      gl.uniform4f(at.title, ...m.title);
      gl.uniform4f(at.menu, ...m.menu);
      gl.uniform1f(at.calm, m.calm ? 0 : 1);
      gl.uniform2f(at.thread, ...m.thread);
      gl.uniform1f(at.gain, 1 - m.dusk);
      gl.uniform1f(at.dusk, m.dusk);
      gl.uniform4f(at.flame, ...m.flame);
      gl.uniform3f(at.glow, ...m.glow);
      gl.uniform2f(at.door, door?.shown ?? 0, door?.lights ?? 0);
      gl.uniform4f(at.tint, ...m.tint);
      fill();
      for (const p of [lit, farther]) p.ask();
      thing ??= (Object.keys(PARTS) as Part[]).map((part) => [part, spare(ask(gl, PARTS[part][0], PARTS[part][1]))]);
      fibres ??= spare(ask(gl, QUAD, FIBRE_SHEET));
      for (const p of [steps, pane, between]) p.ask();
    },
    end: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
