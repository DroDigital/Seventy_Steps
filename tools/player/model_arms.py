"""The investigator's weapons, each in its own frame (grip.py places it in the right hand's): the grip on the line (0, y, 0.02), the business end down -y, the edge
toward +z; the fist closes about y = -0.02 to -0.10 (grip.SEAT), so a grip is 15 to 18 mm round there, what is behind the little finger (a knob, a pommel, an axe's
foot) stands above -0.02 and a guard below -0.105. The fingers wrap round the -z side of the grip (the edge is on the thumb's side, as the clips were keyed), so a
knuckle-bow or a shell is on that side, over them. Lengths are the old ones, so a blow reaches as far as the hit boxes say it does. Round 81: the sword-cane has two
bodies, the stick it is carried as and the blade it is fought with. 2026-12-09: every weapon modelled again, finer (kit_forms.py: outlines, sweeps, blade sections).
"""
import numpy as np
from kit import lathe, loft, mix, outward, ring, shade, sphere, torus
from kit_forms import blade, diamond, extrude, sweep, tube, wedge_section
from palette import BRASS, LEATHER, SILVER, STEEL, bone, charcoal, rust

G = 0.02  # the grip's line, z
EBONY = shade(mix(rust, charcoal, 0.62), 1.45)
IRON = shade(charcoal, 1.4)
BRIGHT = shade(bone, 1.18)  # steel ground bright: an axe's bit, a razor's edge


def ridged(y0, y1, r0, r1, n_ridges, c, n=8):
    """A grip bound with wire or cord: a lathe from y0 up to y1 whose radius rises and falls `n_ridges` times between r0 (the grooves) and r1 (the turns)."""
    ys = np.linspace(y0, y1, 2 * n_ridges + 1)
    return lathe([(y, r1 if i % 2 else r0) for i, y in enumerate(ys)], c, n=n, cz=G)


def knob(c):
    """The sword-cane's silver knob over the little finger, on a collar: an urn turned, swelling and closing to a rounded crown."""
    return [lathe([(-0.03, 0.0175), (-0.026, 0.0195), (-0.02, 0.0195), (-0.016, 0.017)], shade(c, 0.85), n=10, cz=G),
            lathe([(-0.017, 0.0165), (-0.008, 0.021), (0.006, 0.026), (0.022, 0.0285), (0.036, 0.026), (0.047, 0.019), (0.054, 0.01), (0.057, 0.0)], c, n=10, cz=G)]


def cane_stick():
    """The sword-cane as it is carried: a black lacquered stick, a silver knob over the fist, a silver collar where the blade seats, a thin brass band and a silver
    ferrule shod with iron. (2026-12-22: ten centimetres longer, a stick a man of his height can lean on, and one the blade in it fits; how far that reaches is as it was.)"""
    return [*knob(SILVER),
            lathe([(-0.112, 0.0158), (-0.06, 0.0165), (-0.03, 0.016)], EBONY, n=10, cz=G),  # the grip, in the fist
            lathe([(-0.124, 0.0182), (-0.118, 0.0192), (-0.11, 0.0192), (-0.105, 0.0175)], SILVER, n=10, cz=G),  # the collar the blade's grip seats in
            lathe([(-0.903, 0.0138), (-0.5, 0.0156), (-0.124, 0.0172)], EBONY, n=10, cz=G),  # the sheath
            lathe([(-0.47, 0.0164), (-0.462, 0.017), (-0.455, 0.0164)], BRASS, n=10, cz=G),
            lathe([(-0.938, 0.006), (-0.931, 0.0115), (-0.921, 0.0133), (-0.883, 0.015), (-0.875, 0.0146)], SILVER, n=10, cz=G),  # the ferrule
            lathe([(-0.94, 0.0), (-0.937, 0.007)], IRON, n=10, cz=G)]


def cane_blade():
    """The sword drawn from it: the knob for a pommel, the stick's own black grip, its silver collar for a guard (a sword-cane has none), and a slim blade of
    four faces, a ridge down each flat, as long as the stick."""
    secs = [diamond(-0.124, 0.0058, 0.0118, G), diamond(-0.3, 0.0052, 0.0112, G), diamond(-0.6, 0.0042, 0.0096, G), diamond(-0.84, 0.003, 0.0064, G)]
    return [*knob(SILVER),
            lathe([(-0.112, 0.0158), (-0.06, 0.0165), (-0.03, 0.016)], EBONY, n=10, cz=G),
            lathe([(-0.124, 0.0182), (-0.118, 0.0192), (-0.11, 0.0192), (-0.105, 0.0175)], SILVER, n=10, cz=G),
            blade(secs, STEEL, tip=(0, -0.9, G))]


