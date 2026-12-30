/**
 * The black water before the menu and behind it (2026-12-28; docs/TITLE.md): its ground, the snow that sinks through it, and the last pass, which
 * lays all light over the ground in a short ramp of violets, dithered as the game's picture is. GLSL only; render/deep/picture.ts draws it.
 * All light is told in four: r how much violet light there is, g how far it leans to indigo (below 0) or orchid
 * (above), b what is taken from the ground (a body in the water stands dark before it), a how much of the light is the seventy's own.
 * Between two places (between.ts) two things are of a colour of their own, and are laid by the last pass itself: the lantern's flame, and the window of
 * a gate that is gone through (pane.ts), with the light it throws.
 */

import { ABYSS } from '../../data/abyss';
import { STAIR } from './figures';
import { SIGN_AT } from './seventy';

const vec = (c: readonly number[]): string => `vec3(${c.map((v) => v.toFixed(1)).join(',')})`;

/** A shader with something more in it, that not every picture has (`#ifdef`). Another program, and not an `if`: a processor that draws in a graphics card's place works out both sides of one, whichever is wanted. */
export const having = (what: string, shader: string): string => shader.replace('#version 300 es', `#version 300 es\n#define ${what}`);

export const QUAD = `#version 300 es
in vec2 at; out vec2 uv;
void main(){ uv=at*.5+.5; gl_Position=vec4(at,0.,1.); }`;

/** A number out of a number (0..1): what each point of light is, reckoned from its place in the row. */
export const HASH = `float h(uint n){ n=(n<<13)^n; n=n*(n*n*15731u+789221u)+1376312589u; return float(n&0x7fffffffu)/2147483647.; }`;

/** The game's violets, from none to nearly white (bytes). */
const VIOLETS = [
  [0, 0, 0], [7, 4, 22], [17, 8, 45], [31, 11, 70], [47, 13, 98], [64, 14, 125], [84, 16, 151], [106, 20, 174], [129, 45, 197], [152, 80, 216], [177, 122, 232], [204, 167, 243], [232, 214, 251],
] as const;
/**
 * `ramp(0..1)`: all its light in the deep is laid in them, and the world as it comes apart (render/shaders/passage.ts). Each step up is added as far as it is taken, for a processor that draws in a graphics card's
 * place takes six times as long to look them up in a list (2.6 ms a picture, 2026-12-30).
 */
export const RAMP = `vec3 ramp(float v){ v*=${VIOLETS.length - 1}.; return ${VIOLETS.slice(1).map((c, i) => `clamp(v-${i}.,0.,1.)*${vec(c.map((x, k) => x - VIOLETS[i]![k]!))}`).join('+')}; }`;

/** How much of the blue there is at `uv` (from the bottom left): all in the middle, none at the edges. The style that stands in for it says the same, as near as a style can (data/abyss.ts `ABYSS_GROUND`). */
const BLUE = `float blue(vec2 uv){ float b=smoothstep(.86,.02,length((uv-vec2(.5,.57+sunk*.36))*vec2(1.12,1.))); return b*b*(3.-2.*b); }   // (as we sink it is left above us)`;

const F = (v: number): string => v.toFixed(3);
/**
 * The last pass: all of it brought together (`gathered`: GLSL, thing.ts GATHER) and laid over the ground. And with what is seen between two places alone (BETWEEN), and is of a colour of its own: the lantern's
 * flame, a gate's window and its light, the colour that the seventy are lit in.
 */
