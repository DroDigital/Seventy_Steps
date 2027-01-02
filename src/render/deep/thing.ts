/**
 * The body of the thing in the deep (2026-12-28, the author's choice of three; made anew 2026-12-30: docs/TITLE.md). It hangs in black water about the name and
 * is lit by nothing but itself: a clear outer bell of which only the edge is seen, a ribbed cup within it, a heart, a scalloped hem with a light at every notch,
 * threads that hang in bundles and sweep, four arms of lace. A beat's light runs from the heart to the hem and down the threads to their ends, and what it lit glows on,
 * colder as it fades. Turned to us its cup is an iris: its ribs fray into fibres, the pupil opens on the floor of its hollow, the arms are drawn up into that, and the threads are laid out about it as lashes.
 * What it does, and when: score.ts. GLSL only; render/deep/picture.ts draws it, into r its light, g that light by how warm it is (0 indigo, 1 orchid), b what it hides of the
 * water behind it.
 */

import { type Net, strideOf } from './net';
import { BEAT, FOCAL, HEART, HEAVE, HEM, LAGS, RUNS } from './score';
import { HASH } from './water';

/** The mesh of its bells (0 the clear one, 1 the cup, 2 the heart, which is small): how many round (a scallop of the hem is a sixteenth of it), how many down. */
export const BELLS = { round: 128, down: 20, heart: 14 } as const;
/** And while they are no more than a dark in the water, whose edge is told by the snow that goes out behind it. */
export const DARKS: Net = { across: 64, along: 12 };
/** The iris: so many round, so many out. */
export const RING = { across: 160, along: 24 } as const;
/** The threads: bundles, threads in one, and lengths in each. */
export const THREADS = { bundles: 8, each: 10, along: 60 } as const;
/** The arms: how many, how many lengths down, how many across. */
export const ARMS = { of: 4, along: 128, across: 24 } as const;
/** Points of light: strewn over its skin, and at the notches of its hem. */
export const MOTES = { strewn: 1500, hem: 16 } as const;

const F = (v: number): string => v.toFixed(4);

