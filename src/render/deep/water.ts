/**
 * The black water before the menu and behind it (2026-12-28; docs/TITLE.md): its ground, the snow that sinks through it, and the last pass, which
 * lays all light over the ground in a short ramp of violets, dithered as the game's picture is. GLSL only; render/deep/picture.ts draws it.
 * Everything is drawn into a buffer of light first: r how much violet light there is, g how far it leans to indigo (below 0) or orchid
 * (above), b what is taken from the ground (a body in the water stands dark before it), a how much of the light is the seventy's own.
 * Between two places (between.ts) two things burn in a colour of their own, and are laid by the last pass itself: the lantern's flame, and the light in
 * a far gate's arch.
 */

import { ABYSS } from '../../data/abyss';
import { FAR_VIEW, PORTAL } from '../../data/portalTuning';
import { TONE_GLSL } from '../shaders/tone';
import { GATE_MIDDLE, GATE_PIXELS, STAIR } from './figures';
import { SIGN_AT } from './seventy';

const vec = (c: readonly number[]): string => `vec3(${c.map((v) => v.toFixed(1)).join(',')})`;

export const QUAD = `#version 300 es
in vec2 at; out vec2 uv;
void main(){ uv=at*.5+.5; gl_Position=vec4(at,0.,1.); }`;

/** A number out of a number (0..1): what each point of light is, reckoned from its place in the row. */
export const HASH = `float h(uint n){ n=(n<<13)^n; n=n*(n*n*15731u+789221u)+1376312589u; return float(n&0x7fffffffu)/2147483647.; }`;

/** The game's violets, from none to nearly white (bytes): `ramp(0..1)`. All its light in the deep is laid in them, and the world as it comes apart (render/shaders/passage.ts). */
export const RAMP = `const int N=13;
const vec3 RAMP[N]=vec3[N](
  vec3(0.,0.,0.),vec3(7.,4.,22.),vec3(17.,8.,45.),vec3(31.,11.,70.),vec3(47.,13.,98.),vec3(64.,14.,125.),vec3(84.,16.,151.),
  vec3(106.,20.,174.),vec3(129.,45.,197.),vec3(152.,80.,216.),vec3(177.,122.,232.),vec3(204.,167.,243.),vec3(232.,214.,251.));
vec3 ramp(float v){ v=clamp(v,0.,1.)*float(N-1); int i=int(min(floor(v),float(N-2))); return mix(RAMP[i],RAMP[i+1],v-float(i)); }`;

/** How much of the blue there is at `uv` (from the bottom left): all in the middle, none at the edges. The style that stands in for it says the same, as near as a style can (data/abyss.ts `ABYSS_GROUND`). */
const BODY = `float body(vec2 uv){ float b=smoothstep(.86,.02,length((uv-vec2(.5,.57+sunk*.36))*vec2(1.12,1.))); return b*b*(3.-2.*b); }   // (as we sink it is left above us)`;

const F = (v: number): string => v.toFixed(3);
/** The picture of the land beyond a gate (public/gates), as tall as this in the picture's pixels where the gate is as large as its own (`door` 1), and how it grows as that nears: less than the gate does, so that one sees ever more of it, and in the end as one would standing there. */
const LAND = [122, 0.686] as const;

