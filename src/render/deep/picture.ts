/**
 * Draws the water and what hangs in it (water.ts, thing.ts) as it stands at a moment (moment.ts): WebGL2 on a canvas of its own, in a worker
 * (deepWorker.ts) or on the page. In order: the thing's skin; the points of light (the snow, the thing, the seventy) over one another; a
 * soft glow of them at a quarter of the size; all brought together; the window of a gate that is gone through (pane.ts); and the last pass over the
 * ground. The water's own programs are made first, so that there is a picture at once, and the thing's behind the first frames.
 */

import { alongEdge, offEdge, type Outline } from './figures';
import type { PaneLight } from './gate';
import type { Moment } from './moment';
import { PANE } from './pane';
import { LIGHT_POINTS } from './seventy';
import { BODY, GATHER, LOOP, pointsOf, SKIN, SKIN_GRID, SKIN_LIGHT } from './thing';
import { type Sheet as Pictures, type Shot, SLOTS } from './walker';
import { LAST, LIGHTS, POINT, QUAD, SHADE, SNOW, SOFTEN, STEPS } from './water';

/** Flakes of snow in a picture of 640 x 360: as many to the same water in any other. */
const FLAKES = 9000;
/** Screens a second past which we sink, and a flake is a streak. */
const SINKING = 0.05;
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
  draw(m: Moment): void;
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

