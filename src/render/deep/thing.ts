/**
 * The body of the thing in the deep (2026-12-28, the author's choice of three; made anew 2026-12-30: docs/TITLE.md). It hangs in black water about the name and
 * is lit by nothing but itself: a clear outer bell of which only the edge is seen, a ribbed cup within it, a heart, a scalloped hem with a light at every notch,
 * threads that hang in bundles and sweep, four arms of lace. A beat's light runs from the heart to the hem and down the threads to their ends, and what it lit glows on,
 * colder as it fades. Turned to us its cup is an iris: the ribs are its fibres, the hollow is the pupil, and the threads stand about it as lashes.
 * What it does, and when: score.ts. GLSL only; render/deep/picture.ts draws it, into r its light, g that light by how warm it is (0 indigo, 1 orchid), b what it hides of the
 * water behind it.
 */

import { BEAT, FOCAL, HEART, LAGS, RUNS } from './score';
import { HASH } from './water';

/** The mesh of each of its bells (0 the clear one, 1 the cup, 2 the heart): how many round, how many down. */
export const BELLS = { round: 160, down: 44 } as const;
/** The threads: bundles, threads in one, and lengths in each. */
export const THREADS = { bundles: 8, each: 10, along: 60 } as const;
/** The arms: how many, how many lengths down, how many across. */
export const ARMS = { of: 4, along: 170, across: 30 } as const;
/** Points of light: strewn over its skin, and at the notches of its hem. */
export const MOTES = { strewn: 1500, hem: 16 } as const;

const F = (v: number): string => v.toFixed(4);

const SHARED = `
precision highp float; precision highp int;
const float TAU=6.28318530718, FOCAL=${F(FOCAL)}, HEM=${F(RUNS.hem)}, ENDS=${F(RUNS.ends)};
uniform mat3 turns[${LAGS}]; uniform vec3 ats[${LAGS}];   // how it stood, a little earlier each: what hangs from it comes after it
uniform float beat, course, faced, eyed, lit, shade, stroke, dim, aspect, rows;   // beat: how far into one (0..1); course: how far round its loop (0..1); faced: how far it has turned into the eye, and eyed: how far it is one; stroke: beats since its answer to a choice
${HASH}
float drawn(float x){ return smoothstep(0.,.13,x)*(1.-smoothstep(.17,.72,x))-.16*smoothstep(.78,.95,x)*(1.-smoothstep(.95,1.,x)); }   // (score.ts squeeze)
float pull(float late){ float c=drawn(fract(beat-late)), s=stroke-late; return s>0.&&s<1.?max(c,drawn(s)):c; }
float run(float down){ return down<1.?down*HEM:HEM+(down-1.)*ENDS; }
float since(float down){ float a=beat-run(down); return a<0.?a+1.:a; }   // beats since its light last came by there: 0 the heart, 1 the hem, 2 the threads' ends
float burst(float a){ return mix(.0293,1.,smoothstep(0.,.012,a))*(exp(-a*11.)+.36*exp(-a*2.2)); }
float flash(float down){ float s=stroke-run(down); return burst(since(down))+(s>0.?.8*burst(s):0.); }
float woken(float down){ return smoothstep(0.,.07,lit-down); }
float wakes(float s,float kind){ return smoothstep(0.,.20,lit*1.2-mix(kind<.5?.30:.14,1.,s)); }   // the bells: from the heart outward, the cup before the clear one about it
float heat(float down){ return mix(.24,.78,exp(-since(down)*5.)); }   // what it has just lit is nearly white and orchid, and goes through violet to indigo
/** One long, whichever way it points; and nothing at all where there is no way (never a number that is none: one such pixel would eat a hole into the glow). */
vec3 unit(vec3 v){ return v/max(length(v),1e-6); }
/** How far aside the slow water carries what hangs \`d\` below the hem (\`at\`: which of it, for no two bundles go quite together): it sweeps, and long waves go down it. */
vec2 drift(float d,float at){ float w=TAU*course, k=smoothstep(0.,mix(1.2,.5,faced),d);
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
  float c=pull(late+s*.045), d=pull(late+.055+s*.05), hem=smoothstep(.84,1.,s), flap=pow(.5+.5*cos(phi*16.),.6);
  float psi=s*1.78, r=pow(sin(psi),.90)*.835, y=(cos(psi)+.2078)/1.2078*.53;
  float in_=kind*(1.-smoothstep(.45,1.,s));
  r*=1.-.14*in_; y*=1.-.20*in_;
  r*=(1.-.25*c*smoothstep(0.,.9,s))*(1.+.014*sin(phi*3.+w*5.)*s); y*=1.+.15*c;
  r+=((c-d)*.13+.016*flap)*hem; y+=.016*sin(phi*2.-w*4.+1.)*s*s-(.055*flap-.02)*hem;
  return vec3(cos(phi)*r,y,sin(phi)*r);
}`;