const SHARED = `
precision highp float; precision highp int;
const float TAU=6.28318530718, FOCAL=${F(FOCAL)}, HEM=${F(RUNS.hem)}, ENDS=${F(RUNS.ends)}, HEAVES=${F(HEAVE.draws)};
uniform mat3 turns[${LAGS}]; uniform vec3 ats[${LAGS}];   // how it stood, a little earlier each: what hangs from it comes after it
uniform float faceds[${LAGS}];   // and how far it was spread out for the eye
uniform float beat, course, faced, woven_, opens, lit, shade, stroke, heave, dim, aspect, rows;   // beat: how far into one (0..1); course: how far round its loop (0..1); faced: how far it is spread out for the eye, woven_: how far its ribs are an iris, opens: how far there is a pupil in that; stroke, heave: beats since its answer to a choice, and since it last heaved between two hits
${HASH}
float drawn(float x){ return smoothstep(0.,.13,x)*(1.-smoothstep(.17,.72,x))-.16*smoothstep(.78,.95,x)*(1.-smoothstep(.95,1.,x)); }   // (score.ts squeeze)
float pull(float late){ float c=drawn(fract(beat-late)), s=stroke-late, v=heave-late; if(v>0.&&v<1.) c+=(1.-c)*HEAVES*max(0.,drawn(v)); return s>0.&&s<1.?max(c,drawn(s)):c; }
float run(float down){ return down<1.?down*HEM:HEM+(down-1.)*ENDS; }
float since(float down){ float a=beat-run(down); return a<0.?a+1.:a; }   // beats since its light last came by there: 0 the heart, 1 the hem, 2 the threads' ends
float burst(float a){ return mix(.0293,1.,smoothstep(0.,.012,a))*(exp(-a*11.)+.36*exp(-a*2.2)); }
float flash(float down){ float s=stroke-run(down), v=heave-run(down); return burst(since(down))+(s>0.?.8*burst(s):0.)+(v>0.?${F(HEAVE.glows)}*burst(v):0.); }
float woken(float down){ return smoothstep(0.,.07,lit-down); }
float wakes(float s,float kind){ return smoothstep(0.,.20,lit*1.2-mix(kind<.5?.30:.14,1.,s)); }   // the bells: from the heart outward, the cup before the clear one about it
float heat(float down){ float v=heave-run(down); return mix(.24,.78,max(exp(-since(down)*5.),v>0.?.55*exp(-v*3.):0.)); }   // what it has just lit is nearly white and orchid, and goes through violet to indigo
/** One long, whichever way it points; and nothing at all where there is no way (never a number that is none: one such pixel would eat a hole into the glow). */
vec3 unit(vec3 v){ return v/max(length(v),1e-6); }
/** How far aside the slow water carries what hangs \`d\` below the hem (\`at\`: which of it, for no two bundles go quite together): it sweeps, and long waves go down it. */
vec2 drift(float d,float at,float laid){ float w=TAU*course, k=smoothstep(0.,mix(1.2,.5,laid),d);
  return vec2(.11*d*d/(1.+.6*d)*sin(w*3.+.4-d*.9)+.095*k*sin(d*3.1+at*1.3-w*9.),.10*d/(1.+.4*d)*sin(w*2.+2.-d*.7)+.085*k*sin(d*2.6+at*2.1-w*8.)); }
vec3 posed(vec3 p,float late){ float n=clamp(late,0.,1.)*float(${LAGS - 1}); int i=int(min(floor(n),float(${LAGS - 2}))); float k=n-float(i); return mix(turns[i]*p+ats[i],turns[i+1]*p+ats[i+1],k); }
vec4 seen(vec3 p){ return vec4(p.x*FOCAL/aspect,p.y*FOCAL,0.,-p.z); }
float before(vec3 p){ return mix(.42,1.,smoothstep(-.95,.6,p.z-ats[0].z)); }   // what is behind is dimmer for the water between
/** A place on one of its bells (0 the clear one, 1 the cup, 2 the heart), \`s\` from its crown to its hem, as it was \`late\` beats ago. The hem's middle is the origin, its crown up. */
vec3 bell(float s,float phi,float kind,float late){
  float w=TAU*course;
  if(kind>1.5){
    float c=pull(late), a=s*2.5, r=.21*pow(sin(a),.8)*(1.+(.26+.05*sin(phi*24.))*cos(phi*4.)*smoothstep(.1,.9,s))*(1.-.16*c);
    return vec3(cos(phi)*r,${F(HEART)}+.15*cos(a)*(1.+.25*c)-.02,sin(phi)*r);
  }
  float c=pull(late+s*.045), d=pull(late+.055+s*.05), hem=smoothstep(.84,1.,s), flap=pow(max(0.,.5+.5*cos(phi*16.)),.6);
  float psi=s*1.78, r=pow(sin(psi),.90)*.835, y=(cos(psi)+.2078)/1.2078*.53;
  float in_=kind*(1.-smoothstep(.45,1.,s));
  r*=1.-.14*in_; y*=1.-.20*in_;
  r*=(1.-.25*c*smoothstep(0.,.9,s))*(1.+.014*sin(phi*3.+w*5.)*s); y*=1.+.15*c;
  r+=((c-d)*.13+.016*flap)*hem; y+=.016*sin(phi*2.-w*4.+1.)*s*s-(.055*flap-.02)*hem;
  return vec3(cos(phi)*r,y,sin(phi)*r);
}`;

/**
 * One of its bells: `which` of them (GLSL: a number, or what tells it). `its`: what of its light is the same all round, and so is reckoned here and not in every pixel: how bright the beat is there, how warm,
 * how far it is awake, and what that leaves of it.
 */
const bellOf = (which: string, down: number = BELLS.down, round: number = BELLS.round): string => `#version 300 es
${SHARED}
out vec3 P, N; out vec2 q; out vec4 its; flat out float kind;
void main(){
  int c=gl_VertexID%${strideOf(round)}, r=gl_VertexID/${strideOf(round)}; float its_=${which};
  float u=float(r)/${down}.; q=vec2(float(c)/${round}.,u*(1.4-.4*u)); float s=q.y, phi=q.x*TAU;   // (closer together toward the hem, where it curls)
  vec3 p=bell(s,phi,its_,0.), a=bell(s+.02,phi,its_,0.)-p, b=bell(s+.02,phi+.04,its_,0.)-p;   // (down it, and down it a little farther round: so there is a way to be told at the crown too)
  P=turns[0]*p+ats[0]; N=turns[0]*cross(b,a); gl_Position=seen(P); kind=its_;
  its=its_>1.5?vec4(flash(0.),0.,woken(0.),0.):vec4(flash(s),heat(s),wakes(s,its_),0.); its.w=its.z*before(P)*dim;
}`;
/** The clear bell; the cup within it; the heart; and the first two one after the other. */
export const BELL = { clear: bellOf('0.'), cup: bellOf('1.'), heart: bellOf('2.', BELLS.heart), both: bellOf('float(gl_InstanceID)', DARKS.along, DARKS.across) } as const;

