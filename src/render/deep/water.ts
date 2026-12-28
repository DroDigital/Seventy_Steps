/**
 * The black water before the menu and behind it (2026-12-28; docs/TITLE.md): its ground, the snow that sinks through it, and the last pass, which
 * lays all light over the ground in a short ramp of violets, dithered as the game's picture is. GLSL only; render/deep/picture.ts draws it.
 * Everything is drawn into a buffer of light first: r how much violet light there is, g how far it leans to indigo (below 0) or orchid
 * (above), b what is taken from the ground (a body in the water stands dark before it).
 */

import { ABYSS } from '../../data/abyss';

const vec = (c: readonly number[]): string => `vec3(${c.map((v) => v.toFixed(1)).join(',')})`;

export const QUAD = `#version 300 es
in vec2 at; out vec2 uv;
void main(){ uv=at*.5+.5; gl_Position=vec4(at,0.,1.); }`;

/** A number out of a number (0..1): what each point of light is, reckoned from its place in the row. */
export const HASH = `float h(uint n){ n=(n<<13)^n; n=n*(n*n*15731u+789221u)+1376312589u; return float(n&0x7fffffffu)/2147483647.; }`;

/** How much of the blue there is at `uv` (from the bottom left): all in the middle, none at the edges. The style that stands in for it says the same, as near as a style can (data/abyss.ts `ABYSS_GROUND`). */
const BODY = `float body(vec2 uv){ float b=smoothstep(.86,.02,length((uv-vec2(.5,.57+sunk*.36))*vec2(1.12,1.))); return b*b*(3.-2.*b); }   // (as we sink it is left above us)`;

export const LAST = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D light; uniform float rows, gain, dusk, sunk;
const int N=13;
const vec3 RAMP[N]=vec3[N](
  vec3(0.,0.,0.),vec3(7.,4.,22.),vec3(17.,8.,45.),vec3(31.,11.,70.),vec3(47.,13.,98.),vec3(64.,14.,125.),vec3(84.,16.,151.),
  vec3(106.,20.,174.),vec3(129.,45.,197.),vec3(152.,80.,216.),vec3(177.,122.,232.),vec3(204.,167.,243.),vec3(232.,214.,251.));
float bayer(ivec2 p){ int x=p.x&7, y=p.y&7, v=0; for(int i=0;i<3;i++){ int a=(x>>(2-i))&1, b=(y>>(2-i))&1; v|=((a^b)<<(2*i+1))|(b<<(2*i)); } return (float(v)+.5)/64.; }
vec3 lean_(vec3 c,float h){ vec3 cold=c*vec3(.52,1.05,1.16)+vec3(0.,c.b*.10,0.), warm=c*vec3(1.30,.92,.93)+vec3(c.b*.05,0.,0.); return h<0.?mix(c,cold,-h):mix(c,warm,h); }
vec3 ramp(float v){ v=clamp(v,0.,1.)*float(N-1); int i=int(min(floor(v),float(N-2))); return mix(RAMP[i],RAMP[i+1],v-float(i)); }
${BODY}
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy); float d=bayer(ivec2(px.x,int(rows)-1-px.y));
  vec4 l=texelFetch(light,px,0);
  vec3 ground=mix(${vec(ABYSS.edge)},${vec(ABYSS.heart)},body(uv)*(1.-dusk));
  ground*=(1.-clamp(l.b,0.,1.))*(1.-dusk*dusk);
  float v=floor(l.r*gain*26.+d)/26.;
  vec3 c=floor((ground+lean_(ramp(v),l.g))/2.+d)*2.;
  o=vec4(c/255.,1.);
}`;

/** Nine taps of a soft blur along `step_`. */
export const SOFTEN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D from; uniform vec2 step_;
void main(){ vec4 s=vec4(0.); float w=0.; for(int i=-4;i<=4;i++){ float g=exp(-float(i*i)*.12); s+=texture(from,uv+step_*float(i))*g; w+=g; } o=s/w; }`;

