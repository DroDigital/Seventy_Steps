"""
The eldritch serpent man's page (docs/creature_models/serpent_man.md, "Its eldritch form"): Tripo AI's own texture, its highlights left in, found again on
the body, the tail and the cloth's hanging end each where it came from. Over it only what the joining asks: the tail's scales brought to the hue of the
back's (they were painted for another place on it), the pale plates of the throat and the breast run on down under the cloth and all along the tail, as a
serpent's do (they are the breast's own plates, laid again and again: `plates`); the two sides of the muzzle brought together; the inside of the mouth the
cut opened; and in Tripo's amber eyes a serpent's upright pupil. His left is +x, he faces +z; metres.

Since 2026-12-28 he wears the generator's own pictures (serpent_man_eldritch_wear.py, mends/serpent_man_eldritch.py), the tail its own great scales and
belly. Of this page the tongue, the inside of the mouth, the eyes and the cloth at the small of his back are seen; the rest is only what build.py lays on
the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import tripo_paint as tp
from tripo_page import mixed

PLATES = (1.444, 1.888)  # the breast's plates, from the edge of one to the edge of another (as generated): the run that is laid again
PLATES_AT = (-0.030, 0.076)  # their middle, and half their breadth
GROWN = 1.55  # how much larger the tail's are than the breast's
BACK = ((0.030, 0.150), (1.50, 1.78))  # the stretch of his back whose small scales are laid over the tail's (to its left, up)
ROUND = 58.0  # how far round from the middle of its belly they reach, degrees
MOUTH = np.array([0.34, 0.07, 0.075])
THROAT = np.array([0.10, 0.015, 0.02])
FAINT = 0.03
PUPIL = np.array([0.02, 0.014, 0.01])
AMBER = np.array([1.62, 1.42, 1.05])  # the eyes' own brown lifted to amber: light through it
WET = np.array([0.97, 0.96, 0.90])
EYES = {'L': ((0.112, 2.184, 0.672), 0.036, 0.029), 'R': ((-0.080, 2.179, 0.703), 0.023, 0.029)}  # each eye on the body as generated: its middle, half its length, half its height
CLOTH = 0.20  # how light the wrap is at its middle: the hanging end, painted in the shade between the thighs, is brought to it
STEP = 0.0016
PALE, PATCH = 0.48, 0.035  # the lightest a wide patch of him is let be, a patch being so many metres: by moon and lantern the cream of his plates went to a bare white


def _picture(body, ahead, ups, across, sure):
    """The skin seen from before (`ahead` 1) or behind (-1) as a picture, one STEP a texel: rows up through `ups`, columns to its left through `across`.
    `sure`: which places (up, across, ahead) may be read at all."""
    P, T = body.welded()
    c = P[T].mean(1)
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    c = c[(n[:, 2] * ahead > 0.3 * np.linalg.norm(n, axis=1)) & sure(c)]
    g = np.stack(np.meshgrid(ups, across, indexing='ij')[::-1], -1).reshape(-1, 2)
    d, i = cKDTree(c[:, :2]).query(g, k=3)
    w = 1.0 / np.maximum(d, 1e-5)
    at = (c[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
    return body.colour(at).reshape(len(ups), len(across), 3)


def plates(body):
    """The breast's plates: rows up from PLATES[0], columns from 1.3 of their half breadth to the right of their middle to as far to its left."""
    across = PLATES_AT[0] + PLATES_AT[1] * np.arange(-1.3, 1.3, STEP / PLATES_AT[1])
    return _picture(body, 1.0, np.arange(*PLATES, STEP), across, lambda c: (np.abs(c[:, 0] + 0.02) < 0.16) & (c[:, 1] > 1.40) & (c[:, 1] < 1.93) & (c[:, 2] > 0.40))


def scales(body):
    """The lights and darks of the small scales on his back, about 1: a picture of them, to be laid over the great ones of his tail."""
    ups, across = np.arange(BACK[1][0], BACK[1][1], STEP), np.arange(BACK[0][0], BACK[0][1], STEP)
    lum = tp.luma(_picture(body, -1.0, ups, across, lambda c: (c[:, 1] > 1.40) & (c[:, 1] < 1.90) & (c[:, 2] < 0.42) & (np.abs(c[:, 0]) < 0.24)))
    from scipy.ndimage import gaussian_filter
    return np.clip(lum / np.maximum(gaussian_filter(lum, 14.0), 0.02), 0.45, 1.9)[..., None]


def _picked(pic, row, col):
    """`pic` read between its texels: its rows round and round, its columns held at their ends."""
    h, w = pic.shape[:2]
    r0, c0 = np.floor(row).astype(int), np.clip(np.floor(col).astype(int), 0, w - 2)
    fr, fc = (row - r0)[:, None], np.clip(col - c0, 0.0, 1.0)[:, None]
    a, b = pic[r0 % h, c0] * (1 - fc) + pic[r0 % h, c0 + 1] * fc, pic[(r0 + 1) % h, c0] * (1 - fc) + pic[(r0 + 1) % h, c0 + 1] * fc
    return a * (1 - fr) + b * fr