/** What every bell's skin is lit by. Each has a shader of its own. */
const SKIN = `#version 300 es
${SHARED}
in vec3 P, N; in vec2 q; in vec4 its; flat in float kind; out vec4 o;
float line(float d,float w){ return 1.-smoothstep(w-.65,w+.65,d); }   // so many pixels from its middle, so many wide to either side
/** How far it is turned to us, and how much of it one looks through there. */
float facing(){ return min(1.,abs(dot(N,P))/max(sqrt(dot(N,N)*dot(P,P)),1e-9)); }
float through(float f){ return min(1./max(f,.05),mix(8.,4.,smoothstep(.8,.97,q.y))); }
float edged(float f){ float x=1.-f; return x*x*x*sqrt(x)*smoothstep(0.,.14,f)*(1.-.55*smoothstep(.80,.97,q.y)); }
float dark(float thin,float own){ return mix(own*thin,.10+.036*thin,shade); }   // how much it hides: before there is any light it is a dark in the water, and one can tell what kind of thing is as dark as that
vec4 shown(float l,float warm,float hides){ l*=its.w; l=l>0.?min(l,8.):0.; return vec4(l,l*clamp(warm,0.,1.),hides*min(1.,dim*1.6)*max(shade,its.z),0.); }`;

/** Unlit: the clear bell and the cup, as the dark that comes up in a long wait. */
export const BELL_SHADE = `${SKIN}
void main(){ float thin=through(facing()); o=vec4(0.,0.,dark(thin,mix(.035,.02,kind))*shade,0.); }`;

/** The clear bell: its edge, and what light there is from above on its crown. */
export const CLEAR_LIGHT = `${SKIN}
void main(){
  float f=facing(), thin=through(f), edge=edged(f), s=q.y, a=q.x*16., px=max(fwidth(a),.0001), grooves=line(abs(fract(a*4.)-.5)/(px*4.),.5)*smoothstep(.55,.95,s)*smoothstep(.5,.2,px*4.);
  float l=((.008*thin+.26*edge+.02*grooves)*(.62+1.7*its.x)+.16*edge*max(0.,N.y)/max(length(N),1e-6))*(1.-faced);
  o=shown(l,its.y-.08,dark(thin,.035)*(1.-smoothstep(.6,1.,faced)));
}`;

/** The heart in the middle of it, in four lobes: seen until the pupil opens over it. */
export const HEART_LIGHT = `${SKIN}
void main(){
  float f=facing(), thin=through(f), edge=edged(f), s=q.y, fl=its.x, frill=.5+.5*sin(q.x*TAU*24.+s*7.), foot=1.-smoothstep(.40,.95,s), ff=f*f, core=ff*ff*ff*f;
  float l=(.018*thin+.17*edge*(.6+.8*frill)+.30*core*(.12+fl))*(.40+1.15*fl)*foot*(1.-smoothstep(0.,.45,opens));
  o=shown(l,.46+.16*fl,0.);
}`;

/** The cup within, by its ribs: they fork toward the hem; the canal round that; fine rings of muscle. As they fray into the fibres of an iris (IRIS_LIGHT) they are seen less and less themselves. */
export const CUP_LIGHT = `${SKIN}
void main(){
  float f=facing(), thin=through(f), edge=edged(f), s=q.y, a=q.x*16., px=max(fwidth(a),.0001), py=max(fwidth(s),.0001), fl=its.x;
  float x=abs(fract(a+.5)-.5); x=abs(x-.25*smoothstep(.40,.64,s)); x=abs(x-.125*smoothstep(.70,.88,s));
  float many=mix(16.,64.,smoothstep(.4,.88,s))/16., wide=mix(1.0,.55,s), rib=mix(line(x/px,wide),min(1.,2.*wide*px*many),smoothstep(.10,.30,px*many));
  float off=(s-.945)/(py*1.1+.004), canal=exp(-off*off), rings=.5+.5*cos(s*TAU*26.);
  float l=.013*thin*(.55+1.9*fl)*(.75+.5*rings*smoothstep(.45,.7,s))+rib*smoothstep(.06,.2,s)*(.18+1.0*fl)*(.55+.45*edge)+canal*(.17+.62*fl);
  o=shown(l,its.y,dark(thin,.02))*(1.-smoothstep(.25,1.,woven_));
}`;

/** A field of chances, smooth, and whole again after `n` cells of its first way. */
const CELLS = `float cells(vec2 p,float n){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); uint a=uint(mod(i.x,n))*31u, b=uint(mod(i.x+1.,n))*31u, c=uint(i.y+64.)*977u, d=c+977u;
  return mix(mix(h(a+c),h(b+c),f.x),mix(h(a+d),h(b+d),f.x),f.y); }`;