/** One or two of its bells: `kinds`, which is the first of them, and how far on the next is. */
export const BELL = `#version 300 es
${SHARED}
uniform vec2 kinds; out vec3 P, N; out vec2 q; flat out float kind;
void main(){
  int c=gl_VertexID%${BELLS.round + 1}, r=gl_VertexID/${BELLS.round + 1}; kind=kinds.x+kinds.y*float(gl_InstanceID);
  q=vec2(float(c)/${BELLS.round}.,float(r)/${BELLS.down}.); float s=q.y, phi=q.x*TAU, t=max(s,.03);
  vec3 p=bell(s,phi,kind,0.), c0=s<t?bell(t,phi,kind,0.):p, a=bell(t+.02,phi,kind,0.)-c0, b=bell(t,phi+.04,kind,0.)-c0;
  P=turns[0]*p+ats[0]; N=turns[0]*cross(b,a); gl_Position=seen(P);
}`;

/** What every bell's skin is lit by. Each has a shader of its own, for the iris is dear, and only the cup has one. */
const SKIN = `#version 300 es
${SHARED}
in vec3 P, N; in vec2 q; flat in float kind; out vec4 o;
float line(float d,float w){ return 1.-smoothstep(w-.65,w+.65,d); }   // so many pixels from its middle, so many wide to either side
/** How far it is turned to us, and how much of it one looks through there. */
float facing(){ return abs(dot(unit(N),unit(-P))); }
float through(float f){ return min(1./max(f,.05),mix(8.,4.,smoothstep(.8,.97,q.y))); }
float edged(float f){ return pow(1.-f,3.5)*smoothstep(0.,.14,f)*(1.-.55*smoothstep(.80,.97,q.y)); }
float dark(float thin,float own){ return mix(own*thin,.10+.036*thin,shade); }   // how much it hides: before there is any light it is a dark in the water, and one can tell what kind of thing is as dark as that
vec4 shown(float l,float warm,float hides,float awake){ l*=before(P)*awake*dim; l=l>0.?min(l,8.):0.; return vec4(l,l*clamp(warm,0.,1.),hides*min(1.,dim*1.6)*max(shade,awake),0.); }`;

/** Unlit: the clear bell and the cup, as the dark that comes up in a long wait. */
export const BELL_SHADE = `${SKIN}
void main(){ float thin=through(facing()); o=vec4(0.,0.,dark(thin,mix(.035,.02,kind))*shade,0.); }`;

/** The clear bell, and the heart in the middle of it. */
export const CLEAR_LIGHT = `${SKIN}
void main(){
  float f=facing(), thin=through(f), edge=edged(f), s=q.y;
  if(kind<.5){                                                    // the clear bell: its edge, and what light there is from above on its crown
    float a=q.x*16., px=max(fwidth(a),.0001), fl=flash(s), grooves=line(abs(fract(a*4.)-.5)/(px*4.),.5)*smoothstep(.55,.95,s)*smoothstep(.5,.2,px*4.);
    float l=((.008*thin+.26*edge+.02*grooves)*(.62+1.7*fl)+.16*edge*max(0.,unit(N).y))*(1.-.9*faced);
    o=shown(l,heat(s)-.08,dark(thin,.035),wakes(s,0.));
  } else {                                                        // the heart, in four lobes
    float fl=flash(0.), frill=.5+.5*sin(q.x*TAU*24.+s*7.), foot=1.-smoothstep(.40,.95,s), core=pow(f,7.);
    float l=(.018*thin+.17*edge*(.6+.8*frill)+.30*core*(.12+fl))*(.40+1.15*fl)*foot*(1.-faced);
    o=shown(l,.46+.16*fl,0.,woken(0.));
  }
}`;

