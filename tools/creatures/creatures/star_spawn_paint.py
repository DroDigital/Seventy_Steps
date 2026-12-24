"""
The star-spawn's page (docs/creature_models/star_spawn.md: "Grey-green, darker and wetter along the ridges of the mantle; the pale stripe down the crown;
the undersides, suckers and feelers cream to ochre; the eyes amber with a black bar, unlit"). It wears the textures Tripo AI painted on the body it made
and on the one arm made alone, as they were made (tripo_page.py; the author, 2026-12-24): the head's and the mantle's folds, the mottling, the cream
stripe down the crown, and on each arm the warts of its back. The light painted in is evened, the body's and the arms' brought to one brightness. Put
right: the hide, a grey brown as it came, goes half the way to the sheet's grey-green ("the green, sticky spawn of the stars"), what is cream in it
spared; the arms' undersides, painted a dark brown, are lightened and go most of the way to cream. Painted still: the two rows of suckers, so that each
keeps its round shape at the page's size; the eyes, their lids, the beak and the feelers, which are made by hand. No glow: it is seen by what light
there is.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

import star_spawn_arms as arms
import star_spawn_body as made_by
import star_spawn_flesh as flesh

MIDDLE = 0.215
HIDE = np.array([0x5a, 0x68, 0x4e]) / 255
GREEN = 0.5  # how far the hide goes to it
DEEP = np.array([0x22, 0x30, 0x2a]) / 255
CREAM = np.array([0x84, 0x74, 0x54]) / 255  # (darker than it looks: an underside thrown up to the moon takes it square)
OCHRE = np.array([0x62, 0x4a, 0x2e]) / 255
CUP = np.array([0x36, 0x22, 0x18]) / 255  # a sucker's dark middle
RIM = np.array([0x92, 0x84, 0x64]) / 255
AMBER = np.array([0xe0, 0x94, 0x22]) / 255
BLOOD = np.array([0x7e, 0x34, 0x12]) / 255  # the amber's edge
BAR = np.array([0x08, 0x08, 0x0a]) / 255
SOCKET = np.array([0x16, 0x14, 0x12]) / 255
HORN = np.array([0x26, 0x1a, 0x14]) / 255
ROWS = 0.136  # turns either side of the underside's middle: where Tripo set its two rows
APART = 0.66  # girths from one sucker to the next
SPECK = 0.014  # how far about each place the body's colour is read (m): the page is coarser than what Tripo painted


def _mix(a, b, k):
    return a + (b - a) * np.clip(np.asarray(k, float), 0.0, 1.0)[..., None]


def _trunk(q, n):
    """The body's own colours, the mean of five about each place, against their middle."""
    across = np.cross(n, np.where(np.abs(n[:, 1:2]) < 0.8, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]]))
    up = np.cross(n, across)
    raw = sum(flesh.made().colour(q + SPECK * d) for d in (0.0 * n, across, -across, up, -up)) / 5.0
    return raw / float(np.median(tp.luma(raw)))


def _arm(a):
    """An arm's own colours, its back's and its underside's each against its middle, the underside gone to cream; and how much each is underside.
    `a`: its places on the arms (star_spawn_flesh.on_arm)."""
    turn, girths = a[:, 4], a[:, 5]
    raw = flesh.RELIEF.at(flesh.RELIEF.colour, girths, turn)
    under = np.abs(turn - 0.5)  # (0 the middle of the suckered side, 0.5 the middle of its back)
    low, lum = flesh.smooth(0.255, 0.205, under), tp.luma(raw)
    back = raw / float(np.median(lum[under > 0.3]))
    belly = page.toward(raw / float(np.median(lum[under < 0.2])), CREAM, 0.7)
    return _mix(back, belly, low), low


def _sucker(a, girths, turn):
    """How far each point is from the nearest sucker's middle, in that sucker's radii."""
    best = np.full(len(girths), 9.0)
    for row, late in ((0.5 - ROWS, 0.0), (0.5 + ROWS, 0.5)):  # (the two rows stand a half step apart)
        step = (girths / APART + late) % 1.0 - 0.5
        best = np.minimum(best, np.hypot(step * APART, (turn - row) * 2 * np.pi) / 0.285)
    return best