def cane_sheath():
    """What the blade is drawn from, the stick's lower part, as his left hand has it in a fight (2026-12-22): held by its mouth, to beat a blow aside with."""
    return [lathe([(0.0, 0.0125), (0.004, 0.0165), (-0.004, 0.0186), (-0.014, 0.0186), (-0.018, 0.0172)][::-1], SILVER, n=10, cz=G),  # its collar
            lathe([(-0.045, 0.0), (-0.004, 0.0118), (0.0, 0.0125)], shade(EBONY, 0.25), n=10, cz=G),  # the dark of its mouth
            lathe([(-0.779, 0.0138), (-0.376, 0.0156), (-0.016, 0.0172)], EBONY, n=10, cz=G),
            lathe([(-0.346, 0.0164), (-0.338, 0.017), (-0.331, 0.0164)], BRASS, n=10, cz=G),
            lathe([(-0.814, 0.006), (-0.807, 0.0115), (-0.797, 0.0133), (-0.759, 0.015), (-0.751, 0.0146)], SILVER, n=10, cz=G),
            lathe([(-0.816, 0.0), (-0.813, 0.007)], IRON, n=10, cz=G)]


# The head from the poll forward to the edge: at each z (back of the eye to the bit) the head's span along the haft (y from the hand's side to the haft's end) and
# its half-thickness; the beard hangs back toward the hand as the cheek runs out to the bit.
AXE_HEAD = [(-0.036, -0.79, -0.902, 0.02), (-0.026, -0.786, -0.908, 0.025), (0.046, -0.786, -0.91, 0.025), (0.066, -0.78, -0.908, 0.017),
            (0.09, -0.758, -0.908, 0.0105), (0.115, -0.732, -0.912, 0.0068), (0.14, -0.715, -0.918, 0.0046), (0.158, -0.71, -0.922, 0.0034),
            (0.172, -0.716, -0.919, 0.0018), (0.18, -0.728, -0.912, 0.0005)]


def axe_head(iron, bright):
    """The head lofted from the poll to the edge through AXE_HEAD's sections (each an octagon, chamfered top and bottom), its last stretch ground bright."""
    rings = []
    for z, lo, hi, hx in AXE_HEAD:
        ch = min(0.006, 0.4 * abs(lo - hi))
        rings.append(np.array([[hx, lo - ch, z], [hx, hi + ch, z], [hx * 0.5, hi, z], [-hx * 0.5, hi, z], [-hx, hi + ch, z], [-hx, lo - ch, z], [-hx * 0.5, lo, z], [hx * 0.5, lo, z]]))
    cols = [iron] * (len(rings) - 4) + [bright] * 3
    return outward(loft(rings, iron, cols=cols))


def axe():
    """A woodsman's felling axe: a hickory haft with a gentle swell, long enough behind the right hand for the left (2026-12-22: it takes two hands) and ending in a fawn's-foot knob, a
    forged head on its end with a poll, a long bearded bit ground bright along its edge, and the iron wedge in the eye."""
    hickory = shade(mix(rust, bone, 0.4), 1.25)
    haft = [ring(0.248, 0.011, 0.014, 0, G - 0.012), ring(0.241, 0.0165, 0.025, 0, G - 0.015), ring(0.226, 0.017, 0.026, 0, G - 0.012),
            ring(0.208, 0.0145, 0.019, 0, G - 0.006), ring(0.17, 0.0132, 0.0172, 0, G - 0.002), ring(0.08, 0.0134, 0.0172, 0, G), ring(-0.02, 0.0132, 0.0172, 0, G), ring(-0.1, 0.0138, 0.0178, 0, G), ring(-0.3, 0.0124, 0.0162, 0, G + 0.003),
            ring(-0.5, 0.0124, 0.0166, 0, G + 0.002), ring(-0.66, 0.0138, 0.0188, 0, G), ring(-0.78, 0.0142, 0.0196, 0, G), ring(-0.921, 0.0142, 0.0196, 0, G)]
    return [outward(loft(haft, hickory)),
            axe_head(IRON, BRIGHT),
            lathe([(-0.926, 0.0), (-0.921, 0.006)], shade(IRON, 0.8), n=6, cz=G),  # the wedge's end in the eye
            lathe([(-0.785, 0.0152), (-0.779, 0.0162)], shade(IRON, 0.8), n=8, cz=G)]  # where the haft enters the eye