/** The iris's fibres, laid out flat: how fine the sheet is that they are drawn on, once and for all (once round it across, from the pupil's edge up to the hem), and what its white stands for. */
export const FIBRES = { round: 2048, out: 160, white: 2.4 } as const;
/** They run out from the pupil in strands, thick and thin; part way out a frayed ring stands on them, about which its colour turns; there are pits between them; and a lip at the pupil's edge. r how bright they are, g how warm. */
export const FIBRE_SHEET = `#version 300 es
precision highp float; precision highp int; in vec2 uv; out vec4 o;
${HASH}
${CELLS}
float row(float x,float n,uint r){ float i=floor(x), f=x-i; return mix(h(uint(mod(i,n))*31u+r*977u),h(uint(mod(i+1.,n))*31u+r*977u),f*f*(3.-2.*f)); }   // (one row of such a field)
float ridge(float v,float k){ return pow(max(0.,1.-abs(2.*v-1.)),k); }
float hump(float x){ return exp(-x*x); }
void main(){
  float a=uv.x, u=uv.y;
  a+=.010*(cells(vec2(a*11.,u*2.2+3.),11.)-.5)+.0032*(cells(vec2(a*37.,u*5.+9.),37.)-.5);
  float strands=ridge(cells(vec2(a*170.,u*1.4),170.),2.2)*.95+ridge(cells(vec2(a*300.,u*2.6+20.),300.),3.)*.5;
  strands*=.30+1.2*cells(vec2(a*46.,u*1.1+40.),46.);
  float ring=.26+.055*(row(a*26.,26.,114u)-.5)+.03*(row(a*70.,70.,124u)-.5), ruff=hump((u-ring)/.03);
  float pits=smoothstep(.58,.82,cells(vec2(a*30.,u*3.2+70.),30.))*smoothstep(ring,ring+.1,u)*smoothstep(.9,.55,u);
  float l=(strands*mix(1.,.55,smoothstep(0.,.7,u))*(1.-.8*pits)+ruff*(.22+.5*strands)+hump((u-.016)/.016)*.55)*(1.-smoothstep(.70,.93,u));
  o=vec4(l/${F(FIBRES.white)},mix(.68,.38,smoothstep(ring-.12,ring+.30,u)),0.,1.);
}`;
/**
 * And the iris itself: a ring laid in the cup, out from the pupil's edge (u 0) to the hem (1), and turned with it: its fibres stand where the ribs do (`aside`: how far it looks out of the cup's middle; `round_`:
 * how far round that is turned). As much light comes to it as to the cup there; it runs out over it at a beat; and it goes about in it all the while, so that its strands are nowhere the same for long.
 * On the side that it looks to its fibres are pressed together, and brighter for it; on the other they are drawn out.
 */
export const IRIS = `#version 300 es
${SHARED}
${CELLS}
uniform vec4 pupil; uniform vec2 aside; uniform float round_, awake; out vec3 fibre; out vec2 l;   // fibre: how far round, how far out, and how far down the cup that is
void main(){
  float a=float(gl_VertexID%${strideOf(RING.across)})/${RING.across}., u=float(gl_VertexID/${strideOf(RING.across)})/${RING.along}.*.96-.02, phi=a*TAU, th=phi-round_, down=clamp(u,0.,1.)*.95; vec2 way=vec2(cos(th),sin(th));
  vec3 rim=turns[0]*(vec3(cos(phi),0.,sin(phi))*${F(HEM)}*(1.-.25*pull(.045)))+ats[0];
  vec2 from=pupil.xy+way*pupil.zw, to=rim.xy*FOCAL/max(-rim.z,.1)+aside;
  float wide=dot(to-from,way), least=.19*pupil.z; to+=way*.5*(least-wide+sqrt((wide-least)*(wide-least)+.004*pupil.z*pupil.z));   // (as a beat draws its hem in, that would be behind a pupil as large as the words need, and there would be no iris to tell by where it looks)
  vec2 at=mix(from,to,u);
  gl_Position=vec4(at/vec2(aspect,1.),0.,1.);
  float stray=cells(vec2(a*5.,course*48.),5.)*cells(vec2(a*9.,course*72.+30.),9.), near=length((at-pupil.xy)/max(length(to-pupil.xy),.01));   // (toward a pupil that is hardly open they all run together, and would burn a hole there)
  fibre=vec3(a,u,mix(.27*opens,.97,u)); l=vec2((.61+.14*down)*(.74+.40*dot(way,vec2(.447,-.894)))*(.30+.75*stray+awake+1.15*flash(down))*woken(down)*dim*smoothstep(0.,.42,near)*(1.+10.*dot(way,aside)),.18*(heat(down)-.5)-.22*(1.-woven_));
}`;
/** They come out of the ribs: each frays into those that stand nearest to it, forks and all, until there is no more room between them. */
export const IRIS_LIGHT = `#version 300 es
precision highp float; in vec3 fibre; in vec2 l; out vec4 o; uniform sampler2D fibres; uniform float woven_;
void main(){
  vec2 it=textureLod(fibres,fibre.xy,0.).rg; float x=abs(fract(fibre.x*16.+.5)-.5); x=abs(x-.25*smoothstep(.40,.64,fibre.z)); x=abs(x-.125*smoothstep(.70,.88,fibre.z));
  float frayed=smoothstep(0.,1.,(woven_*.74-x)*4.2), b=min(8.,it.r*${F(FIBRES.white)}*smoothstep(-.012,.012,fibre.y)*l.x*frayed); o=vec4(b,b*clamp(it.g+l.y,0.,1.),.04*l.x*frayed,0.);
}`;

