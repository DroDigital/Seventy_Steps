"""What the investigator carries, as the game's moves use it: the lantern at the belt, the revolver in its holster and in the hand, and the small things the
off-hand takes up for a move (the oil flask lobbed by `throw`, the Laudanum, West's Reagent in its syringe, the Powder of Ibn Ghazi, a match for the
lamp, the book of the incantation). Each is in the frame of the joint it hangs from or is held by (the hand's: the grip on the line (0, y, 0.02), the
business end down -y). Round 81: the props are new; the moves drew the hand empty before.
"""
import numpy as np
from kit import bevel, box, cylinder, hull_points, lathe, loft, merge, mix, prism, ring, shade, slab, sphere, torus, wedge
from palette import BRASS, DARK, LANTERN, LEATHER, PALE, SILVER, STEEL, bone, charcoal, rust, sea

PX, PY, PZ = 0.29, -0.005, 0.02  # where the lantern hangs from the belt (the pendulum's pivot: the `lantern` joint), in the torso's frame
LX, LY, LZ = 0.29, -0.255, 0.02  # the lantern's flame, in the torso's frame (the game's own light hangs there: src/render/investigator.ts)
FLAME_Y = LY - PY  # and in the lantern joint's
GREEN = np.array([0.17, 1.0, 0.63])  # Void Green, the anomaly colour: the Reagent glows it


def lantern_mount():
    """What the lantern hangs from, fixed on the belt (torso frame): a loop on the belt's end, a strap out to a brass clip over the lantern."""
    hanger = loft([ring(.21,.013,.024,cx=.151,cz=PZ,n=4),
                   ring(.063,.014,.021,cx=.199,cz=PZ,n=4),
                   ring(PY,.015,.014,cx=PX,cz=PZ,n=4)], PATINA, cols=[INK, PATINA*.84])
    return [hanger, box(.032,.025,.033,PX,PY,PZ,GILT)]


# A common brass edge and a cooler, almost black recess on all the investigator's kit.
INK = np.array([.093,.083,.086])
GILT = np.array([.86,.59,.295])
PATINA = np.array([.36,.231,.137])
NICKEL = np.array([.61,.64,.65])
OXIDE = np.array([.17,.20,.23])
WALNUT = np.array([.40,.162,.09])


def trim(shape, hue=GILT):
    """Worn highlights on the facets facing up, dark undersides and a few tarnished faces."""
    n = shape.normals()
    k = np.round(np.clip(.78 + .32*n[:,1] + .1*n[:,0], .52, 1.1)*10)/10
    shape.c = shape.c*k[:,None]
    edge = (n[:,1]>.35) & (n[:,1]<.93)
    shape.c[edge] = .71*shape.c[edge]+.29*hue
    return shape


def lantern():
    """A vented travelling lamp with a folded rim, curved guards and glints along the chimney."""
    s = []
    def turned(profile, bands):
        s.append(trim(lathe(profile, bands[0], n=11, cols=bands)))
    turned([(-.097,.057),(-.093,.071),(-.087,.071),(-.081,.065),(-.074,.06),
            (-.070,.064),(-.065,.064),(-.061,.035),(-.052,.026)],
           [PATINA,GILT,INK,OXIDE,PATINA,GILT,OXIDE,GILT])
    turned([(.06,.046),(.066,.068),(.071,.069),(.076,.056),(.084,.057),(.09,.058),
            (.103,.031),(.114,.029),(.119,.039),(.123,.038),(.129,.01)],
           [PATINA,GILT,INK,OXIDE,PATINA,OXIDE,INK,GILT,PATINA,OXIDE])
    # Thin, widely spaced reflections leave a clear line of sight to the separate flame.
    for i in range(4):
        angle = (i+.5)*np.pi/2
        rail = loft([ring(y,.005,.005,cz=r,n=4) for y,r in
                     [(-.072,.057),(-.045,.066),(.035,.065),(.07,.054)]],PATINA,
                    cols=[GILT,PATINA,GILT])
        s.append(rail.turn(ry=angle))
        s.append(box(.003,.084,.002,0,.002,.048,shade(NICKEL,.74)).turn(ry=angle-.17))
        s.append(box(.007,.015,.002,0,-.045,.048,STEEL).turn(ry=angle-.17))
        for sign in (-1,1):
            s.append(slab(.003,.133,.003,0,0,.048,OXIDE,rz=sign*.59).turn(ry=i*np.pi/2))
        s.append(box(.012,.008,.003,0,.080,.055,INK).turn(ry=i*np.pi/2))
    s.append(torus(.024,.005,0,.143,0,GILT,n=8,m=4))
    for i,axis in enumerate(('x','z','x','z')):
        link = torus(.009,.0028,0,0,0,NICKEL if i%2 else PATINA,axis=axis,n=6,m=3)
        s.append(link.scale(1,1.50,1).move(y=.175+i*.021))
    return [piece.move(y=FLAME_Y) for piece in s]