def razor():
    """A straight razor, open, as a man fights with it: the tang in the fist and the horn scales swung back past the heel of the hand, a brass pin through them;
    a hollow-ground blade, its spine thick and its edge fine, with a square point."""
    horn = shade(mix(bone, charcoal, 0.42), 1.35)
    scales = [(-0.104, G - 0.011), (-0.104, G + 0.006), (-0.07, G + 0.01), (-0.02, G + 0.006), (0.025, G - 0.006), (0.05, G - 0.02), (0.056, G - 0.03),
              (0.046, G - 0.034), (0.02, G - 0.026), (-0.03, G - 0.018), (-0.075, G - 0.015)]
    shank = [(-0.09, G - 0.008), (-0.09, G + 0.004), (-0.106, G + 0.008), (-0.114, G + 0.016), (-0.114, G - 0.008)]
    edge, spine = G + 0.022, G - 0.006
    steel = [(-0.112, spine), (-0.268, spine), (-0.276, G - 0.002), (-0.276, G + 0.016), (-0.27, edge), (-0.13, edge), (-0.12, G + 0.017), (-0.115, G + 0.008)]

    def grind(y, z):  # hollow ground: 3 mm at the spine to a fraction of one at the edge
        return 0.0031 + (0.0005 - 0.0031) * min(1.0, max(0.0, (z - spine) / (edge - spine)) ** 0.7)
    return [extrude(scales, 0.0085, horn),
            sphere(0.0042, BRASS, at=(0.0088, -0.097, G - 0.004), detail=1), sphere(0.0042, BRASS, at=(-0.0088, -0.097, G - 0.004), detail=1),
            sphere(0.0036, BRASS, at=(0.0088, 0.04, G - 0.022), detail=1), sphere(0.0036, BRASS, at=(-0.0088, 0.04, G - 0.022), detail=1),
            extrude(shank, 0.0032, shade(STEEL, 0.85)),
            extrude(steel, grind, BRIGHT),
            extrude([(-0.115, spine - 0.0005), (-0.268, spine - 0.0005), (-0.268, spine + 0.006), (-0.115, spine + 0.006)], 0.0034, shade(STEEL, 0.8))]  # the spine


def rapier():
    """Zamacona's espada: an egg pommel, a grip bound with wire between two ferrules, S-curved quillons with finials, a knuckle-bow swept round the fingers to the
    pommel on the side of the edge, as the fist holds it (grip.py), a side ring on the outside of the hand, a squared ricasso and a long blade of four faces."""
    brass = BRASS
    wire = shade(mix(charcoal, bone, 0.35), 1.4)
    s = np.linspace(-1, 1, 9)
    quillon = np.column_stack([np.zeros(9), -0.113 - 0.016 * s * np.abs(s) - 0.008 * s * s, G + 0.098 * s])  # one end curls toward the blade, the other back
    bow = np.array([[0, -0.118, G + 0.04], [0, -0.114, G + 0.062], [0, -0.096, G + 0.077], [0, -0.068, G + 0.083], [0, -0.04, G + 0.076],
                    [0, -0.018, G + 0.055], [0, -0.008, G + 0.03], [0, -0.006, G + 0.012]])
    blade_secs = [diamond(-0.118, 0.0062, 0.0105, G, rib=0.0075), diamond(-0.155, 0.0062, 0.0105, G, rib=0.0075), diamond(-0.17, 0.0058, 0.0128, G, rib=0.0016),
                  diamond(-0.6, 0.0046, 0.0096, G, rib=0.0012), diamond(-1.04, 0.0026, 0.0046, G, rib=0.0006)]
    return [lathe([(-0.017, 0.0095), (-0.01, 0.016), (0.006, 0.0195), (0.022, 0.017), (0.033, 0.0105), (0.039, 0.004), (0.042, 0.0)], brass, n=10, cz=G),  # the pommel
            ridged(-0.103, -0.02, 0.0148, 0.0162, 9, wire),
            lathe([(-0.112, 0.0172), (-0.103, 0.0176), (-0.098, 0.0162)], brass, n=10, cz=G),  # the ferrules
            lathe([(-0.024, 0.0162), (-0.019, 0.0172), (-0.013, 0.0145)], brass, n=10, cz=G),
            tube(quillon, 0.0048, brass, n=6),
            sphere(0.0085, brass, at=tuple(quillon[0]), detail=1), sphere(0.0085, brass, at=tuple(quillon[-1]), detail=1),
            tube(bow, 0.0042, brass, n=6),
            torus(0.024, 0.0036, 0.028, -0.118, G, brass, axis='y', n=10, m=4),  # the side ring, on the back of the hand
            blade(blade_secs, STEEL, tip=(0, -1.09, G))]