/** A thread, or any fine line: how far from its middle, how wide (pixels), its light (below 0: how much of the water it hides), how warm. */
export const LINE_LIGHT = `#version 300 es
precision highp float; in vec4 fine; out vec4 o;
void main(){ float x=fine.x/fine.y, l=fine.z*exp(-x*x); o=vec4(max(l,0.),max(l,0.)*fine.w,max(-l,0.),0.); }`;

/** The threads: ribbons a pixel or two wide, that hang from the hem in bundles, sweep with these, and curl toward their ends. */
export const THREAD = `#version 300 es
${SHARED}
out vec4 fine;
const int EACH=${THREADS.each}, ALONG=${THREADS.along};
float slow(){ return .92*(1.-.62*faced); }   // how long after the hem their ends come: as it turns its hollow to us they are swept out of the way before it, and do not hang there like bars
vec3 hang(float at,float phi,float within,float len,vec4 r,float u){
  float w=TAU*course, tight=pull(u*.28), slack=1.-.45*tight;
  float n=clamp(u*slow(),0.,1.)*float(${LAGS - 1}); int i=int(min(floor(n),float(${LAGS - 2}))); float k=n-float(i), laid=mix(faceds[i],faceds[i+1],k); vec3 p=bell(.985,phi,0.,u*.30); p.xz*=(1.-within)*mix(1.-.16*u*u,1.+.30*u,laid); p.y-=u*len*(1.+.05*tight);
  float d=u*len; vec2 all=drift(d,at,laid), own=vec2(sin(d*4.3+r.x*TAU-w*13.),cos(d*3.7+r.y*TAU-w*11.))*(.006+.045*smoothstep(0.,1.6,d));
  float curl=u*(15.+15.*r.z)-w*10.+r.w*TAU, c=.05*smoothstep(.45,1.,u)*r.z;
  p.xz+=(all+own)*slack*mix(1.,.85,laid)+c*vec2(cos(curl),sin(curl)); p.y+=c*.6*sin(curl*1.3);
  return mix(turns[i]*p+ats[i],turns[i+1]*p+ats[i+1],k);
}
/** How far a place is clear of its hollow, seen from where we are: what hangs before that lets us through to it. (And one that points straight at us, no more than a few dots, is not lit: aim.) */
float clear(vec3 p){ vec3 up=turns[0][1]; float on=dot(up,p), hem=dot(up,ats[0]); return mix(1.,smoothstep(.72,1.02,length(p*(hem/max(on,.001))-ats[0])*${F(1 / HEM)}),smoothstep(0.,.12,hem-on)*smoothstep(.10,.45,on*inversesqrt(dot(p,p)))); }
void main(){
  int id=gl_InstanceID, j=gl_VertexID>>1; float side=float(gl_VertexID&1)*2.-1., u=float(j)/float(ALONG); uint n=uint(id)*11u;
  vec4 r=vec4(h(n+1u),h(n+2u),h(n+3u),h(n+4u));
  float at=(float(id/EACH)+.5)/${THREADS.bundles}.*TAU; at-=.24*sin(2.*at);                         // fewer before and behind the words, more to either side
  float phi=at+((float(id%EACH)+.5)/float(EACH)-.5)*.62+(r.x-.5)*.07, within=.12*r.w*r.w, len=mix(1.25,3.1,r.y*r.y)*(id%EACH<2?.45:1.);
  vec3 p=hang(at,phi,within,len,r,u), p2=hang(at,phi,within,len,r,u+.012);
  float z=max(-p.z,.1), z2=max(-p2.z,.1), far=-ats[0].z; vec2 a=p.xy*FOCAL/z, b=p2.xy*FOCAL/z2, d=b-a; float aim=length(d); d=dot(d,d)<1e-10?vec2(0.,-1.):normalize(d);
  float own=.0040*FOCAL/z*rows*.5*mix(1.15,.45,pow(u,.7))*(.55+.9*r.x), off=1.5*abs(far/z-1.)*rows/360., wide=max(own+off,.62), out_=wide*1.9+.6;   // (off: what is nearer or farther than its heart is not sharp)
  a+=vec2(-d.y,d.x)*side*out_*2./rows;
  gl_Position=vec4(a.x/aspect*z,a.y*z,0.,z);
  float down=1.+u, bead=.5+.5*sin(u*len*140.+r.y*9.), beads=.62+.9*bead*bead*bead*bead;
  float l=(.16*(1.-.5*u)+.80*flash(down)*(1.-.45*u))*beads*own/wide*smoothstep(0.,.05,u)*(1.-smoothstep(.72,1.,u))*(.35+.9*r.w)*before(p)*woken(down)*dim*smoothstep(.12,.5,-p.z)*mix(.10,1.,clear(p))*smoothstep(.02,.14,aim*z/(max(distance(p,p2),1e-5)*FOCAL))
    -.55*shade*smoothstep(0.,.05,u)*(1.-smoothstep(.25,1.,u));
  fine=vec4(side*out_,wide,l,clamp(heat(down)-.16*u-.04,0.,1.));
}`;

