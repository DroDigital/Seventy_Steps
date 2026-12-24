"""The investigator's revolver (2026-12-22, built again): a six-shot double-action of the 'nineties in worn nickel with a walnut plough grip. Its own frame is a hand's as it is held:
the bore along -y at z = 0.03 (the muzzle at y = -0.30, where the flash sits), its sights up, +z, its grip down, -z, on the line grip.py's hold closes on. The same grip
stands out of the holster at his belt while it is there. 2026-12-23: rounder, and with the gloss of nickel, walnut and brass: the light does what `lit` painted.
"""
import numpy as np
from kit import box, cylinder, lathe, loft, merge, shade, torus
from kit_forms import curve, extrude, tube

BORE = 0.030
MUZZLE = -0.300
CHAMBERS = BORE - 0.0125  # the line the cylinder turns on, below the bore
STOCK = [(-0.110, 0.0215, 0.0108, 0.0165), (-0.0950, 0.0065, 0.0124, 0.0160), (-0.0815, -0.0085, 0.0142, 0.0152), (-0.0695, -0.0240, 0.0150, 0.0150),
         (-0.0580, -0.0405, 0.0154, 0.0160), (-0.0480, -0.0565, 0.0158, 0.0178), (-0.0425, -0.0655, 0.0146, 0.0172), (-0.0400, -0.0695, 0.0110, 0.0130)]  # down the grip: y, z, half across, half deep

NICKEL = np.array([.61, .64, .65])
WORN = np.array([.36, .385, .40])
DARK = np.array([.105, .115, .13])
WALNUT = np.array([.46, .215, .115])
BRASS = np.array([.80, .56, .28])


PLATE, OILED = 0.93, 0.50  # how nickel shines, and oiled walnut


def lit(shape, edge=None, g=PLATE):
    """Its facets toned as worn metal: a little brighter above, darker below, and `edge` where one turns; with its gloss."""
    shape = shape.glossy(g)
    n = shape.normals()
    k = 0.92 + 0.14 * n[:, 2] + 0.05 * np.abs(n[:, 0])
    shape.c = shape.c * (np.round(np.clip(k, 0.5, 1.25) * 12) / 12)[:, None]
    if edge is not None:
        turn = (np.abs(n[:, 0]) > 0.25) & (np.abs(n[:, 2]) > 0.25)
        shape.c[turn] = 0.55 * shape.c[turn] + 0.45 * np.asarray(edge)
    shape.c = np.round(shape.c * 28) / 28  # (a part keeps a palette: bake.py `blob`)
    return shape


def oval(at, n_in, hw, hd, n=20, square=2.6):
    """A section of the grip: `hw` across x, `hd` along `n_in` (in the plane of the bore), rounder than a box and squarer than a circle."""
    a = 2 * np.pi * (np.arange(n) + 0.5) / n
    c, s = np.cos(a), np.sin(a)
    r = (np.abs(c) ** square + np.abs(s) ** square) ** (-1 / square)
    return np.asarray(at) + np.outer(r * c * hw, (1.0, 0, 0)) + np.outer(r * s * hd, n_in)


def stock():
    """The walnut grip between its nickel straps: the plough's curve, flared to the butt."""
    fine = curve(STOCK, 3)
    p = np.array([(0, y, z) for y, z, *_ in fine])
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    back = np.column_stack([0 * t[:, 0], -t[:, 2], t[:, 1]])  # in the plane of the bore, toward the web of his hand
    tone = np.interp(np.arange(len(fine) - 1), np.linspace(0, len(fine) - 2, 7), (.70, .82, .94, 1.0, 1.06, 1.0, .92))
    wood = lit(loft([oval(p[i], back[i], hw, hd) for i, (_, _, hw, hd) in enumerate(fine)][::-1], WALNUT, cols=[WALNUT * k for k in tone]), g=OILED)
    strap = lambda side, w: lit(loft([oval(p[i] + side * back[i] * (hd - 0.0012), back[i], w, 0.0032, n=12) for i, (_, _, hw, hd) in enumerate(fine)][::-1], WORN), NICKEL)
    out = [wood, strap(1, 0.0058), strap(-1, 0.0050)]
    for sign in (-1, 1):  # a brass escutcheon let into each cheek
        out.append(cylinder(.0042, .0050, .0026, 0, BRASS, n=18).turn(rz=np.pi / 2).move(sign * 0.0138, -0.0880, -0.0010).glossy(PLATE))
    out.append(torus(.0068, .0016, 0, -0.0372, -0.0745, WORN, axis='x', n=20, m=8).glossy(PLATE))  # the lanyard's ring
    return out


def fluted(y0, y1, r, deep, n=6, m=48):
    """The cylinder: six flutes cut in its forward half, a plain band behind them."""
    a = 2 * np.pi * np.arange(m) / m
    cut = np.maximum(0, np.cos(n * a)) ** 1.6
    ring = lambda y, k, s=1.0: np.column_stack([s * (r - deep * k * cut) * np.sin(a), np.full(m, y), CHAMBERS + s * (r - deep * k * cut) * np.cos(a)])
    ys = [(y0, 1.0, .93), (y0 + .002, 1.0, 1.0), (y0 + .62 * (y1 - y0), 1.0, 1.0), (y0 + .72 * (y1 - y0), 0.0, 1.0), (y1 - .002, 0.0, 1.0), (y1, 0.0, .95)]
    s = loft([ring(*v) for v in ys], WORN, cols=[NICKEL, WORN, WORN * .9, NICKEL * .9, NICKEL])
    n_ = s.normals()
    radial = s.tris().mean(axis=1) - (0, 0, CHAMBERS)
    radial[:, 1] = 0
    radial /= np.maximum(np.linalg.norm(radial, axis=1, keepdims=True), 1e-9)
    side = np.abs(n_[:, 1]) < 0.5
    s.c[side] *= np.round(np.clip(0.25 + 0.8 * np.einsum('ij,ij->i', n_, radial)[side], .3, 1.05) * 10)[:, None] / 10  # the flutes' flanks dark
    return lit(s)


