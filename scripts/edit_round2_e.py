import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:90])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)

sub('src/render/deep/between.ts', [
("""BEAT.strong * Math.exp(-((((s * BEAT.pace) % BEAT.apart) - 0.2 - a) / BEAT.long) ** 2));""",
 """BEAT.strong * Math.exp(-((((s * BEAT.pace) % BEAT.apart - 0.2 - a) / BEAT.long) ** 2)));"""),
("""        if (ran[i]) thread(i, bright * (1 - smooth(0, 0.3, o)));
        continue;""","""        thread(i, bright * (1 - smooth(0, 0.3, o)));
        continue;"""),
("""      if (ran[i] && o < starts) thread(i, bright * (1 - clamp(o / starts)));
""","""      if (o < starts) thread(i, bright * (1 - clamp(o / starts)));
"""),
("""        const [most, k] = [mostOf(figure, h), now.calm ? 1 : smooth(RECEDES[0], RECEDES[1], waits)];
        if (o < 0) {
          const wide""","""        const [most, k] = [mostOf(figure, h), now.calm ? 1 : smooth(RECEDES[0], RECEDES[1], waits)];
        if (now.calm) near = most; // (nothing moves: it is there as large as it will be)
        else if (o < 0) {
          const wide"""),
("""        } else if (!now.calm) near = held_""","""        } else near = held_"""),
])

sub('src/render/deep/water.ts', [
("""uniform sampler2D light, land, edge; uniform float rows, gain, dusk, sunk, t, landed; uniform vec4 flame, door, tint, field; uniform vec3 glow;
""","""uniform sampler2D light, land, edge; uniform float rows, gain, dusk, sunk, t, landed, flare; uniform vec4 flame, door, tint, field; uniform vec3 glow;
"""),
("""/** The land beyond it, as its window shows it; where there is no picture of it (yet), its mist. */
""","""/** The land beyond it, as its window shows it; where there is no picture of it (yet), its mist; and as one walks into it nothing but its light (\\`flare\\`), as the gate itself has it by then (render/shaders/portal.ts). */
"""),
("""  return mix(mist,far*(.72-.25*rim)+burn(tint.rgb,.45*rim),landed);
}""","""  vec3 seen=mix(mist,far*(.72-.25*rim)+burn(tint.rgb,.45*rim),landed);
  float ray=pow(.5+.5*sin(th_(q)*9.+t*.5)*sin(th_(q)*14.-t*.4+2.),1.6), r=length(q*vec2(1.,.8))/40.;
  return mix(seen,burn(tint.rgb,clamp(1.12-.52*r+.2*ray*min(1.,r*2.),.5,1.)),flare*smoothstep(1.35,.75,r+1.-flare));
}"""),
("""/** Metres inside the gate's opening""","""float th_(vec2 q){ return atan(q.y,q.x); }
/** Metres inside the gate's opening"""),
("""    c+=burn(tint.rgb,floor(door.w*beyond(p,in_)*gain*26.+d)/26.);""",
 """    c+=burn(tint.rgb,floor(door.w*(1.+.9*flare)*beyond(p,in_)*gain*26.+d)/26.);"""),
])

sub('src/render/deep/picture.ts', [
("""        gl.uniform1f(at.landed, seen);
""","""        gl.uniform1f(at.landed, seen);
        gl.uniform1f(at.flare, m.flare);
"""),
])

sub('src/render/deep/runner.ts', [
("""  | { readonly gate: Opening } // the opening of the gate that is walked into
""","""  | { readonly gate: Opening } // the opening of the gate that is walked into
  | { readonly mouth: Two; readonly metre: number } // where that gate is seen by now (its middle), and how large a metre of it (the picture's pixels)
"""),
("""  | { readonly shut: true } // nothing of it stands any more
""","""  | { readonly stir: true } // the last of it is going
  | { readonly shut: true } // nothing of it stands any more
"""),
("""    else if ('shut' in m) journey.shut();
""","""    else if ('mouth' in m) journey.mouth(m.mouth, m.metre);
    else if ('stir' in m) journey.stir();
    else if ('shut' in m) journey.shut();
"""),
])

sub('src/ui/deep.ts', [
("""  /** Nothing of the world stands any more. */
  shut(): void;
""","""  /** Where that gate is seen by now (its middle, in shares of the game's picture from its top left), and how large a metre of it (a share of the picture's height): it stands there until nothing else does. */
  mouth(at: readonly [number, number], metre: number): void;
  /** The last of the world is going: the first of the seventy lights may set out. */
  stir(): void;
  /** Nothing of the world stands any more. */
  shut(): void;
"""),
("""  const setOut = (): void => {""","""  /** So much of the height of the game's picture, in the deep's own pixels. */
  const high = (share: number): number => (share * pictureBox(innerWidth, innerHeight).height * (devicePixelRatio || 1)) / grid.k;
  const setOut = (): void => {"""),
("""      const metre = (pictureBox(innerWidth, innerHeight).height * (devicePixelRatio || 1)) / grid.k;
      tell({ begin: { ...how, flame: at(how.flame), gate: how.gate && { ...how.gate, metre: how.gate.metre * metre } }, journey });
""","""      tell({ begin: { ...how, flame: at(how.flame), gate: how.gate && { ...how.gate, metre: high(how.gate.metre) } }, journey });
"""),
("""    shut: () => tell({ shut: true }),
""","""    mouth: (place, metre) => tell({ mouth: at(place), metre: high(metre) }),
    stir: () => tell({ stir: true }),
    shut: () => tell({ shut: true }),
"""),
])