/** The cup within: its ribs, and turned to us the iris they are the fibres of. */
export const CUP_LIGHT = `${SKIN}
uniform vec3 iris; uniform vec4 pupil;
/** A field of chances, smooth, and whole again after \`n\` cells of its first way. */
float cells(vec2 p,float n){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); uint a=uint(mod(i.x,n))*31u, b=uint(mod(i.x+1.,n))*31u, c=uint(i.y+64.)*977u, d=c+977u;
  return mix(mix(h(a+c),h(b+c),f.x),mix(h(a+d),h(b+d),f.x),f.y); }
float ridge(float v,float k){ return pow(1.-abs(2.*v-1.),k); }
/** Its cup as an eye's iris: its light, and how warm that is. */
vec2 looks(){
  vec2 p=(gl_FragCoord.xy*2.-vec2(aspect,1.)*rows)/rows-pupil.xy; float far=length(p), e=length(p/pupil.zw); vec2 way=p/max(far,.001);
  float from=far/max(e,.001), to=iris.z*(1.-.25*pull(.045))+dot(way,iris.xy-pupil.xy), u=(far-from)/max(to-from,.02);   // 0 at the pupil's edge, 1 at the hem
  if(u<-.02||u>.94) return vec2(0.,.4);                                                             // (the pupil, and past its edge: nothing)
  float a=atan(p.y,p.x)/TAU+.5;
  a+=.010*(cells(vec2(a*11.,u*2.2+3.),11.)-.5)+.0032*(cells(vec2(a*37.,u*5.+9.),37.)-.5);
  float strands=ridge(cells(vec2(a*170.,u*1.4),170.),2.2)*.95+ridge(cells(vec2(a*300.,u*2.6+20.),300.),3.)*.5;
  strands*=.30+1.2*cells(vec2(a*46.,u*1.1+40.),46.);
  float ring=.26+.055*(cells(vec2(a*26.,50.),26.)-.5)+.03*(cells(vec2(a*70.,60.),70.)-.5), ruff=exp(-pow((u-ring)/.03,2.));
  float pits=smoothstep(.58,.82,cells(vec2(a*30.,u*3.2+70.),30.))*smoothstep(ring,ring+.1,u)*smoothstep(.9,.55,u);
  float lip=exp(-pow((u-.016)/.016,2.)), deep=1.-smoothstep(.70,.93,u), side=.74+.40*dot(way,vec2(.447,-.894));
  float l=smoothstep(-.012,.012,u)*(strands*mix(1.,.55,smoothstep(0.,.7,u))*(1.-.8*pits)+ruff*(.22+.5*strands)+lip*.55)*deep*side;
  float down=clamp(u,0.,1.)*.95, f=flash(down), stray=cells(vec2(a*5.,course*48.),5.)*cells(vec2(a*9.,course*72.+30.),9.);
  return vec2(l*(.30+.75*stray+1.15*f)*woken(down),mix(.68,.38,smoothstep(ring-.12,ring+.30,u))+.18*(heat(down)-.5));
}
void main(){
  float f=facing(), thin=through(f), edge=edged(f), s=q.y, a=q.x*16., px=max(fwidth(a),.0001), py=max(fwidth(s),.0001), warm=heat(s), fl=flash(s);
  // ribs that fork toward the hem, the canal round it, fine rings of muscle
  float x=abs(fract(a+.5)-.5); x=abs(x-.25*smoothstep(.40,.64,s)); x=abs(x-.125*smoothstep(.70,.88,s));
  float many=mix(16.,64.,smoothstep(.4,.88,s))/16., wide=mix(1.0,.55,s), rib=mix(line(x/px,wide),min(1.,2.*wide*px*many),smoothstep(.10,.30,px*many));
  float canal=exp(-pow((s-.945)/(py*1.1+.004),2.)), rings=.5+.5*cos(s*TAU*26.);
  float l=.013*thin*(.55+1.9*fl)*(.75+.5*rings*smoothstep(.45,.7,s))+rib*smoothstep(.06,.2,s)*(.18+1.0*fl)*(.55+.45*edge)+canal*(.17+.62*fl);
  if(eyed>.001){ vec2 e=looks(); l=mix(l,e.x,eyed); warm=mix(warm,e.y,eyed); }
  o=shown(l,warm,dark(thin,.02),wakes(s,1.));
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
vec3 hang(float at,float phi,float within,float len,vec4 r,float u){
  float w=TAU*course, tight=pull(u*.28), slack=1.-.45*tight;
  vec3 p=bell(.985,phi,0.,u*.30); p.xz*=(1.-within)*mix(1.-.16*u*u,1.+.30*u,faced); p.y-=u*len*(1.+.05*tight);
  float d=u*len; vec2 all=drift(d,at), own=vec2(sin(d*4.3+r.x*TAU-w*13.),cos(d*3.7+r.y*TAU-w*11.))*(.006+.045*smoothstep(0.,1.6,d));
  float curl=u*(15.+15.*r.z)-w*10.+r.w*TAU, c=.05*smoothstep(.45,1.,u)*r.z;
  p.xz+=(all+own)*slack*mix(1.,.85,faced)+c*vec2(cos(curl),sin(curl)); p.y+=c*.6*sin(curl*1.3);
  return posed(p,u*.92);
}
void main(){
  int id=gl_InstanceID, j=gl_VertexID>>1; float side=float(gl_VertexID&1)*2.-1., u=float(j)/float(ALONG); uint n=uint(id)*11u;
  vec4 r=vec4(h(n+1u),h(n+2u),h(n+3u),h(n+4u));
  float at=(float(id/EACH)+.5)/${THREADS.bundles}.*TAU; at-=.24*sin(2.*at);                         // fewer before and behind the words, more to either side
  float phi=at+((float(id%EACH)+.5)/float(EACH)-.5)*.62+(r.x-.5)*.07, within=.12*r.w*r.w, len=mix(1.25,3.1,r.y*r.y)*(id%EACH<2?.45:1.);
  vec3 p=hang(at,phi,within,len,r,u), p2=hang(at,phi,within,len,r,u+.012);
  float z=max(-p.z,.1), z2=max(-p2.z,.1), far=-ats[0].z; vec2 a=p.xy*FOCAL/z, b=p2.xy*FOCAL/z2, d=b-a; d=dot(d,d)<1e-10?vec2(0.,-1.):normalize(d);
  float own=.0040*FOCAL/z*rows*.5*mix(1.15,.45,pow(u,.7))*(.55+.9*r.x), off=1.5*abs(far/z-1.)*rows/360., wide=max(own+off,.62), out_=wide*1.9+.6;   // (off: what is nearer or farther than its heart is not sharp)
  a+=vec2(-d.y,d.x)*side*out_*2./rows;
  gl_Position=vec4(a.x/aspect*z,a.y*z,0.,z);
  float down=1.+u, beads=.62+.9*pow(.5+.5*sin(u*len*140.+r.y*9.),4.);
  float l=(.16*(1.-.5*u)+.80*flash(down)*(1.-.45*u))*beads*own/wide*smoothstep(0.,.05,u)*(1.-smoothstep(.72,1.,u))*(.35+.9*r.w)*before(p)*woken(down)*dim*smoothstep(.12,.5,-p.z)
    -.55*shade*smoothstep(0.,.05,u)*(1.-smoothstep(.25,1.,u));
  fine=vec4(side*out_,wide,l,clamp(heat(down)-.16*u-.04,0.,1.));
}`;

