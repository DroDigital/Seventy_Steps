"""The investigator's weapons, each in its own frame (grip.py places it in the right hand's): the grip on the line (0, y, 0.02), the business end down -y, the edge
toward +z; the fist closes about y = -0.02 to -0.10 (grip.SEAT), so a grip is 15 to 18 mm round there, what is behind the little finger (a knob, a pommel, an axe's
foot) stands above -0.02 and a guard below -0.105. The fingers wrap round the -z side of the grip (the edge is on the thumb's side, as the clips were keyed), so a
knuckle-bow or a shell is on that side, over them. Lengths are the old ones, so a blow reaches as far as the hit boxes say it does. Round 81: the sword-cane has two
bodies, the stick it is carried as and the blade it is fought with. 2026-12-09: every weapon modelled again, finer (kit_forms.py: outlines, sweeps, blade sections).
2026-12-23: finer again, what is turned or swept truly round, and each thing with the gloss of what it is made of, by which it catches the light.
"""
import numpy as np
from kit import glossy, lathe, loft, mix, outward, ring, shade, sphere, torus
from kit_forms import blade, curve, diamond, extrude, fullered_section, gadrooned, grained, pillow, sweep, tube, turned
from palette import BRASS, LEATHER, SILVER, STEEL, bone, charcoal, rust

G = 0.02  # the grip's line, z
EBONY = shade(mix(rust, charcoal, 0.7), 1.3)
IRON = shade(charcoal, 1.4)
BRIGHT = shade(bone, 1.18)  # steel ground bright: an axe's bit, a razor's edge
# how they shine: polished steel, silver, brass, forged iron; lacquer, waxed wood, horn, leather
POLISH, SHEEN, LUSTRE, FORGED, LACQUER, WAX, HORN, HIDE = 0.98, 0.93, 0.92, 0.76, 0.64, 0.36, 0.58, 0.44


def ridged(y0, y1, r0, r1, n_ridges, c, g, n=16):
    """A grip bound with wire or cord: a lathe from y0 up to y1 whose radius rises and falls `n_ridges` times between r0 (the grooves) and r1 (the turns)."""
    ys = np.linspace(y0, y1, 4 * n_ridges + 1)
    return lathe([(y, r0 + (r1 - r0) * (1, 0.75, 0, 0.75)[(i + 2) % 4]) for i, y in enumerate(ys)], c, n=n, cz=G).glossy(g)


def knob(c):
    """The sword-cane's silver knob over the little finger, on a collar: an urn, its bowl beaten into lobes, a bead round its widest and a smooth crown."""
    return [turned([(-0.0305, 0.0172), (-0.0275, 0.0194), (-0.0225, 0.0198), (-0.0175, 0.0186), (-0.0160, 0.0168)], shade(c, 0.85), SHEEN, cz=G),
            gadrooned([(-0.0170, 0.0162, 0), (-0.0110, 0.0186, 0.6), (-0.0010, 0.0236, 1), (0.0100, 0.0272, 1), (0.0185, 0.0286, 0.5), (0.0215, 0.0284, 0)], shade(c, 0.94), 11, 0.0022, SHEEN, cz=G),
            turned([(0.0205, 0.0278), (0.0222, 0.0294), (0.0244, 0.0299), (0.0266, 0.0293), (0.0282, 0.0276)], shade(c, 1.04), SHEEN, n=28, cz=G),
            turned([(0.0270, 0.0274), (0.0340, 0.0262), (0.0430, 0.0216), (0.0505, 0.0140), (0.0545, 0.0072), (0.0556, 0.0)], c, SHEEN, n=28, cz=G),
            turned([(0.0535, 0.0060), (0.0560, 0.0058), (0.0576, 0.0040), (0.0580, 0.0)], shade(c, 1.05), SHEEN, n=14, cz=G)]


def grip_of_cane():
    """The stick's own black grip, in the fist, and the silver collar the blade seats in."""
    return [turned([(-0.112, 0.0158), (-0.086, 0.0163), (-0.06, 0.0165), (-0.03, 0.016)], EBONY, LACQUER, cz=G),
            turned([(-0.1245, 0.0176), (-0.1215, 0.0190), (-0.1190, 0.0184), (-0.1165, 0.0193), (-0.1100, 0.0193), (-0.1070, 0.0186), (-0.1045, 0.0166)], SILVER, SHEEN, cz=G)]


