import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:120])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)

# --- where the gate is seen, how wide, which way it faces
sub('src/render/sight.ts', [
("import { roofedAt } from '../world/terrain';","import { roofedAt } from '../world/terrain';\nimport { yawOfDir } from '../world/worldMap';"),
("""/** A gate that is walked into. */
export interface GateSeen {
  /** Its middle, in the world. */
  readonly heart: Spot;""","""/** A gate as it is seen now. */
export interface Mouth {
  /** Its middle: shares of the picture from its top left. */
  readonly at: readonly [x: number, y: number];
  /** How large a metre of it is (a share of the picture's height), and how wide it is seen against its own width: from aside it is narrow. */
  readonly metre: number;
  readonly wide: number;
}

/** A gate that is walked into. */
export interface GateSeen {
  /** Its middle, in the world, and which way it looks (over the ground, of length 1). */
  readonly heart: Spot;
  readonly faces: { readonly x: number; readonly z: number };
  /** Null where it is behind the eye. */
  mouth(): Mouth | null;"""),
("""  const v = new THREE.Vector4();
  return {
    passage,
    seen(p) {
      camera.updateMatrixWorld();
      v.set(p.x, p.y, p.z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
      if (v.w <= camera.near) return null;
      return { x: v.x / v.w / 2 + 0.5, y: 0.5 - v.y / v.w / 2, metre: camera.projectionMatrix.elements[5]! / v.w / 2 };
    },""","""  const v = new THREE.Vector4();
  const seen: Sight['seen'] = (p) => {
    camera.updateMatrixWorld();
    v.set(p.x, p.y, p.z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    if (v.w <= camera.near) return null;
    return { x: v.x / v.w / 2 + 0.5, y: 0.5 - v.y / v.w / 2, metre: camera.projectionMatrix.elements[5]! / v.w / 2 };
  };
  return {
    passage,
    seen,"""),
("""      const picture = portalWindow(id)?.image as ImageBitmapSource | undefined;
      return {
        heart: { x: at.x, y: at.y + GATE_MIDDLE, z: at.z },""","""      const picture = portalWindow(id)?.image as ImageBitmapSource | undefined;
      const heart = { x: at.x, y: at.y + GATE_MIDDLE, z: at.z };
      const yaw = yawOfDir(at.face);
      const faces = { x: Math.sin(yaw), z: Math.cos(yaw) };
      const beside = (m: number): Spot => ({ x: heart.x + faces.z * m, y: heart.y, z: heart.z - faces.x * m });
      return {
        heart,
        faces,
        mouth() {
          const [middle, a, b] = [seen(heart), seen(beside(-0.5)), seen(beside(0.5))];
          return middle && a && b && { at: [middle.x, middle.y], metre: middle.metre, wide: (Math.abs(b.x - a.x) * camera.aspect) / middle.metre };
        },"""),
])
# --- the veil tells it, and how long the walk is
sub('src/ui/veil.ts', [
("""  readonly gate?: string;
  readonly light?: Light;
}""","""  readonly gate?: string;
  readonly light?: Light;
  /** Seconds that the walk into it takes: the light in it swells as long. */
  readonly walk?: number;
}"""),
("""    const p = sight?.seen(heart) ?? { x: 0.5, y: 0.6, metre: 0.05 };
""","""    const [p, mouth] = [sight?.seen(heart) ?? { x: 0.5, y: 0.6 }, gate?.mouth()];
"""),
("""      gate: gate ? { corners: gate.corners, metre: p.metre } : undefined,""","""      gate: gate ? { corners: gate.corners, metre: mouth?.metre ?? 0.05, wide: mouth?.wide ?? 1, walk: by.walk ?? long } : undefined,"""),
("""    const p = gate && sight?.seen(heart); // (it is walked into: where it is seen changes from frame to frame, and the water has it where the world does)
    if (p) {
      eye = [p.x, 1 - p.y];
      deep().mouth([p.x, p.y], p.metre);
    }
    return { look, go: 1, at: t, long, heart, eye, light: how.light,""","""    const mouth = gate?.mouth(); // (it is walked into: where it is seen changes from frame to frame, and the water has it where the world does)
    if (mouth) {
      eye = [mouth.at[0], 1 - mouth.at[1]];
      deep().mouth(mouth.at, mouth.metre, mouth.wide);
    }
    return { look, go: 1, at: t, long, heart, eye, light: how.light, pane: gate?.faces,"""),
])
sub('src/ui/journeys.ts', [
("""{ way: 'gate', gate, light }); // made to close as the walk ends""","""{ way: 'gate', gate, light, walk: frames / 60 }); // made to close as the walk ends"""),
])
sub('src/ui/deep.ts', [
("""  /** Where that gate is seen by now (its middle, in shares of the game's picture from its top left), and how large a metre of it (a share of the picture's height): it stands there until nothing else does. */
  mouth(at: readonly [number, number], metre: number): void;""","""  /** Where that gate is seen by now (its middle, in shares of the game's picture from its top left), how large a metre of it (a share of the picture's height), and how wide against its own width: it stands there until nothing else does. */
  mouth(at: readonly [number, number], metre: number, wide: number): void;"""),
("""    mouth: (place, metre) => tell({ mouth: at(place), metre: high(metre) }),""","""    mouth: (place, metre, wide) => tell({ mouth: at(place), metre: high(metre), wide }),"""),
])
sub('src/render/deep/runner.ts', [
("""  | { readonly mouth: Two; readonly metre: number } // where that gate is seen by now (its middle), and how large a metre of it (the picture's pixels)""","""  | { readonly mouth: Two; readonly metre: number; readonly wide: number } // where that gate is seen by now (its middle), how large a metre of it (the picture's pixels), and how wide against its own width"""),
("""journey.mouth(m.mouth, m.metre);""","""journey.mouth(m.mouth, m.metre, m.wide);"""),
])
sub('src/render/deep/moment.ts', [
("""  flare: number; // how far there is nothing but light in it yet, and not the land beyond (0..1)""","""  wide: number; // ...and how wide it is seen, against its own width: narrower from aside
  flare: number; // how strong the light is that one walks into: the land beyond is lost in it (0..1)"""),
("""door: [0, 0, 1, 0], flare: 0,""","""door: [0, 0, 1, 0], wide: 1, flare: 0,"""),
])
sub('src/render/deep/picture.ts', [
("""        gl.uniform1f(at.flare, m.flare);
""","""        gl.uniform1f(at.flare, m.flare);
        gl.uniform1f(at.wide, m.wide);
"""),
])
sub('src/render/deep/between.ts', [
("""  /** The gate that is walked into: the corners of its opening (metres), and how large a metre of it is seen (the picture's pixels). */
  readonly gate?: { readonly corners: readonly (readonly [x: number, y: number])[]; readonly metre: number };""","""  /** The gate that is walked into: the corners of its opening (metres), how large a metre of it is seen (the picture's pixels) and how wide against its own width, and the seconds the walk into it takes. */
  readonly gate?: { readonly corners: readonly (readonly [x: number, y: number])[]; readonly metre: number; readonly wide: number; readonly walk: number };"""),
("""  /** Where the gate that is walked into is seen by now, and how large a metre of it. */
  mouth(at: Two, metre: number): void;""","""  /** Where the gate that is walked into is seen by now, how large a metre of it, and how wide. */
  mouth(at: Two, metre: number, wide: number): void;"""),
("""  let mouth: { at: Point; size: number } = { at: { x: 0, y: 0 }, size: 1 }; // the gate, where it is walked into""","""  let mouth: { at: Point; size: number; wide: number } = { at: { x: 0, y: 0 }, size: 1, wide: 1 }; // the gate, where it is walked into"""),
("""    if (b.way === 'gate') return { x: now.door[0] + figure.root.x * near, y: now.door[1] + (figure.root.y + 1.5) * near };""","""    if (b.way === 'gate') return { x: now.door[0] + figure.root.x * near * now.wide, y: now.door[1] + (figure.root.y + 1.5) * near };"""),
("""    if (b.way === 'gate') return { x: now.door[0] + p.x * near, y: now.door[1] + p.y * near };""","""    if (b.way === 'gate') return { x: now.door[0] + p.x * near * now.wide, y: now.door[1] + p.y * near };"""),
("""      mouth = { at: flame, size: (how.gate?.metre ?? GATE_PIXELS) / GATE_PIXELS };""","""      mouth = { at: flame, size: (how.gate?.metre ?? GATE_PIXELS) / GATE_PIXELS, wide: how.gate?.wide ?? 1 };"""),
("""    mouth: (at, metre) => void (mouth = { at: { x: at[0], y: at[1] }, size: Math.max(metre / GATE_PIXELS, 0.05) }),""","""    mouth: (at, metre, wide) => void (mouth = { at: { x: at[0], y: at[1] }, size: Math.max(metre / GATE_PIXELS, 0.05), wide }),"""),
("""        now.flare = now.calm ? 0 : 1 - smooth(SETTLES[0], SETTLES[1], waits);
      } else [now.door, now.flare] = [[0, 0, 1, 0], 0];""","""        now.wide = now.calm ? 1 : Math.max(0.06, mouth.wide + (1 - mouth.wide) * smooth(0, TURNS, waits)); // (walked into from aside, it turns to face us)
        now.flare = now.calm ? 0 : clamp(c / (b.gate?.walk ?? 1)) * (1 - smooth(SETTLES[0], SETTLES[1], waits));
      } else [now.door, now.wide, now.flare] = [[0, 0, 1, 0], 1, 0];"""),
("""const FAR = 0.62;
""","""const FAR = 0.62;
const TURNS = 0.6;
"""),
])
# --- the water draws it so, its edge never still
sub('src/render/deep/water.ts', [
("""uniform sampler2D light, land, edge; uniform float rows, gain, dusk, sunk, t, landed, flare;""","""uniform sampler2D light, land, edge; uniform float rows, gain, dusk, sunk, t, landed, flare, wide;"""),
("""/** Metres inside the gate's opening (below 0: outside it) at \\`q\\`, in its own pixels about its middle. */
float inside(vec2 q){ return textureLod(edge,(vec2(q.x,-q.y)/${F(GATE_PIXELS)}+vec2(0.,${F(GATE_MIDDLE)})-field.xy)*field.zw,0.).r*2.5-.5; }""","""float soft(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); uint n=uint(i.x+512.)*613u+uint(i.y+4096.)*1877u; return mix(mix(h(n),h(n+613u),f.x),mix(h(n+1877u),h(n+2490u),f.x),f.y); }
/** Metres inside the gate's opening (below 0: outside it) at \\`q\\`, in its own pixels about its middle. Its edge frays, as its window's does: tongues of the light lick out of it, and are never still. */
float inside(vec2 q){
  vec2 m=vec2(q.x,-q.y)/${F(GATE_PIXELS)}; float d=textureLod(edge,(m+vec2(0.,${F(GATE_MIDDLE)})-field.xy)*field.zw,0.).r*2.5-.5;
  return d+(soft(m*3.1+vec2(0.,-t*.9))-.5)*.20+(soft(m*8.+vec2(t*.7,-t*.8))-.5)*.10;
}"""),
("""float beyond(vec2 p,float in_){
  vec2 q=(p-door.xy)/door.z;""","""float beyond(vec2 p,float in_){
  vec2 q=(p-door.xy)/door.z/vec2(wide,1.);"""),
("""vec3 there(vec2 p,float in_){
  vec2 q=(p-door.xy)/door.z, u=(p-door.xy)/(${F(LAND[0])}*pow(door.z,${F(LAND[1])})); u.x/=${F(FAR_VIEW.aspect)};""","""vec3 there(vec2 p,float in_){
  vec2 q=(p-door.xy)/door.z/vec2(wide,1.), u=(p-door.xy)/vec2(wide,1.)/(${F(LAND[0])}*pow(door.z,${F(LAND[1])})); u.x/=${F(FAR_VIEW.aspect)};"""),
("""    float in_=inside((p-door.xy)/door.z), open=""","""    float in_=inside((p-door.xy)/door.z/vec2(wide,1.)), open="""),
])
# --- the window's own pixels let the light behind them through, where they are
sub('src/render/shaders/passage.ts', [
("""uniform float uTall;  // and how high (m)
""","""uniform float uTall;  // and how high (m)
uniform vec2 uPane;   // which way the gate looks that is walked into (0: there is none): its window, about the heart
"""),
("""  float bright = smoothstep(0.42, 0.9, max(c.r, max(c.g, c.b)));
""","""  bool pane = dot(uPane, uPane) > 0.0 && abs(dot(from.xz, uPane)) < 0.12 && far < 3.6; // (the investigator, and its frame, stand out before it or behind)
  if (pane) { // its light is there already, in the water behind (render/deep/water.ts): it lets that through, and nothing of it flies
    gl_FragColor = vec4(0.70 + 0.22 * bayer(px), 0.0, 0.0, 0.0);
    return;
  }
  float bright = smoothstep(0.42, 0.9, max(c.r, max(c.g, c.b)));
"""),
("""  gl_FragDepth = min(texelFetch(tDepth, px, 0).r, 0.99999);
  {
""","""  gl_FragDepth = min(texelFetch(tDepth, px, 0).r, 0.99999);
  if (w.a > 0.5) {
"""),
("""  bool sky = w.b <= 0.0;
""","""  if (w.a < 0.5) a = 0.0; // (a gate's window)
  bool sky = w.b <= 0.0;
"""),
])
sub('src/render/passage.ts', [
("""  readonly who?: Body | null;""","""  readonly who?: Body | null;
  /** Which way the gate looks that is walked into, whose middle is the heart: its window lets the water's light through, where all else flies. */
  readonly pane?: { readonly x: number; readonly z: number };"""),
("""uWho: { value: new THREE.Vector4() }, uTall: { value: 1 } };""","""uWho: { value: new THREE.Vector4() }, uTall: { value: 1 }, uPane: { value: new THREE.Vector2() } };"""),
("""      order.uTall.value = s.who?.tall ?? 1;
""","""      order.uTall.value = s.who?.tall ?? 1;
      order.uPane.value.set(s.pane?.x ?? 0, s.pane?.z ?? 0);
"""),
])
sub('src/data/passage.ts', [
("""{ travel: 0.08, gate: 0.2, death: 0.42, dream: 0.1 };""","""{ travel: 0.08, gate: 0.5, death: 0.42, dream: 0.1 };"""),
("""/** Seconds after it that the place's name begins to come: once the lantern's flame, on its way to the sign's root, is past where that stands. */""","""/** Seconds after it that the place's name begins to come: once the lantern's flame, on its way to the sign's root, is past where that stands, and a gate has gone on before us and is no longer in its light. */"""),
])
