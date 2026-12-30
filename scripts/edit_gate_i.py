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
# how far the land's picture has come in is the world's own; and the snow is lit less as we rush by it
sub(D+'gate.ts', [
("""  readonly touch: number;
  readonly body: Three;
}
""","""  readonly touch: number;
  /** How far the picture of the land beyond has come in (0..1). */
  readonly seen: number;
  readonly body: Three;
}
"""),
("""  readonly shown: number;
  readonly skin: number;
""","""  readonly shown: number;
  /** How much the snow about it is seen in its light (0..1). */
  readonly lights: number;
  readonly skin: number;
"""),
])
sub(D+'between.ts', [
("""  let pane: Pane = { time: 0, turn: 0, wake: 1, flare: 0, touch: 0, body: [0, 1, 0] };
""","""  let pane: Pane = { time: 0, turn: 0, wake: 1, flare: 0, touch: 0, seen: 0, body: [0, 1, 0] };
"""),
("""        touch: now.calm ? 0 : o >= 0 ? ends * touch : pane.touch && pane.touch + dt * touch,
""","""        touch: now.calm ? 0 : o >= 0 ? ends * touch : pane.touch && pane.touch + dt * touch,
        seen: Math.min(1, pane.seen + dt * 3),
"""),
("""      shown: smooth(0.05, 0.3, c) * (now.calm ? 1 - smooth(0, 0.5, ends) : 1),
""","""      shown: smooth(0.05, 0.3, c) * (now.calm ? 1 - smooth(0, 0.5, ends) : 1),
      lights: 1 - 0.85 * smooth(0, 0.2, ends),
"""),
])
sub(D+'figures.ts', [
("""/** The opening of a gate, lit about its edge: from the middle of the threshold round both sides, in turns, to where they meet over it. */
""","""/** How far off a gate's opening every point about it is, over a square grid: 0 at its edge and within it, 255 at `reach` metres. `x0`, `y0`: the corner of what it covers (metres, y up from the threshold); `w`, `h`: how much. */
export interface Off {
  readonly x0: number;
  readonly y0: number;
  readonly w: number;
  readonly h: number;
  readonly cells: number;
  readonly reach: number;
  readonly data: Uint8Array;
}
export function offEdge(outline: Outline, reach = 5, cells = 96): Off {
  const [xs, ys] = [outline.map((p) => p[0]), outline.map((p) => p[1])];
  const [x0, y0] = [Math.min(...xs) - reach, Math.min(...ys) - reach];
  const [w, h] = [Math.max(...xs) + reach - x0, Math.max(...ys) + reach - y0];
  const data = new Uint8Array(cells * cells);
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    const [px, py] = [x0 + ((i + 0.5) / cells) * w, y0 + ((j + 0.5) / cells) * h];
    let [least, within] = [Infinity, false];
    for (let k = 0; k < outline.length; k++) {
      const [[ax, ay], [bx, by]] = [outline[k]!, outline[(k + 1) % outline.length]!];
      const [ex, ey] = [bx - ax, by - ay];
      const along = Math.min(1, Math.max(0, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey || 1)));
      least = Math.min(least, Math.hypot(px - ax - ex * along, py - ay - ey * along));
      if (ay > py !== by > py && px < ax + (ex * (py - ay)) / ey) within = !within;
    }
    data[j * cells + i] = within ? 0 : Math.min(255, Math.round((least / reach) * 255));
  }
  return { x0, y0, w, h, cells, reach, data };
}

/** The opening of a gate, lit about its edge: from the middle of the threshold round both sides, in turns, to where they meet over it. */
"""),
])
sub(D+'pane.ts', [
("""uniform vec4 rim;     // how much of the edge has taken light; and a beat that runs up it: where, how strong, how long
""","""uniform vec4 rim;     // how much of the edge has taken light; and a beat that runs up it: where, how strong, how long
uniform sampler2D tOff; uniform vec4 off_; uniform float reach;   // how far off the opening a point is (figures.ts offEdge): the box that is kept over, and 1 over its sides; and the farthest
"""),
("""  float off = max(-(d + lick), 0.0), metre = 1.0 / (length(rays[0]) * deep); // how large one is there (pixels)
""","""  float off = texture2D(tOff, (p - off_.xy) * off_.zw).r * reach, metre = 1.0 / (length(rays[0]) * deep); // how large one is there (pixels)
"""),
("""  float wide = mix(0.35, 1.0, smoothstep(0.3, 3.5, abs(stands.z))); // (close by it, what lies beside the opening is beside us)
  o.r = uneven * wide * (1.0 + 0.5 * min(uFlare, 1.0)) * (0.26 * exp(-off / 0.5) + 0.15 * exp(-off / 2.1)) + kindled * 0.34 * exp(-off * metre / 4.5);
""","""  float wide = mix(0.15, 1.0, smoothstep(0.3, 4.0, abs(stands.z))); // (close by it, what lies beside the opening is beside us)
  o.r = uneven * wide * (1.0 + 0.5 * min(uFlare, 1.0)) * (0.23 * exp(-off / 0.45) + 0.16 * exp(-off / 1.9)) * smoothstep(reach, reach * 0.6, off) + kindled * 0.24 * exp(min(d + lick, 0.0) * metre / 2.8);
"""),
])
sub(D+'picture.ts', [
("""import { alongEdge, type Outline } from './figures';
""","""import { alongEdge, offEdge, type Outline } from './figures';
"""),
("""  const [edge, land] = [gl.createTexture()!, gl.createTexture()!];
  for (const texture of [edge, land]) {
""","""  const [edge, land, about] = [gl.createTexture()!, gl.createTexture()!, gl.createTexture()!]; // a gate's: its field and how far round its edge, the land beyond, and how far off it all about it is
  for (const texture of [edge, land, about]) {
"""),
("""  const field = new Float32Array(4);
""","""  const [field, off] = [new Float32Array(4), new Float32Array(5)];
"""),
("""      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, o.cols, o.rows, 0, gl.RG, gl.UNSIGNED_BYTE, both);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      field.set([o.x0, o.y0, 1 / o.w, 1 / o.h]);
""","""      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, o.cols, o.rows, 0, gl.RG, gl.UNSIGNED_BYTE, both);
      const all = offEdge(o.corners);
      gl.bindTexture(gl.TEXTURE_2D, about);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, all.cells, all.cells, 0, gl.RED, gl.UNSIGNED_BYTE, all.data);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      field.set([o.x0, o.y0, 1 / o.w, 1 / o.h]);
      off.set([all.x0, all.y0, 1 / all.w, 1 / all.h, all.reach]);
"""),
("""        read(1, land, at.tView);
        gl.uniform4fv(at.uOutline, field);
        seen = landed ? Math.min(1, seen + 0.12) : 0;
        const { time, turn, wake, flare, touch, body: who } = door.pane;
""","""        read(1, land, at.tView);
        read(2, about, at.tOff);
        gl.uniform4fv(at.uOutline, field);
        gl.uniform4fv(at.off_, off, 0, 4);
        gl.uniform1f(at.reach, off[4]!);
        const { time, turn, wake, flare, touch, body: who } = door.pane;
        seen = landed ? Math.max(door.pane.seen, Math.min(1, seen + 0.12)) : 0; // (it is there as far as it is in the world)
"""),
("""      gl.uniform1f(at.door, door?.shown ?? 0);
""","""      gl.uniform2f(at.door, door?.shown ?? 0, door?.lights ?? 0);
"""),
])
sub(D+'water.ts', [
("""uniform float rows, gain, dusk, sunk, door; uniform vec4 flame, tint; uniform vec3 glow;
""","""uniform float rows, gain, dusk, sunk; uniform vec2 door; uniform vec4 flame, tint; uniform vec3 glow;
"""),
("""gate=door>0.?texelFetch(pane,px,0):vec4(0.); ""","""gate=door.x>0.?texelFetch(pane,px,0):vec4(0.); """),
("""  if(gate.a>.5) l.r*=mix(1.,l.a,door);                                             // (nothing that drifts in the water is seen before the land beyond)
""","""  if(gate.a>.5) l.r*=mix(1.,l.a,door.x);                                             // (nothing that drifts in the water is seen before the land beyond)
"""),
("""  if(gate.a>.5) ground=mix(ground,gate.rgb*255.,door);
  else if(door>0.) c=mix(c,burn(tint.rgb,min(1.,v*1.7)),min(1.,door*gate.r*3.)*(1.-l.b))+burn(tint.rgb,floor(door*gate.r*gain*26.+d)/26.);   // (the snow about it is seen in its light)
""","""  if(gate.a>.5) ground=mix(ground,gate.rgb*255.,door.x);
  else if(door.x>0.) c=mix(c,burn(tint.rgb,min(1.,v*1.7)),min(1.,door.x*gate.r*3.)*door.y)+burn(tint.rgb,floor(door.x*gate.r*gain*26.+d)/26.);   // (the snow about it is seen in its light)
"""),
])
sub(R+'src/render/portalViews.ts', [
("""wake: u.uWake.value, flare: u.uFlare.value, touch: u.uTouch.value, body: [x, y, z] };
""","""wake: u.uWake.value, flare: u.uFlare.value, touch: u.uTouch.value, seen: u.uSeen.value, body: [x, y, z] };
"""),
])
sub(R+'src/ui/veil.ts', [("""flare: 0, touch: 0, body: [0, 1, 0] };
""","""flare: 0, touch: 0, seen: 0, body: [0, 1, 0] };
""")])
sub(R+'tests/veilClock.test.ts', [
("""  pane: () => ({ time: 9, turn: 1, wake: 1, flare: 0, touch: 0, body: [0, 1, 0] }), lit:""","""  pane: () => ({ time: 9, turn: 1, wake: 1, flare: 0, touch: 0, seen: 1, body: [0, 1, 0] }), lit:"""),
("""pane: () => ({ time: 9, turn: 1, wake: 1, flare, touch: 0, body: [0, 1, 0] }) });
""","""pane: () => ({ time: 9, turn: 1, wake: 1, flare, touch: 0, seen: 1, body: [0, 1, 0] }) });
"""),
])
sub(R+'tests/deepBetween.test.ts', [("""flare: 1.2, touch: 3.4, body: [0.1, 1.1, 0.5] };
""","""flare: 1.2, touch: 3.4, seen: 1, body: [0.1, 1.1, 0.5] };
""")])
sub(R+'tools/veil_shots.page.js', [("""touch: t * PORTAL.touch, body: [0, 1.1, 0.6] });
""","""touch: t * PORTAL.touch, seen: 1, body: [0, 1.1, 0.6] });
""")])
# the picture of the land may come while the walk into it is on
open(R+'src/render/portalWindow.ts','w').write('''/**
 * The pictures of the land beyond each gate (2026-12-24; docs/PORTALS.md; `public/gates`, one file a gate, made by tools/gates): fetched as the gate comes within
 * sight, and kept. None in the demo, whose two gates end in the mist, and none in the tests: the veil is whole without one.
 */

import * as THREE from 'three';

interface Kept {
  here: THREE.Texture | null;
  readonly comes: Promise<THREE.Texture | null>;
}
const kept = new Map<string, Kept>();

function ask(id: string): Kept {
  const k = kept.get(id);
  if (k) return k;
  const asked: Kept = {
    here: null,
    comes: new Promise((resolve) => {
      new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}gates/${id}.webp`, (tex) => {
        tex.minFilter = tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        asked.here = tex;
        resolve(tex);
      }, undefined, () => resolve(null)); // (none: the veil stays drawn)
    }),
  };
  kept.set(id, asked);
  return asked;
}
const none = (): boolean => __DEMO__ || typeof document === 'undefined';

/** The picture seen through gate `id`, once it has come; asks for it the first time. */
export const portalWindow = (id: string): THREE.Texture | null => (none() ? null : ask(id).here);
/** The same, waited for (null: there is none). */
export const portalWindowComes = (id: string): Promise<THREE.Texture | null> => (none() ? Promise.resolve(null) : ask(id).comes);
''')
sub(R+'src/render/sight.ts', [
("""import { portalWindow } from './portalWindow';
""","""import { portalWindowComes } from './portalWindow';
"""),
("""      const picture = portalWindow(id)?.image as ImageBitmapSource | undefined;
""",""""""),
("""        land: picture ? createImageBitmap(picture, { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : Promise.resolve(null),
""","""        land: portalWindowComes(id).then((picture) => (picture ? createImageBitmap(picture.image as ImageBitmapSource, { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : null)),
"""),
("""where there is none (the demo), or none yet. */
""","""where there is none (the demo). */
"""),
])
