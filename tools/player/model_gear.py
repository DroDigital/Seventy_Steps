"""What the investigator carries, as the game's moves use it: the lantern at the belt, the flash of the revolver, and the small things the
off-hand takes up for a move (the oil flask lobbed by `throw`, the Laudanum, West's Reagent in its syringe, the Powder of Ibn Ghazi, a match for the
lamp, the book of the incantation). Each is in the frame of the joint it hangs from or is held by (the hand's: the grip on the line (0, y, 0.02), the
business end down -y). Round 81: the props are new; the moves drew the hand empty before.
"""
import numpy as np
from kit import Shape, bevel, box, cylinder, glossy, hull_points, lathe, loft, outward, ring, shade, sphere, torus
from kit_forms import curve, sweep, tube, turned
from palette import LANTERN, STEEL, bone, charcoal

PX, PY, PZ = 0.29, -0.005, 0.02  # where the lantern hangs from the belt (the pendulum's pivot: the `lantern` joint), in the torso's frame
LX, LY, LZ = 0.29, -0.255, 0.02  # the lantern's flame, in the torso's frame (the game's own light hangs there: src/render/investigator.ts)
FLAME_Y = LY - PY  # and in the lantern joint's
GREEN = np.array([0.17, 1.0, 0.63])  # Void Green, the anomaly colour: the Reagent glows it


# A common brass edge and a cooler, almost black recess on all the investigator's kit.
INK = np.array([.093,.083,.086])
GILT = np.array([.86,.59,.295])
PATINA = np.array([.36,.231,.137])
NICKEL = np.array([.61,.64,.65])
OXIDE = np.array([.17,.20,.23])
WALNUT = np.array([.40,.162,.09])


BRIGHTWORK, GLASS = .90, .70  # how brass and nickel shine, and how glass does


def trim(shape, hue=GILT):
    """Worn highlights on the facets facing up and dark undersides."""
    n = shape.normals()
    k = np.round(np.clip(.78 + .32*n[:,1], .52, 1.1)*10)/10
    shape.c = shape.c*k[:,None]
    edge = (n[:,1]>.35) & (n[:,1]<.93)
    shape.c[edge] = .71*shape.c[edge]+.29*hue
    return shape


def lantern():
    """A vented travelling lamp with a folded rim, curved guards and glints along the chimney, to the ring at its top."""
    s = []
    def spun(profile, bands):
        shine = {id(INK): .30, id(OXIDE): .62, id(PATINA): .78, id(GILT): .92}
        s.append(trim(lathe(profile, bands[0], n=24, cols=bands)))
        s[-1].g = np.repeat([shine[id(b)] for b in (*bands, bands[0], bands[-1])], [*[48] * len(bands), 24, 24])  # (its bands, then its foot and its top: kit.py `loft`)
    spun([(-.097,.057),(-.093,.071),(-.087,.071),(-.081,.065),(-.074,.06),
            (-.070,.064),(-.065,.064),(-.061,.035),(-.052,.026)],
           [PATINA,GILT,INK,OXIDE,PATINA,GILT,OXIDE,GILT])
    spun([(.06,.046),(.066,.068),(.071,.069),(.076,.056),(.084,.057),(.09,.058),
            (.103,.031),(.114,.029),(.119,.039),(.123,.038),(.129,.01)],
           [PATINA,GILT,INK,OXIDE,PATINA,OXIDE,INK,GILT,PATINA,OXIDE])
    # Thin, widely spaced reflections leave a clear line of sight to the separate flame.
    for i in range(4):
        angle = (i+.5)*np.pi/2
        path = curve([(0,-.073,.0555),(0,-.050,.0640),(0,-.010,.0672),(0,.035,.0650),(0,.071,.0535)], 4)
        rail = tube(path, .0036, PATINA, n=8)
        ends = np.abs(rail.tris()[:,:,1].mean(1) + .001) > .046
        rail.c[ends] = GILT
        s.append(rail.glossy(np.where(ends, .92, .78)).turn(ry=angle))
        s.append(box(.003,.084,.002,0,.002,.048,shade(NICKEL,.74)).glossy(.9).turn(ry=angle-.17))
        s.append(box(.007,.015,.002,0,-.045,.048,STEEL).glossy(.9).turn(ry=angle-.17))
        for sign in (-1,1):
            s.append(tube([(sign*.037*k,-.0553*k,.048) for k in (-1,0,1)], .0017, OXIDE, n=6).glossy(.7).turn(ry=i*np.pi/2))
        s.append(box(.012,.008,.003,0,.080,.055,INK).turn(ry=i*np.pi/2))
    s.append(torus(.024,.0036,0,.143,0,GILT,n=22,m=8).glossy(BRIGHTWORK))
    return [piece.move(y=FLAME_Y) for piece in s]