def ferrule(y):
    """The stick's foot: a silver ferrule with two turned rings, shod with iron, its end at `y`."""
    return [turned([(y + 0.002, 0.0060), (y + 0.0085, 0.0115), (y + 0.0190, 0.0131), (y + 0.0380, 0.0140), (y + 0.0545, 0.0147)], SILVER, SHEEN, cz=G),
            *(turned([(y + h - 0.0022, 0.0140), (y + h, 0.0156), (y + h + 0.0022, 0.0142)], shade(SILVER, 1.04), SHEEN, k=2, cz=G) for h in (0.0470, 0.0560)),
            turned([(y, 0.0), (y + 0.0006, 0.0052), (y + 0.0030, 0.0070)], IRON, FORGED, k=2, cz=G)]


def band(y):
    """The thin brass band about the stick."""
    return turned([(y - 0.0080, 0.0160), (y - 0.0066, 0.0171), (y, 0.0174), (y + 0.0066, 0.0171), (y + 0.0080, 0.0160)], BRASS, LUSTRE, cz=G)


def cane_stick():
    """The sword-cane as it is carried: a black lacquered stick, a silver knob over the fist, a silver collar where the blade seats, a thin brass band and a silver
    ferrule shod with iron. (2026-12-22: ten centimetres longer, a stick a man of his height can lean on, and one the blade in it fits; how far that reaches is as it was.)"""
    return [*knob(SILVER), *grip_of_cane(),
            lathe([(-0.903, 0.0138), (-0.7, 0.0147), (-0.5, 0.0156), (-0.3, 0.0165), (-0.124, 0.0172)], EBONY, n=20, cz=G).glossy(LACQUER),  # the sheath
            band(-0.462), *ferrule(-0.94)]


def cane_blade():
    """The sword drawn from it: the knob for a pommel, the stick's own black grip, its silver collar for a guard (a sword-cane has none), and a slim blade of
    four faces, a ridge down each flat, as long as the stick."""
    secs = [diamond(-0.122, 0.0058, 0.0118, G), diamond(-0.3, 0.0052, 0.0112, G), diamond(-0.5, 0.0046, 0.0102, G), diamond(-0.68, 0.0039, 0.0088, G), diamond(-0.80, 0.0033, 0.0072, G),
            diamond(-0.86, 0.0026, 0.0050, G), diamond(-0.886, 0.0018, 0.0028, G)]
    return [*knob(SILVER), *grip_of_cane(), blade(secs, STEEL, tip=(0, -0.9, G)).glossy(POLISH)]


def cane_sheath():
    """What the blade is drawn from, the stick's lower part, as his left hand has it in a fight (2026-12-22): held by its mouth, to beat a blow aside with."""
    return [turned([(-0.0185, 0.0168), (-0.0160, 0.0188), (-0.0040, 0.0189), (0.0010, 0.0184), (0.0040, 0.0163), (0.0030, 0.0128)], SILVER, SHEEN, cz=G),  # its collar
            lathe([(-0.045, 0.0), (-0.004, 0.0118), (0.0, 0.0125)], shade(EBONY, 0.25), n=20, cz=G),  # the dark of its mouth
            lathe([(-0.779, 0.0138), (-0.576, 0.0147), (-0.376, 0.0156), (-0.176, 0.0165), (-0.016, 0.0172)], EBONY, n=20, cz=G).glossy(LACQUER),
            band(-0.338), *ferrule(-0.816)]


# The head from the poll forward to the edge: at each z (back of the eye to the bit) the head's span along the haft (y from the hand's side to the haft's end) and
# its half-thickness; the beard hangs back toward the hand as the cheek runs out to the bit.
AXE_HEAD = [(-0.036, -0.79, -0.902, 0.02), (-0.026, -0.786, -0.908, 0.025), (0.046, -0.786, -0.91, 0.025), (0.066, -0.78, -0.908, 0.017),
            (0.09, -0.758, -0.908, 0.0105), (0.115, -0.732, -0.912, 0.0068), (0.14, -0.715, -0.918, 0.0046), (0.158, -0.71, -0.922, 0.0034),
            (0.172, -0.716, -0.919, 0.0018), (0.18, -0.728, -0.912, 0.0005)]