def _on_sucker(a, girths, turn):
    return flesh.smooth(1.12, 0.92, _sucker(a, girths, turn))


def _suckers(a, girths, turn):
    far = _sucker(a, girths, turn)
    return _mix(np.tile(CUP, (len(far), 1)), RIM, flesh.smooth(0.30, 0.52, far))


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
        off = np.degrees(np.arctan2(np.hypot(x, y), z))
        iris = _mix(np.tile(AMBER, (len(d), 1)), BLOOD, flesh.smooth(26.0, 50.0, off))
        iris *= (0.86 + 0.20 * np.sin(np.arctan2(y, x) * 17.0) ** 2)[:, None]
        iris = _mix(iris, SOCKET, flesh.smooth(54.0, 66.0, off))
        sag = y + 0.10 * np.cos(np.clip(x / 0.62, -1.0, 1.0) * np.pi)  # (an octopus' bar: bowed a little down at its middle)
        bar = (np.abs(sag) < 0.155) & (np.abs(x) < 0.60)
        iris = np.where(bar[:, None], BAR, iris)
        iris = np.where((np.hypot(x - 0.30, y - 0.40) < 0.12)[:, None], np.array([0.93, 0.92, 0.82]), iris)
        col[on] = iris
    return col


def paint(surf, kit, skin, mod, sk):
    m, p, bone = surf.mask, surf.pos, surf.bone
    names = np.array(sk.names)
    made = np.isin(bone, [sk.index(n) for n in names if n.startswith(('eye', 'lid', 'beak', 'feel'))])
    skin_ = m & ~made
    q, a = p[skin_], flesh.on_arm(p[skin_])
    limb, low = _arm(a)
    on = flesh.smooth(-0.10, 0.10, flesh.off_body(q) - a[:, 2])  # (where the two meet, one runs into the other)
    own = _mix(_trunk(q, surf.nrm[skin_]), limb, on)
    col, _ = page.worn(surf, lambda at, n: own, MIDDLE, reach=0.35, share=0.5, knee=1.35, top=1.8, where=skin_)
    out = col[skin_]
    cream = np.maximum(0.8 * tp.ramp(1.15, 1.7, tp.luma(own)) * tp.ramp(0.2, 0.45, own[:, 0] - own[:, 2]), low * on)
    out = page.toward(out, HIDE, GREEN * (1.0 - cream))
    out = _mix(out, _suckers(a, a[:, 5], a[:, 4]), _on_sucker(a, a[:, 5], a[:, 4]) * on)
    for s in 'LR':  # the sockets: dark about each ball, so that no pale rim shows under it
        near = np.linalg.norm(q - flesh.eye(s), axis=1)
        out = _mix(out, SOCKET, flesh.smooth(flesh.BALL + 0.075, flesh.BALL + 0.03, near))
    col[skin_] = out
    hide = np.median(out[on < 0.5], axis=0)  # what the pieces made by hand are painted to
    col = _eyes(p, np.where(m, bone, -1), sk, col)
    for s in 'LR':
        lid = m & (bone == sk.index('lid' + s))
        if lid.any():
            edge = (p[lid] - flesh.eye(s)) @ made_by.looks(s) / flesh.BALL
            col[lid] = _mix(np.tile(hide, (lid.sum(), 1)), DEEP, flesh.smooth(0.55, 0.9, edge))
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
        t = np.clip((p[on] - line[0]) @ way / (way @ way), 0.0, 1.0)
        c = _mix(np.tile(hide * 0.85, (on.sum(), 1)), CREAM * (0.82 + 0.16 * np.cos(2.3 * i)), flesh.smooth(0.0, 0.30, t))
        c = _mix(c, OCHRE, 0.75 * flesh.smooth(0.72, 1.0, t))
        rings = 0.5 + 0.5 * np.cos(t * 2 * np.pi * 9.0)
        col[on] = c * (0.84 + 0.16 * rings)[:, None]
    balls = np.isin(bone, [sk.index('eyeL'), sk.index('eyeR')])
    col = np.where(balls[..., None], col, col * page.shade(surf))
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