def chain():
    """The four links it hangs by: a part of its own, put away while the lantern stands on a seat (src/render/mountSeats.ts)."""
    s = []
    for i,axis in enumerate(('x','z','x','z')):
        link = torus(.0086,.0022,0,0,0,NICKEL if i%2 else PATINA,axis=axis,n=14,m=6).glossy(BRIGHTWORK if i%2 else .78)
        s.append(link.scale(1,1.50,1).move(y=FLAME_Y+.175+i*.021))
    return s


def flame():
    """The light stays at the centre of its bounding box as it gutters."""
    rings = [ring(y,r,r,cx=x,n=10) for y,r,x in
             [(-.062,.009,0),(-.03,.026,0),(-.007,.029,0),(.022,.016,-.005),(.045,.009,.002),(.062,.001,.012)]]
    return [loft(rings,LANTERN,cols=[LANTERN,LANTERN*1.12,[1.15,1.04,.80],LANTERN*1.08,LANTERN])]


def flash():
    """Hand-shaped burst of light. Short asymmetric rays keep the silhouette from vanishing end-on."""
    white = np.array([1.62,1.44,.95])
    gold = np.array([1.36,.79,.24])
    ember = np.array([1.,.345,.075])
    shapes = [loft([ring(y,r,r,cx=x,n=7) for y,r,x in
                    [(-.215,.001,.012),(-.099,.028,-.005),(-.054,.046,.002),
                     (-.018,.032,0),(.021,.009,0)]], white, cols=[gold,white,white,gold])]
    for i, (length, width, reach) in enumerate([
            (.112,.024,.12),(.074,.017,.037),(.093,.024,.061),(.128,.022,.097),
            (.067,.019,.07),(.097,.024,.04),(.081,.016,.124)]):
        turn = i*2*np.pi/7
        ray = loft([ring(-reach-.018,.001,.001,length,n=4),
                    ring(-reach*.48-.017,width,width*.67,length*.45,n=4),
                    ring(.004,.012,.01,.009,n=4)], gold, cols=[ember if i%2 else gold,white])
        shapes.append(ray.turn(ry=turn))
        if i%2 == 0:
            spark = hull_points([(.016,0,0),(-.014,0,0),(0,.005,.003),(0,0,-.005),(0,-.005,.003)],gold)
            shapes.append(spark.turn(rz=-.75).move(length+.025,-reach-.064,.008).turn(ry=turn))
    return shapes


def about(r, y0, y1, a0, a1, c, n=8, m=1):
    """A sheet laid round a bottle: from bearing `a0` to `a1` (0 ahead, radians), `m` rows of `n` faces; `c`: a colour, or one for a row and a column."""
    v = [(np.sin(a) * r, y, np.cos(a) * r) for y in np.linspace(y0, y1, m + 1) for a in np.linspace(a0, a1, n + 1)]
    f, col = [], []
    for j in range(m):
        for i in range(n):
            k = j * (n + 1) + i
            f += [(k, k + 1, k + n + 2), (k, k + n + 2, k + n + 1)]
            col += [c(j, i) if callable(c) else c] * 2
    return Shape(v, f, col)


