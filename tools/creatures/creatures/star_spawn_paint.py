"""
The star-spawn's page (docs/creature_models/star_spawn.md: "Grey-green, darker and wetter along the ridges of the mantle; the pale stripe
down the crown; the undersides, suckers and feelers cream to ochre; the eyes amber with a black bar, unlit"). The hide is the texture
Tripo AI painted on the body it made, found again on the skin and brought to that grey-green; on the arms it is the one arm's, laid along
each of them, its underside lightened from the dark brown it was painted, its two rows of suckers set out afresh so that each keeps its
round shape at the page's size. The eyes, their lids, the beak and the feelers are painted here. No glow: it is seen by what light there is.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import star_spawn_arms as arms
import star_spawn_body as made_by
import star_spawn_flesh as flesh

HIDE = np.array([0x5a, 0x68, 0x4e]) / 255
CROWN = 0.64  # the body's hide against the arms': by moon its crown takes the light square, and what is pale burns to white
ARM = 0.80  # and its arms' (a lantern stands within a stride of them, and burnt them white)
DEEP = np.array([0x22, 0x30, 0x2a]) / 255  # the furrows, and the wet dark down the ridges' sides
STRIPE = np.array([0x66, 0x64, 0x4b]) / 255  # (pale beside its hide and no more: lantern and moon together burnt a paler one to white)
CREAM = np.array([0x84, 0x74, 0x54]) / 255  # (darker than it looks: an underside thrown up to the moon takes it square)
OCHRE = np.array([0x62, 0x4a, 0x2e]) / 255
CUP = np.array([0x36, 0x22, 0x18]) / 255  # a sucker's dark middle
RIM = np.array([0xa2, 0x94, 0x72]) / 255
AMBER = np.array([0xe0, 0x94, 0x22]) / 255
BLOOD = np.array([0x7e, 0x34, 0x12]) / 255  # the amber's edge
BAR = np.array([0x08, 0x08, 0x0a]) / 255
SOCKET = np.array([0x16, 0x14, 0x12]) / 255
HORN = np.array([0x26, 0x1a, 0x14]) / 255
PULL = 0.62  # how far each hue goes to the hide's
ROWS = 0.136  # turns either side of the underside's middle: where Tripo set its two rows
APART = 0.66  # girths from one sucker to the next


def _mix(a, b, k):
    return a + (b - a) * np.clip(np.asarray(k, float), 0.0, 1.0)[..., None]


def _light(col, mid):
    """A colour's own light and dark about its middle: what Tripo painted into the hide, whatever hue it had."""
    return np.clip(tp.luma(col) / max(mid, 1e-3), 0.25, 1.9)


def _trunk(q, spots):
    """The body's hide at points of its skin; `spots`: noise over it (0..1, a foot across and finer), for its mottling."""
    raw = flesh.made().colour(q)
    lum = _light(raw, float(np.median(tp.luma(raw))))
    own = flesh.own(q)
    d = own - np.array(flesh.BAG[0])
    bag = flesh.smooth(0.02, 0.12, d @ np.array(flesh.BAG[1]))
    col = _mix(raw * CROWN, HIDE * CROWN * (0.30 + 0.70 * lum)[:, None], PULL + 0.22 * bag)  # (the bag was made bluer than the rest, and nearly even: it is one hide with the arms)
    ridge = flesh.folds(own)
    col = _mix(col, DEEP * (0.55 + 0.45 * lum)[:, None], 0.50 * bag * (1.0 - ridge) + 0.10 * bag)
    col = _mix(col, HIDE * 0.93 * (0.40 + 0.60 * lum)[:, None], 0.74 * bag * flesh.smooth(0.34, 0.80, ridge) * flesh.smooth(0.60, 0.46, spots))  # (a wet line down each ridge, broken, gathered at the bag's end)
    col = _mix(col, HIDE * 0.74 * (0.40 + 0.60 * lum)[:, None], 0.50 * bag * flesh.smooth(0.47, 0.33, spots))  # (and mottled, as the arms are: paler spots, and dark ones)
    col = _mix(col, DEEP * (0.30 + 0.35 * lum)[:, None], 0.70 * bag * flesh.smooth(0.48, 0.64, spots))
    crest = np.abs(own[:, 0] - flesh.MIDDLE - 0.010 * np.sin(38.0 * own[:, 2] + 9.0 * own[:, 1]))  # the stripe, ragged, from the brow over the crown and down the back
    wide = 0.030 + 0.012 * np.sin(61.0 * own[:, 1] - 23.0 * own[:, 2]) + 0.008 * np.sin(131.0 * own[:, 1] + 57.0 * own[:, 2] + 1.0)
    over = flesh.smooth(0.735, 0.79, own[:, 1]) * flesh.smooth(wide + 0.014, wide - 0.008, crest) * flesh.smooth(0.30, 0.02, d @ np.array(flesh.BAG[1]))
    return _mix(col, STRIPE * ((0.18 + 0.82 * np.minimum(lum, 1.15)) * (1.25 - 0.5 * spots))[:, None], (0.94 - 0.5 * flesh.smooth(0.50, 0.66, spots)) * over), lum