/**
 * The arms: long veils, gathered into folds that run down them and wander, with a frill at either edge; so thin that every fold shows. They are seen from their flat side for the most part, and turn slowly as they
 * hang. Before the pupil opens they are drawn up into the hollow it opens in, and let down out of it again once it has shut.
 */
export const ARM = `#version 300 es
${SHARED}
out vec3 P, N, its; out vec2 q;   // its: how bright its light is there, how warm, how much of the water it hides
float up;   // how far they are drawn up
vec3 middle(float id,float u){
  float phi=(id<1.5?0.:TAU*.5)+(id==0.||id==3.?.50:-.50), d=max(0.,u-.09)*2.7*(1.-up);
  float r=(.07+.50*smoothstep(0.,.32,u)-.16*smoothstep(.45,1.,u))*(1.-.14*pull(.05+u*.3))*(1.-.8*up);
  vec3 p=vec3(cos(phi)*r,.20+.10*up-2.5*u*(.62+.38*u)*(1.-.96*up),sin(phi)*r); p.xz+=drift(d,id*1.9,faced)*1.25; return posed(p,(.12+u*.75)*(1.-up));
}
/** Where a place across it lies from its middle: its folds run down it and wander. */
vec3 fold(float id,float u,float v,mat3 way){
  float w=TAU*course, tw=.75*sin(u*4.-w*5.+id*1.7), k=smoothstep(0.,.16,u), wide=mix(.03,.15*(1.-.30*u)*(1.+.25*sin(u*7.-w*8.+id*2.3)),k)*(1.-.6*up), e=pow(abs(v),4.)*k, out_=sign(v);
  vec3 e1=way[0]*cos(tw)+way[1]*sin(tw), e2=way[1]*cos(tw)-way[0]*sin(tw);
  float f=v*8.+id*1.9+1.6*sin(u*4.5-w*9.+id)+.8*sin(u*9.-w*14.+id*3.), a=u*TAU*15.-w*19.+id*2.+out_*1.3;
  return e1*(v*wide+k*.020*cos(f)+out_*e*.016*cos(a))+e2*(k*.052*sin(f)*(1.-.4*abs(v))+e*.030*sin(a))+way[2]*e*.020*sin(a);
}
void main(){
  int n=gl_VertexID%${strideOf(ARMS.across)}, r=gl_VertexID/${strideOf(ARMS.across)}; float id=float(gl_InstanceID), u=float(r)/${ARMS.along}., v=float(n)/${ARMS.across}.*2.-1.;
  up=smoothstep(0.,.72,faced); vec3 c=middle(id,u), goes=(middle(id,u+.01)-c)/.01, t=unit(goes), over=cross(t,-c), side=unit(over); mat3 way=mat3(side,cross(side,t),t);
  vec3 at=fold(id,u,v,way); q=vec2(v,u); P=c+at; N=cross(goes*.003+fold(id,u+.003,v,way)-at,fold(id,u,v+.015,way)-at)*1e3; gl_Position=seen(P);
  float down=.6+u*1.3, let_=(1.-smoothstep(0.,.30,faced))*smoothstep(.10,.55,length(over)/max(length(c),1e-6))*smoothstep(.15,.7,-P.z);   // (lit once they are let down; and not where one looks along them, or they are right before our eyes: there they were no more than a smear)
  its=vec3((.50+1.7*flash(down))*(1.-smoothstep(.50,1.,u))*smoothstep(.05,.24,u)*before(P)*woken(down)*dim*let_,clamp(heat(down)+.06-.12*u,0.,1.),.02*let_*(1.-u));
}`;
export const ARM_LIGHT = `#version 300 es
precision highp float; in vec3 P, N, its; in vec2 q; out vec4 o;
void main(){
  float f=min(1.,abs(dot(N,P))/max(sqrt(dot(N,N)*dot(P,P)),1e-9)), thin=min(1./max(f,.06),7.)*smoothstep(0.,.14,f), px=max(fwidth(q.x),.001), hem=1.-smoothstep(.3,1.3,(1.-abs(q.x))/px);
  float l=(.021*thin+.085*hem)*its.x; l=l>0.?min(l,4.):0.; o=vec4(l,l*its.y,thin*its.z,0.);
}`;