def axe_head(iron, bright):
    """The head lofted from the poll to the edge through AXE_HEAD's sections (each an octagon, chamfered top and bottom), its last stretch ground bright."""
    rings, z_of = [], [z for z, *_ in AXE_HEAD]
    head = np.array(AXE_HEAD)
    fine = np.array([*z_of[:3], *curve(head[2:7], 3)[1:, 0], *z_of[7:]])  # (the cheeks run out to the bit in a curve; the poll and the ground edge keep their corners)
    shape = np.vstack([head[:3], curve(head[2:7], 3)[1:], head[7:]])
    for z, lo, hi, hx in shape:
        ch = min(0.006, 0.4 * abs(lo - hi))
        rings.append(np.array([[hx, lo - ch, z], [hx, hi + ch, z], [hx * 0.5, hi, z], [-hx * 0.5, hi, z], [-hx, hi + ch, z], [-hx, lo - ch, z], [-hx * 0.5, lo, z], [hx * 0.5, lo, z]]))
    cols = [iron] * (len(rings) - 4) + [bright] * 3
    s = outward(loft(rings, iron, cols=cols))
    ground = s.tris()[:, :, 2].min(1) > z_of[6] - 1e-6
    return s.glossy(np.where(ground, POLISH, FORGED))


def axe():
    """A woodsman's felling axe: a hickory haft with a gentle swell, long enough behind the right hand for the left (2026-12-22: it takes two hands) and ending in a fawn's-foot knob, a
    forged head on its end with a poll, a long bearded bit ground bright along its edge, and the iron wedge in the eye."""
    hickory = shade(mix(rust, bone, 0.42), 1.02)
    along = [(0.248, 0.011, 0.014, G - 0.012), (0.241, 0.0165, 0.025, G - 0.015), (0.226, 0.017, 0.026, G - 0.012), (0.208, 0.0145, 0.019, G - 0.006), (0.17, 0.0132, 0.0172, G - 0.002),
             (0.08, 0.0134, 0.0172, G), (-0.02, 0.0132, 0.0172, G), (-0.1, 0.0138, 0.0178, G), (-0.3, 0.0124, 0.0162, G + 0.003), (-0.5, 0.0124, 0.0166, G + 0.002), (-0.66, 0.0138, 0.0188, G),
             (-0.78, 0.0142, 0.0196, G), (-0.921, 0.0142, 0.0196, G)]
    haft = [ring(y, w, d, 0, z, n=18) for y, w, d, z in curve(along, 4)]
    return [outward(grained(loft(haft, hickory), 18)).glossy(WAX),
            axe_head(shade(charcoal, 2.3), BRIGHT),
            lathe([(-0.926, 0.0), (-0.921, 0.006)], shade(IRON, 0.8), n=10, cz=G).glossy(FORGED),  # the wedge's end in the eye
            *(turned([(y - 0.004, 0.0152), (y, 0.0166), (y + 0.004, 0.0152)], shade(IRON, 0.8), FORGED, k=2, cz=G) for y in (-0.782,))]  # where the haft enters the eye