export function createPicture(canvas: HTMLCanvasElement | OffscreenCanvas): Picture | null {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null;
  if (!gl) return null;
  const half = !!(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'));
  const snow = ask(gl, SNOW, POINT);
  const lights = ask(gl, LIGHTS, POINT);
  const shade = ask(gl, QUAD, SHADE);
  const soften = ask(gl, QUAD, SOFTEN);
  const gather = ask(gl, QUAD, GATHER);
  const last = ask(gl, QUAD, LAST);
  let body: ReturnType<typeof ask> | null = null; // the thing's own: asked for once there is a picture up
  let skin: ReturnType<typeof ask> | null = null;
  let steps: ReturnType<typeof ask> | null = null; // and the stair's, and the gate's window
  let pane: ReturnType<typeof ask> | null = null;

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
  const [round, down] = SKIN_GRID;
  const mesh = gl.createVertexArray();
  gl.bindVertexArray(mesh);
  const faces = new Uint16Array(round * down * 6);
  for (let r = 0, n = 0; r < down; r++) {
    for (let c = 0; c < round; c++) {
      const a = r * (round + 1) + c;
      for (const v of [a, a + 1, a + round + 1, a + 1, a + round + 2, a + round + 1]) faces[n++] = v;
    }
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
  gl.bindVertexArray(null);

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
  const WALK = 3; // the unit they are read from: nothing else is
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

  let sheets: { points: Sheet; hull: Sheet; light: Sheet; window: Sheet; small: Sheet; smaller: Sheet } | null = null;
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
  const into = (s: Sheet | null): void => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, s?.frame ?? null);
    gl.viewport(0, 0, s?.w ?? w, s?.h ?? h);
  };
  const read = (unit: number, s: Sheet | WebGLTexture, at: WebGLUniformLocation | null): void => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, 'texture' in s ? s.texture : s);
    gl.uniform1i(at, unit);
  };
  /** Takes up a program and tells it what it asks for of the moment (a name it does not use is passed over). */
  const use = (p: Program, m: Moment): Program['at'] => {
    gl.useProgram(p.program);
    const { at } = p;
    gl.uniform1f(at.t, m.t % LOOP);
    gl.uniform1f(at.face, m.face);
    gl.uniform1f(at.rise, m.rise);
    gl.uniform1f(at.sunk, m.sunk);
    gl.uniform1f(at.lit, m.lit);
    gl.uniform1f(at.open, m.open);
    gl.uniform1f(at.aspect, w / h);
    gl.uniform1f(at.rows, h);
    gl.uniform3f(at.lean, ...m.lean);
    gl.uniform4f(at.eye, ...m.eye);
    return at;
  };
  const fill = (): void => {
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const blur = (from: Sheet, to: Sheet, x: number, y: number, m: Moment): void => {
    into(to);
    const at = use(soften.now(), m);
    read(0, from, at.from);
    gl.uniform2f(at.step_, x, y);
    fill();
  };

  return {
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
      const [sw, sh] = [Math.ceil(w / 4), Math.ceil(h / 4)];
      sheets = { points: sheet(w, h), hull: sheet(w, h), light: sheet(w, h), window: sheet(w, h), small: sheet(sw, sh), smaller: sheet(sw, sh) };
    },
    gate(o, lit) {
      glass = lit;
      (pane ??= ask(gl, QUAD, PANE)).now(); // (waited for, here: the window must be there by the time the world's own goes)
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
    draw(m) {
      if (!sheets || gl.isContextLost()) return;
      const { points, hull, light, window, small, smaller } = sheets;
      gl.clearColor(0, 0, 0, 0);
      // the thing's skin: what it hides, and its own thin light
      const [skinned, bodied] = [skin?.ready() ?? null, body?.ready() ?? null];
      const there = !!skinned && !!bodied && m.rise > 0.001;
      into(hull);
      gl.disable(gl.BLEND);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const stair = m.stair[3] > 0 ? steps?.ready() : null;
      if (stair) {
        gl.uniform4f(use(stair, m).stair, ...m.stair);
        fill();
      }
      if (there) {
        use(skinned, m);
        gl.bindVertexArray(mesh);
        gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
      }
      // the points of light, over one another
      into(points);
      gl.clear(gl.COLOR_BUFFER_BIT);
      let at = use(snow.now(), m);
      read(0, hull, at.hull);
      const [flakes, streaks] = [Math.round((FLAKES * w * h) / (640 * 360)), m.onward[2] ? m.onward[1] > ONWARD : m.speed > SINKING];
      gl.uniform1f(at.loop_, LOOP);
      gl.uniform1f(at.speed, m.speed);
      gl.uniform1f(at.dark, 1 - Math.min(1, m.lit));
      gl.uniform1i(at.streaks, streaks ? 1 : 0);
      gl.uniform3f(at.onward, ...m.onward);
      gl.bindVertexArray(none);
      if (streaks) gl.drawArraysInstanced(gl.LINES, 0, flakes * 2, 4);
      else gl.drawArrays(gl.POINTS, 0, flakes);
      if (there && m.lit > 0) {
        use(bodied, m);
        gl.drawArrays(gl.POINTS, 0, pointsOf(m.face));
      }
      if (there && m.lit < 1) {
        read(0, hull, use(shade.now(), m).hull);
        fill();
      }
      at = use(lights.now(), m);
      gl.uniform2f(at.size, w, h);
      gl.bindVertexArray(seventy);
      gl.bindBuffer(gl.ARRAY_BUFFER, seventyPoints);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.lights);
      gl.drawArrays(gl.POINTS, 0, LIGHT_POINTS);
      gl.disable(gl.BLEND);
      // their glow
      blur(points, small, 1.6 / w, 0, m);
      blur(small, smaller, 0, 1.2 / small.h, m);
      blur(smaller, small, 1.2 / small.w, 0, m);
      // all of it, and the ground
      into(light);
      at = use(gather.now(), m);
      read(0, points, at.points);
      read(1, small, at.soft);
      read(2, hull, at.skin);
      gl.uniform4f(at.title, ...m.title);
      gl.uniform4f(at.menu, ...m.menu);
      gl.uniform1f(at.calm, m.calm ? 0 : 1);
      gl.uniform2f(at.thread, ...m.thread);
      fill();
      // the gate's window, as it is in the world, and the light it throws into the water
      const door = pane && glass ? m.door : null;
      if (door) {
        into(window);
        at = use(pane!.now(), m);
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
      into(null);
      at = use(last.now(), m);
      read(0, light, at.light);
      gl.uniform1f(at.gain, 1 - m.dusk);
      gl.uniform1f(at.dusk, m.dusk);
      gl.uniform4f(at.flame, ...m.flame);
      gl.uniform3f(at.glow, ...m.glow);
      gl.uniform2f(at.door, door?.shown ?? 0, door?.lights ?? 0);
      gl.uniform4f(at.tint, ...m.tint);
      read(1, window, at.pane);
      fill();
      if (!body) [skin, body, steps] = [ask(gl, SKIN, SKIN_LIGHT), ask(gl, BODY, POINT), ask(gl, QUAD, STEPS)];
      pane ??= ask(gl, QUAD, PANE);
    },
    end: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