def printed(outline, r, c, cuts=3):
    """A shape printed on a bottle's label: `outline` (along the round of it, up), metres, laid on a radius `r`; the faces fan from its middle."""
    q = np.asarray(outline, float)
    rim = np.vstack([a + (b - a) * k / cuts for a, b in zip(q, np.roll(q, -1, 0)) for k in range(cuts)])
    pts = np.vstack([q.mean(0), rim])
    v = np.column_stack([np.sin(pts[:, 0] / r) * r, pts[:, 1], np.cos(pts[:, 0] / r) * r])
    n = len(rim)
    turn = sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(q, np.roll(q, -1, 0))) > 0
    f = [(0, 1 + i, 1 + (i + 1) % n) if turn else (0, 1 + (i + 1) % n, 1 + i) for i in range(n)]
    return Shape(v, f, np.tile(np.asarray(c, float), (n, 1)))


def oil_flask():
    """Lamp oil in a bottle of old green glass: the oil standing two thirds up it, a paper label with a red lozenge, a rag stopped in its mouth. The same on the belt, in hand and
    among the pickups."""
    n = 22
    olive, oil, paper, print_ = np.array([.225, .235, .105]), np.array([.170, .115, .040]), np.array([.560, .455, .290]), np.array([.150, .110, .080])
    profile = [(-.264, .030), (-.261, .040), (-.253, .0452), (-.244, .0462), (-.180, .0462), (-.160, .0462), (-.147, .0440), (-.135, .0365), (-.123, .0255), (-.111, .0188), (-.099, .0170), (-.057, .0166),
               (-.054, .0208), (-.045, .0210), (-.041, .0165)]
    bands = [olive * .45, oil * .8, oil * 1.1, oil, olive, olive * 1.05, olive * 1.35, olive * 1.05, olive * .8, olive * .75, olive * .9, olive * 1.2, olive * 1.5, olive * .6]
    glass = lathe(profile, olive, n=n, cols=bands).glossy(GLASS)
    # the light through the glass: a little of it always, before his left hand and behind (what it throws back is the shader's: `GLASS`)
    mid = glass.tris().mean(1)
    for i in range(0, 2 * n * len(bands), 2):  # (by the pair of faces that make a side)
        mid[i:i + 2] = mid[i:i + 2].mean(0)
    a = np.arctan2(mid[:, 0], mid[:, 2])
    near = lambda at, wide: np.round(np.clip(1 - np.abs((a - at + np.pi) % (2 * np.pi) - np.pi) / wide, 0, 1) * 4) / 4  # (in steps: a part keeps a palette)
    glass.c = glass.c * (0.88 + 0.75 * near(1.15, .55) + 0.40 * near(-2.2, .6))[:, None]
    side = lambda j, i: paper * (.70 if i in (0, 9) else .84 if j in (0, 5) else 1.0) * (1 - .05 * ((i * 7 + j * 3) % 3))
    label = about(.0468, -.236, -.176, -1.05, 1.05, side, n=10, m=6)
    rules = [about(.0471, y, y + .0016, -.62, .62, print_, n=6) for y in (-.2295, -.1845)]
    lozenge = [printed([(-.0125, -.206), (0, -.2225), (.0125, -.206), (0, -.1895)], .0477, np.array([.42, .115, .060]))]
    rag = np.array([.440, .365, .255])
    stop = loft([ring(-.048, .0140, .0140, n=12), ring(-.040, .0178, .0170, n=12), ring(-.030, .0165, .0176, .0012, n=12), ring(-.018, .0128, .0116, .0035, .001, n=12), ring(-.006, .0098, .0076, .0080, .0015, n=12),
                 ring(.006, .0050, .0032, .0125, n=12)], rag, cols=[rag * .7, rag, rag * 1.12, rag * .86, rag * 1.05])
    cord = torus(.0176, .0021, 0, -.0610, 0, print_ * 1.6, axis='y', n=n, m=4)
    return [s.move(z=.02) for s in (glass, label, *rules, *lozenge, stop, cord)]