/** Points of light: strewn over the clear bell, each coming and going in its own time; and one at every notch of the hem. Each is laid on the pixels it lies on by how much of every one of them it covers, so that it glides, and does not leap from one to the next. */
export const MOTE = `#version 300 es
${SHARED}
out vec2 l; flat out vec3 lies;   // lies: where its middle is, in pixels, and how large it is
void main(){
  int i=gl_VertexID; bool hem=i<${MOTES.hem}; uint n=uint(i)*7u+900u; float r1=h(n), r2=h(n+1u), r3=h(n+2u), r4=h(n+3u);
  float s=hem?.965:.06+.92*sqrt(r1), phi=TAU*(hem?(float(i)+.5)/${MOTES.hem}.:r2);
  vec3 p=posed(bell(s,phi,0.,0.),0.); gl_Position=seen(p); float size=hem?floor(3.*rows/360.+.5):max(1.,floor(rows/360.+.25));
  lies=vec3((gl_Position.xy/gl_Position.w*.5+.5)*vec2(aspect,1.)*rows,size); gl_PointSize=size+1.;
  float own=.5+.5*sin(TAU*(course*(17.+floor(r3*22.))+r3)), f=flash(s);
  float cube=r4*r4*r4, light=hem?(.24+.18*own+1.5*f):(.06+.85*cube*r4*r4)*(.25+.75*own)+(.12+.9*cube)*f;
  l=vec2(light*before(p)*wakes(s,0.)*dim*mix(1.,hem?.8:.25,woven_),clamp(heat(s)+.05,0.,1.));
}`;
export const MOTE_LIGHT = `#version 300 es
precision highp float; in vec2 l; flat in vec3 lies; out vec4 o;
void main(){ vec2 on=clamp((lies.z+1.)*.5-abs(gl_FragCoord.xy-lies.xy),0.,1.); float x=l.x*on.x*on.y; o=vec4(x,x*l.y,0.,0.); }`;

/**
 * All of it brought together, for the last pass (water.ts `last`). In the dark that is little: what is lit, and what is hidden. Once there is light, or a page (LIT), the thing throws its own into the water about it, and there is much to know of
 * the page: where the name and the menu stand (`title`, `menu`: middle and half size, 0..1 from the bottom left), where the chosen line is and how many seconds ago it was chosen (`lean`). The light is
 * quiet behind the words, and a choice sends a faint ring of light out through it; `open`: how far there is a page at all (before the menu there is none). Under a place's name (`title`, between two places)
 * a thread of light lives, as under a chosen line: `thread`, how far it is drawn out and how strong.
 */
