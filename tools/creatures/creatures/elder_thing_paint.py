"""
The Elder Thing's page (docs/creature_models/elder_thing.md). Its body is drawn in code, five times about, as the tale measures it (elder_thing_body.py);
Tripo AI's, made from the sheet's words, has six ways and a face, and gave the page a grain only. Now the page wears that body's own texture (tripo_page.py;
the author, 2026-12-24), part by part, each place of the code's part the place of Tripo's that answers to it: the ridged barrel its dark leather with the
rivets and bands ("Dark grey, flexible, and infinitely tough"), the wings its ribbed webs, the neck and the arms its "lighter grey", the crown the back of
its yellow star, which has no face on it ("yellowish five-pointed starfish-shaped apparent head"), the base and the feet its dark green ("greenish
five-pointed starfish-arrangement"). Only the green, near a blue and near black, is lightened and goes a little way to a green one: the rest are the tale's
already. What Tripo's has not where the tale has it is painted: the struts of the wings lighter, the "glassy, red-irised globe" on each stalk, the reddish
tubes with their white teeth and the lower ones under the base, the slit in the crown, the cilia "of various prismatic colours", dulled. The five-sided
device it holds is code's own, a cold dark metal. Nothing glows.
"""

from __future__ import annotations

from math import pi, tau

import numpy as np
from scipy.spatial import cKDTree

import elder_thing_body as made_by
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.21  # the page's middle brightness: its barrel darker, its neck, arms and crown lighter
STRUT = 0.75  # how much lighter a wing's struts are than its web
GREEN = np.array([0.20, 0.33, 0.24])  # a dark sea green
SLIT = np.array([0.11, 0.095, 0.075])
IRIS, GLINT = np.array([0.28, 0.055, 0.055]), np.array([0.14, 0.06, 0.05])
MOUTH, TOOTH = np.array([0.33, 0.14, 0.13]), np.array([0.41, 0.39, 0.33])
CILIA = np.array([[0.21, 0.30, 0.29], [0.28, 0.22, 0.31], [0.36, 0.31, 0.19]])  # a dull teal, violet and ochre
METAL, SHEEN, TIP = np.array([0.17, 0.195, 0.215]), np.array([0.15, 0.16, 0.17]), np.array([0.27, 0.38, 0.39])
STAR = 1.985  # the height of the middle of Tripo's star, which stands up; the code's lies flat


def _fold(a):
    """An angle within its own fifth of the round, -36 to 36 degrees."""
    return (np.asarray(a) + pi / 5) % (tau / 5) - pi / 5


def _across(p, n, a):
    """How a place faces, by the way out, the way round and up, at the angle `a` about the middle."""
    s, c = np.sin(a), np.cos(a)
    return np.stack([n[:, 0] * s + n[:, 2] * c, n[:, 0] * c - n[:, 2] * s, n[:, 1]], 1)


def _tripo():
    """Tripo's body in parts: {part: (its places as the code's parts are laid beside them, their colours)}."""
    b = made_by.tripo_donor()
    tri = b.P[b.T[np.random.default_rng(3).permutation(len(b.T))[:260000]]]
    p = tri.mean(1)
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    c = b.colour(p)
    x, y, z = p.T
    r, a, lum = np.hypot(x, z), np.arctan2(x, z), tp.luma(c)
    warm, green = c[:, 0] - c[:, 2], c[:, 1] - c[:, 0]
    faces = _across(p, n, a)
    up, side = y - STAR, _fold(np.arctan2(x, y - STAR))
    out = np.hypot(x, up)
    foot = _fold(np.arctan2(x, np.abs(z)))
    parts = {
        'barrel': ((r < 0.36) & (y > 0.3) & (y < 1.55) & (lum < 0.3) & (np.abs(a) < 0.75), np.stack([a * 0.3, y], 1)),
        'neck': ((r < 0.22) & (y > 1.6) & (y < 1.9) & (lum > 0.35) & (warm < 0.15), np.stack([a * 0.15, y], 1)),
        'crown': ((y > 1.72) & (warm > 0.15) & (n[:, 2] < -0.2), np.stack([out * np.cos(side), out * np.sin(side)], 1)),
        'arm': ((lum > 0.3) & (y > 0.9) & (y < 1.7) & (r > 0.27) & (warm < 0.15), np.concatenate([r[:, None], 0.1 * faces], 1)),
        'wing': ((np.abs(x) > 0.32) & (y > 0.2) & (y < 1.5) & (lum < 0.34) & (green < 0.03), np.stack([np.abs(x), y], 1)),
        'foot': ((y < 0.3) & (green > 0.02) & (np.abs(z) > 0.1) & (np.abs(x) < 0.25), np.stack([np.abs(z), np.abs(z) * np.tan(foot), 0.05 * n[:, 1]], 1)),
    }
    return {k: (at[on], c[on]) for k, (on, at) in parts.items()}


def _span(v, was, now):
    """`v` laid from one row of marks to another."""
    return np.interp(v, was, now)