def cutlass():
    """Obed Marsh's cutlass: a short black grip with a brass cap, a ship's sheet-brass guard (a dished plate at the blade and a broad band swept from it round the
    fingers to the cap, both on the edge's side, over the knuckles), and a heavy single-edged blade curving back from its edge, widening toward a clipped point."""
    brass = shade(mix(rust, bone, 0.55), 1.3)
    grip = shade(mix(charcoal, LEATHER, 0.35), 1.2)
    path = np.array([[0, -0.117, G + 0.088], [0, -0.104, G + 0.104], [0, -0.078, G + 0.106], [0, -0.052, G + 0.096], [0, -0.03, G + 0.073],
                     [0, -0.016, G + 0.045], [0, -0.012, G + 0.018]])
    widths = [0.034, 0.033, 0.03, 0.026, 0.021, 0.016, 0.013]
    band = sweep(path, lambda i: [(-0.0022, -widths[i]), (0.0022, -widths[i]), (0.0022, widths[i]), (-0.0022, widths[i])], brass)
    secs = []
    for t in np.linspace(0, 1, 7):
        cz = G - 0.075 * t * t  # the blade curves back, the edge on its outside
        secs.append(wedge_section(-0.122 - 0.6 * t, -0.008, 0.026 + 0.014 * np.sin(np.pi * min(1.0, t * 1.1) * 0.85), 0.0046 - 0.0022 * t, cz))
    return [lathe([(-0.022, 0.0168), (-0.015, 0.0188), (-0.004, 0.0178), (0.006, 0.0125), (0.011, 0.0)], brass, n=10, cz=G),  # the cap
            ridged(-0.11, -0.02, 0.0158, 0.0172, 4, grip),
            outward(loft([ring(-0.111, 0.04, 0.066, 0, G + 0.036, ch=0.5), ring(-0.116, 0.044, 0.07, 0, G + 0.038, ch=0.5),
                          ring(-0.122, 0.04, 0.066, 0, G + 0.036, ch=0.5)], brass)),  # the plate, dished
            band,
            blade(secs, mix(STEEL, rust, 0.1), tip=(0, -0.77, G - 0.075 - 0.002))]


WEAPONS = {'cane': ('wood', cane_stick), 'cane_drawn': ('cloth', cane_blade), 'axe': ('wood', axe), 'razor': ('cloth', razor), 'rapier': ('cloth', rapier), 'cutlass': ('cloth', cutlass)}


def ends(weapon):
    """[(x, y, z)]: the corners of a weapon's far end, whichever of them would touch the ground first as it is held one way and another."""
    v = np.concatenate([p.v for p in WEAPONS[weapon][1]()])
    found = {}
    for a in np.radians(np.arange(-75, 76, 15)):
        for b in np.radians((-35, 0, 35)):
            i = int((v @ np.array([np.sin(b), -np.cos(a) * np.cos(b), np.sin(a) * np.cos(b)])).argmax())
            found[tuple(np.round(v[i], 3))] = True
    kept = []
    for p in sorted((tuple(float(x) for x in p) for p in found if p[1] < -0.2), key=lambda p: p[1]):
        if all(np.linalg.norm(np.subtract(p, q)) > 0.012 for q in kept):
            kept.append(p)
    return kept
