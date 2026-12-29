/**
 * The thing in the deep (2026-12-28: the author's choice of three; docs/TITLE.md). It hangs in black water over the name and is drawn only in its
 * own small lights: a bell that beats, rings and canals along which each beat's light runs from the crown to the rim, threads that fall
 * about the menu, ruffled arms within. It turns as it hangs, and once in the loop it has turned to face you, and is an eye that follows
 * the chosen line. Before the menu it is there already, unlit: a dark in the water. GLSL only; render/deep/picture.ts draws it.
 */

import { HASH } from './water';

/** Seconds of the loop, and the beats of its bell in one. */
export const LOOP = 84;
export const BEATS = 12;

/** What it is made of: canals in the bell and points along each; the rings; the threads; the arms; dust over its skin; and the fibres of the eye. */
const PARTS = { canals: 72, along: 110, rings: 5, round: 760, threads: 84, dots: 190, arms: 5, length: 300, across: 15, dust: 9000, fibres: 260, fine: 90 } as const;
const BELL = PARTS.canals * PARTS.along + PARTS.rings * PARTS.round + PARTS.threads * PARTS.dots + PARTS.arms * PARTS.length * PARTS.across + PARTS.dust;
/** How many points are drawn: the eye's fibres only while it faces us. */
export const pointsOf = (face: number): number => BELL + (face > 0.02 ? PARTS.fibres * PARTS.fine : 0);
/** The skin's mesh: how many round, how many down. */
export const SKIN_GRID = [128, 40] as const;

const SHARED = `
const float TAU=6.28318530718, LOOP=${LOOP.toFixed(1)}, BEATS=${BEATS.toFixed(1)};
uniform float t, face, rise, sunk, aspect; uniform vec3 lean; uniform vec4 eye;   // eye: where it is seen, how large and how bright (between two places it looks in from behind the sky)
${HASH}
float beatAt(float x){ x=fract(x); return smoothstep(0.,.16,x)*(1.-smoothstep(.16,.86,x)); }   // drawn in quickly, let go slowly
float wave(float x,float at,float w){ x=fract(x)-at; return exp(-x*x/(w*w)); }
mat3 pose(out vec3 at){
  float k=TAU*t/LOOP, f=face, up=1.-rise;
  float tip=mix(.13+.09*sin(k*2.),1.5708,f*.985)+(lean.y-.36)*.55*f-.34*up-min(.5,sunk*.45)*f, roll=mix(.13*sin(k*1.+.6),0.,f), yaw=k*2.;
  at=mix(vec3(.05*sin(k*3.),.165+.03*sin(k*4.),0.),vec3(0.,.0,-.62),f)-vec3(0.,1.52*up,.85*up)+vec3(0.,.80,.22)*sunk;   // (as we sink it is left above us, and its threads go by)
  float a=cos(tip), b=sin(tip), c=cos(roll), d=sin(roll), e=cos(yaw), g=sin(yaw);
  mat3 Y=mat3(e,0.,-g, 0.,1.,0., g,0.,e), X=mat3(1.,0.,0., 0.,a,-b, 0.,b,a), Z=mat3(c,d,0., -d,c,0., 0.,0.,1.);   // its axis is +y; tipping brings the hollow of the bell round to us
  return Z*X*Y;
}
vec3 bell(float s,float phi,float beat){
  float p=beatAt(beat-s*.10);
  float psi=s*1.92; float lobes=1.+.030*cos(phi*16.)*smoothstep(.78,1.,s);
  float r=sin(min(psi,2.3))*(.80+.10*s)*(1.-.20*p*smoothstep(.1,1.,s))*lobes, y=cos(psi)*.37*(1.+.20*p)+.02;
  return vec3(cos(phi)*r,y,sin(phi)*r);
}
vec4 seen(vec3 p,out float depth){
  vec3 at; mat3 m=pose(at); p=m*p+at; float z=3.0-p.z; depth=p.z;
  return vec4(p.xy*4.4712*eye.z*min(1.,aspect/1.5)/vec2(aspect,1.)+eye.xy*2.*z,0.,z);
}
float dimmed(){ return eye.w*mix(1.,eye.z*eye.z,.7); }   // (as many lights in less room)`;