export const LAST = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D light, land, edge; uniform float rows, gain, dusk, sunk, t, landed, flare, wide; uniform vec4 flame, door, tint, field, rim; uniform vec3 glow;
${RAMP}
${HASH}
${TONE_GLSL}
float bayer(ivec2 p){ int x=p.x&7, y=p.y&7, v=0; for(int i=0;i<3;i++){ int a=(x>>(2-i))&1, b=(y>>(2-i))&1; v|=((a^b)<<(2*i+1))|(b<<(2*i)); } return (float(v)+.5)/64.; }
vec3 lean_(vec3 c,float h){ vec3 cold=c*vec3(.52,1.05,1.16)+vec3(0.,c.b*.10,0.), warm=c*vec3(1.30,.92,.93)+vec3(c.b*.05,0.,0.); return h<0.?mix(c,cold,-h):mix(c,warm,h); }
${BODY}
/** A light of colour \`c\`, as strong as \`v\` (0..1): deep in its own colour, then it, then nearly white. */
vec3 burn(vec3 c,float v){ v=clamp(v,0.,1.); return 255.*(v<.34?c*c*.6*(v/.34):v<.72?mix(c*c*.6,c,(v-.34)/.38):mix(c,mix(c,vec3(1.,.98,.92),.85),(v-.72)/.28)); }
float halo(vec2 p){ float d=length(p-flame.xy)/flame.w; return .34*exp(-d*d/90.)+.17*exp(-d/24.); }
float fire(vec2 p){ vec2 q=(p-flame.xy)/flame.w; vec2 k=vec2(q.x*(1.+max(0.,-q.y)*.16),q.y<0.?q.y*.52:q.y*1.25); return 1.05*exp(-dot(k,k)/3.2)+halo(p); }
/** Where the gate's light comes from, in its own pixels about its middle; and its rays, which stream out from there, as its window in the world has them (render/shaders/portal.ts): the one goes over into the other. */
const vec2 HEART=vec2(0.,${F((GATE_MIDDLE - PORTAL.heart) * GATE_PIXELS)});
float ray_(float i,float j){ return h(uint(mod(i,94.))*613u+uint(j+4096.)*1877u); }
float rays(vec2 q){
  float a=(atan(q.y,q.x)/6.28318530718+.5)*94., b=t*1.4-length(q)*${F(1.2 / GATE_PIXELS)}, i=floor(a), j=floor(b), f=a-i, g=b-j;
  f=f*f*(3.-2.*f); g=g*g*(3.-2.*g);
  return pow(mix(mix(ray_(i,j),ray_(i+1.,j),f),mix(ray_(i,j+1.),ray_(i+1.,j+1.),f),g),3.);
}
float soft(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); uint n=uint(i.x+512.)*613u+uint(i.y+4096.)*1877u; return mix(mix(h(n),h(n+613u),f.x),mix(h(n+1877u),h(n+2490u),f.x),f.y); }
/** Metres inside the gate's opening (below 0: outside it) at \`q\`, in its own pixels about its middle; and how much light its edge has taken there, as the far side is made. The edge frays, as its window's does: tongues of the light lick out of it, and are never still. */
vec2 inside(vec2 q){
  vec2 m=vec2(q.x,-q.y)/${F(GATE_PIXELS)}, at=(m+vec2(0.,${F(GATE_MIDDLE)})-field.xy)*field.zw;
  vec2 e=textureLod(edge,at,0.).rg; float d=e.r*2.5-.5-length(max(abs(at-.5)-.5,0.)/field.zw), beat=(e.g-rim.y)/rim.w;
  d+=(soft(m*2.3+vec2(0.,-t*.9))-.5)*.17+(soft(m*6.+vec2(t*.7,-t*.8))-.5)*.09*smoothstep(1.,4.,door.z);   // (from near by, finer ones too)
  return vec2(d,smoothstep(.02,-.02,e.g-rim.x*1.04+.02)*(.85+.15*sin(e.g*61.+t*2.))+rim.z*exp(-beat*beat));
}
/** The light a far gate throws into the water before it: rays, and a glow along its edge. */
float beyond(vec2 p,float in_,float lit){
  vec2 q=(p-door.xy)/door.z/vec2(wide,1.); float d=length(q*vec2(1.,.82)), th=atan(q.y,q.x), ray=pow(.5+.5*sin(th*11.+t*.35)*sin(th*7.-t*.27+1.),2.);
  return (1.-smoothstep(-.03,.03,in_))*(.34*exp(-d/44.)*(.35+.9*mix(ray,1.7*rays(q-HEART),flare))+.06*exp(-d/130.)+lit*.34*exp(min(in_,0.)*door.z*${F(GATE_PIXELS / 4.5)}));
}
/** The land beyond it, as its window shows it; where there is no picture of it (yet), its mist; and over that the light one walks into (flare). */
vec3 there(vec2 p,float in_,float lit){
  vec2 q=(p-door.xy)/door.z/vec2(wide,1.), u=(p-door.xy)/vec2(wide,1.)/(${F(LAND[0])}*pow(door.z,${F(LAND[1])})); u.x/=${F(FAR_VIEW.aspect)};
  float haze=exp(-max(in_,0.)*door.z*2.2), thread=exp(-max(in_,0.)*door.z*9.), fog=.5+.25*sin(q.y*.11-t*.7+sin(q.x*.13+t*.5)*1.7)+.25*sin(q.x*.17+t*.43+sin(q.y*.09-t*.31)*2.1);
  vec3 mist=burn(tint.rgb,.30+.24*fog+.3*haze), lip=mix(vec3(.45,.10,.75),tint.rgb,.32+.4*soft(vec2(atan(q.y,q.x)*7.+t*.7,t*.4)));   // (its rim: the game's violet, and the light of the far side running through it)
  u.y=u.y>0.?.30*(1.-exp(-u.y/.30)):u.y;                                  // (what lies under the picture's own foot is made up: the ground before it reaches down instead)
  vec2 at=clamp(u+.5,.004,.996); vec3 far=textureLod(land,vec2(at.x,at.y*2./3.),0.).rgb;
  vec3 seen=mix(mist/255.,far*mix(.72,1.1,flare)*(1.-.3*haze),landed)+lip*(.34*haze+(.8+.5*flare)*thread)+(lip*.5*haze+(tint.rgb*.7+.4)*thread)*lit;
  float r=length(q-HEART)/${F(GATE_PIXELS)}, s=flare*1.4;
  return 255.*toneMap(seen+tint.rgb*s*(exp(-r*r*(3.-1.8*min(s,1.)))*1.5+.3*exp(-r*r*.3)+rays(q-HEART)*smoothstep(.1,.9,r))+s*s*exp(-r*r*2.2)*.8);   // (and it glares, as all that is bright does in the game's picture)
}
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy); ivec2 at=ivec2(px.x,int(rows)-1-px.y); float d=bayer(at); vec2 p=vec2(at)+.5;
  vec4 l=texelFetch(light,px,0);
  vec3 ground=mix(${vec(ABYSS.edge)},${vec(ABYSS.heart)},body(uv)*(1.-dusk));
  ground*=(1.-clamp(l.b,0.,1.))*(1.-dusk*dusk);
  float v=floor(l.r*gain*26.+d)/26.;
  vec3 c=lean_(ramp(v),l.g);
  if(tint.a>0.) c=mix(c,burn(tint.rgb,v),l.a*tint.a);
  if(flame.z>0.) c=mix(c,burn(glow,v),min(1.,flame.z*halo(p)*2.4))+burn(glow,floor(flame.z*fire(p)*gain*26.+d)/26.);   // (what is near it is seen in its light)
  if(door.w>0.){
    vec2 in_=inside((p-door.xy)/door.z/vec2(wide,1.)); float open=smoothstep(-.5,.5,in_.x*door.z*${F(GATE_PIXELS)})*min(1.,door.w);
    c+=burn(tint.rgb,floor(door.w*(1.+.9*flare)*beyond(p,in_.x,in_.y)*gain*26.+d)/26.);
    if(open>0.) ground=mix(ground,there(p,in_.x,in_.y)*min(1.,door.w),open*(1.-l.a*min(1.,v*2.)));
  }
  o=vec4(floor((ground+c)/2.+d)*2./255.,1.);
}`;

/** Nine taps of a soft blur along `step_`. */
export const SOFTEN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D from; uniform vec2 step_;
void main(){ vec4 s=vec4(0.); float w=0.; for(int i=-4;i<=4;i++){ float g=exp(-float(i*i)*.12); s+=texture(from,uv+step_*float(i))*g; w+=g; } o=s/w; }`;

