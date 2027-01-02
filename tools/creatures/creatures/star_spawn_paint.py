"""
The star-spawn's page (docs/creature_models/star_spawn.md: "One green all over, wet in every fold; the cream stripe down the crown;
the arms’ undersides brown with cream suckers; the feelers cream to ochre; the eyes amber with a black bar, unlit"). The hide is the texture
Tripo AI painted on the body it made and on the one arm, as they are worn (mends/star_spawn.py), found again on the skin: where an arm
grows out of the body the one runs into the other. The feelers are of the arm's hide too, gone cream and ochre. The eyes and the beak are
painted here, and the lids as the hide is. No glow: it is seen by what light there is.

Since 2026-12-28 it wears those two pictures themselves (star_spawn_wear.py). Of this page what was made by hand is seen: the eyes, the
beak, the edges of the lids and the feelers; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np
from scipy.spatial import cKDTree

import star_spawn_body as made_by
import star_spawn_flesh as flesh
import tripo_paint as tp
import wear_sheet

HIDE = np.array([0x5a, 0x68, 0x4e]) / 255
DEEP = np.array([0x22, 0x30, 0x2a]) / 255  # the wet dark under a lid's edge
CREAM = np.array([0xa6, 0x94, 0x70]) / 255
OCHRE = np.array([0x7c, 0x5c, 0x38]) / 255
AMBER = np.array([0xe0, 0x94, 0x22]) / 255
STRAW = np.array([0xec, 0xc0, 0x5e]) / 255  # the amber next to the bar
BLOOD = np.array([0x7e, 0x34, 0x12]) / 255  # and its edge
BAR = np.array([0x08, 0x08, 0x0a]) / 255
SOCKET = np.array([0x16, 0x14, 0x12]) / 255
HORN = np.array([0x26, 0x1a, 0x14]) / 255
FEELER = 9.0  # girths of the arm's hide to a feeler's length


def _mix(a, b, k):
    return a + (b - a) * np.clip(np.asarray(k, float), 0.0, 1.0)[..., None]


@lru_cache(maxsize=1)
def _arm_hide():
    """The arm made alone, unrolled: (a tree of its points by girths along the stretch that is worn and by turns round, their colours as they are worn)."""
    tube = flesh._tube()
    tube.body.tex = wear_sheet.original('star_spawn_arm')
    from_, to = flesh.PATTERN
    on = ~tube.is_mouth & (tube.u > from_ - 0.02) & (tube.u < to + 0.02)
    along = (tube.u[on] - from_) / (to - from_) * flesh.REPEAT
    round_ = (np.arctan2(tube.y, tube.x)[on] - flesh.UNDER + np.pi) % (2 * np.pi)
    col = tube.body.colour(tube.P[on])
    at = np.concatenate([np.stack([along, round_ + k * 2 * np.pi], 1) for k in (-1, 0, 1)])
    return cKDTree(at), np.concatenate([col] * 3)


def _arm(girths, turn):
    """The arm's hide `girths` along it and `turn` turns round from the middle of its back; an arm longer than the one made wears it there and back again."""
    tree, col = _arm_hide()
    f = np.abs((girths / flesh.REPEAT + 1.0) % 2.0 - 1.0)
    d, i = tree.query(np.stack([f * flesh.REPEAT, (turn % 1.0) * 2 * np.pi], 1), k=3, workers=-1)
    w = 1.0 / np.maximum(d, 0.01)
    return np.einsum('nk,nkd->nd', w / w.sum(1, keepdims=True), col[i])


def _body(q):
    """The body's hide at points of its skin."""
    body = flesh.made()
    body.tex = wear_sheet.original('star_spawn')
    return body.colour(q)