def razor():
    """A straight razor, open, as a man fights with it: the tang in the fist and the horn scales swung back past the heel of the hand, a brass pin through them;
    a hollow-ground blade, its spine thick and its edge fine, with a square point."""
    horn = shade(mix(mix(rust, bone, 0.35), charcoal, 0.45), 1.25)
    scales = [(-0.104, G - 0.011), (-0.104, G + 0.006), (-0.07, G + 0.01), (-0.02, G + 0.006), (0.025, G - 0.006), (0.05, G - 0.02), (0.056, G - 0.03),
              (0.046, G - 0.034), (0.02, G - 0.026), (-0.03, G - 0.018), (-0.075, G - 0.015)]
    round_ = curve(scales[1:] + scales[:1], 3)
    shank = [(-0.09, G - 0.008), (-0.09, G + 0.004), (-0.106, G + 0.008), (-0.114, G + 0.016), (-0.114, G - 0.008)]
    edge, spine = G + 0.022, G - 0.006
    steel = [(-0.112, spine), (-0.268, spine), (-0.276, G - 0.002), (-0.276, G + 0.016), (-0.27, edge), (-0.13, edge), (-0.12, G + 0.017), (-0.115, G + 0.008)]

    def ground(y, k):  # a section of the blade, hollow ground: 3 mm at the spine to a fraction of one at the edge, by how far in from its two ends it lies
        zs = [spine, spine + 0.005, G + 0.004, G + 0.009, G + 0.015, G + 0.019, edge]
        half = [0.0034, 0.0034, 0.0021, 0.0014, 0.0010, 0.0008, 0.0002]
        top = edge - k
        right = [[h, y, min(z, top)] for z, h in zip(zs, half)]
        return np.array(right + [[-x, y_, z] for x, y_, z in reversed(right)])
    leaf = outward(loft([ground(-0.114, 0.012), ground(-0.119, 0.006), ground(-0.128, 0.0005), ground(-0.200, 0.0), ground(-0.270, 0.0), ground(-0.2745, 0.0035), ground(-0.276, 0.0075)], BRIGHT))
    pin = lambda y, z: [sphere(0.0044, BRASS, at=(x, y, z), detail=2, squash=(0.6, 1, 1)).glossy(LUSTRE) for x in (0.0088, -0.0088)]
    return [pillow(round_, 0.0088, 0.0024, horn, HORN), *pin(-0.097, G - 0.004), *pin(0.04, G - 0.022),
            extrude(shank, 0.0032, shade(STEEL, 0.85)).glossy(POLISH),
            leaf.glossy(np.where(leaf.tris()[:, :, 2].mean(1) < spine + 0.006, SHEEN, POLISH))]


def rapier():
    """Zamacona's espada: an egg pommel, a grip bound with wire between two ferrules, S-curved quillons with finials, a knuckle-bow swept round the fingers to the
    pommel on the side of the edge, as the fist holds it (grip.py), a side ring on the outside of the hand, a squared ricasso and a long blade of four faces."""
    brass = BRASS
    wire = shade(mix(charcoal, bone, 0.35), 1.4)
    s = np.linspace(-1, 1, 21)
    quillon = np.column_stack([np.zeros(21), -0.113 - 0.016 * s * np.abs(s) - 0.008 * s * s, G + 0.098 * s])  # one end curls toward the blade, the other back
    bow = curve([[0, -0.118, G + 0.04], [0, -0.114, G + 0.062], [0, -0.096, G + 0.077], [0, -0.068, G + 0.083], [0, -0.04, G + 0.076],
                 [0, -0.018, G + 0.055], [0, -0.008, G + 0.03], [0, -0.006, G + 0.012]], 3)
    swell = 0.0038 + 0.0012 * np.exp(-((np.arange(len(bow)) / (len(bow) - 1) - 0.45) / 0.16) ** 2)  # the bow thickest over the knuckles
    r = 0.00004  # (a ridge as sharp as the packed points allow)
    blade_secs = [diamond(-0.118, 0.0062, 0.0105, G, rib=0.0075), diamond(-0.155, 0.0062, 0.0105, G, rib=0.0075), diamond(-0.172, 0.0058, 0.0128, G, rib=r),
                  diamond(-0.35, 0.0053, 0.0116, G, rib=r), diamond(-0.6, 0.0046, 0.0096, G, rib=r), diamond(-0.85, 0.0035, 0.0070, G, rib=r), diamond(-1.02, 0.0025, 0.0048, G, rib=r), diamond(-1.07, 0.0016, 0.0026, G, rib=r)]
    finial = lambda at: [sphere(0.0088, brass, at=tuple(at), detail=2).glossy(LUSTRE)]
    ring_ = torus(0.024, 0.0036, 0.028, -0.118, G, brass, axis='y', n=26, m=8).glossy(LUSTRE)
    return [turned([(-0.0175, 0.0095), (-0.0135, 0.0128), (-0.0100, 0.0112), (0.0010, 0.0182), (0.0110, 0.0196), (0.0230, 0.0166), (0.0330, 0.0098)], brass, LUSTRE, n=24, cz=G),  # the pommel, on a neck...
            turned([(0.0320, 0.0092), (0.0350, 0.0076), (0.0385, 0.0060), (0.0412, 0.0034), (0.0420, 0.0)], shade(brass, 1.05), LUSTRE, n=14, cz=G),  # ...and its button
            ridged(-0.103, -0.02, 0.0148, 0.0163, 13, wire, SHEEN),
            turned([(-0.1125, 0.0166), (-0.1090, 0.0180), (-0.1040, 0.0178), (-0.0990, 0.0166), (-0.0975, 0.0152)], brass, LUSTRE, cz=G),  # the ferrules
            turned([(-0.0245, 0.0154), (-0.0215, 0.0172), (-0.0170, 0.0168), (-0.0130, 0.0132)], brass, LUSTRE, cz=G),
            tube(quillon, 0.0040 + 0.0014 * np.abs(s) ** 3, brass, n=12).glossy(LUSTRE), *finial(quillon[0]), *finial(quillon[-1]),
            tube(bow, swell, brass, n=10).glossy(LUSTRE), ring_,
            blade(blade_secs, STEEL, tip=(0, -1.09, G)).glossy(POLISH)]