/** Every light of it: which part, and where on that part, is reckoned from the point's own number. `lit`: how far down its lights have come on (the crown at 0, the ends of the threads at 2). */
export const BODY = `#version 300 es
precision highp float; precision highp int;
${SHARED}
uniform float lit;
out vec2 l;
const int CANALS=${PARTS.canals}, PER=${PARTS.along}, RINGS=${PARTS.rings}, ROUND=${PARTS.round}, THREADS=${PARTS.threads}, DOTS=${PARTS.dots}, ARMS=${PARTS.arms}, ALONG=${PARTS.length}, ACROSS=${PARTS.across}, DUST=${PARTS.dust}, FIBRES=${PARTS.fibres}, FINE=${PARTS.fine};
float woken(float down){ float x=lit-down; return smoothstep(0.,.10,x)*(1.+2.6*exp(-x*x*22.)); }   // the front of its waking flares as it goes by
void main(){
  int i=gl_VertexID; float beat=t*BEATS/LOOP; float f=face; float k=t/LOOP; vec3 p; float light=0., down=0.; float seedy=h(uint(i)*7u+3u), alive=h(uint(i)*7u+5u);
  float depth;
  if(i<CANALS*PER){                                       // the canals of the bell, crown to rim
    int c=i/PER; float s=.10+.88*float(i%PER)/float(PER-1), phi=TAU*float(c)/float(CANALS);
    p=bell(s,phi,beat); down=s;
    float ring=wave(beat-s*.42,.12,.045);                 // the beat's light, from the crown to the rim
    float wheel=pow(.5+.5*cos(phi*3.-TAU*k*21.+s*2.6),10.)*f;
    light=.13+1.1*ring*smoothstep(.05,.5,s)+1.0*wheel*smoothstep(.12,.4,s);
    float fibre=.35+.65*h(uint(c)*13u+7u); float iris=smoothstep(.30,.38,s)*(.5+.5*sin(s*19.+float(c)*2.4+TAU*k*6.));
    light+=f*fibre*(.16+.36*iris)*smoothstep(.30,.36,s); light*=mix(1.,smoothstep(.29,.35,s),f);
    light*=mix(c%2==0?1.:.42,1.,f)*(.6+.8*h(uint(i)*7u+9u));
  } else if((i-=CANALS*PER)<RINGS*ROUND){                 // the rings
    int c=i/ROUND; float s=.30+.155*float(c)+(c==4?.05:0.), phi=TAU*(float(i%ROUND)+.5*float(c))/float(ROUND);
    p=bell(s,phi,beat); down=s;
    light=.13+1.0*wave(beat-s*.42,.12,.05)+.8*pow(.5+.5*cos(phi*3.-TAU*k*21.+s*2.6),6.)*f+(c==4?.16+.30*f:0.); if(c==0) light*=1.-f;
  } else if((i-=RINGS*ROUND)<THREADS*DOTS){               // the threads that hang from the rim
    int c=i/DOTS; float u=float(i%DOTS)/float(DOTS-1), id=float(c), phi=TAU*(id+.35*h(uint(c)))/float(THREADS);
    p=bell(1.,phi,beat-.10-u*.16); down=1.+u;
    float len=(1.15+1.35*h(uint(c)+90u));
    float sway=u*u*.26+u*.05;
    p.y-=u*len; p.xz*=1.-u*.24+.20*sin(u*4.-TAU*beat*1.+id)*u*.5;
    p.x+=sway*sin(u*5.5-TAU*(k*9.)+id*.7+phi); p.z+=sway*cos(u*4.7-TAU*(k*8.)+id*1.3);
    p.xz*=1.-.45*(1.-rise)*u;                             // drawn together behind it as it comes up
    light=(.105+1.25*wave(beat-.42-u*.62-.10*h(uint(c)+7u),.12,.035)*(1.-u*.55))*(1.-u*.7)*(1.-.66*f)*(.45+.75*h(uint(c)+31u));
  } else if((i-=THREADS*DOTS)<ARMS*ALONG*ACROSS){         // the ruffled arms within
    int c=i/(ALONG*ACROSS), j=i%(ALONG*ACROSS); float u=float(j/ACROSS)/float(ALONG-1), v=float(j%ACROSS)/float(ACROSS-1)*2.-1.; down=.7+u;
    float id=float(c), phi=TAU*id/float(ARMS)+u*1.1; float w=.10*(1.-u*.55)*sin(min(1.,u*7.)*1.57);
    float fr=v*w+.035*v*abs(v)*sin(u*46.-TAU*k*24.+id*2.);
    p=vec3(cos(phi),0.,sin(phi))*(.13+.09*sin(u*3.4-TAU*k*7.+id)+.10*u); p.y=.16-u*2.05*(1.-.05*beatAt(beat-u*.3));
    p+=vec3(-sin(phi),0.,cos(phi))*fr; p.y+=.03*v*v*sin(u*40.-TAU*k*24.+id); p.x+=.16*u*sin(u*3.9-TAU*k*8.+id*1.9); p.z+=.13*u*cos(u*3.1-TAU*k*7.+id);
    light=(.030+.15*v*v+.40*wave(beat-.30-u*.55,.12,.05))*(1.-u*.75)*(1.-.95*f)*.8;
  } else if((i-=ARMS*ALONG*ACROSS)<DUST){                 // the dust of light over all its skin
    float s=sqrt(h(uint(i)*3u+100u)), phi=TAU*h(uint(i)*3u+101u);
    p=bell(s,phi,beat); down=s;
    light=(.035+.8*pow(alive,7.))*mix(1.,smoothstep(.30,.36,s)*1.5,f)*(.5+.5*sin(TAU*(k*(9.+floor(seedy*12.))+seedy)))+.32*wave(beat-s*.42,.12,.07)*alive;
  } else {                                                // and the fibres of the eye
    i-=DUST;
    int c=i/FINE; float u=float(i%FINE)/float(FINE-1), id=float(c), r1=h(uint(c)*5u+400u), r2=h(uint(c)*5u+401u), r3=h(uint(c)*5u+402u);
    float from=.345+.05*r1*r1, to=mix(.50,.86,r2*r2); float s=mix(from,to,u), phi=TAU*(id+r3)/float(FIBRES)+.035*sin(u*7.+id*2.+TAU*k*5.)+.02*sin(u*17.+id);
    p=bell(s,phi,beat); float glow=.5+.5*sin(TAU*(k*4.+r1)+id*.4);
    gl_Position=seen(p,depth); gl_PointSize=1.;
    l=vec2(f*f*(.10+.55*r3*r3)*(.35+.65*glow)*pow(1.-u,.8)*smoothstep(0.,.06,u)*(.55+.9*alive*alive)*woken(s)*dimmed(),0.); return;
  }
  gl_Position=seen(p,depth); gl_PointSize=1.;
  light*=mix(.40,1.,smoothstep(-.75,.75,depth));          // what is behind is dimmer for the water between
  l=vec2(light*(.55+.9*alive*alive)*woken(down)*dimmed(),0.);
}`;