export const last = (gathered: string): string => `#version 300 es
precision highp float; precision highp int;
in vec2 uv; out vec4 o;
uniform float rows, gain, dusk, sunk;
${gathered}
${RAMP}
float bayer(ivec2 p){ int x=p.x^p.y, y=p.y; return (float((x&1)<<5|(y&1)<<4|(x&2)<<2|(y&2)<<1|(x&4)>>1|(y&4)>>2)+.5)/64.; }
vec3 lean_(vec3 c,float h){ vec3 cold=c*vec3(.40,1.12,1.16)+vec3(0.,c.b*.17,0.), warm=c*vec3(1.30,.92,.93)+vec3(c.b*.05,0.,0.); return h<0.?mix(c,cold,-h):mix(c,warm,h); }
${BLUE}
#ifdef BETWEEN
uniform sampler2D pane; uniform vec2 door; uniform vec4 flame, tint; uniform vec3 glow;
/** A light of colour \`c\`, as strong as \`v\` (0..1): deep in its own colour, then it, then nearly white. */
vec3 burn(vec3 c,float v){ v=clamp(v,0.,1.); return 255.*(v<.34?c*c*.6*(v/.34):v<.72?mix(c*c*.6,c,(v-.34)/.38):mix(c,mix(c,vec3(1.,.98,.92),.85),(v-.72)/.28)); }
float halo(vec2 p){ float d=length(p-flame.xy)/flame.w; return .34*exp(-d*d/90.)+.17*exp(-d/24.); }
float fire(vec2 p){ vec2 q=(p-flame.xy)/flame.w; vec2 k=vec2(q.x*(1.+max(0.,-q.y)*.16),q.y<0.?q.y*.52:q.y*1.25); return 1.05*exp(-dot(k,k)/3.2)+halo(p); }
#endif
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy); ivec2 at=ivec2(px.x,int(rows)-1-px.y); float d=bayer(at);
  vec4 l=gathered(px);
#ifdef BETWEEN
  vec2 p=vec2(at)+.5; vec4 gate=door.x>0.?texelFetch(pane,px,0):vec4(0.);        // (a gate's window where its alpha is 1; about it, in red, the light it throws into the water)
  if(gate.a>.5) l.r*=mix(1.,l.a,door.x);                                             // (nothing that drifts in the water is seen before the land beyond)
#endif
  vec3 ground=mix(${vec(ABYSS.edge)},${vec(ABYSS.heart)},blue(uv)*(1.-dusk));
  ground*=(1.-clamp(l.b,0.,1.))*(1.-dusk*dusk);
  float v=floor(l.r*gain*26.+d)/26.;
  vec3 c=lean_(ramp(v),l.g);
#ifdef BETWEEN
  if(tint.a>0.) c=mix(c,burn(tint.rgb,v),l.a*tint.a);
  if(flame.z>0.) c=mix(c,burn(glow,v),min(1.,flame.z*halo(p)*2.4))+burn(glow,floor(flame.z*fire(p)*gain*26.+d)/26.);   // (what is near it is seen in its light)
  if(gate.a>.5) ground=mix(ground,gate.rgb*255.,door.x);
  else if(door.x>0.) c=mix(c,burn(tint.rgb,min(1.,v*1.7)),min(1.,door.x*gate.r*3.)*door.y)+burn(tint.rgb,floor(door.x*gate.r*gain*26.+d)/26.);   // (the snow about it is seen in its light)
#endif
  o=vec4(floor((ground+c)/2.+d)*2./255.,1.);
}`;

/** Nine taps of a soft blur along `step_`, and how much each of them counts for. */
const TAPS = Array.from({ length: 9 }, (_, i) => Math.exp(-((i - 4) ** 2) * 0.12));
const COUNTED = TAPS.reduce((sum, g) => sum + g);
export const SOFTEN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D from; uniform vec2 step_;
void main(){ o=${TAPS.map((g, i) => `texture(from,uv+step_*${(i - 4).toFixed(1)})*${(g / COUNTED).toFixed(7)}`).join('+')}; }`;

/** The far glow, laid into the near one (which is made so much weaker meanwhile: `NEAR`), so that the last pass has one sheet of them to look at and not two. */
export const FARTHER = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D from; void main(){ o=vec4(texture(from,uv).rg*vec2(1.15,1.05),0.,0.); }`;
export const NEAR = [0.55, 0.55, 1, 1] as const;

/**
 * The snow: what sinks through deep water for ever. Far flakes sink once in the loop, near ones twice, each with its own drift and glimmer. What
 * hangs behind the thing is hidden by it (`body`, as far as `hid`), so that it is seen before any light of it is; and what light it throws into the water
 * (`wide`) every flake takes; and every beat of its heart goes out through the water as a front of light, in which they flare up as it comes by them (`front`: from where, how
 * far out it is, how strong). When we sink (`sunk`, in screens, at `speed`)
 * it streams up past us, and each flake is a line drawn out along its way (`streaks`): a pair of corners to a flake, the second its tail, and four
 * times over, once more a screen higher for the tail of one that has just gone by, and twice as wide for those nearest us. On the way through a gate
 * it comes toward us instead (`onward`): how far we have gone, how fast, and whether we do.
 */
