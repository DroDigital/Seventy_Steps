import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:120])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
sub('src/render/deep/figures.ts', [
("""/** The opening of a gate, lit about its edge (render/gateOpenings.ts gives the corners, in metres): from the middle of the threshold round both sides, in turns, to where they meet over it. */
export function gateFigure(outline: readonly (readonly [x: number, y: number])[]): Figure {
  const corners = outline.map(([x, y]) => ({ x: x * GATE_PIXELS * 1.01, y: (GATE_MIDDLE - y) * GATE_PIXELS * 1.01 })); // (just outside it, on the dark)
  const foot = Math.max(...corners.map((p) => p.y));
  const root = { x: 0, y: foot };
  const n = corners.length;
  const first = corners.findIndex((p, i) => p.x <= 0 && corners[(i + 1) % n]!.x > 0 && Math.min(p.y, corners[(i + 1) % n]!.y) > foot - GATE_PIXELS); // the sill runs from this corner to the next
  const at = first < 0 ? 0 : first;
  const round = [root, ...Array.from({ length: n }, (_, i) => corners[(at + 1 + i) % n]!), root];
""","""/** The corners of a gate's opening, in metres from the middle of its threshold (render/gateOpenings.ts). */
export type Outline = readonly (readonly [x: number, y: number])[];

/** Its edge, from the middle of the threshold round and back there: in the gate's own pixels, about its middle. */
function round(outline: Outline): Point[] {
  const corners = outline.map(([x, y]) => ({ x: x * GATE_PIXELS, y: (GATE_MIDDLE - y) * GATE_PIXELS }));
  const foot = Math.max(...corners.map((p) => p.y));
  const root = { x: 0, y: foot };
  const n = corners.length;
  const first = corners.findIndex((p, i) => p.x <= 0 && corners[(i + 1) % n]!.x > 0 && Math.min(p.y, corners[(i + 1) % n]!.y) > foot - GATE_PIXELS); // the sill runs from this corner to the next
  const at = first < 0 ? 0 : first;
  return [root, ...Array.from({ length: n }, (_, i) => corners[(at + 1 + i) % n]!), root];
}

/** How far round the edge that place on it is which lies nearest to each point of a box about it (render/portalOutline.ts): 0 at the middle of the threshold, 255 over it, on either side. */
export function alongEdge(box: { readonly x0: number; readonly y0: number; readonly w: number; readonly h: number; readonly cols: number; readonly rows: number }, outline: Outline): Uint8Array {
  const way = round(outline);
  const legs = way.slice(1).map((b, i) => ({ a: way[i]!, x: b.x - way[i]!.x, y: b.y - way[i]!.y, long: Math.hypot(b.x - way[i]!.x, b.y - way[i]!.y) }));
  const whole = legs.reduce((sum, l) => sum + l.long, 0);
  const out = new Uint8Array(box.cols * box.rows);
  for (let j = 0; j < box.rows; j++) for (let i = 0; i < box.cols; i++) {
    const [px, py] = [(box.x0 + ((i + 0.5) / box.cols) * box.w) * GATE_PIXELS, (GATE_MIDDLE - box.y0 - ((j + 0.5) / box.rows) * box.h) * GATE_PIXELS];
    let [least, at, walked] = [Infinity, 0, 0];
    for (const l of legs) {
      const k = l.long ? Math.min(1, Math.max(0, ((px - l.a.x) * l.x + (py - l.a.y) * l.y) / (l.long * l.long))) : 0;
      const off = Math.hypot(px - l.a.x - l.x * k, py - l.a.y - l.y * k);
      if (off < least) [least, at] = [off, walked + k * l.long];
      walked += l.long;
    }
    out[j * box.cols + i] = Math.round((Math.min(at, whole - at) / (whole / 2)) * 255);
  }
  return out;
}

/** The opening of a gate, lit about its edge: from the middle of the threshold round both sides, in turns, to where they meet over it. */
export function gateFigure(outline: Outline): Figure {
  const about = round(outline);
  const root = about[0]!;
"""),
("""  const sides = [each(round), each([...round].reverse())] as const;""","""  const sides = [each(about), each([...about].reverse())] as const;"""),
("""    top: Math.min(...corners.map((p) => p.y)),
    along: share,""","""    top: Math.min(...about.map((p) => p.y)),
    along: share,"""),
])
sub('src/render/deep/moment.ts', [
("""  flare: number; // how strong the light is that one walks into: the land beyond is lost in it (0..1)""","""  flare: number; // how strong the light is that one walks into: the land beyond is lost in it (0..1)
  rim: Four; // how much of its edge has taken light, from the middle of its threshold up both sides (0..1); and a beat that runs up it: where it is, how strong, how long"""),
("""wide: 1, flare: 0,""","""wide: 1, flare: 0, rim: [0, 0, 0, 1],"""),
])
sub('src/render/deep/picture.ts', [
("""import type { Moment } from './moment';""","""import { alongEdge, type Outline } from './figures';
import type { Moment } from './moment';"""),
("""/** The opening of a gate: how far inside it every point of the box about it is (render/portalOutline.ts). */
export interface Opening {""","""/** The opening of a gate: its corners, and how far inside it every point of the box about it is (render/portalOutline.ts). */
export interface Opening {
  readonly corners: Outline;"""),
("""      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, o.cols, o.rows, 0, gl.RED, gl.UNSIGNED_BYTE, o.data);""","""      const along = alongEdge(o, o.corners);
      const both = new Uint8Array(along.length * 2);
      for (let i = 0; i < along.length; i++) [both[i * 2], both[i * 2 + 1]] = [o.data[i]!, along[i]!];
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, o.cols, o.rows, 0, gl.RG, gl.UNSIGNED_BYTE, both);"""),
("""        gl.uniform1f(at.wide, m.wide);
""","""        gl.uniform1f(at.wide, m.wide);
        gl.uniform4f(at.rim, ...m.rim);
"""),
])
sub('src/render/deep/water.ts', [
("""uniform vec4 flame, door, tint, field; uniform vec3 glow;""","""uniform vec4 flame, door, tint, field, rim; uniform vec3 glow;"""),
("""/** Metres inside the gate's opening (below 0: outside it) at \\`q\\`, in its own pixels about its middle. Its edge frays, as its window's does: tongues of the light lick out of it, and are never still. */
float inside(vec2 q){""","""/** Metres inside the gate's opening (below 0: outside it) at \\`q\\`, in its own pixels about its middle; and how much light its edge has taken there, as the far side is made. The edge frays, as its window's does: tongues of the light lick out of it, and are never still. */
vec2 inside(vec2 q){"""),
("""  float d=textureLod(edge,at,0.).r*2.5-.5-length(max(abs(at-.5)-.5,0.)/field.zw);
  return d+(soft(m*2.3+vec2(0.,-t*.9))-.5)*.17+(soft(m*6.+vec2(t*.7,-t*.8))-.5)*.09*smoothstep(1.,4.,door.z);   // (from near by, finer ones too)""","""  vec2 e=textureLod(edge,at,0.).rg; float d=e.r*2.5-.5-length(max(abs(at-.5)-.5,0.)/field.zw), beat=(e.g-rim.y)/rim.w;
  d+=(soft(m*2.3+vec2(0.,-t*.9))-.5)*.17+(soft(m*6.+vec2(t*.7,-t*.8))-.5)*.09*smoothstep(1.,4.,door.z);   // (from near by, finer ones too)
  return vec2(d,smoothstep(.02,-.02,e.g-rim.x*1.04+.02)*(.85+.15*sin(e.g*61.+t*2.))+rim.z*exp(-beat*beat));"""),
("""float beyond(vec2 p,float in_){""","""float beyond(vec2 p,float in_,float lit){"""),
("""+.06*exp(-d/130.));""","""+.06*exp(-d/130.)+lit*.34*exp(min(in_,0.)*door.z*${F(GATE_PIXELS / 4.5)}));"""),
("""vec3 there(vec2 p,float in_){""","""vec3 there(vec2 p,float in_,float lit){"""),
("""  float rim=exp(-max(in_,0.)*door.z*2.2), fog=""","""  float haze=exp(-max(in_,0.)*door.z*2.2), thread=exp(-max(in_,0.)*door.z*9.), fog="""),
("""  vec3 mist=burn(tint.rgb,.30+.24*fog+.3*rim), lip=""","""  vec3 mist=burn(tint.rgb,.30+.24*fog+.3*haze), lip="""),
("""  vec3 seen=mix(mist/255.,far*mix(.72,1.1,flare)*(1.-.3*rim),landed)+lip*(.34*rim+(.8+.5*flare)*exp(-max(in_,0.)*door.z*9.));""","""  vec3 seen=mix(mist/255.,far*mix(.72,1.1,flare)*(1.-.3*haze),landed)+lip*(.34*haze+(.8+.5*flare)*thread)+(lip*.5*haze+(tint.rgb*.7+.4)*thread)*lit;"""),
("""    float in_=inside((p-door.xy)/door.z/vec2(wide,1.)), open=smoothstep(-.5,.5,in_*door.z*${F(GATE_PIXELS)})*min(1.,door.w);
    c+=burn(tint.rgb,floor(door.w*(1.+.9*flare)*beyond(p,in_)*gain*26.+d)/26.);
    if(open>0.) ground=mix(ground,there(p,in_)*min(1.,door.w),""","""    vec2 in_=inside((p-door.xy)/door.z/vec2(wide,1.)); float open=smoothstep(-.5,.5,in_.x*door.z*${F(GATE_PIXELS)})*min(1.,door.w);
    c+=burn(tint.rgb,floor(door.w*(1.+.9*flare)*beyond(p,in_.x,in_.y)*gain*26.+d)/26.);
    if(open>0.) ground=mix(ground,there(p,in_.x,in_.y)*min(1.,door.w),"""),
])
sub('src/render/deep/between.ts', [
("""import { type Figure, GATE_PIXELS, gateFigure, mostOf, onStair, onWay, type Point, STAIR, THE_SIGN } from './figures';""","""import { type Figure, GATE_PIXELS, gateFigure, mostOf, onStair, onWay, type Outline, type Point, STAIR, THE_SIGN } from './figures';"""),
("""readonly gate?: { readonly corners: readonly (readonly [x: number, y: number])[]; readonly metre: number;""","""readonly gate?: { readonly corners: Outline; readonly metre: number;"""),
("""/** Points of the thread between two lights of a gate's edge, which stand farther apart than the sign's; how bright it is, and they are, beside the light that comes out of it. */
const EDGE = { points: 4, bright: 0.7, stands: 0.95 } as const;
""","""/** A gate's edge takes light where they come to it, and they are gone into that: so quickly (a second). */
const INTO = 6;
"""),
("""  let down = 0; // turns of the stair that we have sunk""","""  let edge = 0; // the share of its edge that has taken light
  let down = 0; // turns of the stair that we have sunk"""),
("""    const [prior, { points, bright }] = [figure.before[i]!, b.way === 'gate' ? EDGE : THREAD];
    if (b.way === 'dream' || prior >= 1 || !(strong > 0)) return;
    for (let n = 1; n <= points; n++) {
      const p = along(i, 1 - ((1 - prior) * n) / (points + 1));
      put(i, n, p.x, p.y, strong * bright);
    }""","""    const prior = figure.before[i]!;
    if (b.way === 'dream' || prior >= 1 || !(strong > 0)) return;
    for (let n = 1; n <= THREAD.points; n++) {
      const p = along(i, 1 - ((1 - prior) * n) / (THREAD.points + 1));
      put(i, n, p.x, p.y, strong * THREAD.bright);
    }"""),
("""      const stands = b.way === 'gate' ? EDGE.stands : STANDS;
      const glimmer = now.calm ? stands : stands + 0.08""","""      if (b.way === 'gate' && (now.calm || age >= run)) {
        const p = along(i, 1);
        if (!now.calm) put(i, 0, p.x, p.y, 1.5 * Math.exp(-(age - run) * INTO));
        continue;
      }
      const glimmer = now.calm ? STANDS : STANDS + 0.08"""),
("""      if (b.way === 'gate' || b.way === 'dream') { // (we go through the gate, or fall down the well: its lights go by)
        const p = along(i, 1);
        put(i, 0, p.x, p.y, (bright + flare) * (1 - smooth(0.24, 0.5, o)));
        thread(i, bright * (1 - smooth(0.05, 0.3, o)));
        continue;
      }""","""      if (b.way === 'gate') continue; // (they are its edge by now, and we go through it)
      if (b.way === 'dream') { // (we fall down the well: its lights go by)
        const p = along(i, 1);
        put(i, 0, p.x, p.y, (bright + flare) * (1 - smooth(0.24, 0.5, o)));
        continue;
      }"""),
("""      [share, sent, gap, made, down, words] = [0, 0, 0, 0, 0, false];""","""      [share, sent, gap, made, down, edge, words] = [0, 0, 0, 0, 0, 0, false];"""),
("""      } else [now.door, now.wide, now.flare] = [[0, 0, 1, 0], 1, 0];""","""        const stand = since.reduce((n, age, i) => n + (age >= 0 && age >= takes[i]! ? 1 : 0), 0) / SEVENTY;
        edge += (stand - edge) * (1 - Math.exp(-dt * 12));
        now.rim = now.calm ? [edge, 0, 0, 1] : o >= 0 ? [edge, o / PULSE, 1.5, 0.45] : [edge, ((waits * BEAT.pace) % BEAT.apart) - 0.2, BEAT.strong * edge, BEAT.long]; // (whole, it flares from its threshold to its crown)
      } else [now.door, now.wide, now.flare, now.rim] = [[0, 0, 1, 0], 1, 0, [0, 0, 0, 1]];"""),
])
sub('src/render/sight.ts', [
("""  /** The corners of its opening (metres from the middle of its threshold), and how far inside it each place is. */
  readonly corners: readonly (readonly [x: number, y: number])[];
  readonly opening: Opening;""","""  readonly opening: Opening;"""),
("""        corners: GATE_OPENING[frame],
        opening: openingOf(frame),""","""        opening: { ...openingOf(frame), corners: GATE_OPENING[frame] },"""),
])
sub('src/ui/veil.ts', [
("""{ corners: gate.corners, metre:""","""{ corners: gate.opening.corners, metre:"""),
])
sub('tools/veil_shots.page.js', [
("""        deep.gate(openingOf(frameOf));""","""        deep.gate({ ...openingOf(frameOf), corners: GATE_OPENING[frameOf] });"""),
])
s=open('tests/veilClock.test.ts').read()
s=s.replace("corners: [], opening: {} as GateSeen['opening'], land: Promise.resolve(null) } satisfies GateSeen;","opening: { corners: [] } as unknown as GateSeen['opening'], land: Promise.resolve(null) } satisfies GateSeen;")
s=s.replace("corners: [[-1, 0], [1, 0], [1, 3], [-1, 3]], opening: {} as GateSeen['opening'], land };","opening: { corners: [[-1, 0], [1, 0], [1, 3], [-1, 3]] } as unknown as GateSeen['opening'], land };")
s=s.replace("gate: { corners: mouth.corners, metre: 0.05,","gate: { corners: mouth.opening.corners, metre: 0.05,")
open('tests/veilClock.test.ts','w').write(s)