/**
 * The snow: what sinks through deep water for ever. Far flakes sink once in the loop, near ones twice, each with its own drift and glimmer. What
 * hangs behind the thing (`hull`) is hidden by it, so that it is seen before any light of it is. When we sink (`sunk`, in screens, at `speed`)
 * it streams up past us, and each flake is a line drawn out along its way (`streaks`): a pair of corners to a flake, the second its tail, and four
 * times over, once more a screen higher for the tail of one that has just gone by, and twice as wide for those nearest us. On the way through a gate
 * it comes toward us instead (`onward`): how far we have gone, how fast, and whether we do.
 */
export const SNOW = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D hull; uniform float t, loop_, sunk, speed, dark, rows, aspect; uniform bool streaks; uniform vec3 onward;
const float TAU=6.28318530718;
${HASH}
out vec2 l;
void main(){
  uint i=uint(streaks?gl_VertexID>>1:gl_VertexID)*6u+11u; float k=t/loop_, way=streaks?float(gl_VertexID&1):0.;
  if(onward.z>.5){
    float w=fract(h(i)-onward.x*.22), near=mix(.14,4.2,w), z=near+way*onward.y*.055;
    vec2 q=(vec2(h(i+1u),h(i+2u))*2.-1.)*4.4, p=q/z+vec2(0.,${F(1 - 2 * SIGN_AT)}), a=q/near, b=q/(near+onward.y*.055);
    float live=h(i+5u), len=max(1.,length((a-b)*vec2(aspect,1.))*rows*.5);
    float shine=(.03+.34*pow(live,7.))/pow(near,.55)*smoothstep(1.,.82,w)*(1.+.5*onward.y)/sqrt(len)*(1.-.85*way);
    p+=vec2(float(gl_InstanceID>>1)*2./(rows*aspect)+(len<1.5?way*2./(rows*aspect):0.),0.);
    if((gl_InstanceID&1)==1||gl_InstanceID>1&&near>.8) p=vec2(9.);
    gl_PointSize=near<.8?2.:1.; l=vec2(shine,0.); gl_Position=vec4(p,0.,1.); return;
  }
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

/**
 * The seventy steps, looked down on: a stair that winds down a well, each turn of it as much smaller than the last as that was than the one before it,
 * so that one could sink through it for ever. r what light there is on the stone, g how much of the water it hides. Of every tread what the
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
  float near=exp(-pow((part-.55)*2.3,2.)-pow((v-.23)*4.2,2.));
  float tread=(.045+.05*old+lit*(.10+.66*near))*shade*mix(.78,1.14,hewn);
  float lines=(smoothstep(1.5,.4,lip)*(1.-.5*v)+smoothstep(1.6,.4,in_))*shade*(.12+.66*lit);
  float far=smoothstep(.02,.34,size)*smoothstep(4.6,1.9,size);
  o=vec4((tread+lines)*mix(.42,1.,far)*stair.w,min(1.,.9*stair.w),0.,1.);
}`;