def flame():
    """The light stays at the centre of its bounding box as it gutters."""
    rings = [ring(y,r,r,cx=x,n=10) for y,r,x in
             [(-.062,.009,0),(-.03,.026,0),(-.007,.029,0),(.022,.016,-.005),(.045,.009,.002),(.062,.001,.012)]]
    return [loft(rings,LANTERN,cols=[LANTERN,LANTERN*1.12,[1.15,1.04,.80],LANTERN*1.08,LANTERN])]


# High on the waist of the fitted coat, with the loop sewn into the belt.
HOLSTER = (.112, .184, .144)
OIL = (-.11, .164, .15)


def holster():
    """Oxblood case with a burnished rim, shadowed interior and saddle stitches."""
    hide = np.array([.38, .176, .108])
    edge = np.array([.55, .303, .174])
    dark = hide * .52
    def section(y, w, d, x=0, z=0):
        return ring(y, w, d, x, z, ch=.48)
    # Turn the lip inward and down. Its lining stays visible in the empty case.
    shell = loft([
        section(-.202,.013,.017,.007,-.004), section(-.195,.021,.024,.007,-.004),
        section(-.113,.036,.038), section(-.061,.039,.041),
        section(-.056,.042,.044), section(-.039,.042,.044),
        section(-.038,.033,.036), section(-.079,.030,.031)
    ], hide, cols=[dark, hide, hide*1.08, edge, dark, edge, INK])
    # Polished facets along the gussets, with a warmer line on the exposed fold.
    for j in (1, 2):
        for i in (1, 3, 5, 7):
            shell.c[16*j+2*i:16*j+2*i+2] *= 1.24 if i == 1 else .76
    pieces = [shell, box(.041,.107,.057,0,-.013,-.052,dark)]
    tab = loft([ring(y,w,.004,cz=z,n=4) for y,w,z in
                [(-.115,.005,.041),(-.098,.013,.043),(-.054,.014,.047),(-.046,.012,.046)]],
               hide, cols=[edge, hide*.79, edge])
    pieces.append(tab)
    stud = lathe([(-.003,.009),(.002,.009),(.005,.006)], PATINA, n=6, cols=[PATINA,GILT])
    pieces.append(stud.turn(rx=np.pi/2).move(y=-.089,z=.047))
    for sign in (-1, 1):
        for j in range(6):
            t = (j+.5)/6
            x = .007*t + sign*(.018-.009*t)
            z = .038-.018*t
            y = -.113-.082*t
            pieces.append(hull_points([(x-.002,y+.004,z+.0017),(x+.002,y+.004,z+.0017),
                                       (x,y-.004,z+.001),(x,y,z+.004)],edge*1.24))
    return [s.move(*HOLSTER) for s in pieces]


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


def holstered_grip():
    hx, hy, hz = HOLSTER
    return [trim(slab(.044,.075,.052,hx,hy-.01,hz-.006,WALNUT,rx=.3,r=.006)),
            bevel(.036,.024,.052,hx,hy+.032,hz-.03,OXIDE,.004),
            slab(.046,.009,.054,hx,hy+.016,hz+.001,GILT,rx=.3,r=.002)]