export const SNOW = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D body, wide; uniform float t, loop_, sunk, speed, dark, hid, rows, aspect; uniform bool streaks; uniform vec3 onward; uniform vec4 front;
const float TAU=6.28318530718;
${HASH}
out vec2 l;
void main(){
  uint i=uint(streaks?gl_VertexID>>1:gl_VertexID)*6u+11u; float k=t/loop_, way=streaks?float(gl_VertexID&1):0.;
  if(onward.z>.5){
    float w=fract(h(i)-onward.x*.22), near=mix(.14,4.2,w), z=near+way*onward.y*.055;
    vec2 q=(vec2(h(i+1u),h(i+2u))*2.-1.)*4.4, p=q/z+vec2(0.,${F(1 - 2 * SIGN_AT)}), a=q/near, b=q/(near+onward.y*.055);
    float live=h(i+5u), len=max(1.,length((a-b)*vec2(aspect,1.))*rows*.5);
    float cube=live*live*live, shine=(.03+.34*cube*cube*live)/pow(near,.55)*smoothstep(1.,.82,w)*(1.+.5*onward.y)/sqrt(len)*(1.-.85*way);
    p+=vec2(float(gl_InstanceID>>1)*2./(rows*aspect)+(len<1.5?way*2./(rows*aspect):0.),0.);
    if((gl_InstanceID&1)==1||gl_InstanceID>1&&near>.8) p=vec2(9.);
    gl_PointSize=near<.8?2.:1.; l=vec2(shine,0.); gl_Position=vec4(p,0.,1.); return;
  }
  float z=mix(.75,4.2,pow(h(i),.62)), falls=z<1.5?2.:1., long_=streaks?speed*.085/z:0.;
  float head=fract(h(i+2u)-k*falls+sunk*1.7/z), y=head+float(gl_InstanceID&1)-long_*way;
  vec2 p=vec2(h(i+1u),y)*2.-1.; float ph=h(i+3u)*TAU, turn=h(i+4u)<.5?1.:2.;
  p+=vec2(.022*sin(TAU*k*3.*turn+ph+p.y*2.),.012*cos(TAU*k*4.*turn+ph))/z*1.6; p*=1.05;
  float live=h(i+5u), l4=live*live*live*live, l5=l4*live, l10=l5*l5, glimmer=.5+.5*sin(TAU*k*(11.+floor(h(i+3u)*9.))+ph*3.);
  float fast=min(1.,speed);
  float shine=(.022+mix(.20*l4*l5*glimmer,.38*l10*l10,fast))/pow(z,.6)*mix(1.,2.1,dark);   // (before the thing's own lights are on, the eye is wider)
  if(z>2.1) shine*=1.-min(1.,textureLod(body,p*.5+.5,0.).b*hid);
  shine+=textureLod(wide,p*.5+.5,0.).r*(.18+1.6*l5)/pow(z,.7);
  float by=(length(p*vec2(aspect,1.)-front.xy)-front.z)/(.05+.13*front.z); shine+=front.w*exp(-by*by*(by>0.?9.:1.))*(.07+1.1*l4)/pow(z,.6);   // (sharp before it, and it dies away behind it)
  float broad=z<.95?2.:1.; gl_PointSize=broad; if(z<.95) shine*=.6;
  shine*=(mix(1.,1.7,fast)+.25*max(0.,speed-1.))*(1.-.9*way*fast)/sqrt(1.+126.*long_);   // (the longer it is drawn out, the thinner; but it is to be seen at any speed)
  if(streaks){
    p+=vec2(float(gl_InstanceID>>1)*2./(rows*aspect),(1.-2.*way)*max(0.,broad-long_*rows)/rows);   // (as long as it is wide, at the least)
    if((gl_InstanceID&1)==1&&head>long_+.05||gl_InstanceID>1&&broad<2.) p=vec2(9.);
  }
  l=vec2(shine,0.);
  gl_Position=vec4(p,0.,1.);
}`;

/** The seventy lights (render/deep/seventy.ts): x and y in the picture's own pixels from its top left, how bright, how large. Kept apart (g), for the words' quiet does not dim them. */
export const LIGHTS = `#version 300 es
precision highp float; in vec4 one; uniform vec2 size; out vec2 l;
void main(){ gl_Position=vec4(floor(one.x)/size.x*2.-1.+1./size.x,1.-floor(one.y)/size.y*2.-1./size.y,0.,1.); gl_PointSize=one.w; l=vec2(0.,one.z); }`;

/** What there is of light, a quarter as large, to be softened into its glow: the thing's (r, and g by how warm it is), what it hides (b), and the seventy's own (a). */
export const DOWN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D body, points; uniform vec2 step_;
vec4 at(vec2 d){ return vec4(texture(body,uv+d*step_).rgb,texture(points,uv+d*step_).g); }
void main(){ o=.25*(at(vec2(-1.,-1.))+at(vec2(1.,-1.))+at(vec2(-1.,1.))+at(vec2(1.,1.))); }`;