/**
 * The snow: what sinks through deep water for ever. Far flakes sink once in the loop, near ones twice, each with its own drift and glimmer. What
 * hangs behind the thing (`hull`) is hidden by it, so that it is seen before any light of it is. When we sink (`sunk`, in screens, at `speed`)
 * it streams up past us, and each flake is a line drawn out along its way (`streaks`): a pair of corners to a flake, the second its tail, and four
 * times over, once more a screen higher for the tail of one that has just gone by, and twice as wide for those nearest us.
 */
export const SNOW = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D hull; uniform float t, loop_, sunk, speed, dark, rows, aspect; uniform bool streaks;
const float TAU=6.28318530718;
${HASH}
out vec2 l;
void main(){
  uint i=uint(streaks?gl_VertexID>>1:gl_VertexID)*6u+11u; float k=t/loop_, way=streaks?float(gl_VertexID&1):0.;
  float z=mix(.75,4.2,pow(h(i),.62)), falls=z<1.5?2.:1., long_=streaks?speed*.085/z:0.;
  float head=fract(h(i+2u)-k*falls+sunk*1.7/z), y=head+float(gl_InstanceID&1)-long_*way;
  vec2 p=vec2(h(i+1u),y)*2.-1.; float ph=h(i+3u)*TAU, turn=h(i+4u)<.5?1.:2.;
  p+=vec2(.022*sin(TAU*k*3.*turn+ph+p.y*2.),.012*cos(TAU*k*4.*turn+ph))/z*1.6; p*=1.05;
  float live=h(i+5u), glimmer=.5+.5*sin(TAU*k*(11.+floor(h(i+3u)*9.))+ph*3.);
  float fast=min(1.,speed);
  float shine=(.022+mix(.20*pow(live,9.)*glimmer,.38*pow(live,20.),fast))/pow(z,.6)*mix(1.,2.1,dark);   // (before the thing's own lights are on, the eye is wider)
  if(z>2.1) shine*=1.-min(1.,textureLod(hull,p*.5+.5,0.).g*mix(1.35,2.2,dark));
  float wide=z<.95?2.:1.; gl_PointSize=wide; if(z<.95) shine*=.6;
  shine*=(mix(1.,1.7,fast)+.25*max(0.,speed-1.))*(1.-.9*way*fast)/sqrt(1.+126.*long_);   // (the longer it is drawn out, the thinner; but it is to be seen at any speed)
  if(streaks){
    p+=vec2(float(gl_InstanceID>>1)*2./(rows*aspect),(1.-2.*way)*max(0.,wide-long_*rows)/rows);   // (as long as it is wide, at the least)
    if((gl_InstanceID&1)==1&&head>long_+.05||gl_InstanceID>1&&wide<2.) p=vec2(9.);
  }
  l=vec2(shine,0.);
  gl_Position=vec4(p,0.,1.);
}`;

/** The seventy lights (render/deep/seventy.ts): x and y in the picture's own pixels from its top left, how bright, how large. Kept apart (g), for the words' quiet does not dim them. */
export const LIGHTS = `#version 300 es
precision highp float; in vec4 one; uniform vec2 size; out vec2 l;
void main(){ gl_Position=vec4(floor(one.x)/size.x*2.-1.+1./size.x,1.-floor(one.y)/size.y*2.-1./size.y,0.,1.); gl_PointSize=one.w; l=vec2(0.,one.z); }`;

/** The thing's shadow laid in with the points (b), to be softened as their glow is: unlit it is a dark in the water, not a shape with an edge. */
export const SHADE = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D hull; void main(){ o=vec4(0.,0.,min(1.,texture(hull,uv).g*1.5),0.); }`;

export const POINT = `#version 300 es
precision highp float; in vec2 l; out vec4 o; void main(){ o=vec4(l,0.,1.); }`;