def laudanum_bottle():
    """Dark amber pharmacy glass, paper label with a double rule and red wax at the neck."""
    amber = np.array([.43,.17,.073])
    cream = np.array([.90,.78,.57])
    glass = [(-.192,.024),(-.188,.032),(-.181,.032),(-.176,.031),(-.106,.031),
             (-.099,.028),(-.088,.016),(-.044,.013),(-.041,.017),(-.032,.017)]
    s = [lathe(glass, amber, n=22, cols=[INK,amber*1.3,amber*.69,amber,amber*1.35,
                                         amber*.82,amber*.61,amber*1.65,amber]).glossy(GLASS),
         lathe([(-.172,.032),(-.169,.0325),(-.166,.0325),(-.121,.0325),(-.118,.0325),(-.114,.032)],
               cream,n=22,cols=[cream,amber,cream,amber,cream]),
         cylinder(.012,.012,.002,-.031,INK,n=20),
         torus(.014,.002,0,-.031,0,GILT,n=22,m=6,axis='y').glossy(BRIGHTWORK),
         cylinder(.014,.014,.006,-.051,[.53,.04,.027],n=20).glossy(.45),
         cylinder(.015,.015,.009,-.058,GILT,n=20).glossy(BRIGHTWORK)]
    for angle in [0,np.pi]:
        # A poppy seal and the pharmacist's three lines, printed on the round of the label.
        s.append(printed([(-.0113,-.135),(0,-.1463),(.0113,-.135),(0,-.1237)],.0333,WALNUT).turn(ry=angle))
        for i,width in enumerate([.033,.024,.029]):
            s.append(about(.0328,-.150-.005*i,-.148-.005*i,-width/2/.0328,width/2/.0328,INK,n=6).turn(ry=angle))
    return [piece.move(z=.02) for piece in s]


def syringe():
    """A luminous graduated ampoule between aged brass fittings, with a nickel thumb ring."""
    s = [lathe([(-.28,.0012),(-.217,.0022),(-.21,.006),(-.202,.008),(-.198,.016),
                (-.19,.019),(-.184,.019),(-.18,.016),(-.084,.016),(-.079,.019),
                (-.068,.019),(-.064,.015)],OXIDE,n=20,
               cols=[NICKEL,GILT,PATINA,INK,GILT,PATINA,NICKEL,GREEN*.91,INK,GILT,PATINA]).glossy(BRIGHTWORK),
         *glossy(BRIGHTWORK, bevel(.074,.009,.022,0,-.061,0,NICKEL,.003),
                 cylinder(.009,.009,.018,-.052,PATINA,n=16),
                 cylinder(.004,.004,.087,-.003,NICKEL,n=12),
                 cylinder(.01,.008,.006,.029,GILT,n=16),
                 torus(.017,.004,0,.049,0,GILT,n=22,m=8))]
    for sign in (-1,1):
        s.extend([box(.004,.107,.005,.016*sign,-.133,0,OXIDE),
                  box(.002,.095,.002,.009*sign,-.131,.013*sign,STEEL)])
        for k in range(9):
            w = (.006 if k%4==0 else .003)/.0163
            s.append(about(.0163,-.092-k*.01,-.090-k*.01,-w,w,INK,n=4).turn(ry=0 if sign > 0 else np.pi))
    return [piece.move(z=.02) for piece in s]