def revolver():
    """The revolver in the hand, its bore along -y: grip, frame, six-chambered drum, barrel and sight (the tip at about y = -0.30; the flash sits there)."""
    wood, steel = WALNUT, OXIDE
    base = [bevel(0.045, 0.1, 0.06, 0, -0.06, 0.035, wood, 0.008),  # the grip
            bevel(0.05, 0.05, 0.075, 0, -0.125, 0.03, steel, 0.008),  # the frame
            lathe([(-0.196, 0.03), (-0.13, 0.03)], shade(steel, 1.12), n=12, cz=0.03),  # the drum
            lathe([(-0.30, 0.0105), (-0.196, 0.0135)], steel, n=12, cz=0.03),  # the barrel
            box(0.01, 0.018, 0.012, 0, -0.29, 0.046, shade(bone, 1.1)),  # the front sight
            bevel(0.016, 0.03, 0.03, 0, -0.1, 0.075, steel, 0.004),  # the trigger guard
            box(0.014, 0.02, 0.02, 0, -0.1, -0.008, shade(steel, 0.8))]  # the hammer

    # Period prop finish. A tarnished nickel edge with brass inlay and a walnut inset.
    # Rake the walnut silhouette around the existing wrist contact. Keep all clip markers.
    def inset(piece):
        return piece.move(y=.105,z=-.032).turn(rx=-.99).move(y=-.105,z=.032)
    base[0] = inset(base[0])
    s = [trim(piece,NICKEL) for piece in base]
    for y,r,tone in [(-.299,.012,NICKEL),(-.29,.012,PATINA),(-.203,.015,NICKEL),
                     (-.195,.031,GILT),(-.189,.031,INK),(-.14,.031,INK),(-.134,.031,NICKEL)]:
        s.append(cylinder(r,r,.004,y,tone,n=12,cz=.03))
    for k in range(10):
        s.append(box(.003,.035,.002,0,0,.03,INK).turn(ry=k*np.pi/5).move(y=-.165,z=.03))
    for sign in (-1,1):
        s.append(inset(bevel(.007,.079,.049,.022*sign,-.057,.035,WALNUT*1.35,.003)))
        s.append(inset(cylinder(.009,.009,.003,0,GILT,n=10).turn(rz=np.pi/2).move(.026*sign,-.032,.035)))
        s.append(inset(box(.002,.009,.009,.028*sign,0,0,PATINA).turn(rx=.785).move(y=-.032,z=.035)))
        s.append(bevel(.003,.026,.057,.025*sign,-.122,.03,NICKEL,.001))
        for j in range(4):
            s.append(inset(box(.002,.003,.022,.026*sign,0,0,PATINA).turn(rx=.46).move(y=-.081+.01*j,z=.035)))
    return s



def oil_loop():
    """The loop belongs to the belt and stays behind when the bottle leaves."""
    loop = torus(.023,.007,0,0,0,PATINA,axis='y',n=7,m=3)
    x, y, z = OIL
    return [box(.035,.087,.054,x,y-.002,z-.045,PATINA),
            trim(loop.scale(1,1.48,1)).move(x,y-.033,z)]


def oil_flask():
    """The same antique olive glass on the belt, in hand and among the pickups."""
    olive = np.array([.31,.30,.128])
    straw = np.array([.81,.68,.415])
    rust = np.array([.56,.156,.065])
    profile = [(-.262,.033),(-.254,.047),(-.234,.046),(-.223,.046),
               (-.157,.046),(-.136,.045),(-.11,.019),(-.054,.017),(-.043,.022)]
    glass = loft([ring(y,r,r*.87,n=7,rot=np.pi/2-np.pi/7) for y,r in profile],
                 olive, cols=[INK,olive*1.6,olive*.58,olive,olive*.71,olive*1.28,olive*.81,GILT])
    # Hand-painted label around the front three facets, edge glints on the dark glass.
    for j in (0,1,6):
        glass.c[42+j*2:44+j*2] = straw if not j else straw*.81
    for b in (1,3,4,5,6):
        glass.c[14*b+4:14*b+6] *= 1.48
    fold = loft([ring(-.044,.013,.013,n=4),ring(-.022,.017,.012,n=4),
                 ring(.004,.01,.006,cx=.014,n=4)],straw,cols=[PATINA,straw])
    def diamond(x,y,z,w,h,c):
        return hull_points([(x-w,y,z),(x+w,y,z),(x,y+h,z),(x,y-h,z),
                            (x,y,z-.003),(x,y,z+.003)],c)
    stamp = diamond(0,-.19,.037,.014,.025,rust)
    gleam = diamond(0,-.19,.039,.005,.012,GILT)
    return [s.move(z=.02) for s in (glass,fold,stamp,gleam)]