def cutlass():
    """Obed Marsh's cutlass: a short black grip with a brass cap, a ship's sheet-brass guard (a dished plate at the blade and a broad band swept from it round the
    fingers to the cap, both on the edge's side, over the knuckles), and a heavy single-edged blade curving back from its edge, a groove down each side of it, widening
    toward a clipped point."""
    brass = shade(mix(rust, bone, 0.55), 1.3)
    grip = shade(mix(charcoal, LEATHER, 0.35), 1.2)
    path = np.array([[0, -0.117, G + 0.088], [0, -0.104, G + 0.104], [0, -0.078, G + 0.106], [0, -0.052, G + 0.096], [0, -0.03, G + 0.073],
                     [0, -0.016, G + 0.045], [0, -0.012, G + 0.018]])
    widths = [0.034, 0.033, 0.03, 0.026, 0.021, 0.016, 0.013]
    bent = curve(np.column_stack([path, widths]), 4)
    # sheet brass with its edges rolled: thicker at the rims than between them, and sprung a little over the knuckles
    rim = lambda w: [(-0.0010 - 0.0030, -w * 0.86), (-0.0034, -w), (0.0024, -w), (0.0016, -w * 0.86), (0.0026, 0.0), (0.0016, w * 0.86), (0.0024, w), (-0.0034, w), (-0.0010 - 0.0030, w * 0.86), (0.0002, 0.0)]
    guard = sweep(bent[:, :3], lambda i: rim(bent[i, 3]), brass).glossy(LUSTRE)
    secs = []
    for t in np.linspace(0, 1, 15):
        cz = G - 0.075 * t * t  # the blade curves back, the edge on its outside
        secs.append(fullered_section(-0.122 - 0.6 * t, -0.008, 0.026 + 0.014 * np.sin(np.pi * min(1.0, t * 1.1) * 0.85), 0.0046 - 0.0022 * t, cz, groove=1 - np.clip((t - 0.62) / 0.12, 0, 1)))
    steel = blade(secs, mix(STEEL, rust, 0.1), tip=(0, -0.77, G - 0.075 - 0.002)).glossy(POLISH)
    plate = [ring(y, w, d, 0, z, n=30) for y, w, d, z in ((-0.1100, 0.0365, 0.0620, G + 0.034), (-0.1125, 0.0415, 0.0675, G + 0.036), (-0.1155, 0.0440, 0.0700, G + 0.038), (-0.1185, 0.0425, 0.0685, G + 0.037), (-0.1225, 0.0360, 0.0600, G + 0.034))]
    return [turned([(-0.0225, 0.0164), (-0.0185, 0.0186), (-0.0130, 0.0190), (-0.0040, 0.0178), (0.0050, 0.0136), (0.0100, 0.0070), (0.0112, 0.0)], brass, LUSTRE, cz=G),  # the cap
            ridged(-0.11, -0.02, 0.0157, 0.0172, 7, grip, HIDE),
            outward(loft(plate, brass)).glossy(LUSTRE),  # the plate, dished
            guard, steel]


WEAPONS = {'cane': ('cloth', cane_stick), 'cane_drawn': ('cloth', cane_blade), 'axe': ('cloth', axe), 'razor': ('cloth', razor), 'rapier': ('cloth', rapier), 'cutlass': ('cloth', cutlass)}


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
