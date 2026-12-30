import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:110])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
# the water's gate: its window's own light, not a slab of white
sub('src/render/deep/water.ts', [
("import { FAR_VIEW } from '../../data/portalTuning';","import { FAR_VIEW, PORTAL } from '../../data/portalTuning';"),
("""${RAMP}
float bayer(ivec2 p){ int x=p.x&7""","""${RAMP}
${HASH}
float bayer(ivec2 p){ int x=p.x&7"""),
("""float th_(vec2 q){ return atan(q.y,q.x); }
""","""/** Where the gate's light comes from, in its own pixels about its middle; and its rays, which stream out from there, as its window in the world has them (render/shaders/portal.ts): the one goes over into the other. */
const vec2 HEART=vec2(0.,${F((GATE_MIDDLE - PORTAL.heart) * GATE_PIXELS)});
float ray_(float i,float j){ return h(uint(mod(i,94.))*613u+uint(j+4096.)*1877u); }
float rays(vec2 q){
  float a=(atan(q.y,q.x)/6.28318530718+.5)*94., b=t*1.4-length(q)*${F(1.2 / GATE_PIXELS)}, i=floor(a), j=floor(b), f=a-i, g=b-j;
  f=f*f*(3.-2.*f); g=g*g*(3.-2.*g);
  return pow(mix(mix(ray_(i,j),ray_(i+1.,j),f),mix(ray_(i,j+1.),ray_(i+1.,j+1.),f),g),3.);
}
"""),
("""  vec2 q=(p-door.xy)/door.z; float d=length(q*vec2(1.,.82)), th=atan(q.y,q.x), ray=pow(.5+.5*sin(th*11.+t*.35)*sin(th*7.-t*.27+1.),2.);
  return (1.-smoothstep(-.03,.03,in_))*(.34*exp(-d/44.)*(.35+.9*ray)+.06*exp(-d/130.));""","""  vec2 q=(p-door.xy)/door.z; float d=length(q*vec2(1.,.82)), th=atan(q.y,q.x), ray=pow(.5+.5*sin(th*11.+t*.35)*sin(th*7.-t*.27+1.),2.);
  return (1.-smoothstep(-.03,.03,in_))*(.34*exp(-d/44.)*(.35+.9*mix(ray,1.7*rays(q-HEART),flare))+.06*exp(-d/130.));"""),
("""/** The land beyond it, as its window shows it; where there is no picture of it (yet), its mist; and as one walks into it nothing but its light (flare), as the gate itself has it by then (render/shaders/portal.ts). */""","""/** The land beyond it, as its window shows it; where there is no picture of it (yet), its mist; and over that the light one walks into (flare). */"""),
("""  float ray=pow(.5+.5*sin(th_(q)*9.+t*.5)*sin(th_(q)*14.-t*.4+2.),1.6), r=length(q*vec2(1.,.8))/40.;
  return mix(seen,burn(tint.rgb,clamp(1.12-.52*r+.2*ray*min(1.,r*2.),.5,1.)),flare*smoothstep(1.35,.75,r+1.-flare));""","""  float r=length(q-HEART)/${F(GATE_PIXELS)}, s=flare*1.4;
  return seen+255.*(tint.rgb*s*(exp(-r*r*(3.-1.8*min(s,1.)))*1.7+rays(q-HEART)*1.2*smoothstep(.1,.9,r))+s*s*exp(-r*r*2.2)*.8);"""),
])
# the investigator goes last, and as one
sub('src/render/shaders/passage.ts', [
("""uniform float uSeed;

float hash3""","""uniform float uSeed;
uniform vec4 uWho;    // where the investigator stands, and how far about there is theirs (0: they go with the rest)
uniform float uTall;  // and how high (m)

float hash3"""),
("""  m += uHold.x * bright * (uHold.x > 0.0 ? 1.0 - m : m);
""","""  if (uWho.w > 0.0 && !sky) { // the investigator goes last, and as one: from the hands and the hat inward
    vec3 at = from + uHeart - uWho.xyz;
    float is = smoothstep(uWho.w, uWho.w * 0.8, length(at.xz)) * smoothstep(0.02, 0.10, at.y) * smoothstep(uTall + 0.2, uTall, at.y);
    float out_ = length(vec3(at.x, (at.y - uTall * 0.55) * 0.8, at.z)) / uTall + (noise(at * 6.0) - 0.5) * 0.12;
    m = mix(m, max(m, 0.80 + 0.18 * clamp(1.0 - out_ * 1.7, 0.0, 1.0)), is);
  }
  m += uHold.x * bright * (uHold.x > 0.0 ? 1.0 - m : m);
"""),
("""  if (uLight.r + uLight.g + uLight.b > 0.0) lit = mix(lit, uLight * (0.2 + shine * 1.25), 0.7);
""","""  if (uLight.r + uLight.g + uLight.b > 0.0) lit = mix(lit, uLight * (0.42 + shine * 1.15), 0.8); // (it flies through the light of a gate, and is never darker than that)
"""),
])
sub('src/render/passage.ts', [
("""  readonly light?: readonly [number, number, number];
  readonly seed: number;""","""  readonly light?: readonly [number, number, number];
  /** Who goes last, and is there first: the investigator (nobody: whoever is there goes with the rest). */
  readonly who?: Body | null;
  readonly seed: number;"""),
("""export interface Passage {""","""/** Where one stands (the soles), and how far about there, and how high, is theirs (m). */
export interface Body {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly around: number;
  readonly tall: number;
}

export interface Passage {"""),
("""uHold: { value: new THREE.Vector2() }, uSeed: { value: 0 } };""","""uHold: { value: new THREE.Vector2() }, uSeed: { value: 0 }, uWho: { value: new THREE.Vector4() }, uTall: { value: 1 } };"""),
("""      order.uSeed.value = s.seed;
""","""      order.uSeed.value = s.seed;
      order.uWho.value.set(s.who?.x ?? 0, s.who?.y ?? 0, s.who?.z ?? 0, s.who?.around ?? 0);
      order.uTall.value = s.who?.tall ?? 1;
"""),
])
sub('src/render/sight.ts', [
("import type { Passage } from './passage';","import type { Body, Passage } from './passage';"),
("""  /** Whether the camera is under a roof. */""","""  /** Where the investigator stands, with what carries them. */
  who(): Body;
  /** Whether the camera is under a roof. */"""),
("""/** `flame`: where the lantern hangs now; `stress`: 0..1. */
export function createSight(passage: Pick<Passage, 'stand'>, camera: THREE.PerspectiveCamera, flame: () => Spot, stress: () => number): Sight {""","""/** The investigator's share of the picture on foot, and in a saddle (m). */
const ON_FOOT = { around: 0.8, tall: 2.05 } as const;
const MOUNTED = { around: 1.7, tall: 3.1 } as const;

/** `flame`: where the lantern hangs now; `stands`: where the investigator does, and whether something carries them; `stress`: 0..1. */
export function createSight(passage: Pick<Passage, 'stand'>, camera: THREE.PerspectiveCamera, flame: () => Spot, stands: () => { readonly at: Spot; readonly rides: boolean }, stress: () => number): Sight {"""),
("""    roofed: () => roofedAt(camera.position.x, camera.position.z),""","""    who() {
      const { at, rides } = stands();
      return { x: at.x, y: at.y, z: at.z, ...(rides ? MOUNTED : ON_FOOT) };
    },
    roofed: () => roofedAt(camera.position.x, camera.position.z),"""),
])
sub('src/main.ts', [
("""() => worldUniforms.uFlamePos.value, () => Math.min(1 - game.mind.sanity / 100, settings.fxCap)));""","""() => worldUniforms.uFlamePos.value, () => ({ at: game.ecs.c.transform.get(game.player.id)!.pos, rides: !!game.player.mount.active }), () => Math.min(1 - game.mind.sanity / 100, settings.fxCap)));"""),
])
sub('src/ui/veil.ts', [
("""    return { look, go: 1, at: t, long, heart, eye, light: how.light, seed, calm: reducedMotion() };""","""    return { look, go: 1, at: t, long, heart, eye, light: how.light, who: way() === 'death' ? null : sight?.who(), seed, calm: reducedMotion() }; // (who has fallen goes as the ground does they lie on)"""),
("""return show({ look, go: -1, at: t, long: OPENS_IN, heart, eye, light: how.light, seed, calm: reducedMotion() });""","""return show({ look, go: -1, at: t, long: OPENS_IN, heart, eye, light: how.light, who: sight?.who(), seed, calm: reducedMotion() });"""),
])
# a gate's lights stand clear of its own bright edge
sub('src/render/deep/between.ts', [
("""/** Points of the thread between two lights of a gate's edge, which stand farther apart than the sign's. */
const EDGE = 4;""","""/** Points of the thread between two lights of a gate's edge, which stand farther apart than the sign's; how bright it is, and they are, beside the light that comes out of it. */
const EDGE = { points: 4, bright: 0.62, stands: 1.12 } as const;"""),
("""    const [prior, points] = [figure.before[i]!, b.way === 'gate' ? EDGE : THREAD.points];""","""    const [prior, { points, bright }] = [figure.before[i]!, b.way === 'gate' ? EDGE : THREAD];"""),
("""      put(i, n, p.x, p.y, strong * THREAD.bright);""","""      put(i, n, p.x, p.y, strong * bright);"""),
("""      const glimmer = now.calm ? STANDS : STANDS + 0.08""","""      const stands = b.way === 'gate' ? EDGE.stands : STANDS;
      const glimmer = now.calm ? stands : stands + 0.08"""),
])