def powder_packet():
    """The Powder of Ibn Ghazi in a twist of paper held in the fist: a cone of it folded to a tail, its rim turned out and uneven, the powder heaped inside."""
    paper, rng = shade(bone, 1.12), np.random.default_rng(7)
    n = 16
    fold = 1 + 0.07 * np.cos(np.arange(n) * np.pi) + rng.uniform(-.04, .04, n)  # its pleats, dying out toward the mouth
    lip = rng.uniform(-.006, .007, n)
    def hoop(y, w, d, pleat, wave=0.0, twist=0.0):
        a = 2 * np.pi * np.arange(n) / n + twist
        k = 1 + (fold - 1) * pleat
        return np.column_stack([w * k * np.cos(a), y + lip * wave, .03 + d * k * np.sin(a)])
    outside = [hoop(-.178, .013, .004, 1.6, 0, 1.0), hoop(-.166, .009, .004, 1.5, 0, .8), hoop(-.153, .0042, .0040, 0, 0, .5), hoop(-.143, .011, .009, 1.6, 0, .2), hoop(-.126, .023, .0165, 1.2), hoop(-.100, .0320, .0215, .8),
               hoop(-.070, .0365, .0250, .5), hoop(-.048, .0390, .0275, .4, .7), hoop(-.042, .0425, .0305, .4, 1.0)]
    inside = [hoop(-.043, .0408, .0290, .4, 1.0), hoop(-.052, .0365, .0250, .4, .4), hoop(-.066, .0345, .0232, .4)]
    skin = outward(loft([*outside, *inside], paper, cols=[paper * k for k in (.84, .78, .70, .82, .94, 1.0, 1.0, 1.06, 1.1, .72, .55)]))
    heap = lathe([(-.067, .0355), (-.060, .026), (-.055, .013), (-.053, 0)], GREEN * .62, n=n, cz=.03).scale(1, 1, 1)
    heap.v[:, 2] = .03 + (heap.v[:, 2] - .03) * .68
    return [skin.glossy(.08), heap.glossy(.12)]


def oilcloth():
    """What a weapon oil is laid on with: a square of old linen folded in four and wound once about the blade (which runs down the middle of it), a corner of it hanging, wet where it has been used;
    and stopped in its upper end the phial it was wetted from, small and black, with a paper band."""
    linen, wet, black = np.array([.52, .46, .36]), np.array([.21, .185, .14]), np.array([.075, .070, .085])
    n = 14
    rng = np.random.default_rng(11)
    pleat = 1 + rng.uniform(-.09, .11, n)

    def hoop(y, r, twist, slant=0.0, deep=1.0):
        a = 2 * np.pi * np.arange(n) / n + twist
        k = 1 + (pleat - 1) * deep
        return np.column_stack([r * k * np.cos(a), y + slant * np.cos(a) + .003 * np.sin(3 * a), .02 + r * k * np.sin(a)])

    around = [hoop(.006, .0195, 0, .006, 1.6), hoop(-.004, .0245, .1, .006, 1.4), hoop(-.022, .0215, .2, .003), hoop(-.050, .0205, .3), hoop(-.076, .0215, .4, -.003), hoop(-.096, .0250, .5, -.007, 1.4), hoop(-.106, .0205, .6, -.008, 1.8)]
    skin = outward(loft(around, linen, cols=[wet, wet * 1.3, linen * .82, linen, linen * .88, wet * 1.35, wet]))
    # the corner that hangs from it, folded down its middle
    drop = []
    for s, w in ((0.0, .030), (.030, .026), (.062, .017), (.092, .006)):
        bow = .010 * np.sin(s * 34)
        drop.append(np.array([(-w, -.088 - s * .35, .036 + s * .80 + bow), (-w * .35, -.090 - s * .35, .043 + s * .80 + bow), (w * .2, -.090 - s * .35, .035 + s * .80 + bow), (w, -.088 - s * .35, .041 + s * .80 + bow),
                              (w * .2, -.094 - s * .35, .031 + s * .80 + bow), (-w * .35, -.094 - s * .35, .039 + s * .80 + bow)]))
    tail = outward(loft(drop, linen, cols=[linen * .86, linen, wet * 1.5, wet]))
    phial = lathe([(-.020, .0075), (-.004, .0080), (.002, .0135), (.010, .0150), (.052, .0150), (.057, .0130), (.058, 0)], black, n=16, cols=[black, black * 1.4, black, black * 1.25, black, black * .8]).glossy(GLASS)
    band = lathe([(.018, .0154), (.020, .0157), (.040, .0157), (.042, .0154)], bone, n=16, cols=[INK, bone * .82, INK])
    m = np.radians(24)  # leant out from under his thumb
    out = [skin.glossy(.06), tail.glossy(.06)]
    for part in (phial, band):
        y, z = part.v[:, 1].copy(), part.v[:, 2].copy()
        part.v[:, 1], part.v[:, 2] = y * np.cos(m) - z * np.sin(m) + .004, y * np.sin(m) + z * np.cos(m) + .036
        out.append(part)
    return out