def _arm(q, a):
    """An arm's hide and underside: `a`, its places on the arms (star_spawn_flesh.on_arm)."""
    n = np.array([arms.kind(x)['n'] for x in arms.NAMES])[a[:, 0].astype(int)]
    along, turn, girths = a[:, 1] / n, a[:, 4], a[:, 5]
    raw = flesh.RELIEF.at(flesh.RELIEF.colour, girths, turn)
    under = np.abs(turn - 0.5)  # (0 the middle of the suckered side, 0.5 the middle of its back)
    lum = np.clip(tp.luma(raw) / np.where(under > 0.24, 0.42, 0.17), 0.35, 1.7)
    back = _mix(raw * ARM, HIDE * ARM * (0.32 + 0.68 * lum)[:, None], PULL + 0.1)
    back = _mix(back, DEEP * lum[:, None], 0.45 * flesh.smooth(0.42, 0.28, under))  # (dark along its sides, where the hide ends)
    belly = _mix(_mix(OCHRE[None] * np.ones((len(q), 1)), CREAM, flesh.smooth(0.20, 0.03, under)), CREAM, 0.35 * flesh.smooth(0.4, 0.9, along)) * (0.55 + 0.45 * lum)[:, None]
    col = _mix(belly, back, flesh.smooth(0.205, 0.255, under))
    col = _mix(col, _suckers(a, girths, turn), _on_sucker(a, girths, turn))
    return col, lum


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
    col = np.zeros(p.shape)
    names = np.array(sk.names)
    made = np.isin(bone, [sk.index(n) for n in names if n.startswith(('eye', 'lid', 'beak', 'feel'))])
    skin_ = m & ~made
    q = p[skin_]
    a = flesh.on_arm(q)
    off = flesh.off_body(q)
    trunk, light = _trunk(q, kit.noise(3.6, 11, 3)[skin_])
    limb, limb_light = _arm(q, a)
    on = flesh.smooth(-0.10, 0.10, off - a[:, 2])  # (where the two meet, one runs into the other)
    out = _mix(trunk, limb, on)
    lum = light + (limb_light - light) * on
    down = surf.nrm[skin_][:, 1]
    low = flesh.smooth(-0.35, -0.85, down) * flesh.smooth(1.9, 1.35, q[:, 1]) * (1.0 - on)  # the knot's own underside, between the arms
    out = _mix(out, OCHRE * (0.5 + 0.5 * lum)[:, None], 0.8 * low)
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
            col[lid] = _mix(np.tile(HIDE * 0.72, (lid.sum(), 1)), DEEP, flesh.smooth(0.55, 0.9, edge))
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
        c = _mix(np.tile(HIDE * 0.62, (on.sum(), 1)), CREAM * (0.82 + 0.16 * np.cos(2.3 * i)), flesh.smooth(0.0, 0.30, t))
        c = _mix(c, OCHRE, 0.75 * flesh.smooth(0.72, 1.0, t))
        rings = 0.5 + 0.5 * np.cos(t * 2 * np.pi * 9.0)
        col[on] = c * (0.84 + 0.16 * rings)[:, None]
    keep = np.isin(bone, [sk.index('eyeL'), sk.index('eyeR')])
    shade = np.where(keep, 1.0, 0.66 + 0.40 * surf.ao)
    grain = np.where(keep, 1.0, 0.94 + 0.12 * kit.noise(3.1, 5))
    col = col * (shade * grain)[..., None]
    return np.clip(col, 0, 1) * m[..., None], glow
