"""
The Haunter's skin (its sheet, docs/creature_models/haunter_of_the_dark.md). The tale gives it no colour but black: "a great spreading blur of denser
blackness", "something like a formless cloud of smoke", "black wings", and the eye "burning". It was built in code and no generator ever made it, so it is
dressed in what the generator made for others (wear_swatch.py, 2026-12-28). The mass, which flops "in a viscous, altogether dreadful way", wears the wet
black hide of one of the Other Gods, blacker than the night it hangs in, with that hide's own gleams where its swells face up, going to a dull smoke-grey up
its tongues of smoke (the shader smokes that edge away: data/creatureFx.ts SMOKE_EDGE). Each wing wears a night-gaunt's, stretched over it finger for finger:
charred leather, its bones under the web, its hem going to smoke. The eye's three lobes burn in the game's magenta, hottest at their hearts, a dark rim round
each: the only light of it. The shader tears away as smoke whatever the page has lighter than a black (shaders/skin.ts `uSmoke`), save where it is a little
lit of itself: so the wings' leather and the gleams on the mass are marked by a tenth and a little (`HELD`), too little to be seen as light, or a wing would
hang in rags. Its left is +x; metres.
"""

from __future__ import annotations

import numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import map_coordinates, maximum_filter

import haunter_of_the_dark_clay as body
import haunter_of_the_dark_wings as wings
import wear_swatch as swatch
from wear_retouch import shown

HIDE = ('other_gods', 38, (-0.13, 0.12, 0.13, 0.60), 80)  # its breast, wet and black, what runs on it running down
GOD = 4.2  # metres it would stand, as large as its hide is laid here
WING = ('night_gaunt', 180, (-0.60, 0.02, 0.60, 1.0), 0)  # its left wing, from behind
FINE = 1800  # texels to that night-gaunt's height
# where in that picture (texels right and down) each place of a wing here lies: along the arm and each finger, a place at every half of a bone; the web's
# edge between the tips
ARM = ((688, 104), (738, 222), (796, 322), (870, 374), (985, 402))  # from the wrist by the elbow to the shoulder
DIGITS = (((525, 88), (390, 106), (240, 212), (92, 370)), ((566, 160), (480, 235), (408, 372), (347, 492)), ((658, 180), (647, 270), (629, 450), (614, 620)),
          ((735, 260), (790, 420), (880, 560), (955, 672)))
LIKE = (0, 1, 2, 2)  # each finger's bone is that one's of its: it has three and the edge of its arm
SCALLOPS = ((240, 330), (450, 458), (750, 556), (1010, 630))
SIDE = (1075, 600)  # where the web meets its flank

BLACK = np.array([0.052, 0.049, 0.060])  # its blackness
DEEPER = np.array([0.012, 0.010, 0.016])  # in its folds and under it
SMOKE = np.array([0.125, 0.120, 0.128])  # its edge going to smoke
CHAR = np.array([0.095, 0.087, 0.091])  # the wings: dull, charred black
HELD = 0.135  # how far lit of itself what is not to be torn away as smoke is (the shader's own mark is a tenth)
SOCKET = np.array([0.0, 0.0, 0.0])  # round the eye
BURN = np.array([0.847, 0.0, 0.45])  # the game's magenta (#D80073)
HEART = np.array([1.0, 0.55, 0.82])  # each lobe's burning heart