def match():
    """A lucifer for the lamp: a split of pine, charred by the head, and the head a spark."""
    stick = loft([ring(y, w, w, 0, .02, n=4, rot=np.pi / 4) for y, w in ((-.130, .0030), (-.119, .0036), (-.108, .0038), (-.060, .0039), (-.015, .0038))], shade(bone, .95), cols=[charcoal * .8, shade(bone, .35), shade(bone, .82), shade(bone, .95)])
    return [outward(stick), sphere(.0082, shade(LANTERN, 1.05), at=(0, -.135, .02), detail=2, squash=(1, 1.3, 1))]


def book():
    """The little black book the incantation is read from, open on the palm: its two boards and its back, the leaves risen toward the gutter, a page of close writing on either side and a red ribbon."""
    cover, page, ink = shade(charcoal, 1.7), shade(bone, 1.12), shade(charcoal, 2.2)
    top = curve([(.0015, -.0925), (.010, -.0835), (.026, -.0785), (.050, -.0780), (.074, -.0810), (.0925, -.0865)], 3)  # the open page, from the gutter to the edge
    slab_ = lambda q, z0, z1, c, g=0.0: outward(loft([np.column_stack([q[:, 0], q[:, 1], np.full(len(q), z)]) for z in (z0, z1)], c)).glossy(g)
    out = []
    for side in (-1, 1):
        flip = np.array([side, 1.0])
        board = np.array([(.006, -.1010), (.101, -.0955), (.1015, -.0925), (.100, -.0915), (.006, -.0965)]) * flip
        block = np.vstack([top, [(.0905, -.0922), (.0015, -.0968)]]) * flip
        out += [slab_(board, .024, .156, cover, .42), slab_(block, .029, .151, page)]
        for k, long in enumerate((.86, 1, .95, 1, .9, .97, 1, .55, .93, 1, .96, .7)):
            z = .042 + k * .0082
            x = np.linspace(.013, .013 + .068 * long, 9) if side > 0 else np.linspace(.081 - .068 * 1.0, .081 - .068 * (1 - long), 9)
            y = np.interp(x, top[:, 0], top[:, 1]) + .0004
            v = [(side * a, b, z + dz) for dz in (0, .0026) for a, b in zip(x, y)]
            f = [t for i in range(8) for t in (((i, i + 9, i + 1), (i + 1, i + 9, i + 10)) if side > 0 else ((i, i + 1, i + 9), (i + 1, i + 10, i + 9)))]
            out.append(Shape(v, f, np.tile(ink, (len(f), 1))))
    back = tube([(0, -.0985, .024), (0, -.0985, .156)], .0068, cover, n=12).scale(1, 1, 1).glossy(.42)
    ribbon = sweep(curve([(.004, -.0885, .030), (.0065, -.0855, .090), (.005, -.0870, .150), (.008, -.0960, .166), (.006, -.1120, .172)], 4), lambda i: [(-.0002, -.0022), (.0004, 0), (-.0002, .0022)], np.array([.42, .07, .05]))
    return [*out, back, ribbon.glossy(.2)]