/** The bell's skin: thin, so that it shows where it is seen along itself, at its edge and its folds. r its light, g how much of the water behind it it hides. */
export const SKIN = `#version 300 es
precision highp float; precision highp int;
${SHARED}
out vec2 q; out float back;
void main(){ int c=gl_VertexID%${SKIN_GRID[0] + 1}, r=gl_VertexID/${SKIN_GRID[0] + 1}; float depth; q=vec2(float(c)/${SKIN_GRID[0]}.,float(r)/${SKIN_GRID[1]}.); vec3 p=bell(q.y,TAU*q.x,t*BEATS/LOOP); gl_Position=seen(p,depth); back=smoothstep(.7,-.7,depth); }`;
export const SKIN_LIGHT = `#version 300 es
precision highp float; precision highp int; in vec2 q; in float back; out vec4 o; ${SHARED}
uniform float lit, rows;
void main(){ vec2 s=q*vec2(5.2,1.6); vec2 a=dFdx(s), b=dFdy(s); float j=abs(a.x*b.y-a.y*b.x)*2.4e4*(rows*rows/129600.)*max(sin(min(q.y*1.92,3.1)),.05);
  float beat=t*BEATS/LOOP; float glow=.30+1.5*wave(beat-q.y*.42,.12,.09), x=lit-q.y;
  o=vec4((1.-exp(-j*.085))*glow*mix(1.,.5,back)*smoothstep(0.,.25,q.y)*smoothstep(0.,.10,x)*(1.+1.6*exp(-x*x*22.))*eye.w,.30*min(1.,eye.w*1.6),0.,1.); }`;