def mix(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[..., None]


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def _to_line(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(np.einsum('...i,i->...', p - a, d) / float(d @ d), 0, 1)
    return np.linalg.norm(p - (a + t[..., None] * d), axis=-1), t


def running(p, n):
    """Which way what is wet on it runs: down it, and back and out along what streams off its edge."""
    off = p - np.array(body.CORE)
    away = np.clip(np.linalg.norm(off, axis=1) - 0.9, 0, 1)[:, None]
    return np.array([0.0, -1.0, -0.15]) + 1.6 * away * off


def halves(*line):
    """The middle and the end of each length of a line, in their order."""
    line = [np.asarray(p, float) for p in line]
    return [q for a, b in zip(line, line[1:]) for q in (0.5 * (a + b), b)]


def bone(p, line, way, wide):
    """One bone of that wing laid along a line of this one's: where in the picture each place lies, and how surely it is on the bone (0..1)."""
    line, way = [np.asarray(q, float) for q in line], np.asarray(way, float)
    apart, step = np.full(len(p), 9.0), np.zeros(len(p))
    side = np.zeros(len(p))
    for i, (a, b) in enumerate(zip(line, line[1:])):
        d, t = _to_line(p, a, b)
        mine = d < apart
        along = (b - a) / np.linalg.norm(b - a)
        across = np.cross(along, wings_out())
        side = np.where(mine, (p - a - t[:, None] * (b - a)) @ across, side)
        apart, step = np.where(mine, d, apart), np.where(mine, i + t, step)
    n = np.arange(len(way))
    at = np.stack([np.interp(step, n, way[:, k]) for k in (0, 1)], 1)
    run = np.stack([np.interp(step, n, np.gradient(way[:, k])) for k in (0, 1)], 1)
    run /= np.linalg.norm(run, axis=1, keepdims=True)
    return at + (side * 320.0)[:, None] * np.stack([-run[:, 1], run[:, 0]], 1), smooth(wide, 0.55 * wide, apart)


def wings_out():
    """Which way the left wing's web faces, about a bone of it."""
    out = np.cross(np.array(wings.FINGERS[1][1]) - wings.WRIST, np.array(wings.FINGERS[3][1]) - wings.WRIST)
    return out / np.linalg.norm(out)


def spread():
    """How the night-gaunt's wing is stretched over its own: from a place on the left wing (metres) to one in that picture (texels right and down)."""
    wrist = np.array(wings.WRIST)
    there, here = [*ARM, SIDE], [wrist, *halves(wings.WRIST, wings.ELBOW, wings.SHOULDER), np.array(wings.FLANK)]
    for (knuckle, tip), way in zip(wings.FINGERS, DIGITS):
        there += way
        here += halves(wrist, knuckle, tip)
    ends = [np.array(tip) for _, tip in wings.FINGERS] + [np.array(wings.FLANK)]
    for a, b, edge in zip(ends, ends[1:], SCALLOPS):
        mid = 0.5 * (a + b)
        there.append(edge)
        here.append(mid + (wrist - mid) / np.linalg.norm(wrist - mid) * 0.15)
    here = np.array(here)
    middle = here.mean(0)
    flat = np.linalg.svd(here - middle)[2][:2]  # the plane the wing lies in, as near as may be
    laid = RBFInterpolator((here - middle) @ flat.T, np.array(there, float), kernel='thin_plate_spline', smoothing=1e-3)
    return lambda p: laid((p - middle) @ flat.T)


def paint(surf, kit, skin, mod, sk):
    p, n, on, ao = surf.pos, surf.nrm, surf.mask, surf.ao
    up = n[..., 1]
    names = np.array(sk.names)[surf.bone]
    swirl, fine = kit.noise(2.6, seed=19, octaves=3), kit.noise(22.0, seed=36, octaves=2)
    size = swatch.shells(surf)
    of_wing = np.char.startswith(names.astype(str), 'wing') & on
    is_wing = on & np.isin(size, np.unique(size[of_wing & (size < 0.5 * size.max())]))  # (its web's root rides the mass's bone, and is web all the same)
    is_eye = np.isin(names, list(wings.LOBES)) & on
    mass = on & ~is_wing & ~is_eye

    # 1. the mass: wet black hide, blacker in its folds and underneath, its own gleams where its swells face up, grey going to smoke up its tongues
    hide = swatch.toned(swatch.laid(surf, HIDE, GOD, running, seed=5, on=mass, even=0.6, wide=0.42), mass, BLACK, contrast=1.0, hues=0.45)
    col = mix(hide, DEEPER, 0.75 * smooth(0.35, -0.7, up) + 0.8 * (1 - ao))
    col = col * (1.0 + 0.45 * smooth(0.2, 0.95, up) * ao)[..., None]
    smoky = np.zeros(on.shape)
    for table, strong in ((body.WISPS, 1.0), (body.DRIPS, 0.65)):
        for name, reach in table.items():
            root, end = (reach[1], reach[3]) if table is body.WISPS else (reach[0], reach[1])
            smoky = np.where((names == name) & mass, strong * smooth(0.05, 0.9, _to_line(p, root, end)[1]), smoky)
    col = mix(col, SMOKE * (0.45 + 1.1 * swirl)[..., None], 0.8 * smoky)

    # 2. the wings: charred leather over its bones, a dull sheen on what faces up, fraying to smoke toward the trailing edge
    web = swatch.matter(*WING, tall=FINE)
    left = np.abs(p[is_wing][:, :1]) * [1, 0, 0] + p[is_wing] * [0, 1, 1]  # (the right one is its mirror image)
    hem = 1 - smooth(8, 60, map_coordinates(web.clear.astype(np.float32), spread()(left).T[::-1], order=1, mode='constant'))
    look = lambda at: np.stack([map_coordinates(web.ok[..., c], [at[:, 1], at[:, 0]], order=1, mode='nearest') for c in range(3)], -1)  # noqa: E731
    skin_ = look(spread()(left))
    lines = [((wings.WRIST, *halves(wings.WRIST, knuckle, tip)), (ARM[0], *DIGITS[k]), 0.075) for (knuckle, tip), k in zip(wings.FINGERS, LIKE)]
    lines.append(((wings.WRIST, *halves(wings.WRIST, wings.ELBOW, wings.SHOULDER)), ARM, 0.13))
    for line, way, wide in lines:
        at, sure = bone(left, line, way, wide)
        skin_ = mix(skin_, look(at), sure)
        hem = hem * (1 - sure)
    # (at the wrist, where that one's thumb stands clear of its web, it is whole)
    hem = hem * smooth(0.45, 0.80, np.linalg.norm(left - np.array(wings.WRIST), axis=1))
    ink = np.zeros((*on.shape, 3), np.float32)
    ink[is_wing] = shown(skin_) / 255.0
    ink = swatch.toned(ink, is_wing, CHAR, contrast=1.25, hues=0.35)
    torn = np.zeros(on.shape)
    torn[is_wing] = hem
    ink = mix(ink, SMOKE * (0.6 + 0.8 * fine)[..., None], 0.7 * torn)
    ink = ink * (0.92 + 0.35 * smooth(-0.1, 0.9, up))[..., None]
    col = np.where(is_wing[..., None], ink, col)

    # 3. the eye: three lobes, each burning magenta, white-hot at its heart; black round them in their socket
    gleams = maximum_filter(np.where(mass, col.mean(-1), 0.0), 5)  # (and a little round each, or its rim would be a ring of pinholes)
    glow = np.where(is_wing, HELD * smooth(0.75, 0.45, torn), HELD * smooth(0.060, 0.080, gleams) * smooth(0.45, 0.15, smoky) * mass)
    eye_at = wings.EYE
    rim = 1.3 * wings.SOCKET[1][0]
    far = np.linalg.norm(p - eye_at, axis=-1)
    col = np.where((mass & (far < rim))[..., None], mix(col, SOCKET, smooth(rim, 0.6 * rim, far)), col)
    for name in wings.LOBES:
        at = wings.lobe_at(name)
        mine = names == name
        r = np.linalg.norm((p - at)[..., :2], axis=-1) / wings.LOBE_R[0]
        lobe = mix(HEART, BURN, smooth(0.15, 0.7, r)) * (0.9 + 0.2 * fine)[..., None]
        lobe = mix(lobe, BURN * 0.25, smooth(0.85, 1.1, r))
        col = np.where(mine[..., None], lobe, col)
        glow = np.where(mine, 0.98 - 0.45 * smooth(0.6, 1.1, r), glow)
    return np.clip(col, 0, 1) * on[..., None], glow * on