/** The arms: long veils, gathered into folds that run down them and wander, with a frill at either edge; so thin that every fold shows. They are seen from their flat side for the most part, and turn slowly as they hang. */
export const ARM = `#version 300 es
${SHARED}
out vec3 P, N; out vec2 q;
vec3 middle(float id,float u){
  float phi=(id<1.5?0.:TAU*.5)+(id==0.||id==3.?.50:-.50), d=max(0.,u-.09)*2.7;
  float r=(.07+.50*smoothstep(0.,.32,u)-.16*smoothstep(.45,1.,u))*(1.-.14*pull(.05+u*.3));
  vec3 p=vec3(cos(phi)*r,.20-2.5*u*(.62+.38*u),sin(phi)*r); p.xz+=drift(d,id*1.9)*1.25; return posed(p,.12+u*.75);
}
/** Where a place across it lies from its middle: its folds run down it and wander. */
vec3 fold(float id,float u,float v,mat3 way){
  float w=TAU*course, tw=.75*sin(u*4.-w*5.+id*1.7), k=smoothstep(0.,.16,u), wide=mix(.03,.15*(1.-.30*u)*(1.+.25*sin(u*7.-w*8.+id*2.3)),k), e=pow(abs(v),4.)*k, out_=sign(v);
  vec3 e1=way[0]*cos(tw)+way[1]*sin(tw), e2=way[1]*cos(tw)-way[0]*sin(tw);
  float f=v*8.+id*1.9+1.6*sin(u*4.5-w*9.+id)+.8*sin(u*9.-w*14.+id*3.), a=u*TAU*15.-w*19.+id*2.+out_*1.3;
  return e1*(v*wide+k*.020*cos(f)+out_*e*.016*cos(a))+e2*(k*.052*sin(f)*(1.-.4*abs(v))+e*.030*sin(a))+way[2]*e*.020*sin(a);
}
void main(){
  int n=gl_VertexID%${ARMS.across + 1}, r=gl_VertexID/${ARMS.across + 1}; float id=float(gl_InstanceID), u=float(r)/${ARMS.along}., v=float(n)/${ARMS.across}.*2.-1.;
  vec3 c=middle(id,u), goes=(middle(id,u+.01)-c)/.01, t=unit(goes), side=unit(cross(t,-c)); mat3 way=mat3(side,cross(side,t),t);
  vec3 at=fold(id,u,v,way); q=vec2(v,u); P=c+at; N=cross(goes*.003+fold(id,u+.003,v,way)-at,fold(id,u,v+.015,way)-at)*1e3; gl_Position=seen(P);
}`;
export const ARM_LIGHT = `#version 300 es
${SHARED}
in vec3 P, N; in vec2 q; out vec4 o;
void main(){
  float f=abs(dot(unit(N),unit(-P))), thin=min(1./max(f,.06),7.)*smoothstep(0.,.14,f), e=abs(q.x), px=max(fwidth(q.x),.001), u=q.y, down=.6+u*1.3;
  float hem=1.-smoothstep(.3,1.3,(1.-e)/px);
  float fl=flash(down), l=(.021*thin+.085*hem)*(.50+1.7*fl)*(1.-smoothstep(.50,1.,u))*smoothstep(.05,.24,u)*before(P)*woken(down)*dim*(1.-faced);
  l=l>0.?min(l,4.):0.;
  o=vec4(l,l*clamp(heat(down)+.06-.12*u,0.,1.),.02*thin*(1.-faced)*(1.-u),0.);
}`;