/**
 * All of it brought together. What it knows of the page: where the name and the menu stand (`title`, `menu`: middle and half size, 0..1 from the
 * bottom left), where the chosen line is and how many seconds ago it was chosen (`lean`). The light is quiet behind the words, and a choice sends a
 * faint ring of light out through it; `open`: how far there is a page at all (before the menu there is none). Under a place's name (`title`, between
 * two places) a thread of light lives, as under a chosen line: `thread`, how far it is drawn out and how strong.
 */
export const GATHER = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D points, soft, skin; uniform vec4 title, menu, eye; uniform vec3 lean; uniform vec2 thread; uniform float face, aspect, open, lit, calm, rows, t;
float quiet(vec2 uv){ vec2 a=(uv-title.xy)/(title.zw*1.6), b=(uv-menu.xy)/(menu.zw*vec2(1.6,1.35)); float p=.66*exp(-dot(a,a)*dot(a,a)*.7), q=.84*exp(-dot(b,b)*dot(b,b)*.6); return (1.-p*open)*(1.-q*open); }
float answer(vec2 uv){ vec2 d=(uv-lean.xy)*vec2(aspect,1.); float r=length(d*vec2(.86,1.1)), at=.05+lean.z*.34;
  return exp(-pow((r-at)/(.035+lean.z*.055),2.))*exp(-lean.z*.95)*smoothstep(0.,.2,lean.z)*open*calm; }
float near(vec2 uv){ vec2 d=(uv-lean.xy)*vec2(aspect,1.); return exp(-dot(d,d)*5.)*open; }
float under(vec2 uv){
  if(thread.y<=0.) return 0.;
  float x=(uv.x-title.x)/max(title.z*.92*thread.x,.001), y=(uv.y-title.y+title.w+4.5/rows)*rows, a=abs(x);
  float run=.62+.38*sin(x*7.-t*1.9*calm)*sin(x*3.1+t*1.2*calm), glint=exp(-pow(fract(x*.5+.5-t*.23*calm)-.5,2.)*420.);
  return thread.y*smoothstep(1.,.25,a)*(run*step(abs(y),.5)*(.42+.75*glint)+.10*exp(-y*y*.045));
}
void main(){
  vec2 points_=texture(points,uv).rg, skin_=texture(skin,uv).rg; vec3 soft_=texture(soft,uv).rgb; vec2 p=(uv-.5-eye.xy)*vec2(aspect,1.)/min(1.,aspect/1.5)/eye.z;
  float pupil=face*min(1.,eye.w)*smoothstep(.43,.12,length(p-vec2(0.,(lean.y-.36)*.10)));
  float l=(points_.r+skin_.r*.55+soft_.r*1.5)*(1.+.3*near(uv)+2.4*answer(uv))*quiet(uv)*(1.-.7*pupil)+under(uv), seventy=points_.g+soft_.g*2.6;
  float hue=mix(-.45,.55,smoothstep(.12,.9,l)); hue=mix(hue,-.10,smoothstep(0.,.5,seventy));
  o=vec4(1.-exp(-(l+seventy)*1.6),hue,mix(soft_.b*.74,min(skin_.g,1.)*.55,min(1.,lit))*(1.-face)+pupil*.66,seventy/(l+seventy+.0001));
}`;