def laudanum_bottle():
    """Dark amber pharmacy glass, paper label with a double rule and red wax at the neck."""
    amber = np.array([.43,.17,.073])
    cream = np.array([.90,.78,.57])
    glass = [(-.192,.024),(-.188,.032),(-.181,.032),(-.176,.031),(-.106,.031),
             (-.099,.028),(-.088,.016),(-.044,.013),(-.041,.017),(-.032,.017)]
    s = [lathe(glass, amber, n=12, cols=[INK,amber*1.3,amber*.69,amber,amber*1.35,
                                         amber*.82,amber*.61,amber*1.65,amber]),
         lathe([(-.172,.032),(-.169,.0325),(-.166,.0325),(-.121,.0325),(-.118,.0325),(-.114,.032)],
               cream,n=12,cols=[cream,amber,cream,amber,cream]),
         cylinder(.012,.012,.002,-.031,INK,n=12),
         torus(.014,.002,0,-.031,0,GILT,n=12,m=4,axis='y'),
         cylinder(.014,.014,.006,-.051,[.53,.04,.027],n=12),
         cylinder(.015,.015,.009,-.058,GILT,n=10)]
    for angle in [0,np.pi]:
        # A poppy seal, pharmacist's rules and a folded corner.
        s.append(box(.016,.016,.001,0,0,.0327,WALNUT).turn(rz=.785).move(y=-.135).turn(ry=angle))
        for i,width in enumerate([.033,.024,.029]):
            s.append(box(width,.002,.001,0,-.149-.005*i,.0325,INK).turn(ry=angle))
    for a in [.7, 3.84]:
        s.append(box(.003,.010,.001,0,-.11,.031,cream).turn(ry=a))
        s.append(box(.002,.021,.001,0,-.074,.014,NICKEL).turn(ry=a))
    return [piece.move(z=.02) for piece in s]


def syringe():
    """A luminous graduated ampoule between aged brass fittings, with a nickel thumb ring."""
    s = [lathe([(-.28,.0012),(-.217,.0022),(-.21,.006),(-.202,.008),(-.198,.016),
                (-.19,.019),(-.184,.019),(-.18,.016),(-.084,.016),(-.079,.019),
                (-.068,.019),(-.064,.015)],OXIDE,n=10,
               cols=[NICKEL,GILT,PATINA,INK,GILT,PATINA,NICKEL,GREEN*.91,INK,GILT,PATINA]),
         bevel(.074,.009,.022,0,-.061,0,NICKEL,.003),
         cylinder(.009,.009,.018,-.052,PATINA),
         cylinder(.004,.004,.087,-.003,NICKEL),
         cylinder(.01,.008,.006,.029,GILT),
         torus(.017,.004,0,.049,0,GILT,n=12,m=5)]
    for sign in (-1,1):
        s.extend([box(.004,.107,.005,.016*sign,-.133,0,OXIDE),
                  box(.002,.095,.002,.009*sign,-.131,.013*sign,STEEL)])
        for k in range(9):
            s.append(box(.012 if k%4==0 else .006,.002,.001,0,-.091-k*.01,.016*sign,INK))
    return [piece.move(z=.02) for piece in s]


def powder_packet():
    """The Powder of Ibn Ghazi in a twist of paper held in the fist, its mouth open."""
    return [bevel(0.07, 0.1, 0.045, 0, -0.1, 0.03, shade(bone, 1.2), 0.008), bevel(0.074, 0.02, 0.05, 0, -0.045, 0.03, shade(bone, 0.9), 0.004), bevel(0.05, 0.012, 0.03, 0, -0.04, 0.03, GREEN * 0.6, 0.002)]


def match():
    """A lucifer match for the lamp, its head a spark."""
    return [bevel(0.008, 0.11, 0.008, 0, -0.07, 0.02, shade(bone, 0.9), 0.0015), bevel(0.014, 0.02, 0.014, 0, -0.135, 0.02, shade(LANTERN, 1.0), 0.003)]


def book():
    """The little black book the incantation is read from, held open on the palm."""
    cover = shade(charcoal, 2.2)
    return [bevel(0.2, 0.014, 0.13, 0, -0.095, 0.09, cover, 0.004), bevel(0.088, 0.02, 0.118, -0.047, -0.087, 0.09, shade(bone, 1.15), 0.002), bevel(0.088, 0.02, 0.118, 0.047, -0.087, 0.09, shade(bone, 1.1), 0.002),
            bevel(0.012, 0.03, 0.12, 0, -0.092, 0.09, shade(cover, 0.8), 0.003)]