/** Points of light: strewn over the clear bell, each coming and going in its own time; and one at every notch of the hem. */
export const MOTE = `#version 300 es
${SHARED}
out vec2 l;
void main(){
  int i=gl_VertexID; bool hem=i<${MOTES.hem}; uint n=uint(i)*7u+900u; float r1=h(n), r2=h(n+1u), r3=h(n+2u), r4=h(n+3u);
  float s=hem?.965:.06+.92*sqrt(r1), phi=TAU*(hem?(float(i)+.5)/${MOTES.hem}.:r2);
  vec3 p=posed(bell(s,phi,0.,0.),0.); gl_Position=seen(p); gl_PointSize=hem?floor(3.*rows/360.+.5):max(1.,floor(rows/360.+.25));
  float own=.5+.5*sin(TAU*(course*(17.+floor(r3*22.))+r3)), f=flash(s);
  float light=hem?(.24+.18*own+1.5*f):(.06+.85*pow(r4,5.))*(.25+.75*own)+(.12+.9*pow(r4,3.))*f;
  l=vec2(light*before(p)*wakes(s,0.)*dim*mix(1.,hem?.8:.25,eyed),clamp(heat(s)+.05,0.,1.));
}`;
export const MOTE_LIGHT = `#version 300 es
precision highp float; in vec2 l; out vec4 o; void main(){ o=vec4(l.x,l.x*l.y,0.,0.); }`;

/**
 * All of it brought together, and the light it throws into the water about it. What it knows of the page: where the name and the menu stand (\`title\`, \`menu\`: middle and half
 * size, 0..1 from the bottom left), where the chosen line is and how many seconds ago it was chosen (\`lean\`). The light is quiet behind the words, and a choice sends a
 * faint ring of light out through it; \`open\`: how far there is a page at all (before the menu there is none). Under a place's name (\`title\`, between
 * two places) a thread of light lives, as under a chosen line: \`thread\`, how far it is drawn out and how strong.
 */