def _eyes(p, bone, sk, col):
    """The balls: amber, a black bar across that is level whatever the head does, darker to the edge, one wet light."""
    for s in 'LR':
        on = bone == sk.index('eye' + s)
        if not on.any():
            continue
        f = made_by.looks(s)
        r = np.cross([0.0, 1.0, 0.0], f)
        r /= np.linalg.norm(r)
        u = np.cross(f, r)
        d = (p[on] - flesh.eye(s)) / flesh.BALL
        x, y, z = d @ r, d @ u, d @ f
        off, round_ = np.degrees(np.arctan2(np.hypot(x, y), z)), np.arctan2(y, x)
        sag = y + 0.10 * np.cos(np.clip(x / 0.62, -1.0, 1.0) * np.pi)  # (an octopus' bar: bowed a little down at its middle)
        from_bar = np.hypot(np.maximum(np.abs(x) - 0.50, 0.0), np.maximum(np.abs(sag) - 0.055, 0.0))
        fibre = 0.5 + 0.5 * np.sin(round_ * 47.0 + 1.6 * np.sin(round_ * 9.0) + 0.05 * off)
        iris = _mix(np.tile(STRAW, (len(d), 1)), AMBER, flesh.smooth(0.12, 0.34, from_bar))
        iris = _mix(iris, BLOOD, flesh.smooth(30.0, 52.0, off)) * (0.72 + 0.34 * fibre)[:, None]
        iris = _mix(iris, SOCKET, flesh.smooth(52.0, 62.0, off))
        iris = _mix(iris, BAR, flesh.smooth(0.125, 0.085, from_bar))
        iris *= (1.0 - 0.35 * flesh.smooth(0.25, 0.75, y))[:, None]  # (in the shadow of the lid)
        iris = _mix(iris, np.array([0.93, 0.92, 0.82]), flesh.smooth(0.12, 0.07, np.hypot(x - 0.30, y - 0.36)))
        col[on] = iris
    return col


def paint(surf, kit, skin, mod, sk):
    m, p, bone = surf.mask, surf.pos, surf.bone
    col = np.zeros(p.shape)
    names = np.array(sk.names)
    made = np.isin(bone, [sk.index(n) for n in names if n.startswith(('eye', 'lid', 'beak', 'feel'))])
    skin_ = m & ~made
    q = p[skin_]
    a = flesh.on_arm(q)
    on = flesh.smooth(-0.10, 0.10, flesh.off_body(q) - a[:, 2])  # (where the two meet, one runs into the other)
    out = _mix(_body(q), _arm(a[:, 5], a[:, 4]), on)
    for s in 'LR':  # the sockets: dark about each ball, so that no pale rim shows under it
        near = np.linalg.norm(q - flesh.eye(s), axis=1)
        out = _mix(out, SOCKET, flesh.smooth(flesh.BALL + 0.075, flesh.BALL + 0.03, near))
    col[skin_] = out
    glow = np.zeros(m.shape)
    col = _eyes(p, np.where(m, bone, -1), sk, col)
    for s in 'LR':
        lid = m & (bone == sk.index('lid' + s))
        if lid.any():
            edge = (p[lid] - flesh.eye(s)) @ made_by.looks(s) / flesh.BALL
            col[lid] = _mix(_body(p[lid]), DEEP, 0.8 * flesh.smooth(0.55, 0.9, edge))
    horn = m & np.isin(bone, [sk.index('beakU'), sk.index('beakL')])
    if horn.any():
        tip = flesh.smooth(made_by.BEAK['U'][0][2], made_by.BEAK['U'][2][2], p[horn][:, 2])
        col[horn] = _mix(np.tile(HORN * 1.5, (horn.sum(), 1)), HORN * 0.5, tip)
    for i in range(made_by.FEELERS):
        on = m & np.isin(bone, [sk.index(f'feel{i}_{k}') for k in range(made_by.LINKS)])
        if not on.any():
            continue
        line = made_by.feeler_line(i)
        way = line[-1] - line[0]
        off = p[on] - line[0]
        t = np.clip(off @ way / (way @ way), 0.0, 1.0)
        off = off - t[:, None] * way
        hide = _arm(FEELER * t + 1.7 * i, 0.42 * np.arctan2(off[:, 0], off[:, 2]) / (2 * np.pi))  # (of its back alone, drawn round it)
        # (its warts and folds are too large for so thin a thing: a breath of them)
        light = 1.0 + 0.35 * (np.clip(tp.luma(hide) / tp.luma(HIDE), 0.25, 1.7) - 1.0)
        hide = tp.luma(HIDE) * light[:, None] * hide.mean(0) / tp.luma(hide.mean(0))
        flesh_ = _mix(np.tile(CREAM * (0.90 + 0.12 * np.cos(2.3 * i)), (on.sum(), 1)), OCHRE, 0.75 * flesh.smooth(0.60, 1.0, t))
        col[on] = _mix(hide, flesh_ * light[:, None], 0.85 * flesh.smooth(0.02, 0.35, t))
    keep = np.isin(bone, [sk.index('eyeL'), sk.index('eyeR')])
    shade = np.where(keep | skin_, 1.0, 0.66 + 0.40 * surf.ao)
    col = col * shade[..., None]
    return np.clip(col, 0, 1) * m[..., None], glow