def _struts(r, y):
    """How much a place of a wing lies on one of its three struts (elder_thing_body._wing_sheet), 0..1."""
    lines = (np.interp(r, [0.27, 0.50, 0.88], [1.66, 1.84, 1.94]), np.interp(r, [0.29, 0.58, 0.84], [1.54, 1.54, 1.50]), np.interp(r, [0.28, 0.50, 0.68], [1.40, 1.24, 1.06]))
    return np.max([tp.ramp(0.036, 0.016, np.abs(y - line)) for line in lines], axis=0)


def _worn(part, p, n):
    """Each place's colour from the place of Tripo's body that answers to it."""
    x, y, z = p.T
    r, a = np.hypot(x, z), np.arctan2(x, z)
    side = _fold(a)
    cloud = _tripo()

    def of(name, *at):
        where, colours = cloud[name]
        d, i = cKDTree(where).query(np.concatenate([np.asarray(v).reshape(len(p), -1) for v in at], 1), k=12)
        w = 1.0 / (d + 0.008)
        return (colours[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
    foot = of('foot', _span(r, [0.0, 0.49, 0.71], [0.16, 0.42, 0.62]), 1.2 * r * np.sin(side), 0.05 * n[:, 1])
    foot = page.toward(foot * 1.25, GREEN, 0.5)
    neck = of('neck', side * 0.4, _span(y, [1.84, 2.12], [1.62, 1.88]))
    trunk = of('barrel', side * 0.3, _span(y, [0.62, 1.84], [0.34, 1.52]))
    trunk = page.mixed(trunk, neck, tp.ramp(1.82, 1.90, y))
    trunk = page.mixed(trunk, foot, tp.ramp(0.78, 0.62, y))
    trunk = np.where(((y < 0.63) & (r > 0.19) & (np.cos(5.0 * a) < -0.35))[:, None], MOUTH, trunk)  # (the reddish tubes under the base)
    out = np.minimum(r, 0.345) * np.where(r > 0.345, 0.345 / np.maximum(r, 0.345), 1.0)
    crown = of('crown', out * np.cos(side), out * np.sin(side))
    arm = of('arm', _span(r, [0.32, 1.13], [0.30, 0.75]), 0.1 * _across(p, n, a))
    wing = of('wing', _span(r, [0.27, 0.88], [0.33, 0.86]), _span(y, [0.96, 1.94], [0.28, 1.45]))
    wing = wing * (1.0 + STRUT * _struts(r, y))[:, None]
    kinds = [np.char.startswith(part, k) for k in ('torso', 'head', 'arm', 'wing', 'foot')]
    return np.select([k[:, None] for k in kinds], [trunk, crown, arm, wing, foot], 0.2)


def _head(col, p, n):
    """What the tale has on the crown and Tripo's star has not: the slit, the cilia, the red eyes and the toothed tubes."""
    x, y, z = p.T
    r, a = np.hypot(x, z), np.arctan2(x, z)
    c5 = np.cos(5.0 * a)
    col = np.where(((r < 0.055) & (y > 2.20))[:, None], SLIT, col)
    hues = 0.5 + 0.5 * np.cos((a * 5.0 + r * 18.0)[:, None] - np.array([0.0, tau / 3, 2 * tau / 3]))
    cilia = (r > 0.20) & (r < 0.34) & (y >= 2.18) & (y <= 2.25) & (np.abs(c5) < 0.55)
    col = np.where(cilia[:, None], hues @ CILIA / hues.sum(1, keepdims=True), col)
    glint = np.clip(n[:, 1:2] * 0.6 + 0.4, 0.0, 1.0) ** 4
    col = np.where(((y > 2.30) & (r > 0.36) & (c5 > 0.65))[:, None], IRIS + glint * GLINT, col)
    mouth = (y > 2.21) & (r > 0.13) & (c5 < -0.20)
    col = np.where(mouth[:, None], MOUTH, col)
    return np.where((mouth & (r > 0.265) & (y > 2.295))[:, None], TOOTH, col)


def paint(surf, kit, skin_name, mod, sk):
    m = surf.mask
    of = {bone: name for name, bones in mod.PARTS.items() for bone in bones}
    part = np.array([of[b] for b in sk.names])[surf.bone[m]]
    held = part == 'emitter'
    col, _ = page.worn(surf, lambda p, n: _worn(part, p, n), MIDDLE, share=0.0, knee=1.3, top=1.85)
    p, n = surf.pos[m], surf.nrm[m]
    c = col[m]
    c[part == 'head'] = _head(c[part == 'head'], p[part == 'head'], n[part == 'head'])
    shine = np.clip(n[held][:, 1:2] * 0.5 + n[held][:, 2:3] * 0.4 + 0.35, 0.0, 1.0) ** 3
    c[held] = page.mixed(METAL + shine * SHEEN, TIP, tp.ramp(0.63, 0.66, p[held][:, 2]))
    col[m] = c
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