export const GATHER = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D body, points, soft, wide; uniform vec4 title, menu, pupil; uniform vec3 lean; uniform vec2 thread, heart, glint; uniform float faced, eyed, beat, beats, stroke, lit, shade, dim, aspect, open, calm, rows, t;
float burst(float a){ return a<0.?0.:smoothstep(0.,.012,a)*(exp(-a*11.)+.36*exp(-a*2.2)); }
float page(vec2 uv){ vec2 b=(uv-menu.xy)/(menu.zw*vec2(1.6,1.35)); return 1.-.91*open*exp(-dot(b,b)*dot(b,b)*.6); }
float quiet(vec2 uv,float f){ vec2 a=(uv-title.xy)/(title.zw*1.6); return (1.-mix(.72,.46,f)*open*exp(-dot(a,a)*dot(a,a)*.7))*page(uv); }
float ring(float r,float at,float w){ return exp(-pow((r-at)/w,2.)); }
float answer(vec2 uv){ vec2 d=(uv-lean.xy)*vec2(aspect,1.); return ring(length(d*vec2(.86,1.1)),.05+lean.z*.34,.035+lean.z*.055)*exp(-lean.z*.95)*smoothstep(0.,.2,lean.z)*open*calm; }
float near(vec2 uv){ vec2 d=(uv-lean.xy)*vec2(aspect,1.); return exp(-dot(d,d)*5.)*open; }
float under(vec2 uv){
  if(thread.y<=0.) return 0.;
  float x=(uv.x-title.x)/max(title.z*.92*thread.x,.001), y=(uv.y-title.y+title.w+4.5/rows)*rows, a=abs(x);
  float run=.62+.38*sin(x*7.-t*1.9*calm)*sin(x*3.1+t*1.2*calm), gleam=exp(-pow(fract(x*.5+.5-t*.23*calm)-.5,2.)*420.);
  return thread.y*smoothstep(1.,.25,a)*(run*step(abs(y),.5)*(.42+.75*gleam)+.10*exp(-y*y*.045));
}
void main(){
  vec4 b=texture(body,uv), s=texture(soft,uv), w=texture(wide,uv); vec2 p=texture(points,uv).rg, x=(uv*2.-1.)*vec2(aspect,1.);
  float f=min(1.,(burst(beat)+burst(stroke))*step(.001,lit)), d=length((x-heart)*vec2(.86,1.)), e=length((x-pupil.xy)/pupil.zw), in_=eyed*min(1.,dim)*smoothstep(1.03,.90,e);
  float hung=(1.-faced)*dim*step(.001,lit), glow=hung*(.05+.62*f)*(.34*exp(-d*d*2.2)+.12*exp(-d*1.5));                      // its heart's light in the water
  float went=beats*${F(BEAT)}, shock=hung*ring(d,.1+went*1.5,.10+went*.30)*exp(-went*1.6)*step(0.,went)*.17*calm;           // the first beat goes out through it (and what it finds there lights up: water.ts SNOW)
  vec2 g=(x-glint)/pupil.w; g=vec2(g.x*.80+g.y*.60,g.y*.80-g.x*.60);
  float wet=eyed*min(1.,dim)*min(1.,lit)*page(uv)*(.80+.9*f)*exp(-pow(abs(g.x)/.100,4.)-pow(abs(g.y+g.x*g.x*1.6)/.024,4.));    // what light there is, on the wet of the eye
  float own=b.r+s.r*.55+w.r*1.15, warm=(b.g+s.g*.55+w.g*1.05)/max(own,.0001); own/=1.+.30*own;
  float add=glow+shock, stone=b.a*.55, l=((own+add+stone)*(1.+.3*near(uv)+2.4*answer(uv))*quiet(uv,f)+p.r)*(1.-.86*in_)+wet+under(uv), seventy=p.g+s.a*2.6;
  float hue=mix(-1.,1.,mix(warm,mix(.30,.72,f),add/max(own+add,.0001))); hue=mix(hue,-.45+smoothstep(.12,.9,l),(p.r+stone)/max(p.r+stone+own+add,.0001)); hue=mix(hue,-.10,smoothstep(0.,.5,seventy));
  o=vec4(1.-exp(-(l+seventy)*1.6),hue,max(s.b*.9*shade,min(b.b,1.)*.8*min(1.,lit))*(1.-eyed)+in_*.9,seventy/(l+seventy+.0001));
}`;
