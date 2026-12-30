from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)
s = (R / 'src/render/deep/water.ts').read_text()
i = s.index(' * hangs behind the thing (`hull`) is hidden by it')
j = s.index('/** The seventy lights (render/deep/seventy.ts): x and y in')
s = s[:i] + ''' * hangs behind the thing (`hull`) is hidden by it, so that it is seen before any light of it is. When we sink (`sunk`, in screens, at `speed`)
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
  float shine=(mix(.022,.05,fast)+.20*pow(live,9.)*glimmer)/pow(z,.6)*mix(1.,2.1,dark);   // (before the thing's own lights are on, the eye is wider)
  if(z>2.1) shine*=1.-min(1.,textureLod(hull,p*.5+.5,0.).g*mix(1.35,2.2,dark));
  gl_PointSize=z<.95?2.:1.; if(z<.95) shine*=.6;
  shine*=(mix(1.,1.7,fast)+.25*max(0.,speed-1.))*(1.-.9*way)/sqrt(1.+126.*long_);   // (the longer it is drawn out, the thinner; but it is to be seen at any speed)
  if(streaks){
    p+=vec2(float(gl_InstanceID>>1)*2./(rows*aspect),(1.-2.*way)/rows);   // (a pixel long at the least)
    if((gl_InstanceID&1)==1&&head>long_+.05||gl_InstanceID>1&&z>=.95) p=vec2(9.);
  }
  l=vec2(shine,0.);
  gl_Position=vec4(p,0.,1.);
}`;

''' + s[j:]
(R / 'src/render/deep/water.ts').write_text(s)
sub('src/render/deep/picture.ts', [
('''/** The most a flake is drawn out into, as we sink. */
const STREAK = 18;
''', '''/** Screens a second past which we sink, and a flake is a streak. */
const SINKING = 0.05;
'''),
('''      const steps = m.speed > 0.05 ? Math.min(STREAK, 2 + Math.ceil(m.speed * 8)) : 1;
''', '''      const [flakes, streaks] = [Math.round((FLAKES * w * h) / (640 * 360)), m.speed > SINKING];
'''),
('''      gl.uniform1i(at.steps, steps);
      gl.bindVertexArray(none);
      gl.drawArraysInstanced(gl.POINTS, 0, Math.round((FLAKES * w * h) / (640 * 360)), steps);
''', '''      gl.uniform1i(at.streaks, streaks ? 1 : 0);
      gl.bindVertexArray(none);
      if (streaks) gl.drawArraysInstanced(gl.LINES, 0, flakes * 2, 4);
      else gl.drawArrays(gl.POINTS, 0, flakes);
'''),
])
