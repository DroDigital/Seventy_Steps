import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:120])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
sub('src/render/deep/water.ts', [
("""import { GATE_MIDDLE, GATE_PIXELS, STAIR } from './figures';""","""import { TONE_GLSL } from '../shaders/tone';
import { GATE_MIDDLE, GATE_PIXELS, STAIR } from './figures';"""),
("""${RAMP}
${HASH}
float bayer(ivec2 p){ int x=p.x&7""","""${RAMP}
${HASH}
${TONE_GLSL}
float bayer(ivec2 p){ int x=p.x&7"""),
("""  vec2 m=vec2(q.x,-q.y)/${F(GATE_PIXELS)}; float d=textureLod(edge,(m+vec2(0.,${F(GATE_MIDDLE)})-field.xy)*field.zw,0.).r*2.5-.5;
  return d+(soft""","""  vec2 m=vec2(q.x,-q.y)/${F(GATE_PIXELS)}, at=(m+vec2(0.,${F(GATE_MIDDLE)})-field.xy)*field.zw;
  float d=textureLod(edge,at,0.).r*2.5-.5-length(max(abs(at-.5)-.5,0.)/field.zw);
  return d+(soft"""),
("""  vec2 at=clamp(u+.5,.004,.996); vec3 far=textureLod(land,vec2(at.x,at.y*2./3.),0.).rgb*255.;
  vec3 seen=mix(mist,far*(.72-.25*rim),landed)+255.*lip*(.34*rim+(.8+.5*flare)*exp(-max(in_,0.)*door.z*9.));""","""  vec2 at=clamp(u+.5,.004,.996); vec3 far=textureLod(land,vec2(at.x,at.y*2./3.),0.).rgb;
  vec3 seen=mix(mist/255.,far*mix(.72,1.1,flare)*(1.-.3*rim),landed)+lip*(.34*rim+(.8+.5*flare)*exp(-max(in_,0.)*door.z*9.));"""),
("""  return seen+255.*(tint.rgb*s*(exp(-r*r*(3.-1.8*min(s,1.)))*1.7+rays(q-HEART)*1.2*smoothstep(.1,.9,r))+s*s*exp(-r*r*2.2)*.8);""","""  return 255.*toneMap(seen+tint.rgb*s*(exp(-r*r*(3.-1.8*min(s,1.)))*1.5+.3*exp(-r*r*.3)+rays(q-HEART)*smoothstep(.1,.9,r))+s*s*exp(-r*r*2.2)*.8);   // (and it glares, as all that is bright does in the game's picture)"""),
])
sub('src/data/passage.ts', [
("""export type WayId = 'travel' | 'gate' | 'death' | 'dream';
""","""import { LOOKS } from './looks';

export type WayId = 'travel' | 'gate' | 'death' | 'dream';
"""),
("""/** Under a roof nothing is far off""","""/** The light that a journey through a gate into `region` lies in (0..1 a channel): that realm's lamps, with something of its first accent, and dark in no colour. */
export const gateLight = (region = ''): readonly [number, number, number] => {
  const { grade, accents } = LOOKS[region] ?? LOOKS.hub;
  const at = (k: 0 | 1 | 2): number => Math.min(1, grade[3][k] * 0.7 + accents[0][k] * 0.3 + 0.08);
  return [at(0), at(1), at(2)];
};

/** Under a roof nothing is far off"""),
])
sub('src/ui/journeys.ts', [
("""    const look = LOOKS[twin?.region ?? ''] ?? LOOKS.hub;
    const light = [0, 1, 2].map((k) => Math.min(1, look.grade[3][k] * 0.7 + look.accents[0][k] * 0.3 + 0.08)) as [number, number, number];
""",""),
("""{ way: 'gate', gate, light, walk: frames / 60 }""","""{ way: 'gate', gate, light: gateLight(twin?.region), walk: frames / 60 }"""),
("""import { LOOKS } from '../data/looks';
import { CLOSES, LAST_FLIGHT } from '../data/passage';""","""import { CLOSES, gateLight, LAST_FLIGHT } from '../data/passage';"""),
])
sub('tools/veil_shots.page.js', [
("""import { CLOSES, LIGHTS_BEFORE, OPENS } from '../src/data/passage';""","""import { CLOSES, gateLight, LIGHTS_BEFORE, OPENS } from '../src/data/passage';"""),
("""      const [from, to] = [await load(name), await load(o.to ?? name)];
""","""      const [from, to] = [await load(name), await load(o.to ?? name)];
      if (o.way === 'gate') o.light ??= gateLight(to.region);
"""),
])
