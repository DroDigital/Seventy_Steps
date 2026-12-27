"""
Forges the chariot's wagon (docs/MOUNTS.md) after the Studio's sculpt of it (sources.json: a small oak delivery wagon with a sprung
driver's bench): every board, strap, spoke and spring a piece of its own, on the bones the game moves it by, into public/mounts/wagon.s7m.
The sculpt's shape was drawn from and not baked: its wheels were not round and its boards not straight, and all of this turns, hinges or
springs. Its paint is kept: the oak, the iron and the leather are cut from the Studio's sculpts and laid along the pieces (swatches.py, wear.py).
`python -I tools/mounts/bake_wagon.py`.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from glb import BUILD  # noqa: E402  (it also finds tools/creatures)
import forge as F  # noqa: E402
from forge import BRASS, CANVAS, DARKWOOD, IRON, LEATHER, PALE, ROPE, TAN, WOOD, Forge, Page, write  # noqa: E402
from horse_tack import ROUND, unit  # noqa: E402
import relief  # noqa: E402
import wear  # noqa: E402
from swatches import Swatches  # noqa: E402

DEST = Path(__file__).resolve().parents[2] / 'public' / 'mounts' / 'wagon.s7m'
PACKED, SIZE = 1024, 2048  # the page its islands' gaps are cut for, and the page it is painted at
MATTER = {WOOD: wear.OAK, DARKWOOD: wear.DARK, PALE: wear.ASH, IRON: wear.IRON, BRASS: wear.BRASS, LEATHER: wear.HIDE, TAN: wear.TAN, CANVAS: wear.CLOTH, ROPE: wear.ROPE}
REAR, FRONT = np.array([.96, .72, -1.16]), np.array([.91, .51, .52])  # the wheels, where the ride's own numbers have them (render/mountCarriage.ts)
R_REAR, R_FRONT = .72, .51
LAMP = np.array([1.0, 1.42, -.30])
HINGE = np.array([0, .58, .86])
TREE = np.array([0, .66, 1.05])
TUG = np.array([.47, 1.30, 2.56])  # horse_tack.SHAFT, the horse standing 2.5 m ahead

BONES = [
    ('body', None, (0, .80, -.30)), ('axle', None, REAR * [0, 1, 1]), ('wheelRL', 'axle', REAR), ('wheelRR', 'axle', REAR * [-1, 1, 1]),
    ('fore', None, FRONT * [0, 1, 1]), ('perch', None, (0, .66, .52)), ('wheelFL', 'fore', FRONT), ('wheelFR', 'fore', FRONT * [-1, 1, 1]),
    ('shafts', 'fore', HINGE), ('tree', 'fore', TREE * [1, 1, 0] + [0, 0, .98]), ('lampL', 'body', LAMP), ('lampR', 'body', LAMP * [-1, 1, 1]),
]


def arc(centre, radius, a0, a1, n, x=0.0):
    a = np.radians(np.linspace(a0, a1, n))
    return np.stack([np.full(n, x), centre[0] + radius * np.sin(a), centre[1] + radius * np.cos(a)], 1), np.stack([np.zeros(n), np.sin(a), np.cos(a)], 1)


def spring(f, x, z, low, high, half, below, above):
    """An elliptic spring: two bundles of leaves bowed apart, its lower half on the bone `below`, its upper on `above`."""
    mid = (low + high) / 2
    for s, bone in ((-1, below), (1, above)):
        for k, share in enumerate((1.0, .74, .48)):
            q = np.linspace(-1, 1, 9)
            y = mid + s * ((high - low) / 2 - .008 - k * .0085) * (1 - (q * share) ** 2) + s * .004
            line = np.stack([np.full(9, x), y, z + q * share * half], 1)
            flex = [[(below, 1 - m), (above, m)] for m in np.clip((y - low) / (high - low), 0, 1)] if not k else bone
            if isinstance(flex, list):
                flex = [b for b in flex for _ in range(9)]
            f.bar(line, .046, .0085, [0, s, 0], IRON, flex)
    for s in (-1, 1):
        f.rod([(x - .03, mid, z + s * half), (x + .03, mid, z + s * half)], .013, IRON, ((below, .5), (above, .5)))
    f.box((x, low + .006, z), (.062, .030, .085), IRON, below)
    f.box((x, high - .006, z), (.062, .030, .085), IRON, above)


def strap(f, line, normals, bone, width=.042, bolts=()):
    f.bar(line, width, .008, normals, IRON, bone)
    for at, n in bolts:
        f.bolt(at, n, bone)


def forge():
    f = Forge([b[0] for b in BONES])
    up, ahead, left = np.eye(3)[1], np.eye(3)[2], np.eye(3)[0]
    B = 'body'
    foot, brow = .66, .775  # half the bed's width at its floor, and at the top of its sides

    # -- the bed: sills, cross-bearers, floor boards, flared sides of two boards, front board and tailboard
    for i, x in enumerate(np.linspace(-.535, .535, 5)):
        f.box((x, .905, -1.03), (.262, .028, 1.70), DARKWOOD, B, bevel=.006)
        f.box((x, .775, .26), (.262, .028, 1.00), DARKWOOD, B, bevel=.006)
    for z in (-1.80, -1.16, -.62, -.22):
        f.board((-.70, .868, z), (.70, .868, z), .085, .052, up, WOOD, B)
    f.board((-.66, .738, .12), (.66, .738, .12), .085, .050, up, WOOD, B)
    f.board((-.66, .738, .52), (.66, .738, .52), .16, .050, up, WOOD, B)
    f.box((0, .70, .52), (.40, .035, .36), IRON, B)
    f.box((0, .84, -.225), (1.32, .16, .03), DARKWOOD, B)  # the drop between the two floors
    m = f.mark()
    f.board((.44, .835, -1.88), (.44, .835, -.18), .075, .062, up, WOOD, B)
    f.board((.44, .705, -.24), (.44, .705, .74), .075, .062, up, WOOD, B)
    lean = unit([.115, .44, 0])
    out = np.cross(ahead, lean) * -1
    side = lambda h, z: np.array([foot + .012, .90, z]) + lean * h  # noqa: E731
    for k, (h0, h1) in enumerate(((.0, .212), (.218, .430))):
        f.board(side((h0 + h1) / 2, -1.875), side((h0 + h1) / 2, -.17), h1 - h0, .026, out, WOOD, B)
    f.board(side(.447, -1.90), side(.447, -.15), .052, .026, lean, DARKWOOD, B)
    f.bar([side(.463, z) for z in np.linspace(-1.90, -.15, 6)], .040, .006, lean, IRON, B)
    for z in (-1.76, -1.22, -.70, -.24):
        a = [side(h, z) + out * .018 for h in (.44, .30, .15, .0)]
        strap(f, a + [np.array([.665, .865, z]), np.array([.60, .838, z])], [out, out, out, out, unit([1, -.6, 0]), -up], B,
              bolts=[(side(h, z) + out * .020, out) for h in (.385, .265, .165, .045)])
        f.bar([side(h, z) - out * .016 for h in (.44, .2, .02)], .034, .006, -out, IRON, B)
    # the drop front: its low side boards, cut to a sweep, and the rail that follows them
    low, crest = [], []
    zs = np.linspace(-.19, .78, 15)
    top = .80 + .30 * (1 - np.clip((zs + .19) / .52, 0, 1) ** 2) ** .5 * (zs < .33) + .30 * np.clip((zs - .42) / .36, 0, 1) ** 1.7
    top = np.maximum(top, .885)
    for s in (1, -1):  # its two faces
        p = np.concatenate([np.stack([np.full(15, foot + .012 + s * .013), np.full(15, .715), zs], 1), np.stack([np.full(15, foot + .012 + s * .013), top, zs], 1)])
        t = [q for i in range(14) for q in ((i, i + 1, i + 16), (i, i + 16, i + 15))]
        t = np.array(t)
        n = np.cross(p[t[0][1]] - p[t[0][0]], p[t[0][2]] - p[t[0][0]])
        f.add(p, t if n[0] * s > 0 else t[:, ::-1], np.stack([p[:, 2] + .2, np.clip((p[:, 1] - .70) / .42, 0, 1)], 1), WOOD, B,
              edge=np.stack([p[:, 1] - .91, np.full(30, .21), np.full(30, ROUND), np.full(30, .97)], 1))
    f.bar(np.stack([np.full(15, foot + .012), top + .004, zs], 1), .044, .012, up, IRON, B)
    f.bar([(foot + .012, .712, -.19), (foot + .012, .712, .78)], .034, .010, -up, IRON, B)
    for z in (-.02, .34, .66):
        t_ = np.interp(z, zs, top)
        strap(f, [(foot + .030, t_ - .01, z), (foot + .030, .72, z)], left, B, width=.036, bolts=[((foot + .034, y, z), left) for y in (.745, t_ - .04)])
    # the bench's end, its iron arm, and the leather pad on it
    f.box((.645, 1.00, .10), (.030, .36, .50), WOOD, B, bevel=.006)
    f.bar([(.665, 1.145, .345), (.672, 1.30, .365), (.672, 1.435, .315), (.672, 1.475, .20), (.672, 1.482, .0), (.672, 1.50, -.17), (.655, 1.55, -.205)], .030, .012, [[0, 0, 1], [0, .2, 1], [0, .8, .7], [0, 1, .2], up, up, up], IRON, B)
    f.rod([(.668, 1.17, .19), (.672, 1.32, .175), (.672, 1.472, .16)], .009, IRON, B)
    f.rod([(.668, 1.17, .02), (.672, 1.32, .015), (.672, 1.478, .0)], .009, IRON, B)
    f.box((.672, 1.497, .10), (.052, .026, .25), LEATHER, B, bevel=.012)
    f.ball((.672, 1.452, .322), .019, BRASS, B)
    # the lantern's bracket: a plate bolted to the side, a scroll out of it, the hook
    q = side(.33, LAMP[2]) + out * .016
    f.board(q - lean * .10, q + lean * .10, .062, .010, out, IRON, B, bevel=.004)
    f.bolt(q - lean * .075 + out * .005, out, B, kind=BRASS)
    f.bolt(q + lean * .075 + out * .005, out, B, kind=BRASS)
    f.rod([q + out * .004, (.86, 1.32, LAMP[2]), (.915, 1.415, LAMP[2]), (.965, 1.455, LAMP[2]), (1.0, 1.452, LAMP[2]), (1.022, 1.432, LAMP[2]), (1.012, 1.412, LAMP[2]), (.996, 1.413, LAMP[2])], .0105, IRON, B, scale=[1.5, 1.35, 1.1, 1, 1, .9, .8, .6])
    f.rod([(.80, 1.17, LAMP[2]), (.875, 1.24, LAMP[2]), (.90, 1.33, LAMP[2]), (.872, 1.355, LAMP[2]), (.862, 1.33, LAMP[2])], .007, IRON, B, scale=[1.2, 1, 1, .9, .7])
    # the step between the wheels, hung on two irons
    f.board((.72, .50, -.22), (.94, .50, -.22), .17, .016, up, IRON, B, bevel=.004)
    for z in (-.29, -.15):
        f.bar([(.66, .73, z), (.70, .64, z), (.73, .515, z), (.80, .492, z)], .024, .009, [[1, 0, 0], [1, 0, 0], [1, .2, 0], up], IRON, B)
    # the slim guard over the rear wheel, on two stays
    line, nn = arc((REAR[1], REAR[2]), R_REAR + .085, 28, 158, 17, x=.955)
    f.bar(line, .165, .012, nn, IRON, B)
    for a in (50, 90, 130):
        w = np.array([.955, REAR[1] + (R_REAR + .078) * np.sin(np.radians(a)), REAR[2] + (R_REAR + .078) * np.cos(np.radians(a))])
        f.rod([side(.36, w[2]) + out * .012, (w[0] - .10, w[1] - .035, w[2]), w], .010, IRON, B)
    # the tail: chains to the board, a step's hanger
    a, b = side(.44, -1.90), np.array([.60, 1.02, -2.0])
    for i in range(9):
        c = a + (b - a) * (i + .5) / 9 - up * .055 * np.sin(np.pi * (i + .5) / 9)
        d = unit(b - a)
        f.ring(c, np.cross(d, up if i % 2 else left), .0155, .0042, IRON, B, around=8, sides=4)
    f.bar([(.34, .83, -1.80), (.34, .78, -1.95), (.34, .60, -1.99), (.34, .535, -2.02), (.34, .53, -2.18)], .032, .010, [[0, 0, -1], [0, .3, -1], [0, 0, -1], [0, .6, -1], up], IRON, B)
    f.mirror(m)
    f.board((-.44, .545, -2.10), (.44, .545, -2.10), .20, .026, up, DARKWOOD, B)
    # the front board under the bench's back, the tailboard leaning out on its chains
    for i in range(3):
        f.board((-.665, 1.00 + i * .118, -.185), (.665, 1.00 + i * .118, -.185), .114, .026, ahead, WOOD, B)
    tilt = unit([0, .38, -.115])
    face = np.cross(left, tilt)
    for i in range(2):
        c = np.array([0, .915, -1.895]) + tilt * (.095 + i * .192)
        w = .665 + .05 * i
        f.board(c - left * w, c + left * w, .186, .026, face, WOOD, B)
    c = np.array([0, .915, -1.895]) + tilt * .395
    f.bar([c - left * .735, c + left * .735], .040, .010, tilt, IRON, B)
    for x in (-.40, 0, .40):
        a = [np.array([x, .915, -1.895]) + tilt * h - face * .018 for h in (.38, .2, .02)]
        strap(f, a + [np.array([x, .862, -1.90])], -face, B, width=.040, bolts=[(np.array([x, .915, -1.895]) + tilt * h - face * .021, -face) for h in (.33, .23, .14, .05)])

    # -- the bench: riser, seat board, buttoned cushion and back on an iron frame
    for i in range(3):
        f.board((-.63, .855 + i * .118, .335), (.63, .855 + i * .118, .335), .114, .022, ahead, DARKWOOD, B)
    f.board((-.665, 1.170, .10), (.665, 1.170, .10), .56, .026, up, WOOD, B)
    f.box((0, 1.205, .105), (1.26, .062, .50), LEATHER, B, bevel=.022)
    f.buttoned((0, 1.226, .105), left, -ahead, 1.22, .47, .042, 7, 3, B)
    back = unit([0, .60, -.075])
    fwd = np.cross(left, back)
    mid = np.array([0, 1.515, -.185])
    f.board(mid - left * .655 - fwd * .012, mid + left * .655 - fwd * .012, .56, .022, fwd, DARKWOOD, B)
    f.box(mid + fwd * .022, (1.27, .53, .05), LEATHER, B, turn=np.stack([left, back, fwd], 1), bevel=.020)
    f.buttoned(mid + fwd * .040, left, back, 1.24, .50, .046, 7, 3, B)
    f.lathe(mid + back * .268 - left * .66, left, [(0, 0), (0, .030), (.02, .040), (1.30, .040), (1.32, .030), (1.32, 0)], LEATHER, B, sides=14)
    for s in (-1, 1):
        f.ball(mid + back * .268 + left * s * .672, .026, BRASS, B)
        a = [mid + left * s * .56 + back * h - fwd * .028 for h in (.27, .0, -.27)]
        f.bar(a + [np.array([s * .56, 1.02, -.212])], .036, .010, -fwd, IRON, B)
        for h in (.2, -.02, -.22):
            f.bolt(mid + left * s * .56 + back * h - fwd * .032, -fwd, B)
    # -- the footboard, sloping up before the driver, its toe rail and brass-capped dash
    slope = unit([0, .40, .235])
    face = np.cross(left, slope)
    for i in range(3):
        c = np.array([0, .775, .755]) + slope * (.075 + i * .152)
        f.board(c - left * .672, c + left * .672, .148, .024, face, WOOD, B)
    c = np.array([0, .775, .755]) + slope * .462
    f.lathe(c - left * .70, left, [(0, 0), (0, .017), (.02, .021), (1.38, .021), (1.40, .017), (1.40, 0)], BRASS, B, sides=12)
    for x in (-.52, 0, .52):
        a = [np.array([x, .775, .755]) + slope * h - face * .017 * s_ for h, s_ in ((.45, 1), (.22, 1), (.01, 1))]
        strap(f, a + [np.array([x, .722, .70])], -face, B, width=.036, bolts=[(np.array([x, .775, .755]) + slope * h - face * .020, -face) for h in (.40, .25, .08)])
    f.rod([(-.60, .905, .765), (.60, .905, .765)], .012, IRON, B)
    for x in (-.60, .60):
        f.rod([(x, .905, .765), (x, .885, .815)], .010, IRON, B)
    # the brake: a lever at the driver's right hand, its rod, and a block before each rear wheel
    f.bar([(-.735, .80, .30), (-.735, 1.05, .33), (-.735, 1.36, .40)], .030, .012, [-1, 0, 0], IRON, B)
    f.lathe((-.735, 1.35, .397), (0, .97, .22), [(0, .012), (.01, .018), (.06, .021), (.12, .019), (.135, .010), (.138, 0)], PALE, B, sides=10)
    f.rod([(-.735, .82, .30), (-.76, .70, .0), (-.76, .66, -.36)], .009, IRON, B)
    f.rod([(-.98, .66, -.385), (.98, .66, -.385)], .016, IRON, B)
    for s in (-1, 1):
        f.box((s * .96, .70, -.415), (.075, .20, .045), PALE, B)
        f.box((s * .96, .70, -.392), (.040, .12, .020), IRON, B)

    # -- what it carries: a strapped trunk, a rolled canvas, a coil of rope
    f.box((-.27, 1.075, -1.46), (.66, .30, .40), LEATHER, B, bevel=.02)
    f.box((-.27, 1.245, -1.46), (.67, .06, .41), LEATHER, B, bevel=.028)
    for x in (-.47, -.27, -.07):
        f.bar([(x, .925, -1.255), (x, 1.225, -1.252), (x, 1.279, -1.30), (x, 1.279, -1.62), (x, 1.225, -1.668), (x, .925, -1.665)], .040, .010, [ahead, unit([0, .3, 1]), unit([0, 1, .4]), unit([0, 1, -.4]), unit([0, .3, -1]), -ahead], TAN, B)
    for x in (-.594, .054):
        for y in (.945, 1.255):
            for z in (-1.274, -1.646):
                f.ball((x, y, z), .030, BRASS, B, rings=4, sides=8)
    f.lathe((.545, 1.007, -1.13), ahead, [(0, 0), (0, .070), (.012, .086), (.17, .088), (.185, .082), (.20, .089), (.68, .087), (.695, .081), (.71, .088), (.87, .086), (.88, .070), (.88, 0)], CANVAS, B, sides=18)
    for z in (-.945, -.435):
        f.lathe((.545, 1.007, z - .018), ahead, [(0, .083), (0, .094), (.036, .094), (.036, .083)], LEATHER, B, sides=18)
    for i in range(4):
        f.ring((.36, .945 + i * .030, -1.36), (0.04 * (-1) ** i, 1, .03), .175 - .008 * (i % 2), .0165, ROPE, B, around=20, sides=6)

    # -- a bench along the bed's right side for one who rides behind, a blanket folded on it, and an iron to hold by
    f.board((-.500, 1.215, -1.19), (-.500, 1.215, -.29), .31, .030, up, WOOD, B)
    for z in (-1.10, -.38):
        f.board((-.500, .919, z), (-.500, 1.200, z), .27, .026, ahead, DARKWOOD, B)
    f.board((-.500, 1.02, -1.10), (-.500, 1.02, -.38), .060, .022, left, WOOD, B)
    f.box((-.495, 1.246, -.745), (.335, .034, .56), CANVAS, B, bevel=.013)
    f.box((-.495, 1.276, -.735), (.325, .028, .52), CANVAS, B, bevel=.012)
    f.rod([(-.755, 1.33, -.36), (-.755, 1.50, -.37), (-.755, 1.53, -.44), (-.755, 1.53, -1.00), (-.755, 1.50, -1.07), (-.755, 1.33, -1.08)], .0115, IRON, B)

    # -- the rear axle and its springs
    f.board((-.80, .72, -1.16), (.80, .72, -1.16), .070, .085, up, WOOD, 'axle')
    f.bar([(-.80, .672, -1.16), (.80, .672, -1.16)], .050, .012, -up, IRON, 'axle')
    m = f.mark()
    f.rod([(.76, .72, -1.16), (.99, .72, -1.16)], .034, IRON, 'axle', sides=12, scale=[1.15, .9])
    spring(f, .535, -1.16, .762, .846, .36, 'axle', B)
    f.bar([(.535, .775, -1.115), (.535, .700, -1.112), (.535, .664, -1.16), (.535, .700, -1.208), (.535, .775, -1.205)], .040, .010, [ahead, ahead, -up, -ahead, -ahead], IRON, 'axle')
    f.mirror(m)

    # -- the fore-carriage: axle, springs, the fifth wheel it comes round on, the splinter bar
    f.board((-.74, .51, .52), (.74, .51, .52), .066, .080, up, WOOD, 'fore')
    f.bar([(-.74, .465, .52), (.74, .465, .52)], .048, .012, -up, IRON, 'fore')
    f.ring((0, .668, .52), up, .215, .013, IRON, 'perch', around=26, sides=8)
    f.ring((0, .688, .52), up, .215, .011, IRON, B, around=26, sides=8)
    f.board((-.52, .648, .52), (.52, .648, .52), .075, .036, up, WOOD, 'perch')
    f.board((0, .648, .30), (0, .648, .74), .060, .030, up, WOOD, 'perch')
    f.lathe((0, .60, .52), up, [(0, .02), (.0, .024), (.10, .024)], IRON, 'perch', sides=10)
    f.board((-.50, .565, .84), (.50, .565, .84), .060, .055, up, WOOD, 'fore')
    m = f.mark()
    f.rod([(.70, .51, .52), (.94, .51, .52)], .030, IRON, 'fore', sides=12, scale=[1.15, .9])
    spring(f, .44, .52, .552, .634, .30, 'fore', 'perch')
    f.bar([(.40, .545, .50), (.40, .545, .70), (.40, .552, .82)], .045, .014, up, IRON, 'fore')
    # the shaft: ash, ironed, from its eye on the bar out round the horse to the tug and the point of the shoulder
    z = np.array([.86, 1.05, 1.35, 1.75, 2.15, 2.56, 2.90, 3.12, 3.20])
    x = np.array([.40, .435, .485, .505, .492, .470, .455, .462, .475])
    y = np.array([.58, .660, .800, .985, 1.150, 1.300, 1.392, 1.422, 1.418])
    from scipy.interpolate import PchipInterpolator
    zz = np.linspace(z[0], z[-1], 26)
    line = np.stack([PchipInterpolator(z, x)(zz), PchipInterpolator(z, y)(zz), zz], 1)
    a = np.linspace(0, 2 * np.pi, 11)
    f.sweep(line, np.tile(left, (26, 1)), [(.031 * np.cos(q), .024 * np.sin(q)) for q in a], WOOD, False, 'shafts', scale=np.interp(zz, [.86, 1.4, 2.6, 3.2], [1.12, 1.05, .92, .70]))
    f.ball(line[-1], .026, BRASS, 'shafts')
    f.bar(line[:7] - up * .032, .034, .008, -up, IRON, 'shafts')
    f.lathe((.365, .58, .86), left, [(0, .016), (0, .030), (.07, .030), (.07, .016)], IRON, 'shafts', sides=12)
    f.rod([(.35, .58, .86), (.45, .58, .86)], .013, IRON, 'fore')
    for zq in (1.02, 2.38, 2.76):
        k = np.array([np.interp(zq, zz, line[:, i]) for i in range(3)])
        f.lathe(k - ahead * .014, unit(line[min(25, np.searchsorted(zz, zq) + 1)] - line[np.searchsorted(zz, zq) - 1]), [(0, .026), (0, .034), (.028, .033), (.028, .026)], IRON if zq < 2 else BRASS, 'shafts', sides=12)
    # the singletree's hook
    f.rod([(.405, .66, .98), (.408, .66, 1.02), (.402, .672, 1.05), (.395, .655, 1.062), (.396, .645, 1.045)], .0085, IRON, 'tree')
    f.lathe((.372, .66, .98), left, [(0, .022), (0, .029), (.030, .029), (.030, .022)], IRON, 'tree', sides=12)
    f.mirror(m)
    f.lathe((-.42, .66, .98), left, [(0, 0), (0, .016), (.02, .021), (.42, .034), (.82, .021), (.84, .016), (.84, 0)], WOOD, 'tree', sides=12)
    f.lathe((-.035, .66, .98), left, [(0, .033), (0, .039), (.07, .039), (.07, .033)], IRON, 'tree', sides=12)
    f.bar([(0, .598, .84), (0, .628, .90), (0, .618, .98), (0, .60, 1.0)], .040, .012, up, IRON, 'fore')
    f.lathe((0, .59, .98), up, [(0, 0), (0, .016), (.12, .014), (.125, .009), (.128, 0)], IRON, 'fore', sides=10)

    # -- the lanterns, hanging from their hooks
    m = f.mark()
    c, L = LAMP - up * .26, 'lampL'
    f.ring(LAMP - up * .012, ahead, .022, .0048, BRASS, L, around=12, sides=5)
    f.rod([c + (-.075, .125, 0), c + (-.070, .185, 0), c + (-.03, .222, 0), c + (0, .230, 0), c + (.03, .222, 0), c + (.070, .185, 0), c + (.075, .125, 0)], .0062, BRASS, L)
    f.lathe(c, up, [(-.142, 0), (-.142, .070), (-.134, .078), (-.112, .078), (-.106, .066), (-.098, .064)], BRASS, L, sides=16, hard=(1, 3))
    f.lathe(c, up, [(.090, .064), (.094, .088), (.104, .090), (.130, .058), (.146, .050), (.150, .036), (.172, .034), (.176, .046), (.184, .046), (.196, .020), (.200, 0)], BRASS, L, sides=16, hard=(1, 2, 6, 8))
    for i in range(4):
        a_ = np.pi / 4 + i * np.pi / 2
        d = np.array([np.cos(a_), 0, np.sin(a_)])
        f.rod([c + d * .072 - up * .11, c + d * .076, c + d * .072 + up * .098], .0065, IRON, L, sides=6)
    for h in (-.045, .045):
        f.ring(c + up * h, up, .0755, .0035, IRON, L, around=16, sides=4)
    f.lathe(c, up, [(-.104, .020), (-.090, .020), (-.082, .010), (-.070, .009)], BRASS, L, sides=8)
    f.mirror(m)

    # -- the wheels
    m = f.mark()
    f.wheel('wheelRL', REAR, R_REAR, .054, 14, sides=48)
    f.wheel('wheelFL', FRONT, R_FRONT, .050, 12, sides=40)
    f.mirror(m)
    return f


def painter(swatches):
    def paint(kind, u, edge, piece, pos, nrm, open_, texel):
        matter = np.select([kind == k for k in MATTER], list(MATTER.values()), wear.GLASS)
        return wear.muddied(*wear.painted(swatches, matter, u, edge, piece, pos, nrm, open_, texel), pos, nrm, .62)
    return paint


def main():
    names = [b[0] for b in BONES]
    f = forge()
    print('forged', f.tris, 'triangles in', f.pieces, 'pieces', flush=True)
    page = Page(f, PACKED, names)
    first, K, U = page.level(rays=12)
    r, rgb, gloss, form = page.dress(first, K, U, painter(Swatches()), SIZE)
    worn = relief.picture(r, rgb)
    print('stretch', r.surf.stretch(), flush=True)
    lods = [first] + [page.level(s, rays=r)[0] for s, r in ((.42, 8), (.15, 6))]
    marks = [('seat', 'body', (0, .79, .08)), ('mate', 'body', (-.47, .82, -.74)), ('singleL', 'tree', (.40, .66, 1.05)), ('singleR', 'tree', (-.40, .66, 1.05)), ('tugL', 'shafts', TUG), ('tugR', 'shafts', TUG * [-1, 1, 1]),
             ('flameL', 'lampL', LAMP - [0, .26, 0]), ('flameR', 'lampR', LAMP * [-1, 1, 1] - [0, .26, 0])]
    write(DEST, 'wagon', names, [b[1] for b in BONES], [b[2] for b in BONES], lods, .0, None, None, marks, maps=lambda blob: relief.pages(blob, [(r, worn, form, gloss)]))
    np.savez(BUILD / 'wagon_baked.npz', **{k: first[k] for k in ('pos', 'tris', 'uv', 'nrm', 'ao', 'bi', 'bw')}, page=worn)


if __name__ == '__main__':
    main()