def barrel():
    out = [lit(lathe([(MUZZLE, .0088), (MUZZLE + .0025, .0104), (-.262, .0106), (-.214, .0122), (-.2045, .0128)], WORN, n=22, cz=BORE, cols=[NICKEL, WORN, WORN, NICKEL * .86])),
           lathe([(MUZZLE - .0006, .0052), (MUZZLE + .0004, .0052)], DARK * .35, n=20, cz=BORE),  # the bore
           lit(box(.0062, .0905, .0040, 0, -.2500, BORE + .0118, WORN), NICKEL),  # the rib
           lit(extrude([(-.2965, BORE + .0130), (-.2700, BORE + .0130), (-.2775, BORE + .0225), (-.2880, BORE + .0240)], .0015, NICKEL)),  # the blade of the front sight
           lit(lathe([(-.276, .0038), (-.272, .0056), (-.264, .0056), (-.262, .0040), (-.2045, .0044)], WORN, n=14, cz=BORE - .0158, cols=[NICKEL, NICKEL, WORN, WORN * .85]))]  # the ejector's rod and its head
    return out


def frame():
    top, low = BORE + .0125, CHAMBERS - .0262
    out = [lit(extrude([(-.2055, top), (-.1420, top), (-.1330, top - .0010), (-.1330, top + .0072), (-.1980, top + .0066), (-.2055, top + .0040)], .0056, WORN), NICKEL),  # the top strap, over the cylinder
           lit(extrude([(-.2095, top + .001), (-.2040, top + .003), (-.1995, top - .004), (-.1995, low + .004), (-.2050, low), (-.2095, low + .010)], .0082, WORN * .92), NICKEL),  # before it
           lit(extrude([(-.2050, low - .0052), (-.1420, low - .0062), (-.1420, low + .0030), (-.1995, low + .0030)], .0070, WORN * .82), NICKEL),  # under it
           lit(lathe([(-.1525, .0222), (-.1490, .0232), (-.1450, .0216)], NICKEL * .82, n=30, cz=CHAMBERS), NICKEL),  # the recoil shield
           lit(extrude([(-.1480, top + .0064), (-.1330, top + .0062), (-.1240, top - .0040), (-.1120, top - .0100), (-.0960, top - .0165), (-.0900, top - .0270), (-.0980, top - .0400),
                        (-.1130, low + .0060), (-.1300, low - .0060), (-.1480, low - .0062)], lambda y, z: .0096 if y > -.142 else .0088, WORN * .95), NICKEL),  # the lock's case, down into the grip
           lit(cylinder(.0058, .0062, .0206, 0, NICKEL * .8, n=20).turn(rz=np.pi / 2).move(0, -.1220, BORE - .0150)),  # its plate's screw
           lit(extrude([(-.1330, top + .0010), (-.1290, top + .0118), (-.1190, top + .0170), (-.1115, top + .0150), (-.1130, top + .0118), (-.1200, top + .0095), (-.1225, top - .0040)], .0034, NICKEL * .9))]  # the hammer and its spur
    guard = [(-.1530, low - .004), (-.1568, low - .012), (-.1545, low - .021), (-.1440, low - .0278), (-.1290, low - .0288), (-.1165, low - .0238), (-.1070, low - .0135), (-.0995, low - .0030)]  # (room in it for a gloved finger)
    out.append(lit(tube([(0, y, z) for y, z in curve(guard, 3)], .0023, NICKEL * .85, n=10)))
    out.append(tube(curve([(0, -.1290, low - .002), (0, -.1318, low - .010), (0, -.1290, low - .0185)], 3), np.linspace(.0026, .0019, 7), NICKEL * .9, n=8).glossy(PLATE))
    return out


TRIGGER = (0.0, -.1335, CHAMBERS - .0262 - .0158)  # where the first finger lies on it, and where along the frame's side while he is not about to fire
BESIDE = (.0082, -.1800, CHAMBERS - .0262 - .0083)


def revolver():
    c = fluted(-.1985, -.1530, .0215, .0060)
    mouths = [lathe([(-.1992, .0040), (-.1984, .0040)], DARK * .4, n=16, cx=.0125 * np.sin(k * np.pi / 3), cz=CHAMBERS + .0125 * np.cos(k * np.pi / 3)) for k in range(6)]
    return [c, *mouths, *barrel(), *frame(), *stock()]


def in_holster():
    """What stands out of the holster: the grip, the hammer and the back of the lock, whose middle is at the origin (tools/player/body/gear.py `holstered` says where that is)."""
    y0, z0 = -.120, BORE - .010
    keep = [*stock(), *frame()[4:7]]
    return [s.move(0, -y0, -z0) for s in keep]


def cartridge():
    """One of its rounds as he has it between his thumb and first finger, held by the case with the lead ahead of them: its nose down its own y, the place he holds it at the origin."""
    case = lathe([(.0130, .0001), (.0130, .0064), (.0116, .0066), (.0110, .0054), (.0100, .0056), (-.0120, .0055)], BRASS, n=12)
    lead = lathe([(-.0120, .0052), (-.0165, .0050), (-.0200, .0038), (-.0222, .0018), (-.0226, .0001)], DARK * 2.6, n=12)
    return [lit(case), lit(lead, g=0.55)]


__all__ = ['revolver', 'in_holster', 'cartridge', 'merge', 'shade', 'TRIGGER', 'BESIDE']