export const POINT = `#version 300 es
precision highp float; in vec2 l; out vec4 o; void main(){ o=vec4(l,0.,1.); }`;

/**
 * The seventy steps, looked down on: a stair that winds down a well, each turn of it as much smaller than the last as that was than the one before it,
 * so that one could sink through it for ever. a what light there is on the stone (kept apart from what shines of itself: stone has no glow about it), b how much of the water it hides. Of every tread what the
 * turn over it leaves free is seen. `stair`: how many turns down it we are, how far it has turned, how many of its steps are lit, how strong all of it is.
 */
export const STEPS = `#version 300 es
precision highp float; precision highp int;
in vec2 uv; out vec4 o;
uniform vec4 stair; uniform float rows, aspect, t;
${HASH}
const float TAU=6.28318530718, N=${F(STAIR.turn)}, FIRST=${F(STAIR.first)}, Q=${F(Math.log(STAIR.shrinks))};
void main(){
  vec2 p=vec2((uv.x-.5)*aspect*rows,(${F(1 - SIGN_AT)}-uv.y)*rows); float r=max(length(p),.5);
  float th=fract(atan(p.y,p.x)/TAU-stair.y)*N, sector=floor(th), part=th-sector, u=log(r/FIRST)/Q-stair.x;
  float n=sector+N*ceil((-N*u-sector)/N), v=u+n/N, size=exp(Q*(stair.x-n/N)), edge=FIRST*size;   // the highest tread that reaches in as far as this
  if(n<-30.||n>69.5){ o=vec4(0.); return; }
  float across=TAU*r/N, lip=(1.-part)*across, drop=part*across, in_=r-edge;                          // pixels to its lower edge, from the step over it, from the well
  uint id=uint(n+40.)*13u+5u; float lit=smoothstep(n-.4,n+1.2,stair.z), old=h(id);
  float fine=max(1.,floor(size*2.2)), hewn=0.;                                                          // its stone, hewn and trodden: as fine as the picture has room for
  for(float k=1.;k<2.5;k++){ vec2 c=floor(vec2(v*13.,part*11.)*k*fine); hewn+=h(uint(c.x+7.)*37u+uint(c.y+3.)*113u+id*uint(k*7.))/(k*1.5); }
  float shade=smoothstep(1.02,.30,v)*mix(.35,1.,smoothstep(0.,.34*across,drop));
  vec2 aside=vec2((part-.55)*2.3,(v-.23)*4.2); float near=exp(-dot(aside,aside));
  float tread=(.045+.05*old+lit*(.10+.66*near))*shade*mix(.78,1.14,hewn);
  float lines=(smoothstep(1.5,.4,lip)*(1.-.5*v)+smoothstep(1.6,.4,in_))*shade*(.12+.66*lit);
  float far=smoothstep(.02,.34,size)*smoothstep(4.6,1.9,size);
  o=vec4(0.,0.,min(1.,.9*stair.w),(tread+lines)*mix(.42,1.,far)*stair.w);
}`;