def _scales(body, made_by):
    """The middle colour of the back's and the flanks' own scales."""
    P, _, n = made_by.joined()
    p = P[:n]
    q = made_by.back(p)
    on = (q[:, 1] > 1.50) & (q[:, 1] < 1.80) & (np.abs(q[:, 0] + 0.02) < 0.20) & (q[:, 2] < 0.44)
    return np.median(body.colour(q[on]), 0)


def _tail(p, body, made_by):
    """The tail's colours at places on it as it is bound."""
    st = made_by.straight()
    laid, _ = st.laid(made_by.line(), (0.0, 0.0, -1.0), made_by.girth)
    came = body.welded()[0][st.from_]
    d, i = cKDTree(laid).query(p, k=3)
    w = 1.0 / np.maximum(d, 1e-5)
    raw = body.colour((came[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True))
    s, side, up = made_by.along(p)
    raw = _evened(raw, s, side, up)
    raw = raw * np.clip(_scales(body, made_by) / np.median(raw, 0), 0.6, 1.6)
    fine = scales(body)
    h, wide = fine.shape[:2]
    there = lambda v, n: np.abs((v % (2.0 * n - 2.0)) - (n - 1.0))  # noqa: E731  (to its end and back again, so that no edge of it shows)
    turn = np.degrees(np.arctan2(side, up)) / 57.3 * made_by.girth(s)
    grain = _picked(fine, np.minimum(there(s * _long(made_by) / (made_by.K * STEP), h), h - 1.001), there(turn / (made_by.K * STEP), wide))
    raw = raw * grain ** 0.75
    pic = plates(body)
    round_ = np.degrees(np.arctan2(side, -up)) / ROUND  # (0 the middle of the belly, 1 where the plates end)
    run = s * _long(made_by) / (made_by.K * GROWN)
    row = -run / STEP
    col = (PLATES_AT[1] * round_ / STEP) + pic.shape[1] / 2.0
    belly = _picked(pic, row, np.clip(col, 0, pic.shape[1] - 1.001))
    on = tp.ramp(1.14, 1.02, np.abs(round_)) * tp.ramp(1.0, 0.93, s)
    return mixed(raw, belly, on)


def _evened(col, s, side, up):
    """The scales with the shade they were painted in, on the body they hung from, taken out by the broad: every scale and light on them is left."""
    lum = tp.luma(col)
    turn = np.degrees(np.arctan2(side, up))
    runs, turns = np.linspace(0.0, 1.0, 13), np.linspace(-180.0, 180.0, 13)
    mid = np.array([[_middle(lum, (np.abs(s - a) < 0.06) & (np.abs((turn - b + 180.0) % 360.0 - 180.0) < 26.0)) for b in turns] for a in runs])
    from scipy.interpolate import RegularGridInterpolator
    broad = RegularGridInterpolator((runs, turns), mid)(np.stack([np.clip(s, 0.0, 1.0), turn], 1))
    return col * np.clip(np.median(lum[up > 0.3]) / broad, 0.6, 2.6)[:, None] ** 0.8


def _middle(lum, on):
    return max(float(np.median(lum[on])), 0.02) if on.sum() > 20 else float(np.median(lum))


def _long(made_by):
    line = made_by.line()
    return float(np.linalg.norm(np.diff(line, axis=0), axis=1).sum())


def _muzzle(col, q):
    """The left of the muzzle, which Tripo left green, brought toward the right's cream along the lips."""
    import serpent_man_eldritch_body as made_by
    x, y, z = q.T
    face = (z > 0.62) & (y < 2.16) & (y > 1.98)
    left, right = face & (x > 0.012), face & (x < -0.03)
    if not left.any() or not right.any():
        return col
    lip = tp.ramp(0.075, 0.020, y - made_by.lips(z)) * tp.ramp(0.60, 0.68, z) * tp.ramp(-0.02, 0.03, x) * face
    gain = np.clip(np.median(col[right], 0) / np.median(col[left], 0), 0.8, 1.6)
    return col * (1.0 + (gain - 1.0) * (0.85 * lip)[:, None])


def _eyes(col, glow, q):
    for (x0, y0, z0), half, high in EYES.values():
        near = (q[:, 0] * x0 > 0) & (np.abs(q[:, 0] - x0) < 0.05)
        dz, dy = q[:, 2] - z0, q[:, 1] - y0
        r = np.hypot(dz / half, dy / high)
        ball = tp.ramp(1.0, 0.86, r) * near
        col = mixed(col, np.clip(col * AMBER, 0.0, 1.0), ball)
        slit = tp.ramp(1.0, 0.55, np.hypot(dz / (0.19 * half), dy / (0.88 * high))) * near
        col = mixed(col, np.broadcast_to(PUPIL, col.shape), slit)
        wet = tp.ramp(1.0, 0.5, np.hypot((dz - 0.34 * half) / (0.17 * half), (dy - 0.40 * high) / (0.17 * high))) * near
        col = mixed(col, np.broadcast_to(WET, col.shape), 0.95 * wet)
        glow = np.maximum(glow, 0.10 * ball * (1.0 - slit))
        glow = np.maximum(glow, 0.45 * wet)
    return col, glow


def _held(p, n, lum):
    """The gain that lets a wide patch lighter than PALE down to it as a whole, so that its plates' lights and darks keep their share (as swim_page.Wide's, but
    read off the page he wears: the plates of his tail are not where Tripo made them)."""
    from scipy.spatial import cKDTree
    at = np.hstack([p, n * PATCH])  # (a patch does not go round to his other side)
    some = slice(None, None, max(1, len(p) // 60000))
    d, i = cKDTree(at[some]).query(at, k=120)
    w = np.exp(-(d / PATCH) ** 2) + 1e-9
    return np.minimum(1.0, PALE / np.maximum((lum[some][i] * w).sum(1) / w.sum(1), 1e-3))


def _mouth(col, glow, q):
    """What the cut opened, a little within the lips: dark red, darker down the throat (lit by a hair, `FAINT`, for the page to keep reds of its own)."""
    import serpent_man_eldritch_body as made_by
    near = (q[:, 2] > made_by.HINGE - 0.012) & (np.abs(q[:, 1] - made_by.lips(q[:, 2])) < 0.025) & (np.abs(q[:, 0]) < 0.2)
    if not near.any():
        return col, glow
    within = np.zeros(len(q))
    within[near] = tp.ramp(0.004, 0.009, made_by.inside(q[near]))
    deep = tp.ramp(0.74, 0.64, q[:, 2])[:, None]
    return mixed(col, MOUTH + (THROAT - MOUTH) * deep, within), np.maximum(glow, FAINT * (within > 0.5))


def _wrap(q, body):
    """The wrap's own colours for what presses out through it (the tail's root, at the small of his back): at each place those of the nearest of its cloth."""
    P, T = body.welded()
    c = P[T].mean(1)
    c = c[(c[:, 1] > 1.24) & (c[:, 1] < 1.45) & (np.abs(c[:, 0]) < 0.24)]
    col = body.colour(c)
    woven = (col[:, 1] - col[:, 2] < 0.16 * tp.luma(col)) & (col[:, 0] > col[:, 1]) & (tp.luma(col) > 0.12)  # (brown, where his hide is olive)
    d, i = cKDTree(c[woven]).query(q, k=12)
    w = 1.0 / np.maximum(d, 2e-3)
    return (col[woven][i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)


def paint(surf, kit, skin, mod, sk):
    import serpent_man_tongue as tongue
    made_by, pieces = mod.made_by, mod.pieces
    body = made_by.made()
    m, bone = surf.mask, surf.bone
    p = surf.pos[m]
    q = made_by.back(p)
    P, _, count = made_by.joined()
    of_tail = cKDTree(P).query(p)[1] >= count
    cloth = np.isin(bone[m], [sk.index(b) for b in pieces.CLOTH]) | pieces.on_cloth(p)
    red = bone[m] == sk.index('tongue')
    flesh = ~(of_tail | cloth | red)
    wrapped = of_tail & (made_by.under_cloth(q) > 0.0)
    of_tail &= ~wrapped
    c, glow = np.zeros(p.shape), np.zeros(len(p))
    if wrapped.any():
        c[wrapped] = _wrap(q[wrapped], body)
    c[flesh] = body.colour(q[flesh])
    c[flesh] = _muzzle(c[flesh], q[flesh])
    c[flesh], glow[flesh] = _mouth(c[flesh], glow[flesh], q[flesh])
    c[flesh], glow[flesh] = _eyes(c[flesh], glow[flesh], q[flesh])
    if of_tail.any():
        c[of_tail] = _tail(p[of_tail], body, made_by)
    c[cloth] = body.colour(pieces.came_from(p[cloth]))
    c[cloth] *= np.clip(CLOTH / max(float(np.median(tp.luma(c[cloth]))), 1e-3), 0.7, 1.8)
    c[red] = np.array(tongue.RED) / 255
    glow[red] = FAINT
    skin_ = ~(cloth | red | wrapped) & (glow < 0.02)
    c[skin_] *= _held(p[skin_], surf.nrm[m][skin_], tp.luma(c[skin_]))[:, None]
    c *= (0.80 + 0.24 * surf.ao[m])[:, None]
    col, lit = np.zeros(surf.pos.shape), np.zeros(m.shape)
    col[m], lit[m] = np.clip(c, 0.0, 1.0), glow
    return col, lit