export const GATHER = `uniform sampler2D body, points, soft; uniform float shade;
#ifdef LIT
flat in float fl; flat in vec3 goes, says;
uniform vec4 title, menu, pupil; uniform vec3 lean; uniform vec2 thread, heart, glint; uniform float faced, woven_, opens, lit, dim, aspect, open, calm, t;
float hump(float x){ return exp(-x*x); }
/** A ring of light: how far out it is, how narrow, how strong. */
float ring(float r,vec3 it){ return hump((r-it.x)*it.y)*it.z; }
float near(){ vec2 d=(uv-lean.xy)*vec2(aspect,1.); return exp(-dot(d,d)*5.)*open; }
float answer(){ return ring(length((uv-lean.xy)*vec2(aspect*.86,1.1)),says); }
float under(){
  float x=(uv.x-title.x)/max(title.z*.92*thread.x,.001), y=(uv.y-title.y+title.w+4.5/rows)*rows, a=abs(x);
  float run=.62+.38*sin(x*7.-t*1.9*calm)*sin(x*3.1+t*1.2*calm), at=fract(x*.5+.5-t*.23*calm)-.5, gleam=exp(-at*at*420.);
  return thread.y*smoothstep(1.,.25,a)*(run*step(abs(y),.5)*(.42+.75*gleam)+.10*exp(-y*y*.045));
}
#endif
vec4 gathered(ivec2 px){
  vec4 b=texelFetch(body,px,0), s=texture(soft,uv); vec2 p=texelFetch(points,px,0).rg;
  float own=b.r+s.r, warm=(b.g+s.g)/max(own,.0001), stone=b.a*.55, seventy=p.g+s.a*2.6; own/=1.+.30*own;
#ifdef LIT
  vec2 x=(uv*2.-1.)*vec2(aspect,1.), g=(x-glint)/pupil.w, m=(uv-menu.xy)/(menu.zw*vec2(1.6,1.35)), n=(uv-title.xy)/(title.zw*1.6);
  float d=length((x-heart)*vec2(.86,1.)), shut=smoothstep(0.,.16,opens)*min(1.,dim), in_=shut*smoothstep(1.03,mix(.20,.90,smoothstep(.05,.6,opens)),length((x-pupil.xy)/pupil.zw)), mm=dot(m,m), nn=dot(n,n);
  float page=1.-.91*open*exp(-mm*mm*.6), quiet=(1.-mix(.72,.46,fl)*open*exp(-nn*nn*.7))*page;
  float add=(1.-faced)*dim*step(.001,lit)*(.05+.62*fl)*(.34*exp(-d*d*2.2)+.12*exp(-d*1.5))+ring(d,goes);            // its heart's light in the water; and the first beat goes out through it (what it finds there lights up: water.ts SNOW)
  g=vec2(g.x*.80+g.y*.60,g.y*.80-g.x*.60); vec2 k=vec2(g.x/.100,(g.y+g.x*g.x*1.6)/.024); k*=k;
  float wet=shut*smoothstep(.78,1.,opens)*min(1.,lit)*page*(.80+.9*fl)*exp(-dot(k,k));                                          // what light there is, on the wet of the eye
  float l=((own+add+stone)*(1.+.3*near()+2.4*answer())*quiet+p.r)*(1.-.86*in_)+wet+(thread.y>0.?under():0.);
  float hue=mix(-1.,1.,mix(warm,mix(.30,.72,fl),add/max(own+add,.0001))), hides=max(s.b*.9*shade,min(b.b,1.)*.8*min(1.,lit))*(1.-woven_)+in_*.9;
#else
  const float add=0.; float l=own+stone+p.r, hue=mix(-1.,1.,warm), hides=s.b*.9*shade;
#endif
  hue=mix(hue,-.45+smoothstep(.12,.9,l),(p.r+stone)/max(p.r+stone+own+add,.0001)); hue=mix(hue,-.10,smoothstep(0.,.5,seventy));
  return vec4(1.-exp(-(l+seventy)*1.6),hue,hides,seventy/(l+seventy+.0001));
}`;

/** Its corners, where what is the same all over the picture is reckoned: how bright the beat is at the heart, and the rings of light that go out from the first one and from a choice. */
export const GATHERS = `#version 300 es
precision highp float; in vec2 at; out vec2 uv; flat out float fl; flat out vec3 goes, says;
uniform vec3 lean; uniform float beat, beats, stroke, heave, lit, faced, dim, open, calm;
float burst(float a){ return a<0.?0.:smoothstep(0.,.012,a)*(exp(-a*11.)+.36*exp(-a*2.2)); }
void main(){
  float went=max(0.,beats*${F(BEAT)}), ago=lean.z; uv=at*.5+.5; gl_Position=vec4(at,0.,1.);
  fl=min(1.,(burst(beat)+burst(stroke)+${F(HEAVE.glows)}*burst(heave))*step(.001,lit));
  goes=vec3(.1+went*1.5,1./(.10+went*.30),(1.-faced)*dim*step(.001,lit)*exp(-went*1.6)*step(0.,beats)*.17*calm);
  says=vec3(.05+ago*.34,1./(.035+ago*.055),exp(-ago*.95)*smoothstep(0.,.2,ago)*open*calm);
}`;
